const $=s=>document.querySelector(s),page=$('#page'),detail=$('#detail')
const dialogActions=$('#dialog-actions')
function popup(html){dirty=false;closeGuide();dialogActions.replaceChildren();detail.innerHTML=html;document.querySelector("dialog").scrollTop=0;$('dialog').showModal()}
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
let active,roster
const pcColor=value=>/^#[0-9a-f]{6}$/i.test(value??'')?value:''
function portrait(i){
let src=roster[i][6]||roster[i][4]
if(src&&/^(data:image|https?:)/i.test(src))return '<img class=portrait alt="PC 초상" src="'+esc(src)+'">'
let color=['#26465a','#9a6151','#584879','#397579'][(i+2*active)%4]
return `<svg class="portrait" viewBox="0 0 90 105" aria-hidden="true"><rect width="90" height="105" fill="${color}" opacity=".16"/><circle cx="45" cy="46" r="32" fill="#fff9da"/><path fill="${color}" d="M6 105Q10 80 36 76V65Q19 57 23 33Q28 9 53 17Q70 19 69 41L75 52L68 54Q68 71 53 68V76Q79 80 86 105Z"/><path fill="#fff" d="M13 12l2 7 7 2-7 2-2 7-2-7-7-2 7-2Z"/></svg>`
}
function editPC(i=roster.length){
  if(!editing)return
  const [name,playerName,role,bio,head,full,token]=roster[i]||[]
  const {nickname,gender,height,mainColor}=state.pcDetails?.[i]||{}
  const customColor=pcColor(mainColor)
  const defaultColor=pcColor(getComputedStyle(document.body).getPropertyValue('--main').trim())||'#2868b3'
  popup(`<h2>PC 시트 ${roster[i]?'수정':'추가'}</h2><small>이 탁의 모든 방문자에게 공개돼요.</small>
<form class="pc-sheet-form" onsubmit="savePC(event,${i})">
  <label>이름<input name="character" maxlength="40" required value="${esc(name||'')}"></label>
  <div class="pc-sheet-fields">
    <label>캐릭터 닉네임<input name="nickname" maxlength="40" value="${esc(nickname||'')}"></label>
    <label>플레이어<input name="player" maxlength="40" value="${esc(playerName||'')}"></label>
    <label>성별<input name="gender" maxlength="40" value="${esc(gender||'')}"></label>
    <label>키<input name="height" maxlength="40" placeholder="cm" value="${esc(height||'')}"></label>
    <label>직업·소속<input name="role" maxlength="40" value="${esc(role||'')}"></label>
  </div>
  <div class="pc-sheet-color">
    <label>메인 컬러 <input name="mainColor" type="color" value="${customColor||defaultColor}" ${customColor?'':'disabled'}></label>
    <label><input name="defaultColor" type="checkbox" ${customColor?'':'checked'} onchange="this.form.elements.mainColor.disabled=this.checked"> 기본 색상 사용</label>
  </div>
  <label>추가 정보<textarea name="bio" rows="5" maxlength="2000">${esc(bio||'')}</textarea></label>
  ${imgField('두상',head)}${imgField('전신',full)}${imgField('토큰',token)}
  <button class="submit">저장</button>
</form>`)
}
async function picture(file,old){
if(!file?.size)return old||''
if(!/^image\/(gif|jpeg|png|webp|avif)$/i.test(file.type))throw Error('PNG, JPEG, WebP, AVIF, GIF 이미지를 선택해 줘.')
return new Promise((ok,no)=>{let r=new FileReader;r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(file)})
}
async function savePC(e,i){
  e.preventDefault()
  const form=e.target
  const fields=new FormData(form)
  const read=name=>fields.get(name).trim()
  const pc=[read('character'),read('player'),read('role'),read('bio')]
  if(!pc[0])return
  const images=form.querySelectorAll('.media')
  for(let n=0;n<images.length;n++)pc.push(await getImage(images[n],roster[i]?.[4+n]))
  if(!form.isConnected)return
  const pcs=roster.slice(),pcDetails=(state.pcDetails||[]).slice()
  pcs[i]=pc
  pcDetails[i]={nickname:read('nickname'),gender:read('gender'),height:read('height'),mainColor:pcColor(fields.get('mainColor'))}
  if(await commit({...state,pcs,pcDetails}))showPC(i)
}
function showPC(i){
  const [name,playerName,role,bio,head,full,token]=roster[i]
  const {nickname,gender,height,mainColor}=state.pcDetails?.[i]||{}
  const customColor=pcColor(mainColor)
  const heightText=(height||'').trim().replace(/^(\d+(?:[.,]\d+)?)\s*(?:cm)?$/i,'$1 cm')
  const info=[nickname,gender,heightText,role].map(value=>value?.trim()).filter(Boolean)
  const art=(src,label)=>src?`<img src="${esc(src)}" referrerpolicy="no-referrer" alt="${label}">`:`<span>${label}</span>`
  popup(`<div class="pc-sheet"${customColor?` style="--main:${customColor}"`:''}>
  <div class="pc-sheet-profile">
    <div class="pc-sheet-summary">
      <div class="pc-sheet-panel pc-sheet-head">${art(head,'두상')}</div>
      <div class="pc-sheet-panel pc-sheet-name"><h2>${esc(name)}</h2></div>
      <div class="pc-sheet-panel pc-sheet-information">
        ${info.length?`<div class="pc-sheet-details">${info.map((value,index)=>`<span>${index?'<span class="pc-sheet-divider" aria-hidden="true">|</span>':''}${esc(value)}</span>`).join('')}</div>`:''}
        ${playerName?`<p class="pc-sheet-player">플레이어: ${esc(playerName)}</p>`:''}
      </div>
    </div>
    <div class="pc-sheet-panel pc-sheet-bio"><h3>추가 정보</h3><p class="paper">${esc(bio||'')}</p></div>
  </div>
  <div class="pc-sheet-panel pc-sheet-full">
    ${art(full,'전신')}
    <div class="pc-sheet-panel pc-sheet-token">${art(token,'토큰')}</div>
  </div>
</div>${editing?`<button class="submit pc-sheet-edit" onclick="editPC(${i})">프로필 수정</button>`:''}`)
}
let data,state,editing=false,adminSession,editorSession,saving=false
let admin=false
const storyAddresses=new Map(),readAddresses=new Map()
const today=()=>new Date(Date.now()+32400000).toISOString().slice(0,10)

function setArchive(tables){
  data=tables
  storyAddresses.clear()
  readAddresses.clear()
  data.forEach((table,k)=>table.logs.forEach((item,j)=>{
    if(item.shareSlug)storyAddresses.set(item.shareSlug,{k,j})
    reviewsFor(item).forEach((review,i)=>{
      if(review?.shareSlug&&!review.deleted)readAddresses.set(review.shareSlug,{k,j,type:reviewType(i)})
    })
    const rounds=[item.round,...(item.more??[])]
    rounds.forEach((round,i)=>{
      if(round?.shareSlug&&hasLog(round))readAddresses.set(round.shareSlug,{k,j,type:i?'log'+i:'log'})
    })
  }))
}

async function refreshArchive() {
  const { tables } = await trpgApi('/archive')
  setArchive(tables)
  render()
}

