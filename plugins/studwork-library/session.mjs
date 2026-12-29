import * as fs from 'node:fs/promises'
import { join } from 'node:path'
import { homedir } from 'node:os'
import { randomBytes,createHash } from 'node:crypto'
import { createServer } from 'node:http'

export const site='https://studwork-harness.vercel.app'
const client_id='studwork-lab-manager'
const legacyScope='library lab:publish lab:analytics'
const libraryScope=legacyScope+' library:manage'
const scope=libraryScope+' lab:manage'
const clients=new Map([[legacyScope,'studwork-library-labs'],[libraryScope,'studwork-library-manager'],[scope,client_id]])
export const random=()=>randomBytes(32).toString('base64url')
const missing='Connect with library_login first.'
const dir=join(homedir(),'.studwork-library')
const file=join(dir,'session.json')
export function requireThat(ok,message='Invalid input.'){if(!ok)throw Error(message)}

// Hosts share the same rotating refresh token. Serialize updates across processes.
async function locked(fn){
  await fs.mkdir(dir,{recursive:true,mode:0o700})
  const lock=join(dir,'session.lock')
  for(let n=0;;n++){
    try {await fs.mkdir(lock);break}
    catch(e){
      if(e.code!=='EEXIST'||n>160)throw Error('Session is busy. Retry shortly.')
      const stat=await fs.stat(lock).catch(()=>null)
      if(stat && Date.now()-stat.mtimeMs>120000)await fs.rmdir(lock).catch(()=>{})
      await new Promise(resolve=>setTimeout(resolve,150))
    }
  }
  try{return await fn()}finally{await fs.rmdir(lock)}
}
async function grant(input,expected=scope){
  const res=await fetch(site+'/api/library?action=desktop-token',{
    redirect:'error',method:'POST',signal:AbortSignal.timeout(20000),
    headers:{'x-studwork-client':'desktop','content-type':'application/x-www-form-urlencoded'},
    body:new URLSearchParams({client_id:clients.get(expected),...input})
  })
  requireThat(res.ok,'Authorization expired. Use library_login.')
  const session=await res.json()
  requireThat(session.scope===expected && session.access_token && session.refresh_token,'Invalid permission.')
  session.until=Date.now()+session.expires_in*1000-90000
  const tmp=file+'.'+random()
  await fs.writeFile(tmp,JSON.stringify(session),{flag:'wx',mode:0o600})
  await fs.rename(tmp,file)
  return session
}
async function load(){return JSON.parse(await fs.readFile(file,'utf8').catch(()=>'null'))}
export function current(){
  return locked(async()=>{
    const s=await load()
    requireThat(s?.refresh_token && clients.has(s.scope),'Use library_login once to allow Lab publishing and analytics.')
    return s.until>Date.now()?s:grant({grant_type:'refresh_token',refresh_token:s.refresh_token},s.scope)
  })
}
export async function api(session,action,body,params={}){
  const headers={'x-studwork-client':'library-plugin',authorization:'Bearer '+session.access_token}
  if(body)headers['content-type']='application/json'
  const res=await fetch(site+'/api/library?'+new URLSearchParams({action,...params}),{
    method:body?'POST':'GET',body:body?JSON.stringify(body):undefined,headers,
    redirect:'error',signal:AbortSignal.timeout(90000)
  })
  if(!res.ok){
    if(res.status===401)throw Error(missing)
    throw Error((await res.json().catch(()=>null))?.error || 'HTTP '+res.status)
  }
  if(action!=='download')return res.json()
  requireThat(res.headers.get('content-type')?.startsWith('application/zip'),'Expected ZIP.')
  const bytes=Buffer.from(await res.arrayBuffer())
  requireThat(bytes.length>22 && bytes.length<27*1024*1024 && bytes.readUInt32LE(0)===0x04034b50,'Invalid ZIP.')
  return bytes
}
export async function logout(){
  cancelLogin()
  return locked(async()=>{
    const s=await load()
    let revoked=false
    if(s)try{
      const active=s.until>Date.now()?s:await grant({grant_type:'refresh_token',refresh_token:s.refresh_token},s.scope)
      await api(active,'desktop-logout',{})
      revoked=true
    }catch{}
    await fs.rm(file,{force:true})
    return {signedOut:true,revoked,notice:revoked?'':'Check active devices on Studwork to revoke old sessions.'}
  })
}
export async function localPage(handler){
  let base
  const server=createServer(async(req,res)=>{
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Referrer-Policy','no-referrer')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'self'; img-src https://tr.rbxcdn.com; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
    res.setHeader('Content-Type','text/plain; charset=utf-8')
    try{
      requireThat('http://'+req.headers.host===base && req.url.startsWith('/') && !req.url.startsWith('//'))
      await handler(req,res,new URL(req.url,base),stop)
    }catch{if(!res.headersSent)res.statusCode=400;res.end('Request rejected.')}
  })
  function stop(){clearTimeout(timer);server.close()}
  await new Promise((ok,fail)=>server.once('error',fail).listen(0,'127.0.0.1',ok))
  base='http://127.0.0.1:'+server.address().port
  const timer=setTimeout(stop,300000)
  return {base,stop}
}
let pending
export function cancelLogin(){pending?.stop()}
export async function login(){
  pending?.stop()
  const state=random(),code_verifier=random()
  const code_challenge=createHash('sha256').update(code_verifier).digest('base64url')
  let used=false
  pending=await localPage(async(req,res,url,stop)=>{
    const p=url.searchParams
    requireThat(!used && req.method==='GET' && url.pathname==='/callback' && p.get('iss')===site && p.get('state')===state)
    used=true
    stop()
    if(p.has('error'))return res.end('Cancelled.')
    const code=p.get('code')
    requireThat(/^[\w-]{43}$/.test(code))
    await locked(()=>grant({code,code_verifier,redirect_uri,grant_type:'authorization_code'}))
    res.end('Studwork Library connected. Return to Codex or Claude Code.')
  })
  const redirect_uri=pending.base+'/callback'
  const params=new URLSearchParams({client_id,redirect_uri,response_type:'code',scope,state,code_challenge,code_challenge_method:'S256'})
  return {openInBrowser:site+'/desktop/#'+params,expiresInSeconds:300}
}
