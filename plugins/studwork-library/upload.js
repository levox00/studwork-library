'use strict'
const $=q=>document.querySelector(q)
const t=(en,de,es)=>({de,es})[navigator.language.slice(0,2)]||en
const button=$('button'),consent=$('#consent'),out=$('output')
async function start(){
  const meta=await (await fetch(location.pathname+'/meta')).json()
  const vault=meta.kind==='vault'
  $('h1').textContent=meta.title
  $('#account').textContent=meta.account+' · '+meta.kind
  $('#desc').textContent=meta.description
  $('#choose').textContent=t('Choose files','Dateien wählen','Elegir archivos')
  $('#folder').textContent=t('Choose folder','Ordner wählen','Elegir carpeta')
  $('#dir').style.display=vault?'none':'inline-block'
  $('#files').multiple=!vault
  $('#help').textContent=(vault?'ZIP / 7z / RAR':({skill:'SKILL.md',role:'ROLE.md',asset:'Assets'})[meta.kind])+' · '+meta.max/1048576+' MiB'
  $('#confirm').textContent=t('I can share these files publicly. They contain no credentials or private content.','Ich darf diese Dateien öffentlich teilen. Sie enthalten keine Zugangsdaten oder privaten Inhalte.','Puedo compartir estos archivos públicamente. No contienen credenciales ni datos privados.')
  button.textContent=t('Publish','Veröffentlichen','Publicar')
  let entries=[],valid=false
  const update=()=>button.disabled=!valid||!consent.checked
  consent.onchange=update
  for(const picker of [$('#files'),$('#tree')])picker.onchange=()=>{
    entries=Array.from(picker.files)
    $('ul').replaceChildren()
    const bytes=entries.reduce((n,f)=>n+f.size,0)
    valid=entries.length>0&&entries.length<=128&&bytes<=meta.max
    for(const f of entries.slice(0,128)){
      const li=document.createElement('li')
      li.textContent=(f.webkitRelativePath||f.name)+' · '+f.size+' B'
      $('ul').append(li)
    }
    out.textContent=valid?'':t('Check file count and size.','Anzahl und Größe prüfen.','Comprueba el tamaño y la cantidad.')
    consent.checked=false
    update()
  }
  button.onclick=async()=>{
    if(!valid||!consent.checked)return
    for(const node of document.querySelectorAll('button,input'))node.disabled=true
    out.textContent='…'
    const files=entries.map(f=>({path:f.webkitRelativePath?.split('/').slice(1).join('/')||f.name,size:f.size}))
    const header=new TextEncoder().encode(JSON.stringify(files))
    const len=new DataView(new ArrayBuffer(4))
    len.setUint32(0,header.length)
    const body=new Blob([len,header,...entries],{type:'application/octet-stream'})
    try{
      const res=await fetch(location.pathname,{method:'POST',headers:{'X-Studwork-Confirm':'public'},body})
      const result=await res.json()
      if(!res.ok){out.textContent=result.error;return}
      const link=document.createElement('a')
      link.href=result.url
      link.textContent=t('View publication','Beitrag ansehen','Ver publicación')
      out.replaceChildren(link)
    }catch{out.textContent=t('Check upload status in chat.','Upload-Status im Chat prüfen.','Consulta el estado en el chat.')}
  }
}
start().catch(()=>out.textContent='Session expired.')