async function start() {
  try {
    const [{tables},{admin:rememberedAdmin,editor:rememberedEditor}]=await Promise.all([
      trpgApi('/archive'),trpgApi('/auth/session'),
    ])
    setArchive(tables)
    adminSession=rememberedAdmin
    editorSession=rememberedEditor
    if(editorSession){
      try{
        const saved=JSON.parse(localStorage.getItem('trpg-editor-name'))
        if(saved?.table===editorSession.table&&typeof saved.name==='string')player=saved.name
      }catch{}
    }
    render()
  } catch (error) {
    const message = document.createElement('p')
    message.textContent = error.message
    const retry = document.createElement('button')
    retry.textContent = '다시 불러오기'
    retry.onclick = start
    page.replaceChildren(message, retry)
  }
}

function validSession(session) {
  return session && session.expires * 1000 > Date.now()
}

function editorFor(id) {
  return id > 0 && validSession(editorSession) && editorSession.table === id
}

function editToken(id) {
  return validSession(adminSession) ? adminSession.token
    : editorFor(id) ? editorSession.token : undefined
}

async function persist(path, options) {
  if (saving) return false
  saving = true
  try {
    await trpgApi(path, options)
  } finally {
    saving = false
  }
  try {
    await refreshArchive()
  } catch {
    alert('저장했어요. 목록을 새로고침해 주세요.')
    return false
  }
  return true
}

function commit(table, id = active) {
  return persist('/tables/' + id, {
    method: 'PUT', token: editToken(id), body: { revision: table.revision ?? null, table },
  })
}
function scenery(n,img,word=true){
let k=n%6, [sky,land,sun,letter,title]=[
['#527b94','#102937','#fff0bf','#ffde67','Signal'],
['#b25039','#371c25','#ffb269','#ffe0ae','Midnight'],
['#c4abbd','#402339','#ffdfbd','#fff9d1','BLOOM'],
['#859ca3','#192c36','#f6d6a3','#f1cda7','Far Away'],
['#525379','#201f3a','#feb1aa','#ffc4bd','RAIN'],['#928159','#102d2b','#ead89e','#eed585','Echo']][k]
if(img)return '<img class=wall referrerpolicy=no-referrer alt="" src="'+esc(img)+'">'
let s='',rnd=i=>Math.abs(Math.sin(i*227.15+n)*1000)%1
for(let i=1;i<95;i++){
let x=rnd(i)*800,y=rnd(i+101)*440
s+=`<circle cx="${x}" cy="${y}" r="${rnd(i+5)*2}" fill="white" opacity=".6"/>`
if(k===2)s+=`<circle cx="${x}" cy="${y*.6-100+Math.sin(x/94)*60}" r="${rnd(i)*30}" fill="${i%2?'#7c2441':'#c3485c'}" opacity=".72"/>`
if(k===4)s+=`<path stroke="#fff7" d="M${x} ${y}l-8 35"/>`
if(k===1||k===4)s+=`<rect x="${x}" y="${240+y/3}" width="58" height="220" fill="${land}"/><path stroke="${sun}" stroke-width="4" stroke-dasharray="5 10" d="M${x+5} ${260+y/3}h37"/>`
if(!k||k===3)s+=`<path stroke="${sun}" opacity=".5" d="M${x} ${315+y/3}h${i%40}"/>`
}
let uid='p'+n+(word?'w':'b')
return `<svg class=wall viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="${uid}" x2="0" y2="1"><stop stop-color="${land}"/><stop offset=".68" stop-color="${sky}"/><stop offset="1" stop-color="${land}"/></linearGradient><filter id="g${uid}"><feTurbulence baseFrequency=".56"/></filter></defs><rect width="800" height="450" fill="url(#${uid})"/><circle cx="592" cy="149" r="94" fill="${sun}"/>${s}<path fill="${land}" d="M0 320L130 287 165 317 324 299 495 363 690 248 800 236V450H0Z"/>${!k?'<path fill="#142838" d="M567 318L580 142H610L625 318ZM567 134L595 110 624 134Z"/><path stroke="#fff9d2" stroke-width="11" d="M581 154h28"/>':''}${word?`<text x="385" y="244" font-size="${k===1||k===3?137:166}" text-anchor="middle" fill="${letter}" font-family="Georgia,serif" font-style="${k%2?'italic':'normal'}" letter-spacing="-9">${title}</text>`:''}<rect width="800" height="450" filter="url(#g${uid})" opacity=".22"/></svg>`
}
function cover(id,full=false){
let t=data[id]
return `<div class=banner>${scenery(id-1,t.pic,false)}<small>${t.rule?`<i class=member-dot style="--rule-tone:${ruleTone(t.rule)}"></i>`:""}${esc(t.rule)}</small><div><strong>${esc(t.name)} ${full?'':'↗'}</strong>${full?'<p>'+esc(t.desc)+'</p>':''}</div></div>`
}
function links(k,j,type){
let l=record(k,j,type),label=type.startsWith('review')?'후기':(l.locked?'🔒 로그':'로그')
return `<button onclick="view(${k},${j},'${type}')">${label} ↗</button><button title="${label} 링크 복사" onclick="copyLink(${k},${j},'${type}')">⧉ 링크 복사</button>`
}
const reviewType=i=>i?'review'+i:'review'
const reviewWriter=item=>item.writer||'작성자 미표기'
function reviewsFor(story){
  return story.reviews??(story.review?[{body:story.review,writer:story.writer,spoiler:story.spoiler,shareSlug:story.reviewShareSlug}]:[])
}
function reviewRows(k,j,{showStory=false,editable=false,showContext=false}={}){
  const story=data[k].logs[j]
  return reviewsFor(story).map((item,i)=>!item||item.deleted?'':`<div class="row4 review-row">
    <div class="review-byline">${showStory?`<b><a href="${storyURL(k,j)}">${esc(story.title)}</a></b>`:''}
    ${showContext?`<small>${[story.date,data[k].name].filter(Boolean).map(esc).join(' · ')}</small>`:''}
    <span>${esc(reviewWriter(item))}</span></div>
    <div class="actions">${links(k,j,reviewType(i))}${editable?`<button onclick="editReview(${k},${j},${i})">후기 수정</button>`:''}</div>
  </div>`).join('')
}
let guest=-1,player='',pos=0,filter4=''
const tableAddress=id=>data[id]?.shareSlug
const tableURL=id=>'#table/'+tableAddress(id)
const storyURL=(k,j,fromTable=Boolean(active))=>'#story/'+data[k].logs[j].shareSlug+(fromTable?'/table':'')

function tableFromAddress(address){
  if(!/^t-[0-9a-f]{32}$/.test(address))return -1
  return data?.findIndex(table=>table.shareSlug===address)??-1
}

