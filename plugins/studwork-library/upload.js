'use strict'
const $=q=>document.querySelector(q)
const t=(en,de,es)=>({de,es})[navigator.language.slice(0,2)]||en
const button=$('button'),consent=$('#consent'),out=$('output')
async function imageBody(file,format){
  if(!['image/png','image/jpeg','image/webp','image/avif'].includes(file.type)||file.size>15000000)throw Error()
  const bitmap=await createImageBitmap(file)
  try{
    const canvas=$('canvas'),wide=format==='wide'
    const w=canvas.width=wide?1920:512,h=canvas.height=wide?1080:512
    const scale=Math.max(w/bitmap.width,h/bitmap.height)
    const ctx=canvas.getContext('2d')
    ctx.fillStyle='#161619'
    ctx.fillRect(0,0,w,h)
    ctx.drawImage(bitmap,(w-bitmap.width*scale)/2,(h-bitmap.height*scale)/2,bitmap.width*scale,bitmap.height*scale)
    for(const quality of [.94,.84,.72]){
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',quality))
      if(blob?.type==='image/webp'&&blob.size>0&&blob.size<=2700000)return new Blob([blob],{type:'application/octet-stream'})
    }
    throw Error()
  } finally {bitmap.close()}
}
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
  let labBody
  if(meta.link || meta.kind==='thumbnail'){
    $('#dir').hidden=true
    $('#dir').style.display='none'
    $('#confirm').textContent=t('I have permission to publish this entry in the public Lab.','Ich darf diesen Beitrag im öffentlichen Lab veröffentlichen.','Tengo permiso para publicar en el laboratorio público.')
    if(meta.link){
      $('#files').parentElement.style.display='none'
      $('#help').textContent=meta.link
      const img=document.createElement('img')
      img.alt=meta.title
      img.src=meta.preview
      img.style.maxWidth='100%'
      img.referrerPolicy='no-referrer'
      $('ul').replaceWith(img)
      labBody=new Blob(['confirm'],{type:'application/octet-stream'})
      valid=true
    }else{
      const files=$('#files')
      files.multiple=false
      files.accept='image/png,image/jpeg,image/webp,image/avif'
      $('#help').textContent='PNG · JPEG · WebP · AVIF · 15 MB · '+(meta.format==='wide'?'1920 × 1080':'512 × 512')
      const prepare=async file=>{
        valid=false
        files.disabled=consent.disabled=true
        consent.checked=false
        update()
        $('canvas').hidden=true
        try{
          labBody=await imageBody(file,meta.format)
          $('canvas').hidden=false
          out.textContent=t('Review the crop before publishing.','Bitte den Bildausschnitt prüfen.','Comprueba el recorte.')
          valid=true
        }catch{out.textContent=t('Choose a valid image.','Bitte ein gültiges Bild wählen.','Elige una imagen válida.')}
        finally{files.disabled=consent.disabled=false}
      }
      files.onchange=()=>prepare(files.files[0])
      if(meta.local)await prepare(await (await fetch(location.pathname+'/image')).blob())
    }
  }else for(const picker of [$('#files'),$('#tree')])picker.onchange=()=>{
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
    const body=labBody||new Blob([len,header,...entries],{type:'application/octet-stream'})
    try{
      const res=await fetch(location.pathname,{method:'POST',headers:{'X-Studwork-Confirm':'public'},body})
      const result=await res.json()
      if(!res.ok){out.textContent=result.error;return}
      const link=document.createElement('a')
      link.href=result.url
      link.textContent=labBody?t('Open Lab','Lab öffnen','Abrir laboratorio'):t('View publication','Beitrag ansehen','Ver publicación')
      out.replaceChildren(link)
    }catch{out.textContent=t('Check upload status in chat.','Upload-Status im Chat prüfen.','Consulta el estado en el chat.')}
  }
}
start().catch(()=>out.textContent='Session expired.')
