import {localPage,random,requireThat,api,site,current} from './session.mjs'
import {readFile} from 'node:fs/promises'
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
export async function upload({kind,title,description}){
  requireThat(kinds.includes(kind) && typeof title==='string' && title.trim() && title.length<=80 &&
    typeof description==='string' && description.trim() && description.length<=360)
  requireThat(last?.state!=='uploading','Upload in progress.')
  const session=await current()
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
      requireThat(url.pathname===path+'/meta')
      res.setHeader('Content-Type','application/json')
      return res.end(JSON.stringify({kind,title,description,account:session.user.name,max:session.limits?.upload || (session.user.plan==='premium'?25165824:2097152)}))
    }
    requireThat(req.method==='POST' && url.pathname===path && req.headers.origin===page.base &&
      req.headers['x-studwork-confirm']==='public' && last.state==='waiting' && windowRef===page)
    const limit=25*1024*1024
    requireThat(+req.headers['content-length']<=limit && req.headers['content-type']==='application/octet-stream')
    last.state='uploading'
    res.setHeader('Content-Type','application/json')
    try{
      const data=[]
      let size=0
      for await(const chunk of req){size+=chunk.length;requireThat(size<=limit);data.push(chunk)}
      const packet=Buffer.concat(data),n=packet.readUInt32BE()
      requireThat(n<=180000 && n+4<size)
      const files=JSON.parse(packet.subarray(4,n+4))
      const bytes=packet.subarray(n+4)
      requireThat(Array.isArray(files)&&files.length<=128 && files.reduce((s,f)=>s+f.size,0)===bytes.length)
      const active=await current()
      requireThat(active.user.id===session.user.id,'Account changed.')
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
  return {openInBrowser:page.base+path,expiresInSeconds:300,notice:'Select files yourself and confirm public sharing. Check library_upload_status afterwards.'}
}