function storyFromHash(hash){
  const match=hash.match(/^#story\/([0-9a-f]{32})(?:\/table)?$/)
  return match?storyAddresses.get(match[1]):undefined
}
function artNo(k,j){return k===0&&j===1?5:([1,0,2][k]??k)+(k===2?2:3)*j}
function entries(id=0,reviews=false){
return lineup().filter(({k})=>!id||k===id).map(({k,j,l})=>{
let t=data[k],info=[l.rule||t.rule,k?t.name:'단발'].filter(Boolean).map(esc).join(' · '),title=esc(l.title),url=storyURL(k,j)
if(reviews)return reviewRows(k,j,{showStory:true,editable:editing})
if(id)return `<button style="${theme(l)}" class=banner onclick="location.hash='${url}'">${scenery(artNo(k,j),l.pic)}<small>${info}　${esc(l.date)}</small><strong>${title} ↗</strong></button>`
return `<button style="--rule-tone:${ruleTone(l.rule??t.rule)};${theme(l)}" class=stamp data-table="${k}" onclick="location.hash='${url}'"><span class=print>${scenery(artNo(k,j),l.pic,false)}</span><strong>${title}</strong><span>${info}<b>${esc(l.date.slice(5).replace('-','.'))}</b></span></button>`
}).join('')||'<p>등록된 기록이 없어요.</p>'
}
function slide(n){let r=$('#rail');r.scrollBy({left:n*(r.querySelector('.stamp')?.offsetWidth+18||250),behavior:'smooth'})}
function railSetup(){
let r=$('#rail'),start=null,moved=false,sel=$('#filter4')
sel.value=filter4
function apply(){filter4=sel.value;let total=0;for(let el of r.children){let yes=!filter4||el.dataset.table===filter4;el.style.display=yes?'flex':'none';if(yes)total++}$('#count4').textContent=total+'편';r.scrollLeft=0}
sel.onchange=apply;apply();r.scrollLeft=pos
r.onscroll=()=>pos=r.scrollLeft
r.onpointerdown=e=>{moved=false;if(e.pointerType==='mouse'&&e.button===0)start=[e.clientX,r.scrollLeft]}
r.onpointermove=e=>{if(!start||!e.buttons)return;let x=start[0]-e.clientX;if(Math.abs(x)>5){moved=true;r.setPointerCapture(e.pointerId);r.classList.add('drag');r.scrollLeft=start[1]+x}}
r.onpointerup=r.onpointercancel=()=>{start=null;r.classList.remove('drag')}
r.addEventListener('click',e=>{if(moved&&e.detail){e.stopPropagation();moved=false}},true)
}
function gate(){
let options=[...new Set([...state.pcs.map(p=>p[1]),...(state.members||'').split(',').map(s=>s.trim())].filter(Boolean))]
const form = state.shared ? `<form onsubmit="event.preventDefault();tableLogin(this)">
<select name="player" aria-label="참여자"><option value="">참여자 이름 선택</option>${options.map(v=>'<option>'+esc(v)+'</option>').join('')}</select>
<input type="password" name="password" aria-label="고정탁 편집 비밀번호" placeholder="고정탁 편집 비밀번호" autocomplete="current-password" required maxlength="128">
<button class="submit">참여자로 입장</button><p role="alert"></p></form>` : ''
page.innerHTML=`<div class=gate><small>${esc(state.rule)}</small><h1>${esc(state.name)}</h1>${cover(active)}${form}<button onclick="guest=active;render()">외부인으로 둘러보기 →</button></div>`
}
function story(k,j){
let t=data[k],l=t.logs[j],back=location.hash.endsWith('/table')&&k?tableURL(k):'#sessions'
let fields=[['룰',l.rule??t.rule],['플레이 날짜',l.date],['GM',l.gm],['PL',l.pl],['PC',l.pc],['고정탁',k?t.name:''],['작성자',l.author]].filter(a=>a[1])
let episodes=[l.round,...l.more||[]].map((v,i)=>hasLog(v)?`<div class=row4><b>${esc(v.label||i+1+'회차')}</b>${links(k,j,i?'log'+i:'log')}${editButtons(k,j,i)}</div>`:'').join('')
const reviews=reviewRows(k,j,{editable:editing})
document.title=l.title;document.body.style.cssText=theme(l);document.body.classList.add('reading')
page.innerHTML=`<div class=story style="${theme(l)}"><div class=bar><a href="${back}">← ${back==='#sessions'?'전체 세션':'고정탁'}</a>${editing?`<button onclick="editLog(${k},${j})">게시글 수정 ↗</button>`:''}</div><h1>${esc(l.title)}</h1>${l.pic?'<img class=lead src="'+esc(l.pic)+'" alt="">':''}${fields.length?'<dl>'+fields.map(([n,v])=>'<dt>'+n+'</dt><dd>'+esc(v)+'</dd>').join('')+'</dl>':''}${l.intro?'<p class=paper>'+format(l.intro)+'</p>':''}${episodes||editing?`<section><h2>플레이 로그</h2>${editing?`<button onclick="editRound(${k},${j})">＋ 회차 추가</button>`:''}</section>${episodes}`:''}
${reviews||editing?`<section><h2>세션 후기</h2>${editing?`<button onclick="editReview(${k},${j})">＋ 후기 작성</button>`:''}</section>${reviews}`:''}${(l.blocks||[]).map(b=>b.url?`<p><a href="${esc(b.url)}" rel="noopener noreferrer" target=_blank>${esc(b.text||b.url)} ↗</a></p>`:'<p class=paper>'+format(b.text)+'</p>').join('')}</div>`
}
function extraBlock(b){
return `<div class=block4>${b.url!==undefined?`<input type=url required pattern="https?://.+" placeholder="https://" value="${esc(b.url)}"><input placeholder="링크 이름" value="${esc(b.text||'')}">`:`<textarea rows=4 placeholder="추가 글">${esc(b.text||'')}</textarea>`}<button type=button onclick="dirty=true;this.parentNode.remove()">삭제</button></div>`
}
function addPart(kind,obj){dirty=true;$('#parts').insertAdjacentHTML('beforeend',extraBlock(obj||(kind==='url'?{url:''}:{})))}

function record(k,j,type){
const item=data[k].logs[j]
if(type.startsWith('review')){
  const entry=reviewsFor(item)[Number(type.slice(6))]
  return entry?.deleted?null:entry
}
const round=Number(type.slice(3))
return round ? item.more?.[round-1] : item.round
}

let currentChannel=0
function lineup(){
return data.flatMap((t,k)=>t.logs.map((l,j)=>({k,j,l}))).sort((a,b)=>(b.l.date||'').localeCompare(a.l.date||''))
}
function tune(step=0){
let list=lineup()
if(!list.length){$('#screen').innerHTML=scenery(0,'',false);$('#screen').disabled=true;return}
currentChannel=(currentChannel+step+list.length)%list.length
let {k,j,l}=list[currentChannel],poster=document.querySelectorAll('#rail .stamp .wall')[currentChannel]
let copy=poster.cloneNode(true)
if(copy.tagName.toLowerCase()==='svg'){
copy.querySelectorAll('[id]').forEach(x=>{let old=x.id;x.id='crt'+old;copy.querySelectorAll('[fill],[filter]').forEach(y=>{for(let attr of ['fill','filter'])if(y.getAttribute(attr)==='url(#'+old+')')y.setAttribute(attr,'url(#crt'+old+')')})})
}
$('#screen').replaceChildren(copy)
$('#screen').setAttribute('aria-label',l.title+' 열기')

}
function openChannel(){
let item=lineup()[currentChannel]
if(item)location.hash=storyURL(item.k,item.j)
}
function reviewIndex(){
const rows=lineup().map(({k,j})=>reviewRows(k,j,{showStory:true,showContext:true})).join('')
popup('<h2>Stories　·　세션 후기</h2>'+(rows||'<p>등록된 후기가 없어요.</p>'))
}
function render(){
if(!data)return
$('dialog').close()
dialogActions.replaceChildren()
detail.innerHTML=''
admin=Boolean(validSession(adminSession))
if(location.hash.startsWith('#read/')){
document.body.className='';document.body.style.cssText='';active=0;editing=false
const item=readAddresses.get(location.hash.slice(6))
if(!item){page.textContent='기록을 찾지 못했어요.';return}
page.innerHTML='<div class=only></div>';view(item.k,item.j,item.type,true);return
}
const tableRoute=location.hash.startsWith('#table/')
const part=storyFromHash(location.hash)
const id=tableRoute?tableFromAddress(location.hash.slice(7)):part?.k??0
active=id>0&&data[id]?id:0
state=data[active];roster=state.pcs
editing=admin||editorFor(active)
document.body.className=active?'room '+(active%2?'':'dusk'):''
document.body.style.cssText=''
document.title=active?state.name:'용구 로그'
if(tableRoute&&!active){page.innerHTML='<p>고정탁을 찾지 못했어요. <a href="#home">고정탁 목록 ↗</a></p>';return}
if(part)return story(part.k,part.j)
if(location.hash.startsWith('#story/')){page.innerHTML='<p>기록을 찾지 못했어요. <a href="#sessions">전체 세션 ↗</a></p>';return}
if(active&&!admin&&!editing&&guest!==active)return gate()
if(!active){
page.innerHTML=`<div class=top><span class=logo>𝕽</span><button onclick="jump('sessions')">[ 전체 세션 ]</button><button onclick="jump('tables')">[ 고정탁 ]</button><button onclick="stickers()">[ 이모티콘 ]</button>${admin?'<button onclick="manageRules()">[ 룰 관리 ]</button>':''}<button class=submit onclick="editLog(0)">기록 쓰기 ↗</button></div>
<div class=intro3>
<h1 class=wordmark>After <i>the</i> Roll<svg class=mark aria-hidden="true" viewBox="0 0 120 120" fill="none" stroke="#f6c528" stroke-linejoin="round" stroke-linecap="round"><filter id="crayon"><feTurbulence baseFrequency=".2" numOctaves="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="5"/></filter><g filter="url(#crayon)" stroke-width="5"><path d="M21 30L64 10 104 36 98 87 50 109 11 78Z M21 30L56 57 104 36M56 57L50 109"/><path stroke-width="9" d="M60 32l1 1M27 53l1 1M39 82l1 1M90 54l1 1M77 71l1 1M65 87l1 1"/></g></svg></h1>
<div class=subline><em>Archive</em></div>
<div class=remote>
<button class=shortcut onclick="jump('sessions')"><sup>A</sup>Sessions</button><i></i>
<div class=tv>
<button class=glass id=screen onclick="openChannel()" aria-label="세션 열기"></button>
<div class=knobs aria-hidden=true><i></i><i></i><div></div></div></div>
<button class=shortcut onclick="jump('tables')"><sup>B</sup>Tables</button><i></i><button class=shortcut onclick="reviewIndex()"><sup>C</sup>Stories</button>
</div>
</div>
<section id=sessions><h2>Sessions<small>전체 세션 · ${lineup().length}</small></h2><select id=filter4 aria-label="고정탁 필터"><option value="">전체 세션</option>${options(-1)}</select></section><div class=mail><div id=rail tabindex="0" aria-label="전체 세션 가로 목록">${entries()}</div><div class=bar><span id=count4></span><div><button aria-label="이전" onclick="slide(-1)">←</button><button aria-label="다음" onclick="slide(1)">→</button></div></div></div>
<section id=tables><h2>Tables<small>고정탁 · ${data.length-1}</small></h2><button onclick="tableForm(0)">＋ 고정탁 만들기</button></section><div class=shelf>${data.slice(1).map((t,i)=>`<a href="${tableURL(i+1)}">${cover(i+1)}</a>`).join('')}</div>
<button class=endmark onclick="window.scrollTo({top:0,behavior:'smooth'})">After the Roll ↑</button><footer>${admin?'<button onclick="manageRules()">룰 관리</button><button onclick="backup()">목록 백업 ↓</button>':''}<button onclick="${admin?'logout(true)':'adminForm()'}">${admin?'관리자 로그아웃':'관리자 로그인'}</button></footer>`
railSetup();tune();if(location.hash==='#sessions')jump('sessions')
return}
page.innerHTML=`<div class=top>${admin?'<a href="#home">← 고정탁 목록</a><button onclick="passwordForm()">비밀번호 설정</button>':editing?'<button onclick="logout(false)">편집 종료</button>':state.shared?'<button onclick="guest=-1;render()">참여자로 입장</button>':''}${editing?'<button onclick="tableForm(active)">탁 소개 수정</button>':''}</div>
<div class=party>${cover(active,true)}<div class=members><div class=bar><small>PARTY　·　${roster.length}</small>${editing?'<button onclick="editPC()">＋ PC 추가</button>':''}</div>
<div class=roster>${roster.map(([n,p,r],i)=>`<button class=pc onclick="showPC(${i})">${portrait(i)}<span><b>${esc(n)}</b><small>PL · ${esc(p)}</small></span></button>`).join('')||'아직 PC가 없어요.'}</div></div></div>
<div class=stats>이야기 ${state.logs.length}편　 /　 플레이 로그 ${state.logs.reduce((sum,l)=>sum+[l.round,...l.more||[]].filter(hasLog).length,0)}회　${editing&&!admin?esc(player||'참여자')+' · 편집 중':''}</div>
<section><h2>플레이 로그</h2>${editing?'<button onclick="editLog(active)">＋ 기록 쓰기</button>':''}</section><div class=posters>${entries(active)}</div>
<section><h2>후기</h2>${editing?'<button onclick="chooseReview()">＋ 후기 작성</button>':''}</section>${entries(active,true)}`
}
function jump(id){$('#'+id).scrollIntoView({behavior:'smooth'})}
function chooseReview(){popup('<h2>후기 쓸 세션 선택</h2>'+state.logs.map((l,j)=>`<button class=row4 onclick="editReview(${active},${j})">${esc(l.title)}</button>`).join('')+'<button class=submit onclick="editLog(active)">새 시나리오</button>')}

window.addEventListener('unhandledrejection',e=>{e.preventDefault();alert(e.reason?.message||'처리하지 못했어요.')})
function options(id){return data.map((t,k)=>`<option value="${k}" ${k===id?'selected':''}>${esc(t.name)}</option>`).join('')}
function owner(){if(!admin)adminForm();return admin}
function tableForm(id){
if(!id&&!owner()||id&&!editing)return
let t=id?state:{}
popup(`<h2>고정탁 ${id?'수정':'만들기'}</h2><form onsubmit="event.preventDefault();updateTable(this,${id})"><label>이름<input name="title" required value="${esc(t.name||'')}"></label>${ruleField(t.rule)}${picField(t)}${admin?`<label>참여자 이름 (PC의 PL은 자동 포함, 추가 인원은 쉼표로 구분)<input name=members value="${esc(t.members||'')}"></label>`:""}<label>탁 소개<textarea name="desc">${esc(t.desc||'')}</textarea></label><button class=submit>저장</button></form>`)
}
async function updateTable(form,id){
let {title,rule,desc}=Object.fromEntries(new FormData(form)),k=id||data.length
if(await commit({...id?state:{pcs:[],logs:[]},members:admin?form.elements.members.value:state.members,name:title,rule,desc,pic:await setPic(form,id?state.pic:"")},k))location.hash=tableURL(k)
}
function editLog(id,j=-1){
if(!active&&!owner()||active&&!editing)return
let l=data[id].logs[j]||{}

popup(`<h2>${j<0?'세션 기록 쓰기':'기록 수정'}</h2><form onsubmit="event.preventDefault();storeLog(this,${j})">
<label>분류<select name="table" onchange="syncRule(this)">${!active&&j<0?options(id):'<option value="'+id+'">'+esc(data[id].name)+'</option>'}</select></label>
<label>시나리오명<input required name="title" value="${esc(l.title||'')}"></label>
<label>플레이 날짜<input type=date name="date" value="${esc(l.date||'')}"></label>
${ruleField(l.rule??data[id].rule)}
<label>작성자<input name="author" value="${esc(l.author||(!admin?player:''))}"></label>
${['gm','pl','pc'].map(x=>`<label>${x.toUpperCase()}<input name="${x}" value="${esc(l[x]||'')}"></label>`).join('')}
<label>트레일러 / 개요<textarea name=intro rows=5>${esc(l.intro||'')}</textarea></label>
${picField(l)}
${colors(l)}<small>저장 후 상세 글에서 회차별 로그와 후기를 추가할 수 있어요.</small>

<h3>하단 추가 콘텐츠</h3><div id=parts></div><div class=row4><button type=button onclick="addPart('text')">＋ 글 추가</button><button type=button onclick="addPart('url')">＋ 링크 추가</button></div><br><button class=submit>저장</button></form>`)

for(let v of l.blocks||[])addPart('text',v)
dirty=false;}
async function storeLog(f,j){
let {table,...fields}=Object.fromEntries(new FormData(f)),id=+table,t=data[id],logs=t.logs.slice(),l={...logs[j],...fields}
l.pic=await setPic(f,logs[j]?.pic)
if(!l.title.trim())return alert('시나리오명을 적어 줘.')
l.blocks=Array.from(f.querySelectorAll('#parts .block4'),d=>{let a=d.querySelectorAll('input,textarea');return a.length===2?{url:a[0].value,text:a[1].value}:{text:a[0].value}})
l.theme=Object.fromEntries(Array.from(f.querySelectorAll('[data-color]'),x=>[x.dataset.color,x.value]).filter(x=>x[1]))
if(!f.isConnected)return

let i=j<0?logs.length:j;logs[i]=l
if(await commit({...t,logs},id))location.hash=storyURL(id,i,location.hash.startsWith('#table/')||location.hash.endsWith('/table'))
}
function emotes(){return data[0].icons||{'/엄':'./default-emote.svg'}}
function format(s){
let icons=emotes(),classes={'제목1':'title1','제목2':'title2','강조':'highlight'}
function inline(text){
return text.split(/(\/[가-힣a-zA-Z0-9_-]+)/g).map(v=>Object.hasOwn(icons,v)?`<img class=emo alt="${esc(v)}" src="${esc(icons[v])}">`:esc(v)).join('')
}
let out='',i=0
for(let m of s.matchAll(/(제목1|제목2|강조)\[([^\]]*)\]/g)){
out+=inline(s.slice(i,m.index))+'<span class="'+classes[m[1]]+'">'+inline(m[2])+'</span>';i=m.index+m[0].length}
return out+inline(s.slice(i))
}

