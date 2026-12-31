import {createHash} from 'node:crypto'
import {localPage,random,requireThat,api,site,current} from './session.mjs'
import {readFile,lstat,open,realpath} from 'node:fs/promises'
import {isAbsolute,extname,basename,dirname,relative,sep,resolve} from 'node:path'

// Read only explicitly selected regular files. Never enumerate a directory.
async function selectedFile(path,max){
  const invalid='Select a local file within the upload limit, without links or private data.'
  requireThat(typeof path==='string' && isAbsolute(path) && !/^[\\/]{2}|[\x00-\x1f]/.test(path) &&
    !path.replace(/^[a-z]:/i,'').includes(':') && !path.split(/[\\/]/).includes('..'),invalid)
  requireThat(!basename(path).startsWith('.') && !/(?:^|[\\/])(?:\.git|\.ssh|\.aws|node_modules|credentials|secrets?|session|auth|tokens?)(?:[.\\/]|$)/i.test(path),invalid)
  requireThat(relative(resolve(path),await realpath(path))==='',invalid)
  const stat=await lstat(path)
  requireThat(stat.isFile() && stat.nlink===1 && stat.size>0 && stat.size<=max,invalid)
  const handle=await open(path,'r')
  try{
    const info=await handle.stat()
    requireThat(info.isFile() && stat.dev===info.dev && stat.ino===info.ino && stat.size===info.size,invalid)
    const bytes=Buffer.alloc(stat.size)
    const {bytesRead}=await handle.read(bytes,0,bytes.length,0)
    requireThat(bytesRead===stat.size,invalid)
    return bytes
  }finally{await handle.close()}
}

