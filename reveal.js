const $=id=>document.getElementById(id),deck=document.querySelector('section'),pack=$('pack'),lid=$('lid'),body=$('body'),reduce=matchMedia('(prefers-reduced-motion: reduce)'),small=matchMedia('(max-width: 680px)')
const slots=[...deck.children].map((c,i)=>{
 const w=document.createElement('div');w.className='orbit';deck.append(w);w.append(c)
 c.onfocus=()=>{if(c.matches(':focus-visible'))angle=-i*step}

 return w
})
const strips=[],step=2*Math.PI/slots.length,clamp=t=>Math.max(0,Math.min(t,1)),ease=t=>1-(1-clamp(t))**3,smooth=t=>clamp(t)**2*(3-2*clamp(t))
let mode='sealed',angle=0,progress=0,start=0,drag=null,last=0,ac,enabled=true
const edge=i=>8.3+Math.sin(i*17)*.48
let line=[]
for(let i=0;i<32;i++){
 const s=document.createElement('div')
 s.style.cssText='width:3.23%;left:'+i*3.125+'%;background-position:'+100*i/31+'% top;clip-path:polygon(0 0,100% 0,100% '+edge(i+1)*10+'%,0 '+edge(i)*10+'%)'
 lid.append(s);strips.push(s);line.push(i*3.125+'% '+(edge(i)-.15)+'%')
}
body.style.clipPath='polygon('+line.join(',')+',100% 8%,100% 100%,0 100%)'
const seam=document.createElement('span')
seam.id='seam-guide'
seam.innerHTML='<span></span>'
pack.append(seam)
const seamCSS=document.createElement('style')
seamCSS.textContent=`
#seam-guide{position:absolute;inset:0 0 auto;height:15%;min-height:0;z-index:9;cursor:ew-resize;touch-action:none}
#seam-guide:after{content:"";position:absolute;inset:-6px 0 -10px}#seam-guide:before{content:"";position:absolute;left:2%;right:2%;top:55%;height:1px;background:repeating-linear-gradient(90deg,#e0eeffbb 0 5px,transparent 5px 9px);filter:drop-shadow(0 0 2px #003a87)}
#seam-guide span{position:absolute;left:2%;top:55%;width:8px;height:8px;transform:translate(-50%,-50%);border-radius:100%;background:white;box-shadow:0 0 5px 2px #9debff,0 0 16px 5px #569fff;animation:seamSweep 2.3s ease-in-out infinite}
#seam-guide span:before{content:"";position:absolute;right:3px;top:3px;width:42px;height:2px;background:linear-gradient(90deg,transparent,white)}
@keyframes seamSweep{0%,100%{opacity:0}12%,80%{opacity:1}0%{left:3%}90%,100%{left:97%}}
#seam-guide.active span{animation:none;left:var(--tip)}
#seam-guide.active:before{opacity:.3}
#seam-guide.active{cursor:grabbing}
#landing.unseal #seam-guide{display:none}
#landing #hint{cursor:ew-resize;touch-action:none;user-select:none}
@media(prefers-reduced-motion:reduce){#seam-guide span{animation:none}}
`
document.head.append(seamCSS)
let reverse=false,ignoreClick=false,returnFrame=0
function tear(p){
 if(!p&&drag===null)reverse=false
 seam.classList.toggle('active',p>0||drag!==null)
 seam.style.setProperty('--tip',((reverse?1-p:p)*96+2)+'%')
 for(let i=0;i<32;i++){
 const pos=(reverse?31-i:i)/32
 const lift=smooth((p*1.1-pos)/.13)
 const bend=Math.sin(lift*Math.PI)
 const y=-(lift*(50+70*Math.max(0,p-pos))+bend*9)
 strips[i].style.transform='translate3d(0,'+y+'%,'+(bend*6)+'px) rotateX('+(lift*18)+'deg)'
 strips[i].style.filter='brightness('+(1+.65*bend+.14*lift)+')'
 }
 $('shine').hidden=p>0
}
const audioButton=$('sound'), AudioEngine=window.AudioContext||window.webkitAudioContext
let master, noiseBuffer
const sources=new Set()
try{enabled=localStorage.getItem('portfolio-audio')!=='off'}catch{enabled=true}
function displayAudio(){
 audioButton.hidden=!AudioEngine
 audioButton.textContent=enabled?'Sound on':'Sound off'
 audioButton.setAttribute('aria-pressed',String(enabled))
 audioButton.title=enabled?'Mute sound effects':'Enable sound effects'
}
displayAudio()
function unlockAudio(){
 if(!enabled||!AudioEngine)return
 try{
  if(!ac||ac.state==='closed'){
   ac=new AudioEngine()
   master=ac.createGain()
   master.gain.value=.76
   master.connect(ac.destination)
   noiseBuffer=ac.createBuffer(1,ac.sampleRate,ac.sampleRate)
   const samples=noiseBuffer.getChannelData(0)
   for(let i=0;i<samples.length;i++)samples[i]=2*Math.random()-1
  }
  if(ac.state!=='running')ac.resume().catch(()=>{enabled=false;displayAudio()})
 }catch{enabled=false;displayAudio()}
}
function fx(kind){
 if(!enabled||!ac||!master)return
 const now=ac.currentTime
 function burst(delay,len,from,to,volume,q){
  const src=ac.createBufferSource(),filter=ac.createBiquadFilter(),amp=ac.createGain(),t=now+delay
  src.buffer=noiseBuffer
  filter.type='bandpass';filter.Q.value=q
  filter.frequency.setValueAtTime(from,t)
  filter.frequency.exponentialRampToValueAtTime(to,t+len)
  amp.gain.setValueAtTime(0,t)
  amp.gain.linearRampToValueAtTime(volume,t+Math.min(.012,len*.16))
  amp.gain.exponentialRampToValueAtTime(.0001,t+len)
  src.connect(filter).connect(amp).connect(master)
  sources.add(src);src.onended=()=>{sources.delete(src);src.disconnect();filter.disconnect();amp.disconnect()}
  src.start(t,Math.random()*.4,len)
 }
 if(kind==='tear'){
  burst(0,.5,900,4000,.46,.85)
  for(let i=0;i<22;i++)burst(i*.023,.056,2200+Math.random()*3000,850,.28+Math.random()*.24,1)
  burst(.49,.14,1800,340,.6,1)
 }else if(kind==='flip'){
  burst(0,.19,750,3200,.55,.8);burst(.066,.10,1700,370,.66,.9)
 }else{
  burst(0,.085,2400,660,.58,1);burst(.042,.08,1200,390,.42,1)
 }
}
audioButton.onclick=()=>{
 enabled=!enabled
 if(enabled){unlockAudio();fx('click')}
 else for(const s of sources)s.stop()
 try{localStorage.setItem('portfolio-audio',enabled?'on':'off')}catch{}
 displayAudio()
}
document.addEventListener('click',e=>{
 if(e.target.closest('#dock a,#next,#prev,.card')){unlockAudio();fx('flip')}
},true)
const audioLayout=document.createElement('style')
audioLayout.textContent='@media(max-width:600px){header:has(#back:not([hidden])) output{display:none}header #sound{white-space:nowrap;min-height:40px}}'
document.head.append(audioLayout)
const links=[...$('dock').children], main=document.querySelector('main'),count=document.querySelector('output')
let inner=false,unlocked=false
function readyProjects(){
 ignoreClick=false;inner=true;mode='sealed';progress=0;drag=null;angle=0
 main.hidden=true;$('landing').className='inner';$('landing').hidden=false
 $('skip').textContent='Skip animation';$('open').textContent='Open projects ↗';$('open').hidden=$('hint').hidden=false
 lid.style.cssText=body.style.transform=body.style.opacity=pack.style.transform=''
 tear(0);$('open').focus({preventScroll:true})
}
$('back').onclick=()=>{
 if(!location.hash){location.assign('./');return}
 const previous=links.find(l=>l.hash===location.hash)
 history.replaceState(null,'',location.pathname+location.search)
 cleanup()
 mode='open';drag=null;$('landing').hidden=true
 select()
 previous?.focus({preventScroll:true})
}
function select(){
 $('back').hidden=false
 $('back').title=location.hash?'Back to cards':'Back to portfolio pack'
 if(!location.hash){count.hidden=true;
 main.hidden=true;$('choose').hidden=false;$('dock').classList.add('picker')
 links.forEach(l=>l.removeAttribute('aria-current'));return
 }
 $('choose').hidden=true;$('dock').classList.remove('picker')
 main.hidden=false
 const n=Math.max(0,links.findIndex(l=>l.hash===location.hash)),l=links[n],panel=$(l.hash.slice(1))
 links.forEach((link,i)=>{
 $(link.hash.slice(1)).hidden=i!==n
 if(i===n)link.setAttribute('aria-current','page')
 else link.removeAttribute('aria-current')
 })
 if(n===0&&!unlocked){count.hidden=true;return readyProjects()}
 panel.scrollTop=0
 count.hidden=false;count.textContent='0'+(n+1)+' / 05'
 panel.style.setProperty('--c',l.style.getPropertyValue('--c'))
 if(!reduce.matches&&n!==0){
 const b=l.getBoundingClientRect()
 panel.style.transformOrigin=b.left+b.width/2-panel.getBoundingClientRect().left+'px bottom'
 panel.animate([{transform:'perspective(1200px) translateY(85px) rotateY(82deg) scale(.22)',opacity:0},{transform:'perspective(1200px) translateY(0) rotateY(0) scale(1)',opacity:1}],{duration:490,easing:'cubic-bezier(.2,.74,.2,1)'})
 }
 paint(1,1)
}
function cleanup(){
 clearDeal()
 $('landing').classList.remove('unseal')
 main.style.cssText=$('projects').style.cssText=''
 $('projects').querySelector('h2').style.visibility=$('projects').querySelector('.packfoot').style.visibility=''
 $('flare').style.opacity=0
}
function finish(){
 cleanup()
 if(mode==='open')return
 if(inner)unlocked=true
 mode='open';drag=null;$('landing').hidden=true
 $('dock').hidden=$('dock').inert=main.hidden=count.hidden=false
 $('landing').classList.remove('tearing');if(!location.hash)$('dock').classList.add('picker')
 links.forEach(l=>l.getAnimations().forEach(a=>a.cancel()))
 select()
}
// Deal from the actual pack position into the responsive layout.
let deal=[],origin,skipDeal
const duration=3680
const rules=document.createElement('style')
rules.textContent=`
#landing.unseal #foil{position:relative;z-index:7;pointer-events:none}
#landing.unseal #intro{visibility:hidden}
#landing.inner.unseal{overflow:visible}
#dock.dealing a,.dealing .orbit{transition:none!important;rotate:none!important;will-change:transform;pointer-events:none}
#dock.dealing a{overflow:visible}
.deal-back{position:absolute;inset:-1px;z-index:100;display:grid;place-items:center;border-radius:6%;color:#ffe7a8;border:2px solid #ead092;background:radial-gradient(ellipse at 50% 50%,#394263,#171e36 65%),#171e36;box-shadow:inset 0 0 0 5px #162039,inset 0 0 0 6px #e2c48b,0 12px 26px #0006}
.deal-back:before{content:'✦';display:grid;place-items:center;width:57%;aspect-ratio:1;font:normal clamp(32px,5vw,74px) Georgia;border:1px solid #e6d097;border-radius:50%;background:repeating-conic-gradient(#ffd87d25 0 1deg,transparent 1deg 9deg)}
.deal-back:after{content:'';position:absolute;inset:9%;border:1px solid #e9d19788;border-radius:45%}
#skip-deal{position:fixed;bottom:3vh;right:4vw;z-index:14;padding:12px 18px;border:1px solid #ffffff45;border-radius:40px;color:white;background:#171717;cursor:pointer;font:13px system-ui}
`
document.head.append(rules)
function fan(){
 const dock=$('dock')
 if(!inner){dock.classList.add('picker');dock.hidden=false}
 else{main.style.opacity=1;paint(1,1)}
 const group=inner?slots:links
 const rotations=group.map(el=>parseFloat(getComputedStyle(el).rotate)||0)
 ;(inner?main:dock).classList.add('dealing')
 const b=pack.getBoundingClientRect()
 origin={x:b.left+b.width/2,y:b.top+b.height/2,w:pack.clientWidth}
 deal=group.map((el,i)=>{
 const end=inner?el.style.transform:''
 const brightness=el.style.filter
 el.style.transform='none'
 const r=el.getBoundingClientRect()
 const back=document.createElement('div')
 back.className='deal-back';back.setAttribute('aria-hidden','true')
 el.append(back)
 el.style.opacity=0;el.style.filter='none';el.style.zIndex=10-i
 return {el,back,end,brightness,rot:rotations[i],x:r.left+r.width/2,y:r.top+r.height/2,w:r.width}
 })
 skipDeal=document.createElement('button');skipDeal.id='skip-deal'
 skipDeal.textContent='Skip animation';skipDeal.onclick=finish
 document.body.append(skipDeal)
}
function drawDeal(t){
 const lift=smooth((t-480)/690),center=smooth((t-940)/570)
 
 const cx=origin.x+(innerWidth/2-origin.x)*center
 const cy=origin.y-origin.w*.47*lift+(innerHeight*.49-origin.y+origin.w*.47)*center
 deal.forEach(({el,back,end,brightness,rot,x,y,w},i)=>{
 const k=i-(deal.length-1)/2
 const flip=smooth((t-1450-i*(inner?340:220))/475)
 const move=smooth((t-1530-i*(inner?340:220))/660)
 const width=Math.min(origin.w*.81,innerHeight*.32,innerWidth*.48)
 const stackX=cx+(i*3)*(1-move),stackY=cy+i*3
 const dx=(stackX-x)*(1-move)
 const dy=(stackY-y)*(1-move)-Math.sin(move*Math.PI)*innerHeight*.065
 const scale=(width/w)*(1-move)+move+Math.sin(move*Math.PI)*.09
 const tilt=(origin.x>innerWidth*.6?8:0)*(1-center)+k*3*(1-move)+rot*move
 el.style.opacity=clamp((t-485)/105)
 el.style.transform='translate('+dx+'px,'+dy+'px) perspective(1050px) rotate('+tilt+'deg) rotateY('+(flip<.5?flip*180:(flip-1)*180)+'deg) scale('+scale+')'
 if(flip>=.5&&!back.dataset.played){back.dataset.played='1';fx('flip')}
 back.style.display=flip<.5?'grid':'none'
 if(inner){
 // Transition the project cards into their calculated orbit positions.
 const spread=Math.sin(i*step)*Math.min(innerWidth*.275,w*1.12)*move
 el.style.transform='translateX('+spread+'px) '+el.style.transform
 if(t>=2990&&!el.dataset.landing){
 el.dataset.landing='yes'
 el.animate([{transform:el.style.transform},{transform:end}],{duration:Math.max(1,duration-t),easing:'ease-in-out',fill:'forwards'})
 el.style.filter=brightness
 }
 }
 })
}
function clearDeal(){
 skipDeal?.remove()
 for(const {el,back,end,brightness} of deal){
 back.remove();delete el.dataset.landing
 el.getAnimations().forEach(a=>a.cancel())
 Object.assign(el.style,{transform:end,opacity:'',filter:brightness,zIndex:''})
 }
 deal=[]
 main.classList.remove('dealing');$('dock').classList.remove('dealing')
}
window.onhashchange=()=>{
 cleanup()
 if(!inner&&mode!=='open')return finish()
 mode='open';drag=null;$('landing').hidden=true;main.hidden=true
 select()
}
document.addEventListener('keydown',e=>{if(!$('dock').inert&&!dialog.open&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&/^[1-5]$/.test(e.key))links[+e.key-1].click()})
function release(){
 if(mode!=='sealed')return
 
 if(!inner){$('landing').classList.add('tearing');fan()}
 else{
 main.hidden=false;main.style.cssText='position:fixed;left:0;right:0;top:var(--head);pointer-events:none;opacity:0'
 $('projects').style.cssText='border-color:transparent;background:none;box-shadow:none'
 $('projects').querySelector('h2').style.visibility=$('projects').querySelector('.packfoot').style.visibility='hidden'
 }
 if(inner)fan()
 mode='opening';start=performance.now();drag=null;$('landing').classList.add('unseal');unlockAudio();fx('tear')
}
$('open').onclick=release;$('skip').onclick=finish
function startTear(e){
 if(mode!=='sealed'||drag!==null||e.isPrimary===false||e.button!==0)return
 ignoreClick=false;unlockAudio()
 const r=seam.getBoundingClientRect()
 if(e.currentTarget===pack&&e.clientY>r.bottom+8)return
 cancelAnimationFrame(returnFrame);progress=0
 const rect=e.currentTarget===pack?r:e.currentTarget.getBoundingClientRect()
 reverse=e.clientX>rect.left+rect.width/2
 drag={id:e.pointerId,x:e.clientX,width:Math.max(1,rect.width),moved:false}
 e.currentTarget.setPointerCapture(e.pointerId)
 tear(0)
}
function follow(e){
 if(!drag||e.pointerId!==drag.id)return
 const dx=e.clientX-drag.x
 if(!drag.moved&&Math.abs(dx)<4)return
 drag.moved=true
 reverse=dx<0
 progress=clamp(Math.abs(dx)/drag.width)
 tear(progress)
 if(progress>=.92&&e.pointerType==='mouse'){ignoreClick=true;release()}
}
function endTear(e){
 if(!drag||drag.id!==e.pointerId)return
 const moved=drag.moved
 drag=null;ignoreClick=moved||e.type!=='pointerup'
 if(e.type==='pointerup'&&progress>=.35)return release()
 const from=progress,stamp=performance.now()
 function restore(now){
 if(mode!=='sealed'||drag)return
 progress=from*(1-smooth((now-stamp)/190))
 tear(progress)
 if(progress>0)returnFrame=requestAnimationFrame(restore)
 }
 restore(stamp)
}
for(const surface of [pack,$('hint')]){
 surface.onpointerdown=startTear
 surface.onpointermove=follow
 surface.onpointerup=surface.onpointercancel=surface.onlostpointercapture=endTear
 surface.onclick=()=>{if(!ignoreClick)release();ignoreClick=false}
}
function move(d){angle=(Math.round(angle/step)-d)*step;paint(1,1)}
$('next').onclick=()=>move(1);$('prev').onclick=()=>move(-1)
function paint(fan,exit,t=5000){
 const chosen=(Math.round(-angle/step)%slots.length+slots.length)%slots.length
 const width=deck.clientWidth,r=Math.max(0,(width-slots[0].offsetWidth*.75)*.46)
 slots.forEach((s,i)=>{
 const a=angle+i*step,d=(1+Math.cos(a))/2,x=Math.sin(a),lift=ease((t-520-i*200)/920)
 const spread=small.matches?.36:1,fanSide=Math.sin(i*step)
 const dx=fanSide*r*.78*fan*spread*(1-exit)+r*x*exit
 const dy=10-10*lift-13*Math.sin(lift*Math.PI)+(i?2:-4)*fan*(1-exit)+(d-1)*6*exit
 s.style.transform='translate('+dx+'px,'+dy+'%) rotate('+(fanSide*13*fan*(1-exit))+'deg) scale('+(.78+.22*lift-(1-d)*.38*exit)+') perspective(950px) rotateY('+(-x*23*exit)+'deg)'
 s.style.zIndex=Math.round(100*d)
 s.style.filter='brightness('+(1-(1-d)*exit*.53)+')'
 s.style.opacity=clamp((t-480-i*170)/180)
 })
 const title=data[chosen][0];if($('caption').textContent!==title)$('caption').textContent=title
}
function frame(now){
 const dt=now-last;last=now
 if(mode==='opening'){
 const t=Math.max(0,now-start),fly=smooth((t-525)/365)
 if(t<900)tear(progress+(1-progress)*clamp(t/560))
 lid.style.transform='translate3d('+(fly*(reverse?-10:10))+'%,'+(-fly*16)+'%,0) rotate('+(fly*(reverse?-10:10))+'deg)'
 lid.style.opacity=1-fly
 body.style.transform='translateY('+(smooth((t-590)/780)*89)+'%)'
 body.style.opacity=1-smooth((t-790)/470)
 drawDeal(t)
 $('flare').style.transform='translateY('+(-pack.clientHeight*.417)+'px) scaleX('+ease((t-130)/430)+')'
 $('flare').style.opacity=.58*Math.sin(Math.PI*clamp((t-130)/660))

 if(t>=duration)finish()
 }else if(mode==='open'){
 angle=(angle+dt*Math.PI/12000)%(2*Math.PI)
 if(!main.hidden&&!$('projects').hidden)paint(1,1)
 }
 requestAnimationFrame(frame)
}
reduce.onchange=()=>{if(reduce.matches&&mode==='opening')finish()}
if(reduce.matches)$('open').setAttribute('aria-description','Plays a card animation. Choose Skip to cards for instant access.')
tear(0);if(location.hash)finish()
requestAnimationFrame(frame)