function stickers(){
if(!admin)return popup('<h2>이모티콘</h2>'+ (Object.keys(emotes()).map(v=>'<div class=row4>'+format(v)+' '+esc(v)+'</div>').join('')||'<p>등록된 이모티콘이 없어요.</p>'))
popup(`<h2>이모티콘</h2><p>같은 이름으로 등록하면 이미지가 바뀌어. 본문에서는 명령어 뒤에 띄어쓰기를 해 줘.</p>${Object.keys(emotes()).map((v,i)=>`<div class=bar><span>${format(v)} ${esc(v)}</span><button onclick="eraseIcon(${i})">삭제</button></div>`).join('')}<form onsubmit="event.preventDefault();addIcon(this)"><label>명령어<input required placeholder="/엄"></label>${imgField('이모티콘')}<button class=submit>등록</button></form>`)
}
async function addIcon(f){
let v=f.elements[0].value.trim()
if(!/^\/[가-힣a-zA-Z0-9_-]+$/.test(v))return alert('/이름 형식으로 써 줘.')
let src=await getImage(f.querySelector('.media'));if(!src)return alert('파일이나 링크를 입력해 줘.');let icons={...emotes(),[v]:src}
if(await commit({...data[0],icons},0))stickers()
}
async function eraseIcon(i){
let icons={...emotes()};if(!confirm('기존 후기에도 명령어만 남게 돼. 삭제할까?'))return
delete icons[Object.keys(icons)[i]];if(await commit({...data[0],icons},0))stickers()
}
function showLog(root,v,toolbar){
  root.replaceChildren()
  if(v.log){
    const text=document.createElement('p')
    text.className='paper'
    text.textContent=v.log
    root.append(text)
  }
  if(!v.html&&!v.htmlUrl)return
  const frame=document.createElement('iframe')
  frame.setAttribute('sandbox','')
  frame.referrerPolicy='no-referrer'
  frame.title='플레이 로그'
  if(v.htmlUrl){
    const url=new URL(v.htmlUrl)
    if(url.protocol!=='https:'||url.username||url.password)return
    const link=document.createElement('a')
    link.href=url.href
    link.target='_blank'
    link.rel='noopener noreferrer'
    link.textContent='새 탭에서 열기 ↗'
    if(toolbar){
      toolbar.prepend(link)
    }else{
      const actions=document.createElement('div')
      actions.className='actions'
      actions.append(link)
      root.append(actions)
    }
    frame.src=url.href
  }else{
    frame.srcdoc='<meta http-equiv="Content-Security-Policy" content="default-src &apos;none&apos;; img-src data:; style-src &apos;unsafe-inline&apos;; font-src data:; base-uri &apos;none&apos;; form-action &apos;none&apos;">'+v.html
  }
  root.append(frame)
}
const logPath = (k,j,i) => `/logs/${k}/${j}/${i}`
const maxLogFileBytes = 2 * 1024 * 1024