export async function selectedPackage(kind,paths,max){
  requireThat(Array.isArray(paths) && paths.length>0 && paths.length<=128 && paths.every(p=>typeof p==='string' && isAbsolute(p)))
  const main=kind==='skill'?'skill.md':kind==='role'?'role.md':null
  const entry=main?paths.find(p=>basename(p).toLowerCase()===main):paths[0]
  requireThat(entry,'Missing SKILL.md or ROLE.md.')
  const files=[],parts=[]
  for(const path of paths){
    const name=relative(dirname(entry),path).split(sep).join('/')
    requireThat(name && !isAbsolute(name) && !name.split('/').some(s=>s.startsWith('.')) &&
      !files.some(f=>f.path.toLowerCase()===name.toLowerCase()),'Select distinct package files under the entry folder.')
    requireThat(kind==='vault'?paths.length===1 && /\.(zip|rar|7z)$/i.test(name):
      /\.(md|txt|json|toml|yaml|yml|csv|lua|luau|js|ts|py|rbxmx|rbxlx|obj|mtl|png|jpe?g|webp|glb|rbxm|rbxl|wav|mp3)$/i.test(name))
    const bytes=await selectedFile(path,max)
    requireThat(!/-----BEGIN [A-Z ]*PRIVATE KEY-----|(?:api[_-]?key|password|access_token)\s*["']?\s*[:=]\s*["']?[\w-]{12,}/i.test(bytes.toString('latin1')),'Remove private credentials before publishing.')
    max-=bytes.length
    files.push({path:name,size:bytes.length})
    parts.push(bytes)
  }
  return {files,bytes:Buffer.concat(parts)}
}

// An explicit image only. No directories, network shares, symlinks or arbitrary MIME types.
async function localImage(path){
  const invalid='Select a local PNG, JPEG, WebP or AVIF image up to 15 MB.'
  requireThat(typeof path==='string' && isAbsolute(path) && !/^[\\/]{2}|[\x00-\x1f]/.test(path) &&
    !path.replace(/^[a-z]:/i,'').includes(':') && !path.split(/[\\/]/).some(s=>s.startsWith('.')),invalid)
  const ext=extname(path).toLowerCase()
  requireThat(['.png','.jpg','.jpeg','.avif','.webp'].includes(ext),invalid)
  const bytes=await selectedFile(path,15000000)
  const type=ext==='.png' && bytes.subarray(0,8).toString('hex')==='89504e470d0a1a0a'?'image/png':
      ['.jpg','.jpeg'].includes(ext) && bytes.subarray(0,3).toString('hex')==='ffd8ff'?'image/jpeg':
      ext==='.webp' && bytes.toString('latin1',0,4)==='RIFF' && bytes.toString('latin1',8,12)==='WEBP'?'image/webp':
      ext==='.avif' && bytes.toString('latin1',4,12)==='ftypavif'?'image/avif':null
  requireThat(type,invalid)
  return bytes
}

async function imagePayload(session,bytes){
  const step=2500000
  if(bytes.length<=step)return {data:bytes.toString('base64')}
  const digest=createHash('sha256').update(bytes).digest('hex')
  const parts=Math.ceil(bytes.length/step)
  for(let index=0;index<parts;index++){
    const data=bytes.subarray(index*step,(index+1)*step).toString('base64')
    await api(session,'lab-edit',{op:'image-part',digest,index,data})
  }
  return {digest,parts}
}
export const kinds=['skill','role','vault','asset']
export async function publish(session,metadata,bytes){
  const {uploadId,chunkSize}=await api(session,'start',metadata)
  requireThat(uploadId && Number.isSafeInteger(chunkSize) && chunkSize>0)
  for(let offset=0,index=0;offset<bytes.length;offset+=chunkSize,index++){
    const data=bytes.subarray(offset,offset+chunkSize).toString('base64')
    await api(session,'chunk',{uploadId,index,data})
  }
  const item=await api(session,'publish',{uploadId})
  requireThat(item.id)
  return {id:item.id,version:item.version,url:site+'/library/?id='+encodeURIComponent(item.id)}
}
// Resolve the exact user-owned version in the authenticated session before reading local files.
export async function manageEntry(args,remove=false){
  const {id,version,previewRevision=null,filePaths,previewPath,removePreview}=args
  requireThat(typeof id==='string' && /^[a-f0-9]{32}$/.test(id) && Number.isSafeInteger(version) && version>0)
  const session=await current()
  requireThat(session.scope?.split(' ').includes('library:manage'),'Connect once with library_login to manage your own posts.')
  const {items,limits}=await api(session,'feed',null,{id,mine:'1'})
  const item=items.find(entry=>entry.id===id && entry.mine && entry.authorProfile!=='studwork')
  requireThat(item && item.version===version && (item.preview?.revision??null)===previewRevision,'Post missing or changed. Check library_search first.')
  if(remove){
    requireThat(args.confirmed===true,'Only delete on an explicit request for this exact post.')
    return api(session,'delete-entry',{id,version,previewRevision})
  }
  requireThat(!(removePreview && previewPath!==undefined) && (!removePreview || item.preview))
  const metadata={kind:item.kind,updateId:id,version,previewRevision,
    title:args.title??item.title,description:args.description??item.description}
  let bytes=Buffer.alloc(0)
  if(filePaths!==undefined){
    const data=await selectedPackage(item.kind,filePaths,limits.upload)
    metadata.files=data.files
    bytes=data.bytes
  }else metadata.keepPackage=true
  if(previewPath!==undefined){
    requireThat(['skill','vault'].includes(item.kind) && typeof previewPath==='string' && /\.(png|jpe?g|gif|webp)$/i.test(previewPath))
    const image=await selectedFile(previewPath,3*1024*1024)
    metadata.preview={type:'image',size:image.length}
    bytes=Buffer.concat([bytes,image])
  }else if(removePreview)metadata.preview=null
  const active=await current()
  requireThat(active.user.id===session.user.id,'Account changed.')
  const result=await publish(active,metadata,bytes)
  return {...result,state:'published',review:'pending'}
}
export async function manageLab(action,{lab,id,gameUrl,imagePath,title,useCredit=false,confirmed}){
  const session=await current()
  requireThat(session.scope?.split(' ').includes('lab:manage'),'Connect once with library_login for Lab management.')
  const status=await api(session,'lab-edit',{op:'lab-status'})
  if(action==='library_lab_status')return status
  const play=lab==='playtest'
  requireThat(play || lab==='thumbnail')
  const board=status[lab],item=board.own.find(row=>row.id===id)
  requireThat(item,'Select an active Lab entry from library_lab_status.')
  if(action==='library_lab_delete'){
    requireThat(confirmed===true,'Only delete an explicitly selected Lab entry.')
    return api(session,'lab-edit',{op:play?'play-remove':'remove',id})
  }
  requireThat(action==='library_lab_edit' && !item.paused,'Select an active slot.')
  const until=play?item.until:board.until[item.kind]
  const available=play?board.credits:board.credits[item.kind]
  if(until>status.now){
    requireThat(useCredit===true && available>0,'Cooldown: '+Math.ceil((until-status.now)/1000)+' s. Credits: '+available+'.')
  }
  const credit=useCredit===true && until>status.now
  if(!play && imagePath===undefined && gameUrl===undefined){
    requireThat(!item.linked && typeof title==='string' && title.trim(),'Supply an image, a public game URL or a local thumbnail title.')
    return api(session,'lab-edit',{op:'rename',kind:item.kind,id,name:title,useCredit:credit})
  }
  if(play || gameUrl!==undefined)requireThat(typeof gameUrl==='string' && imagePath===undefined && title===undefined,'Supply only a public Roblox game URL.')
  const result=await upload({kind:play?'playtest':'thumbnail',format:play?'play':item.kind,
    title:title??item.name,imagePath,gameUrl,replace:id,useCredit:credit,owner:session.user.id})
  return {...result,previousId:id}
}

let last,windowRef
export function cancelUpload(){windowRef?.stop();if(last?.state==='waiting')last.state='cancelled'}
export function progress(){return last?.state==='waiting' && last.expires<=Date.now()?{state:'expired'}:last||{state:'idle'}}
export async function upload(args){
  requireThat(last?.state!=='uploading','Upload in progress.')
  try{return await prepare(args)}
  catch(error){
    last={state:'failed',error:error.message}
    throw error
  }
}
async function prepare({kind,title,description,format,gameUrl,imagePath,filePaths,replace,useCredit,owner}){
  const lab=kind==='thumbnail'||kind==='playtest'
  if(!lab)requireThat(kinds.includes(kind) && typeof title==='string' && title.trim() && title.length<=80 &&
    typeof description==='string' && description.trim() && description.length<=360)
  cancelUpload()
  last={state:'preparing',kind}
  const session=await current()
  if(replace!==undefined)requireThat(lab && owner===session.user.id,'Account changed.')
  const account=await api(session,'feed',null,{terms:'1'})
  requireThat(account.accepted===true,'Accept the account terms once at '+site+'/terms/accept/ and retry.')
  requireThat(account.user.id===session.user.id,'Account changed.')
  requireThat(!lab || filePaths===undefined)
  let link,local
  if(imagePath!==undefined){
    requireThat(kind==='thumbnail' && !gameUrl)
    local=await localImage(imagePath)
  }
  if(lab){
    requireThat(kind==='thumbnail'?['wide','icon'].includes(format):format==='play')
    if(gameUrl!==undefined||kind==='playtest'){
      const match=typeof gameUrl==='string' && gameUrl.trim().match(/^https:\/\/(?:www\.)?roblox\.com\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?games\/([1-9]\d{0,15})(?:\/[^?#\s]*)?(?:[?#]\S*)?$/i)
      requireThat(match && Number.isSafeInteger(+match[1]),'Provide the public Roblox game URL.')
      link='https://www.roblox.com/games/'+match[1]
    }else requireThat(typeof title==='string' && title.trim() && title.length<=60,'Supply a thumbnail title.')
    description=kind==='playtest'?'Playtest Lab':'Thumbnail Lab · '+(format==='wide'?'16:9':'1:1')
  }
  // New terms require the creator to select files and confirm rights in person.
  if(!lab && account.termsVersion===2)filePaths=undefined
  if(filePaths!==undefined || link || local){
    last={state:'uploading',kind}
    const data=lab?null:await selectedPackage(kind,filePaths,account.limits.upload)
    const active=await current()
    requireThat(active.user.id===session.user.id,'Account changed.')
    if(data){
      const result=await publish(active,{kind,title,description,files:data.files},data.bytes)
      return last={state:'published',...result}
    }
    const payload=kind==='playtest'?{op:'play-publish',link}:
      {op:'upload',kind:format,...(link?{link}:{name:title,autoCrop:true,...await imagePayload(active,local)})}
    if(replace!==undefined)Object.assign(payload,{replace,useCredit})
    const item=await api(active,'lab-edit',payload)
    requireThat(item.id)
    return last={state:'published',lab:kind,id:item.id,name:item.name,url:site+'/lab/'+(kind==='playtest'?'?mode=playtest':'')}
  }
  const path='/'+random()
  last={state:'waiting',title,kind,expires:Date.now()+300000}
  const page=await localPage(async(req,res,url,stop)=>{
    requireThat(url.origin===page.base)
    if(req.method==='GET'){
      const send=async(name,type)=>{
        res.setHeader('Content-Type',type+'; charset=utf-8')
        res.end(await readFile(new URL(name,import.meta.url)))
      }
      if(url.pathname===path)return send('upload.html','text/html')
      if(url.pathname==='/upload.js')return send('upload.js','text/javascript')
      requireThat(url.pathname===path+'/meta')
      res.setHeader('Content-Type','application/json')
      return res.end(JSON.stringify({kind,title,description,format,account:session.user.name,max:session.limits?.upload || (session.user.plan==='premium'?25165824:2097152)}))
    }
    requireThat(req.method==='POST' && url.pathname===path && req.headers.origin===page.base &&
      req.headers['x-studwork-confirm']==='public' && last.state==='waiting' && windowRef===page)
    const limit=lab?2700000:25*1024*1024
    requireThat(+req.headers['content-length']<=limit && req.headers['content-type']==='application/octet-stream')
    last.state='uploading'
    res.setHeader('Content-Type','application/json')
    try{
      const data=[]
      let size=0
      for await(const chunk of req){size+=chunk.length;requireThat(size<=limit);data.push(chunk)}
      const packet=Buffer.concat(data)
      const active=await current()
      requireThat(active.user.id===session.user.id,'Account changed.')
      if(lab){
        requireThat(packet.length>0)
        const item=await api(active,'lab-edit',{op:'upload',kind:format,name:title,data:packet.toString('base64')})
        last={state:'published',lab:kind,id:item.id,name:item.name,url:site+'/lab/'+(kind==='playtest'?'?mode=playtest':'')}
        res.end(JSON.stringify(last))
        stop()
        return
      }
      const n=packet.readUInt32BE()
      requireThat(n<=180000 && n+4<size)
      const {files,license,rights}=JSON.parse(packet.subarray(4,n+4))
      requireThat(rights===true && license?.software && license?.media,'Confirm your rights and license.')
      const bytes=packet.subarray(n+4)
      requireThat(Array.isArray(files)&&files.length<=128 && files.reduce((s,f)=>s+f.size,0)===bytes.length)
      const result=await publish(active,{kind,title,description,files,license,rights},bytes)
      last={state:'published',...result}
      res.end(JSON.stringify(last))
      stop()
    }catch(error){
      last={state:'failed',error:error.message}
      res.statusCode=400
      res.end(JSON.stringify(last))
      stop()
    }
  })
  windowRef=page
  return {openInBrowser:page.base+path,expiresInSeconds:300,notice:'Select the files to publish. Check library_upload_status afterwards.'}
}
