import {readFileSync} from 'node:fs'

export const version=JSON.parse(readFileSync(new URL('./plugin.json',import.meta.url),'utf8')).version
const repository='levox00/studagent-library'
const release='https://github.com/'+repository+'/releases/latest'
const selector='studagent-library@studagent'
const steps={
  codex:['codex plugin marketplace upgrade studagent','codex plugin add '+selector],
  claude:['claude plugin marketplace update studagent','claude plugin update '+selector]
}

// Only version numbers cross the network boundary. Never run release text or URLs.
export async function checkUpdate(host){
  if(!Object.hasOwn(steps,host))throw Error('Choose codex or claude.')
  const response=await fetch('https://api.github.com/repos/'+repository+'/releases/latest',{
    headers:{accept:'application/vnd.github+json','user-agent':'StudAgent-Library/'+version},
    redirect:'error',signal:AbortSignal.timeout(12000)
  })
  if(!response.ok)throw Error('Cannot check GitHub release (HTTP '+response.status+'). Retry later.')
  const {tag_name:tag,draft,prerelease}=await response.json()
  if(draft||prerelease||typeof tag!=='string'||!/^v(?:0|[1-9]\d{0,8})(?:\.(?:0|[1-9]\d{0,8})){2}$/.test(tag)){
    throw Error('Unexpected release version.')
  }
  const latest=tag.slice(1)
  const running=version.split('.').map(Number)
  const delta=latest.split('.').map((part,i)=>Number(part)-running[i]).find(n=>n!==0)||0
  return {
    plugin:selector,host,running:version,latest,repository,release,
    status:delta>0?'available':delta===0?'current':'ahead',
    inspect:[host+' plugin marketplace list --json',host+' plugin list --json'],
    updateGit:delta>0?steps[host]:[],
    verify:host+' plugin list --json',
    zip:release+'/download/studagent-library.zip'
  }
}