async function compressLogFile(file){
  const blob=await new Response(file.stream().pipeThrough(new CompressionStream('gzip'))).blob()
  return new Promise((resolve,reject)=>{
    const reader=new FileReader()
    reader.onload=()=>resolve(reader.result.split(',',2)[1])
    reader.onerror=()=>reject(new Error(apiMessages.invalid_attachment))
    reader.readAsDataURL(blob)
  })
}

async function decompressLogFile(encoded){
  try {
    const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(encoded)
      :Uint8Array.from(atob(encoded),character=>character.charCodeAt(0))
    let size=0
    const limit=new TransformStream({transform(chunk,controller){
      size+=chunk.byteLength
      if(size>maxLogFileBytes)throw new Error(apiMessages.log_too_large)
      controller.enqueue(chunk)
    }})
    return await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
      .pipeThrough(limit)).text()
  } catch {
    throw new Error('HTML 첨부를 열 수 없어요.')
  }
}

async function readLog(path,password) {
  const token=validSession(adminSession)?adminSession.token:undefined
  const entry=password === undefined ? await trpgApi(path,{token})
    : await trpgApi(path+'/unlock', {method:'POST',body:{credential:await passwordCredential(password,path),remember:true}})
  if(entry.htmlGzip)entry.html=await decompressLogFile(entry.htmlGzip)
  return entry
}

