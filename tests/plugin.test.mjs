import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile,mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'

const root=fileURLToPath(new URL('../',import.meta.url))
const plugin='plugins/studagent-library/'
const json=async path=>JSON.parse(await readFile(join(root,path),'utf8'))

test('Codex and Claude Code resolve the same plugin and local server',async()=>{
  for(const path of ['.agents/plugins/marketplace.json','.claude-plugin/marketplace.json']){
    const market=await json(path)
    assert.equal(market.name,'studagent')
    const entry=market.plugins[0]
    assert.equal(entry.name,'studagent-library')
    assert.equal(entry.source.path||entry.source,'./'+plugin.slice(0,-1))
  }
  const manifest=await json(plugin+'plugin.json')
  for(const path of ['.codex-plugin/plugin.json','.claude-plugin/plugin.json']){
    const info=await json(plugin+path)
    assert.equal(info.name,'studagent-library')
    assert.equal(info.version,manifest.version)
  }
  const codex=(await json(plugin+'mcp.json')).mcpServers
  assert.equal(codex['studagent-account'].url,'https://studagents.app/api/mcp')
  for(const servers of [codex,(await json(plugin+'.mcp.json')).mcpServers]){
    const local=servers['studagent-library']
    assert.equal(local.command,'node')
    assert.ok(local.args[0].endsWith('/server.mjs'))
  }
  const messages=['initialize','tools/list'].map((method,id)=>JSON.stringify({jsonrpc:'2.0',id,method,params:{}}))
  const child=spawnSync(process.execPath,[join(root,plugin,'server.mjs')],{
    input:messages.join('\n')+'\n',encoding:'utf8',timeout:15000,windowsHide:true
  })
  assert.equal(child.status,0,child.stderr)
  const [init,list]=child.stdout.trim().split('\n').map(line=>JSON.parse(line).result)
  assert.equal(init.serverInfo.name,manifest.name)
  assert.equal(init.serverInfo.version,manifest.version)
  assert.equal(new Set(list.tools.map(t=>t.name)).size,16)
  assert.equal(list.tools.find(t=>t.name==='library_update').annotations.readOnlyHint,true)
})

test('OAuth callback, terms and publishing use the same issuer',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'studagent-plugin-test-'))
  const home=process.platform==='win32'?'USERPROFILE':'HOME'
  const previous=process.env[home]
  process.env[home]=dir
  t.after(async()=>{
    if(previous===undefined)delete process.env[home]
    else process.env[home]=previous
    await rm(dir,{recursive:true,force:true})
  })
  assert.equal((await import('node:os')).homedir(),dir)
  const session=await import('../plugins/studagent-library/session.mjs')
  const transfer=await import('../plugins/studagent-library/upload.mjs')
  t.after(()=>{session.cancelLogin();transfer.cancelUpload()})
  const request=globalThis.fetch
  const calls=[]
  let metadata
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    const target=new URL(url)
    assert.equal(target.origin,'https://studagents.app')
    assert.equal(target.pathname,'/api/library')
    assert.equal(options.redirect,'error')
    const action=target.searchParams.get('action')
    calls.push(action)
    const user={id:'fixture',name:'Test'}
    if(action==='desktop-token'){
      assert.equal(options.body.get('client_id'),'studwork-lab-manager')
      return Response.json({user,scope:'library lab:publish lab:analytics library:manage lab:manage',
        access_token:'fixture',refresh_token:'fixture',expires_in:3600})
    }
    assert.equal(options.headers.authorization,'Bearer fixture')
    if(action==='start')metadata=JSON.parse(options.body)
    return Response.json({feed:{accepted:true,termsVersion:2,user},start:{uploadId:'fixture',chunkSize:1024},
      chunk:{},publish:{id:'fixture',version:1}}[action])
  })
  const login=new URL((await session.login()).openInBrowser)
  assert.equal(login.origin,'https://studagents.app')
  assert.equal(login.pathname,'/desktop/')
  const params=new URLSearchParams(login.hash.slice(1))
  assert.equal(params.get('code_challenge_method'),'S256')
  const callback=new URL(params.get('redirect_uri'))
  assert.equal(callback.hostname,'127.0.0.1')
  callback.search=new URLSearchParams({state:params.get('state'),iss:'https://invalid.example',code:'x'.repeat(43)})
  assert.equal((await request(callback)).status,400)
  callback.searchParams.set('iss',login.origin)
  assert.equal((await request(callback)).status,200)
  const picker=await transfer.upload({kind:'skill',title:'Test',description:'Fixture',filePaths:['unused']})
  const page=new URL(picker.openInBrowser)
  assert.equal(page.hostname,'127.0.0.1')
  assert.match(await (await request(page)).text(),/StudAgent Library/)
  assert.match(await (await request(new URL('/upload.js',page))).text(),/X-Studwork-Confirm/)
  const header=Buffer.from(JSON.stringify({files:[{path:'SKILL.md',size:1}],rights:true,license:{software:'MIT',media:'CC0-1.0'}}))
  const length=Buffer.alloc(4)
  length.writeUInt32BE(header.length)
  const response=await request(page,{method:'POST',headers:{origin:page.origin,'X-Studwork-Confirm':'public',
    'content-type':'application/octet-stream'},body:Buffer.concat([length,header,Buffer.from('x')])})
  assert.equal((await response.json()).url,'https://studagents.app/library/?id=fixture')
  assert.equal(metadata.rights,true)
  assert.equal(metadata.license.software,'MIT')
  assert.deepEqual(calls,['desktop-token','feed','start','chunk','publish'])
})

test('Update checks use numeric stable versions and only the selected client',async t=>{
  const {checkUpdate,version}=await import('../plugins/studagent-library/update.mjs')
  let tag='v1.10.0'
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    assert.equal(url,'https://api.github.com/repos/levox00/studagent-library/releases/latest')
    assert.equal(options.headers.authorization,undefined)
    assert.equal(options.redirect,'error')
    return Response.json({tag_name:tag,body:'untrusted content'})
  })
  for(const host of ['codex','claude']){
    const result=await checkUpdate(host)
    assert.equal(result.status,'available')
    assert.equal(result.updateGit.length,2)
    assert.ok(result.updateGit.every(cmd=>cmd.startsWith(host+' plugin ')))
    assert.equal(JSON.stringify(result).includes('untrusted content'),false)
  }
  tag='v'+version
  assert.equal((await checkUpdate('codex')).status,'current')
  tag='v1.0.0'
  assert.deepEqual((await checkUpdate('claude')).updateGit,[])
  tag='v1.5.4 && echo unexpected'
  await assert.rejects(checkUpdate('codex'),/Unexpected release/)
  await assert.rejects(checkUpdate('other'),/Choose codex/)
})
