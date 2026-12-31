import {categories, index, format} from './dates.js'

async function compressPhoto(file){
  if (!file.type.startsWith('image/')) throw Error()
  const objectURL=URL.createObjectURL(file)
  try{
    const img=new Image()
    img.src=objectURL
    await img.decode()
    const factor=Math.min(1,1600/Math.max(img.naturalHeight,img.naturalWidth))
    const canvas=document.createElement('canvas')
    canvas.width=Math.max(1,Math.round(img.naturalWidth*factor))
    canvas.height=Math.max(1,Math.round(img.naturalHeight*factor))
    const ctx=canvas.getContext('2d')
    ctx.fillStyle='#fff'
    ctx.fillRect(0,0,canvas.width,canvas.height)
    ctx.drawImage(img,0,0,canvas.width,canvas.height)
    return canvas.toDataURL('image/jpeg',.83)
  }finally{URL.revokeObjectURL(objectURL)}
}

export function editor(api,date,existing,chapter=false){
  const {escape:e,icon,data}=api
  const slot=dt=>data.entries.find(x=>x.date===dt&&x.friday&&x.id!==existing?.id)
  let photo=existing?.photo||''
  const modal=api.dialog({
    title:chapter?`Friday ${1+index(date)/7} · ${format(date,{month:'long',day:'numeric'})}`:existing?'Edit entry':'New entry',
    body:`<div class="form-stack">
      <div class="two-fields">
        <div class="field"><label for="entry-date">Date</label><input id="entry-date" type="date" required value="${date}" min="2027-01-01" max="2027-12-31" name="date" ${chapter?'readonly':''}></div>
        <div class="field"><label for="entry-cat">Gallery</label><select id="entry-cat" name="category">${categories.map(c=>`<option ${c===(existing?.category||'Reflection')?'selected':''}>${c}</option>`).join('')}</select></div>
      </div>
      <div class="field"><label for="entry-title">Title</label><input autofocus maxlength="500" id="entry-title" name="title" value="${e(existing?.title||'')}" placeholder="${chapter?'Give your week a title':'A moment to remember'}"></div>
      <div class="field"><label for="entry-text">Notes</label><textarea id="entry-text" name="text" maxlength="100000" rows="5" placeholder="${chapter?'What stayed with you this week?':'What happened, or what’s on your mind?'}">${e(existing?.text||'')}</textarea></div>
      <div class="photo">
        <img alt="Attached photo" hidden>
        <input id="entry-photo" type="file" accept="image/jpeg,image/png,image/webp,image/avif" hidden>
        <button type="button" data-photo class="btn"></button>
        <button type="button" data-clear class="text-button">Remove photo</button>
      </div>
      <label class="inline-check" data-chapter><input name="friday" type="checkbox"> <span></span></label>
      <p role="alert" hidden class="error"></p>
      ${existing?'<div class="row" data-confirm hidden><span class="note">Delete this entry?</span><button class="btn danger" type="button" data-delete>Delete forever</button><button class="btn" type="button" data-keep>Keep</button></div>':''}
      </div>`,
    submit:chapter?'Save chapter':existing?'Save changes':'Save entry',
    onSubmit(form){
      const date=form.get('date')
      let title=form.get('title').trim()
      const text=form.get('text').trim()
      if (!title&&!text&&!photo){error('Add a title, a note or a photo first.');return false}
      const friday=form.has('friday')
      if(friday&&(slot(date)||index(date)%7!==0)){error('Choose a Friday without an existing chapter.');return false}
      const entry={id:existing?.id||crypto.randomUUID(), date, text, photo, friday,
        title:title||text.split('\n')[0].slice(0,80)||format(date),category:form.get('category')}
      if(existing) Object.assign(existing,entry)
      else data.entries.push(entry)
      api.selected=date
      api.save()
      if(document.body.classList.contains('personal')||document.body.dataset.route==='overview')api.render()
      api.toast(friday?'Friday chapter saved':'Entry saved')
    }
  })
  const $=s=>modal.querySelector(s)
  const time=$('[name=date]'),check=$('[name=friday]')
  function sync(){
    const available=time.value.startsWith('2027-')&&index(time.value)%7===0&&!slot(time.value)
    $('[data-chapter]').hidden=!available
    check.checked=available&&(chapter||(!existing&&time.value===date)||existing?.friday===true)
    $('[data-chapter] span').textContent=available?'Include as Friday chapter '+(1+index(time.value)/7):''
  }
  sync()
  time.oninput=sync
  function error(msg=''){
    $('.error').textContent=msg
    $('.error').hidden=!msg
  }
  function paint(){
    const image=$('.photo img')
    image.hidden=$('[data-clear]').hidden=!photo
    if(photo)image.src=photo
    else image.removeAttribute('src')
    $('[data-photo]').innerHTML=icon('image-plus')+(photo?'Change photo':'Add photo')
  }
  paint()
  const file=$('#entry-photo')
  $('[data-clear]').onclick=()=>{photo='';paint();error()}
  $('[data-photo]').onclick=()=>file.click()
  file.onchange=async()=>{
    if(!file.files.length)return
    const buttons=modal.querySelectorAll('[data-photo],[data-clear],[type=submit]')
    buttons.forEach(btn=>btn.disabled=true)
    try{
      photo=await compressPhoto(file.files[0])
      if(file.isConnected){paint();error()}
    }catch{if(file.isConnected)error('Couldn’t open that photo. Try a JPEG or PNG.')}
    finally{buttons.forEach(btn=>btn.disabled=false);file.value=''}
  }
  if(existing){
    const actions=$('.modal-actions')
    actions.insertAdjacentHTML('afterbegin',`<button type="button" class="text-button danger" data-remove>${icon('trash-2',16)} Delete</button>`)
    $('[data-remove]').onclick=()=>{$('[data-confirm]').hidden=false;$('[data-keep]').focus()}
    $('[data-keep]').onclick=()=>{$('[data-confirm]').hidden=true;$('[data-remove]').focus()}
    $('[data-delete]').onclick=()=>{
      data.entries=data.entries.filter(x=>x.id!==existing.id)
      api.closeDialog()
      api.save()
      api.render()
      api.toast('Entry deleted')
    }
  }
}