async function view(k,j,type,only=false){
  const toolbar=only?null:dialogActions
  if(toolbar){
    popup('<div id="reader"></div>')
    const copy=document.createElement('button')
    copy.type='button'
    copy.textContent='링크 복사'
    copy.onclick=()=>copyLink(k,j,type)
    toolbar.append(copy)
  }
  const root=only?$('.only'):$('#reader')
  const story=data[k].logs[j]
  const review=type.startsWith('review')
  const marker=record(k,j,type)
  const round=review?0:Number(type.slice(3))
  root.innerHTML=`<small>${review?'REVIEW':'PLAY LOG'}　/　${esc(story.date)}　${esc(review?reviewWriter(marker):story.author||'')}</small><h2>${esc(story.title)}</h2>${!review&&marker.label?'<p>'+esc(marker.label)+'</p>':''}<div class="reading-body"></div>`
  const body=root.lastElementChild
  if(review){
    const html=(marker.body?'<div class="paper">'+format(marker.body)+'</div>':'')+
      (marker.url?`<p><a class="review-source" href="${esc(marker.url)}" target="_blank" rel="noopener noreferrer">외부 후기 열기 ↗</a></p>`:'')
    body.innerHTML=story.spoiler?'<details><summary>스포일러 포함 · 후기 펼치기</summary>'+html+'</details>':html
    return
  }
  const path=logPath(k,j,round)
  try {
    const content=await readLog(path)
    if(body.isConnected)showLog(body,content,toolbar)
    return
  } catch(error){
    if(!body.isConnected)return
    if(error.status!==401){body.textContent=error.message;return}
  }
  body.innerHTML=passwordFields('로그 열람 비밀번호','열기')
  body.firstElementChild.onsubmit=(event)=>{
    event.preventDefault()
    submitPassword(event.target,async password=>{
      const content=await readLog(path,password)
      if(body.isConnected)showLog(body,content,toolbar)
    })
  }
}
async function copyLink(k,j,type){
const address=record(k,j,type)?.shareSlug
if(!address)return alert('기록 링크를 찾지 못했어요.')
const url=location.href.split('#')[0]+'#read/'+address
try{await navigator.clipboard.writeText(url);alert('기록 링크를 복사했어요.')}catch{prompt('기록 링크',url)}
}

function passwordFields(label,action,min=1){
  return `<form class="password-form"><label>${label}<input type="password" name="password" required minlength="${min}" maxlength="128" autocomplete="${min>1?'new-password':'current-password'}"></label><button class="submit">${action}</button><p role="alert"></p></form>`
}

async function submitPassword(form,action){
  const button=form.querySelector('button')
  if(button.disabled)return
  button.disabled=true
  const input=form.elements.password
  const report=form.querySelector('[role=alert]')
  report.textContent=''
  try{await action(input.value)}
  catch(error){if(form.isConnected)report.textContent=error.message}
  finally{input.value='';button.disabled=false}
}

function askPassword(title,label,button,action,min=1){
  popup(`<h2>${title}</h2>`+passwordFields(label,button,min))
  const form=detail.querySelector('form')
  form.onsubmit=event=>{event.preventDefault();submitPassword(form,action)}
}

async function rememberLogin(path,credentials){
  const issued=await trpgApi(path,{method:'POST',body:{...credentials,remember:true}})
  const stored=(await trpgApi('/auth/session'))[issued.role]
  if(stored?.table===issued.table)return stored
  // If the browser blocks the cookie, keep a short session in the current page.
  return trpgApi(path,{method:'POST',body:credentials})
}

function adminForm(){
  askPassword('관리자 로그인','관리자 비밀번호','로그인',async password=>{
    adminSession=await rememberLogin('/auth/admin',{password})
    dirty=false
    render()
  })
}

function tableLogin(form){
  const table=active
  const name=form.elements.player.value
  return submitPassword(form,async password=>{
    const path='/tables/'+table
    editorSession=await rememberLogin(path+'/login',{credential:await passwordCredential(password,path)})
    player=name
    try{localStorage.setItem('trpg-editor-name',JSON.stringify({table,name}))}catch{}
    render()
  })
}

async function logout(asAdmin){
  const session=asAdmin?adminSession:editorSession
  const role=asAdmin?'admin':'editor'
  try{
    await trpgApi('/auth/logout',{method:'POST',token:session?.token,body:{role}})
  }catch(error){
    if(error.status!==401){alert(error.message);return}
  }
  if(asAdmin)adminSession=undefined
  else{
    editorSession=undefined;guest=-1;player=''
    try{localStorage.removeItem('trpg-editor-name')}catch{}
  }
  render()
}

