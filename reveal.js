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
function tear(p){
 for(let i=0;i<32;i++){
 const u=clamp((p*1.33-i/32)/.33),lift=smooth(u),curve=Math.sin(Math.PI*u)
 const y=-(lift*(46-15*i/32)+curve*5)
 strips[i].style.transform='translate3d(0,'+y+'%,'+(curve*5)+'px) rotateY('+(curve*9)+'deg)'
 strips[i].style.filter='brightness('+(1+.45*curve)+')'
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
 inner=true;mode='sealed';progress=0;lastSound=-1;drag=null;angle=0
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
pack.onpointerdown=e=>{if(mode!=='sealed'||reduce.matches)return;let r=pack.getBoundingClientRect();if(e.clientY>r.top+r.height*.14)return;drag=e.clientX;pack.setPointerCapture(e.pointerId)}
pack.onpointermove=e=>{
 if(drag===null)return
 progress=clamp(Math.abs(e.clientX-drag)/pack.clientWidth);tear(progress);if(progress>.63)release()
}
pack.onpointerup=pack.onpointercancel=()=>{if(drag!==null){drag=null;if(progress>.2)release();else{progress=0;tear(0)}}}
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
 lid.style.transform='translate3d('+(fly*3)+'%,'+(-fly*4)+'%,0) rotate('+(fly*2)+'deg)'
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
pack.onclick=release
