import {localPage,random,requireThat,api,site,current} from './session.mjs'
import {readFile,lstat,open} from 'node:fs/promises'
import {isAbsolute,extname} from 'node:path'

// An explicit image only. No directories, network shares, symlinks or arbitrary MIME types.
async function localImage(path){
  const invalid='Select a local PNG, JPEG, WebP or AVIF image up to 15 MB.'
  requireThat(typeof path==='string' && isAbsolute(path) && !/^[\\/]{2}|[\x00-\x1f]/.test(path) &&
    !path.replace(/^[a-z]:/i,'').includes(':') && !path.split(/[\\/]/).some(s=>s.startsWith('.')),invalid)
  const ext=extname(path).toLowerCase()
  requireThat(['.png','.jpg','.jpeg','.avif','.webp'].includes(ext),invalid)
  const stat=await lstat(path)
  requireThat(stat.isFile() && stat.size<=15000000 && stat.size>=12,invalid)
  const handle=await open(path,'r')
  try{
    const info=await handle.stat()
    requireThat(info.isFile() && stat.dev===info.dev && stat.ino===info.ino && stat.size===info.size,invalid)
    const bytes=Buffer.alloc(stat.size)
    const {bytesRead}=await handle.read(bytes,0,bytes.length,0)
    const type=ext==='.png' && bytes.subarray(0,8).toString('hex')==='89504e470d0a1a0a'?'image/png':
      ['.jpg','.jpeg'].includes(ext) && bytes.subarray(0,3).toString('hex')==='ffd8ff'?'image/jpeg':
      ext==='.webp' && bytes.toString('latin1',0,4)==='RIFF' && bytes.toString('latin1',8,12)==='WEBP'?'image/webp':
      ext==='.avif' && bytes.toString('latin1',4,12)==='ftypavif'?'image/avif':null
    requireThat(type && bytesRead===stat.size,invalid)
    return {bytes,type}
  }finally{await handle.close()}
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
  return {id:item.id,url:site+'/library/?id='+encodeURIComponent(item.id)}
}
let last,windowRef
export function cancelUpload(){windowRef?.stop();if(last?.state==='waiting')last.state='cancelled'}
export function progress(){return last?.state==='waiting' && last.expires<=Date.now()?{state:'expired'}:last||{state:'idle'}}
export async function upload({kind,title,description,format,gameUrl,imagePath}){
  const lab=kind==='thumbnail'||kind==='playtest'
  if(!lab)requireThat(kinds.includes(kind) && typeof title==='string' && title.trim() && title.length<=80 &&
    typeof description==='string' && description.trim() && description.length<=360)
  requireThat(last?.state!=='uploading','Upload in progress.')
  const session=await current()
  let link,preview,local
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
      const game=await api(session,'lab-edit',{op:'lookup',link,kind:format})
      title=game.name
      preview=game.src
    }else requireThat(typeof title==='string' && title.trim() && title.length<=60,'Supply a thumbnail title.')
    description=kind==='playtest'?'Playtest Lab':'Thumbnail Lab · '+(format==='wide'?'16:9':'1:1')
  }
  windowRef?.stop()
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
      if(local && url.pathname===path+'/image'){
        res.setHeader('Content-Type',local.type)
        return res.end(local.bytes)
      }
      requireThat(url.pathname===path+'/meta')
      res.setHeader('Content-Type','application/json')
      return res.end(JSON.stringify({kind,title,description,format,link,preview,local:!!local,account:session.user.name,max:session.limits?.upload || (session.user.plan==='premium'?25165824:2097152)}))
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
        requireThat(link?packet.toString()==='confirm':packet.length>0)
        const payload=kind==='playtest'?{op:'play-publish',link}:
          {op:'upload',kind:format,...(link?{link}:{name:title,data:packet.toString('base64')})}
        const item=await api(active,'lab-edit',{...payload,consent:true})
        last={state:'published',lab:kind,id:item.id,name:item.name,url:site+'/lab/'+(kind==='playtest'?'?mode=playtest':'')}
        res.end(JSON.stringify(last))
        stop()
        return
      }
      const n=packet.readUInt32BE()
      requireThat(n<=180000 && n+4<size)
      const files=JSON.parse(packet.subarray(4,n+4))
      const bytes=packet.subarray(n+4)
      requireThat(Array.isArray(files)&&files.length<=128 && files.reduce((s,f)=>s+f.size,0)===bytes.length)
      const result=await publish(active,{kind,title,description,files},bytes)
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
  return {openInBrowser:page.base+path,expiresInSeconds:300,notice:'Review the entry and confirm public sharing. Check library_upload_status afterwards.'}
}