function passwordForm(){
  if(!admin)return
  const table=active
  const path='/tables/'+table
  askPassword('탁 편집 비밀번호 설정',`새 편집 비밀번호 (${minSharedPasswordLength}자 이상)`,'저장',async password=>
    persist(path+'/password',{method:'PUT',token:editToken(table),body:{credential:await passwordCredential(password,path,true)}}),minSharedPasswordLength)
  if(state.shared){
    const clear=document.createElement('button')
    clear.type='button'
    clear.textContent='편집 비밀번호 없애기'
    clear.onclick=()=>{if(confirm('이 탁의 공동 편집을 닫을까요?'))return persist(path+'/password',
      {method:'PUT',token:editToken(table),body:{credential:null}})}
    detail.append(clear)
  }
}
function backup(){
let a=document.createElement('a');a.download='trpg-index-'+today()+'.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
onhashchange=()=>{
  const nextTable=location.hash.startsWith('#table/')?tableFromAddress(location.hash.slice(7)):storyFromHash(location.hash)?.k
  if(nextTable!==active)guest=-1
  scrollTo(0,0);render()
}
let dirty=false,helpWin=null
const modal=$('dialog')
function dismiss(){if(!dirty||confirm('저장하지 않은 내용을 닫을까?')){dirty=false;modal.close();dialogActions.replaceChildren();detail.innerHTML='';closeGuide()}}
function closeGuide(){if(helpWin&&!helpWin.closed)helpWin.close();helpWin=null}
modal.addEventListener('cancel',e=>{e.preventDefault();dismiss()})
function markDialogDirty(event){if(!event.target.closest('#reader'))dirty=true}
modal.addEventListener('input',markDialogDirty)
modal.addEventListener('change',markDialogDirty)
modal.addEventListener('click',e=>{if(e.target===modal){let b=modal.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dismiss()}})
const sizeTxt=n=>n<1024?n+' B':(n/1024).toFixed(1)+' KB'
const maxImageBytes=130_000
function imgField(title,old=''){
let url=/^https?:/.test(old)
return `<fieldset class=media><legend>${title}</legend><select aria-label="이미지 입력 방식" onchange="modeImage(this.closest('fieldset'))"><option value=file>직접 업로드</option><option value=url ${url?'selected':''}>외부 이미지 링크</option></select>
<div ${url?'hidden':''}><input aria-label="파일 선택" type=file accept="image/jpeg,image/png,image/gif,image/avif,image/webp" onchange="convert(this.closest('fieldset'))"><label><input type=checkbox onchange="convert(this.closest('fieldset'))"> 원본 유지</label><small>이미지 파일은 최적화 후 130 kB까지 저장할 수 있어요.</small></div>
<input type=url placeholder="https://" value="${url?esc(old):''}" ${url?'':'hidden disabled'} onchange="showImage(this.closest('fieldset'),this.value)">
<img referrerpolicy=no-referrer alt="이미지 미리보기" ${old?'src="'+esc(old)+'"':'hidden'}><small></small>${old?'<label><input type=checkbox class=remove> 기존 이미지 삭제</label>':''}</fieldset>`
}
function showImage(box,url){let img=box.querySelector('img');img.hidden=!url;if(url&&/^(https?:|data:image\/)/i.test(url))img.src=url;else img.removeAttribute('src')}
function modeImage(b){
let url=b.querySelector('select').value==='url',inp=b.querySelector('[type=url]')
inp.hidden=inp.disabled=!url;b.querySelector('div').hidden=url
showImage(b,url?inp.value:b.result||'');b.querySelector(':scope > small').textContent=url?'외부 이미지는 링크만 저장해요.':b.stats||''
}
async function convert(b){
let file=b.querySelector('[type=file]').files[0],token=b.token=Symbol()
b.result=null;b.stats='';b.error=false
if(!file){b.pending=null;modeImage(b);return}
b.querySelector(':scope > small').textContent='최적화 중…'
b.pending=(async()=>{
let result=file
if(!b.querySelector('[type=checkbox]').checked&&file.type!=='image/gif'){
try{
let header=new TextDecoder('latin1').decode(await file.slice(0,65536).arrayBuffer())
if(!/acTL|ANIM|avis/.test(header)){
const img=await createImageBitmap(file)
try{
  const canvas=document.createElement('canvas')
  for(const dimension of [1600,1200,900,640]){
    const scale=Math.min(1,dimension/Math.max(img.width,img.height))
    canvas.width=Math.max(1,Math.round(img.width*scale))
    canvas.height=Math.max(1,Math.round(img.height*scale))
    canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height)
    const optimized=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.82))
    if(optimized?.type==='image/webp'&&optimized.size<result.size)result=optimized
    if(result.size<=maxImageBytes)break
  }
}finally{img.close()}
}
}catch{}
}
if(result.size>maxImageBytes)throw new Error('이미지가 너무 커요. 이미지 크기를 줄이거나 외부 이미지 링크를 사용해 주세요.')
let src=await picture(result)
if(token!==b.token)return
b.result=src;b.stats=sizeTxt(file.size)+' → '+sizeTxt(result.size)+(result===file?' · 원본':' · WebP')
modeImage(b)
})().catch(e=>{if(token===b.token){b.error=true;b.querySelector(':scope > small').textContent=e.message}})
await b.pending
}
async function getImage(b,old=''){
if(b.querySelector('.remove')?.checked)return ''
if(b.querySelector('select').value==='url'){
let url=b.querySelector('[type=url]').value.trim()
if(url&&!/^https?:\/\//i.test(url))throw Error('http 또는 https 이미지 주소를 입력해 줘.')
return url
}
await b.pending
if(b.error)throw Error('이미지 파일을 다시 선택해 줘.')
return b.result||old
}
function setPic(f,old){return getImage(f.querySelector('.media'),old)}
const picField=t=>imgField('대표 이미지',t.pic)
function rules(){return data[0].rules??[...new Set([...data.flatMap(t=>[t.rule,...t.logs.map(l=>l.rule)]).filter(Boolean),'CoC 7th','DX3rd','인세인','마기카로기아','D&D','시노비가미'])].map(name=>({name,color:'#2868b3'}))}
function ruleField(value=''){
let names=rules().map(r=>r.name)
if(value&&!names.includes(value))names.push(value)
return `<label>룰<select name=rule><option value="">선택 안 함</option>${names.map(n=>`<option ${n===value?'selected':''}>${esc(n)}</option>`).join('')}</select></label>`
}
function syncRule(el){let sel=el.form.elements.rule,v=data[+el.value].rule||'';if(v&&![...sel.options].some(o=>o.value===v))sel.add(new Option(v,v));sel.value=v}
function ruleLine(r={name:'',color:'#2868b3'}){return `<div class=ruleline><input aria-label="룰 이름" required value="${esc(r.name)}"><input aria-label="룰 색상" type=color value="${r.color}"><button type=button onclick="moveRule(this,-1)">↑</button><button type=button onclick="moveRule(this,1)">↓</button><button type=button onclick="dirty=true;this.parentElement.remove()">삭제</button></div>`}
function moveRule(b,n){let d=b.parentElement;if(n<0)d.previousElementSibling?.before(d);else d.nextElementSibling?.after(d);dirty=true}
function manageRules(){
if(!admin)return
popup(`<h2>룰 관리</h2><p>목록을 변경해도 기존 글의 룰 이름은 유지돼요.</p><form onsubmit="event.preventDefault();saveRules(this)"><div id=rules>${rules().map(ruleLine).join('')}</div><div class=bar><button type=button onclick="dirty=true;$('#rules').insertAdjacentHTML('beforeend',ruleLine())">＋ 룰 추가</button><button class=submit>저장</button></div></form>`)
}
function saveRules(f){
if(!admin)return
let items=Array.from(f.querySelectorAll('.ruleline'),d=>({name:d.children[0].value.trim(),color:d.children[1].value}))
if(items.some(r=>!r.name)||new Set(items.map(r=>r.name)).size!==items.length)return alert('빈 이름이나 중복된 룰을 확인해 줘.')
return commit({...data[0],rules:items},0)
}
const palette={bg:['배경','#fffcf5'],heading:['제목','#2868b3'],body:['본문','#22364c'],accent:['포인트','#2868b3']}
function colors(l){
return '<details><summary>게시글 색상 설정</summary>'+Object.entries(palette).map(([key,[name,fallback]])=>{
let v=l.theme?.[key]||''
return `<label class=tint>${name}<input type=color value="${v||fallback}" oninput="this.nextElementSibling.value=this.value"><input data-color="${key}" maxlength=7 placeholder="기본값" pattern="#[A-Fa-f0-9]{6}" value="${v}" oninput="if(this.value.length===7)this.previousElementSibling.value=this.value"></label>`
}).join('')+'<button type=button onclick="dirty=true;this.parentElement.querySelectorAll(&quot;[data-color]&quot;).forEach(x=>x.value=\'\')">기본값으로 복원</button></details>'
}
function theme(l){return Object.entries(l.theme||{}).filter(([k,v])=>Object.hasOwn(palette,k)&&/^#[\da-f]{6}$/i.test(v)).map(([k,v])=>'--post-'+k+':'+v).join(';')}
function editButtons(k,j,i){return editing?`<button onclick="editRound(${k},${j},${i})">수정</button><button onclick="deleteRound(${k},${j},${i})">삭제</button>`:''}
function changeStory(k,j,l){
if(!editing||k!==active)return
let t=data[k],logs=t.logs.slice();logs[j]=l;return commit({...t,logs},k)
}
function deleteRound(k,j,i){
  if(!editing||!confirm('이 회차 로그를 삭제할까요? 기존 링크에서도 열 수 없게 돼요.'))return
  const marker=record(k,j,i?'log'+i:'log')
  const path=logPath(k,j,i)
  const remove=async password=>persist(path,{
    method:'DELETE',token:editToken(k),body:{
      revision:marker.revision,currentCredential:password?await passwordCredential(password,path):undefined,
    },
  })
  if(marker.locked&&!validSession(adminSession))return askPassword('보호 로그 삭제','기존 로그 비밀번호','삭제',remove)
  return remove()
}

function hasLog(marker){return Boolean(marker?.hasBody)}

function editRound(k,j,i=-1){
  if(!editing)return
  const item=data[k].logs[j]
  const round=i<0?(item.round?(item.more?.length??0)+1:0):i
  const marker=i<0?null:record(k,j,i?'log'+i:'log')
  const path=logPath(k,j,round)
  const load=async password=>{
    const body=marker?await readLog(path,password):{}
    if(editing&&active===k)roundForm(path,k,marker,body,password)
  }
  if(marker?.locked)return askPassword('보호 로그 수정','기존 로그 비밀번호','열기',load)
  return load()
}

function logAttachmentMode(form){
  const linked=form.elements.attachmentSource.value==='link'
  form.querySelector('[data-log-file]').hidden=linked
  form.elements.file.disabled=linked
  form.querySelector('[data-log-link]').hidden=!linked
  form.elements.htmlUrl.disabled=!linked
}

function roundForm(path,table,marker,body,currentPassword){
  const linked=Boolean(body.htmlUrl)
  const hasAttachment=Boolean(body.html||body.htmlUrl)
  popup(`<h2>플레이 로그 ${marker?'수정':'추가'}</h2><form>
<label>회차 이름<input name="label" maxlength="200" placeholder="예) 2회차 · 등탑" value="${esc(body.label||'')}"></label>
<label>로그 본문<textarea name="log" maxlength="100000" rows="8">${esc(body.log||'')}</textarea></label>
<label>첨부 방식<select name="attachmentSource" onchange="logAttachmentMode(this.form)">
<option value="file" ${linked?'':'selected'}>HTML 파일 첨부</option>
<option value="link" ${linked?'selected':''}>외부 HTML 링크</option>
</select></label>
<div data-log-file><label>HTML 로그<input type="file" name="file" accept=".htm,.html"></label>
<small>HTML 파일은 최대 2 MB까지 첨부할 수 있어요.</small></div>
<div data-log-link><label>외부 HTML 주소<input type="url" name="htmlUrl" maxlength="2048" value="${esc(body.htmlUrl||'')}" placeholder="https://"></label></div>
${hasAttachment?'<label><input type="checkbox" name="remove"> 첨부 삭제</label>':''}
<label>열람 비밀번호<input type="password" name="password" autocomplete="new-password" minlength="${minSharedPasswordLength}" maxlength="128" placeholder="${currentPassword?'공란이면 기존 잠금 유지':'선택 · '+minSharedPasswordLength+'자 이상'}"></label>
${currentPassword?'<label><input type="checkbox" name="clearLock"> 잠금 해제</label>':''}
<button class="submit">저장</button></form>`)
  const form=detail.querySelector('form')
  logAttachmentMode(form)
  form.onsubmit=async event=>{
    event.preventDefault()
    const button=form.querySelector('button[type=submit],button:not([type])')
    if(button.disabled)return
    button.disabled=true
    try{await saveRound(form,path,table,marker,hasAttachment,currentPassword)}
    finally{button.disabled=false}
  }
}

async function saveRound(form,path,table,marker,hasAttachment,currentPassword){
  const {label,log,file,password,remove,clearLock,attachmentSource,htmlUrl}=Object.fromEntries(new FormData(form))
  const link=htmlUrl?.trim()
  if(file?.size>maxLogFileBytes)return alert(apiMessages.log_too_large)
  if(attachmentSource==='link'&&!link&&!remove)return alert(apiMessages.invalid_log_url)
  const attachmentMode=remove?'remove':link?'link':file?.size?'replace':'keep'
  if(!log.trim()&&(attachmentMode==='remove'||(attachmentMode==='keep'&&!hasAttachment))){
    return alert('텍스트나 HTML 로그를 추가해 주세요.')
  }
  const passwordMode=clearLock?'clear':password?'set':'keep'
  const [credential,currentCredential,htmlGzip]=await Promise.all([
    passwordMode==='set'?passwordCredential(password,path,true):undefined,
    currentPassword?passwordCredential(currentPassword,path):undefined,
    attachmentMode==='replace'?compressLogFile(file):undefined,
  ])
  if(!form.isConnected)return
  return persist(path,{method:'PUT',token:editToken(table),body:{
    label,log,htmlGzip,htmlUrl:link,attachmentMode,passwordMode,credential,currentCredential,revision:marker?.revision??null,
  }})
}
function editReview(k,j,i=-1){
if(!editing||k!==active)return
const item=i<0?{}:record(k,j,reviewType(i))
if(!item)return
popup(`<h2>세션 후기 ${i<0?'작성':'수정'}</h2><form onsubmit="event.preventDefault();saveReview(this,${k},${j},${i})">
<label>후기 작성자<input name="writer" required maxlength="200" value="${esc(item.writer||(i<0?player:''))}"></label>
<label>외부 후기 링크<input name="url" type="url" maxlength="2048" placeholder="https://" value="${esc(item.url||'')}"></label>
<button type="button" onclick="guide()">꾸밈 문법 · 이모티콘 ↗</button><div id="localGuide" hidden></div>
<label>후기 본문<textarea id="reviewText" name="body" rows="10" maxlength="40000">${esc(item.body||'')}</textarea></label>
<label><input name="spoiler" type="checkbox" ${item.spoiler?'checked':''}> 스포일러 접기</label>
<div class="bar"><button class="submit">후기 저장</button>${i>=0?`<button type="button" onclick="deleteReview(${k},${j},${i})">후기 삭제</button>`:''}</div></form>`)
}
function saveReview(form,k,j,i){
  const {writer,body,url,spoiler}=Object.fromEntries(new FormData(form))
  if(!writer.trim())return alert('후기 작성자를 입력해 주세요.')
  if(!body.trim()&&!url.trim())return alert('후기 본문이나 외부 링크를 입력해 주세요.')
  const story=data[k].logs[j]
  const reviews=reviewsFor(story).slice()
  reviews[i<0?reviews.length:i]={writer:writer.trim(),body,url:url.trim(),spoiler:Boolean(spoiler)}
  return changeStory(k,j,{...story,reviews})
}
function deleteReview(k,j,i){
  if(!editing||k!==active||!confirm('이 후기를 삭제할까요?'))return
  const story=data[k].logs[j]
  const reviews=reviewsFor(story).slice()
  reviews[i]={deleted:true}
  return changeStory(k,j,{...story,reviews})
}
function guide(){
let area=$('#reviewText'),local=$('#localGuide'),items=['제목1','제목2','강조',...Object.keys(emotes())]
if(!local.hidden){local.hidden=true;return}
let root=local
if(innerWidth>700){
helpWin=window.open('','rollGuide','popup,width=370,height=530,resizable=yes,scrollbars=yes')
if(helpWin){let doc=helpWin.document;doc.title='후기 작성 도우미';let link=doc.createElement('link');link.rel='stylesheet';link.href=$('link[rel=stylesheet]').href;doc.head.append(link);root=doc.body;root.style.padding='18px';helpWin.focus()}
}
root.hidden=false
root.innerHTML='<b>누르면 글에 삽입돼요</b>'+items.map((v,i)=>`<button type=button class=row4>${format(i<3?v+'[예시]':v)}　${esc(v)}${i<3?'[]':''}</button>`).join('')
root.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{
if(!area.isConnected)return
let start=area.selectionStart,end=area.selectionEnd,v=items[i],str=i<3?v+'['+area.value.slice(start,end)+']':v+' '
area.setRangeText(str,start,end,'end');if(i<3&&start===end)area.setSelectionRange(start+v.length+1,start+v.length+1)
dirty=true;area.focus()
})
}
function ruleTone(name){
let c=rules().find(x=>x.name===name)?.color
return /^#[0-9a-f]{6}$/i.test(c)?c:'var(--main)'
}

start()
