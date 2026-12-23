const $=id=>document.getElementById(id),deck=document.querySelector('section'),pack=$('pack'),lid=$('lid'),body=$('body'),reduce=matchMedia('(prefers-reduced-motion: reduce)'),small=matchMedia('(max-width: 680px)')
const slots=[...deck.children].map((c,i)=>{
 const w=document.createElement('div');w.className='orbit';deck.append(w);w.append(c)
 c.onfocus=()=>{if(c.matches(':focus-visible'))angle=-i*step}

 return w
})
const strips=[],step=2*Math.PI/3,clamp=t=>Math.max(0,Math.min(t,1)),ease=t=>1-(1-clamp(t))**3,smooth=t=>clamp(t)**2*(3-2*clamp(t))
let mode='sealed',angle=0,progress=0,start=0,drag=null,last=0,ac,enabled=false,lastSound=-1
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
function sound(noise,freq=600){
 if(!enabled||!ac)return
 const g=ac.createGain(),t=ac.currentTime
 let src
 if(noise){src=ac.createBufferSource();let buf=ac.createBuffer(1,ac.sampleRate*.46,ac.sampleRate),a=buf.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=(Math.random()-.5)*(.1+Math.sin(i*.0017)**8);src.buffer=buf}
 else{src=ac.createOscillator();src.frequency.value=freq}
 g.gain.setValueAtTime(noise?.23:.045,t);g.gain.exponentialRampToValueAtTime(.0001,t+(noise?.65:.36));src.connect(g).connect(ac.destination);src.start();src.stop(t+.7)
}
$('sound').onclick=()=>{ac??=new AudioContext();enabled=!enabled;enabled?ac.resume():ac.suspend();$('sound').textContent=enabled?'Sound on':'Sound off';$('sound').setAttribute('aria-pressed',enabled);sound(false)}

const links=[...$('dock').children], main=document.querySelector('main'),count=document.querySelector('output')
let inner=false,unlocked=false
function readyProjects(){
 ignoreClick=false;inner=true;mode='sealed';progress=0;lastSound=-1;drag=null;angle=0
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
 $('landing').classList.remove('unseal')
 main.style.cssText=$('projects').style.cssText=''
 $('projects').querySelector('h2').style.visibility=$('projects').querySelector('.packfoot').style.visibility=''
 $('flare').style.opacity=0
}
function finish(){
 cleanup()
 if(mode==='open')return
 if(inner)unlocked=true
 mode='open';drag=null;$('landing').hidden=$('sound').hidden=true
 $('dock').hidden=$('dock').inert=main.hidden=count.hidden=false
 $('landing').classList.remove('tearing');if(!location.hash)$('dock').classList.add('picker')
 links.forEach(l=>l.getAnimations().forEach(a=>a.cancel()))
 select()
}
function fan(){
 $('dock').classList.add('picker');$('dock').hidden=false
 links.forEach((link,i)=>{
 const r=link.getBoundingClientRect(),k=i-2
 const x=innerWidth/2-r.left-r.width/2,y=innerHeight*.47-r.top-r.height/2
 const scale=Math.min(innerWidth/(r.width*5.9),innerHeight/(r.height*2.4),2)
 link.animate([
 {transform:'translate('+x+'px,'+(y+70)+'px) scale(.78)',opacity:0},
 {offset:.25,transform:'translate('+x+'px,'+(y-50)+'px) scale('+scale+')',opacity:1},
 ...[.54,.72].map(offset=>({offset,transform:'translate('+(x+k*r.width*scale*1.03)+'px,'+(y+k*k*8)+'px) rotate('+(k*8)+'deg) scale('+scale+')'})),
 {transform:'none',opacity:1}],{duration:2200,delay:520+50*i,fill:'both',easing:'ease-in-out'})
 })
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
 if(reduce.matches)return finish()
 if(!inner){$('landing').classList.add('tearing');fan()}
 else{
 main.hidden=false;main.style.cssText='position:fixed;left:0;right:0;top:var(--head);pointer-events:none;opacity:0'
 $('projects').style.cssText='border-color:transparent;background:none;box-shadow:none'
 $('projects').querySelector('h2').style.visibility=$('projects').querySelector('.packfoot').style.visibility='hidden'
 }
 mode='opening';start=performance.now();drag=null;$('landing').classList.add('unseal');sound(true)
}
$('open').onclick=release;$('skip').onclick=finish
function startTear(e){
 if(mode!=='sealed'||drag!==null||e.isPrimary===false||e.button!==0)return
 ignoreClick=false
 if(reduce.matches)return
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
 if(progress>=.92){ignoreClick=true;release()}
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
 const chosen=(Math.round(-angle/step)%3+3)%3
 const width=deck.clientWidth,r=Math.max(0,(width-slots[0].offsetWidth*.75)*.46)
 slots.forEach((s,i)=>{
 const a=angle+i*step,d=(1+Math.cos(a))/2,x=Math.sin(a),lift=ease((t-520-i*200)/920)
 const spread=small.matches?.36:1
 const dx=(i===2?-1:i)*r*.78*fan*spread*(1-exit)+r*x*exit
 const dy=10-10*lift-13*Math.sin(lift*Math.PI)+(i?2:-4)*fan*(1-exit)+(d-1)*6*exit
 s.style.transform='translate('+dx+'px,'+dy+'%) rotate('+((i===2?-1:i)*13*fan*(1-exit))+'deg) scale('+(.78+.22*lift-(1-d)*.38*exit)+') perspective(950px) rotateY('+(-x*23*exit)+'deg)'
 s.style.zIndex=Math.round(100*d)
 s.style.filter='brightness('+(1-(1-d)*exit*.53)+')'
 s.style.opacity=clamp((t-480-i*170)/180)
 })
 const title=data[chosen][0];if($('caption').textContent!==title)$('caption').textContent=title
}
function frame(now){
 const dt=now-last;last=now
 if(mode==='opening'){
 const t=now-start,fly=smooth((t-525)/365)
 if(t<900)tear(progress+(1-progress)*clamp(t/560))
 lid.style.transform='translate3d('+(fly*(reverse?-10:10))+'%,'+(-fly*16)+'%,0) rotate('+(fly*(reverse?-10:10))+'deg)'
 lid.style.opacity=1-fly
 body.style.opacity=1-smooth((t-630)/490)
 $('flare').style.transform='translateY('+(-pack.clientHeight*.417)+'px) scaleX('+ease((t-130)/430)+')'
 $('flare').style.opacity=.58*Math.sin(Math.PI*clamp((t-130)/660))
 if(inner&&t>480){main.style.opacity=1;paint(ease((t-760)/970),smooth((t-2120)/1030),t)}
 if(t>720&&lastSound<2&&t>720+(lastSound+1)*270){lastSound++;sound(false,[523,659,784][lastSound])}
 if(t>=3160)finish()
 }else if(mode==='open'){
 angle=(angle+dt*Math.PI/12000)%(2*Math.PI)
 if(!main.hidden&&!$('projects').hidden)paint(1,1)
 }
 requestAnimationFrame(frame)
}
reduce.onchange=()=>{if(reduce.matches&&mode==='opening')finish()}
tear(0);if(location.hash)finish()
requestAnimationFrame(frame)


