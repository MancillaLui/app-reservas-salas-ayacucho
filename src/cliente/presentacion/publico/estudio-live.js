// Un único motor por montaje. El audio solo arranca por acción del usuario.
/** @param {HTMLElement} root */
export function iniciarEstudio(root) {
const controller=new AbortController();
const {signal}=controller;
const copy=root.parentElement.querySelector('#salas .titulo-seccion>p');
const original=copy?.textContent;
let frame;
const $=s=>root.querySelector(s);
const beat=$('.beat'), stage=$('.hero'), canvas=$('canvas'), pen=canvas.getContext('2d');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const names=['Bombo','Caja','Platillo','Tom'],keys='ASDF';
const initial=['10010010','00100010','10101011','00000100'];
let score=initial.slice(),ctx,bus,noise,playing=false,step=0,timer;
const pads=[],rows=[],meters=[],labels=[];
for(let i=0;i<44;i++){
 const bar=document.createElement('i');
 bar.style.height=6+Math.abs(Math.sin(i*3.85)*Math.cos(i*.21))*31+'px';
 $('.wave').append(bar);meters.push(bar);
}
function sound(){
 if(!ctx){
  ctx=new AudioContext();
  bus=ctx.createGain();bus.gain.value=.38;bus.connect(ctx.destination);
  noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.32),ctx.sampleRate);
  const a=noise.getChannelData(0);
  for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
 }
 if(ctx.state==='suspended')ctx.resume();
}
function drum(i){
 const t=ctx.currentTime;
 const len=[.34,.17,.08,.31][i];
 const gain=ctx.createGain();
 gain.gain.setValueAtTime([.95,.54,.23,.72][i],t);
 gain.gain.exponentialRampToValueAtTime(.0001,t+len);
 gain.connect(bus);
 if(i!==2){
  const osc=ctx.createOscillator();
  osc.frequency.setValueAtTime([164,230,0,235][i],t);
  osc.frequency.exponentialRampToValueAtTime([48,146,1,98][i],t+len*.28);
  osc.connect(gain);osc.start(t);osc.stop(t+len);
 }
 if(i===1||i===2){
  const n=ctx.createBufferSource(),f=ctx.createBiquadFilter();
  n.buffer=noise;f.type='highpass';f.frequency.value=i===1?1200:6800;
  n.connect(f).connect(gain);n.start(t);n.stop(t+len);
 }
}
function flash(el){
 el.classList.add('hit');clearTimeout(el.end);
 el.end=setTimeout(()=>el.classList.remove('hit'),145);
}
function hit(i){
 sound();drum(i);flash(pads[i]);flash(labels[i]);
 strength=Math.max(strength,[1,.66,.34,.8][i]);
 if(!reduce.matches&&stage.getBoundingClientRect().bottom>0)bursts.push({x:w*(.56+i*.094),y:h*.49,start:performance.now(),i});
}
function cell(r,c){
 const el=rows[r][c],on=score[r][c]==='1';
 el.classList.toggle('on',on);el.setAttribute('aria-pressed',String(on));
}
names.forEach((name,i)=>{
 const pad=document.createElement('button');
 const key=document.createElement('kbd');key.textContent=keys[i];pad.append(key,name);
 pad.onclick=()=>hit(i);$('.pads').append(pad);pads.push(pad);
 const label=document.createElement('button');
 label.className='name';const shortcut=document.createElement('b'),caption=document.createElement('span');shortcut.textContent=keys[i];caption.textContent=name;label.append(shortcut,caption);
 label.setAttribute('aria-label','Tocar '+name);label.onclick=pad.onclick;
 $('.grid').append(label);labels.push(label);rows.push([]);
 for(let j=0;j<8;j++){
  const el=document.createElement('button');
  el.setAttribute('aria-label',name+' · paso '+(j+1));
  el.onclick=()=>{
   const s=score[i];
   score[i]=s.slice(0,j)+(s[j]==='1'?'0':'1')+s.slice(j+1);
   cell(i,j);if(!playing&&score[i][j]==='1')hit(i);
  };
  $('.grid').append(el);rows[i].push(el);cell(i,j);
 }
});
let nextTime=0; function tick(){
 rows.forEach((row,i)=>{
  row.forEach((el,j)=>el.classList.toggle('now',j===step));
  if(score[i][step]==='1')hit(i);
 });
 step=(step+1)%8;
 nextTime=Math.max(nextTime,performance.now()-35)+30000/Number($('input').value);timer=setTimeout(tick,nextTime-performance.now());
}
function toggle(){
 playing=!playing;step=0;
 if(playing){sound();nextTime=performance.now();tick()}
 else{clearTimeout(timer);root.querySelectorAll('.now').forEach(el=>el.classList.remove('now'))}
 beat.setAttribute('aria-pressed',String(playing));
 beat.setAttribute('aria-label',beat.title=playing?'Detener ritmo':'Reproducir ritmo de batería');
 beat.querySelector('path').setAttribute('d',playing?'M4 3h4v14H4zm8 0h4v14h-4z':'M4 2L18 10 4 18Z');
 $('.start').textContent=playing?'Detener':'Reproducir';
}
beat.onclick=$('.start').onclick=toggle;
$('input').oninput=e=>$('output').value=e.target.value+' BPM';
$('.reset').onclick=()=>{
 score=initial.slice();$('input').value=108;$('output').value='108 BPM';
 rows.forEach((row,i)=>row.forEach((el,j)=>cell(i,j)));
};
window.addEventListener('keydown',e=>{
 if(e.target.closest?.('input,textarea,select,[contenteditable]')||root.getBoundingClientRect().bottom<=0)return;
 if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
 const i=keys.indexOf(e.key.toUpperCase());if(i>=0)hit(i);
},{signal});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)toggle()},{signal});
if(copy && original && !reduce.matches){
 const words=original.split(' ').map(word=>{
  const span=document.createElement('span');
  span.textContent=word+' ';
  return span;
 });
 copy.replaceChildren(...words);
 const paint=()=>{
  const fraction=(innerHeight-copy.getBoundingClientRect().top)/(innerHeight*.32);
  words.forEach((word,index)=>word.style.color=index/words.length<fraction?'#fff':'#a7b4cd');
 };
 window.addEventListener('scroll',paint,{passive:true,signal});
 paint();
}
let w,h,x=0,y=0,active=false,strength=0,bursts=[],last=0;
const title=$('h1 em');
const letters=[...title.textContent].map(ch=>{
 const l=document.createElement('span');l.textContent=ch===' '?'\u00a0':ch;return l;
});title.replaceChildren(...letters);
function resize(){
 last=0;w=stage.clientWidth;h=stage.clientHeight;
 const scale=Math.min(devicePixelRatio,2);
 canvas.width=w*scale;canvas.height=h*scale;pen.setTransform(scale,0,0,scale,0,0);
}
const observer=new ResizeObserver(resize);observer.observe(stage);resize();
function point(e){
 if(reduce.matches)return;
 const box=stage.getBoundingClientRect();
 x=e.clientX-box.left;y=e.clientY-box.top;active=true;
 stage.style.setProperty('--shift',(x/w-.5)*-18+'px');
 stage.style.setProperty('--dy',(y/h-.5)*-12+'px');
 const bounds=title.getBoundingClientRect();
 letters.forEach((l,i)=>{
  const d=Math.hypot(x-(bounds.left+(i+.5)*bounds.width/letters.length),e.clientY-bounds.top-bounds.height/2);
  l.style.transform='translateY('+(-13*Math.exp(-d*d/3200))+'px)';
 });
}
stage.addEventListener('pointermove',point,{signal});
stage.addEventListener('pointerleave',()=>{
 active=false;stage.style.removeProperty('--shift');stage.style.removeProperty('--dy');
 letters.forEach(el=>el.style.transform='');
},{signal});
function draw(now){
 if(signal.aborted)return;
 frame=requestAnimationFrame(draw);
 if(now-last<30||stage.getBoundingClientRect().bottom<=0||reduce.matches&&last>0)return;
 last=now;pen.clearRect(0,0,w,h);
 const small=w<=680,base=small?198:h*.52;
 const start=small?0:w*.41,range=w-start,t=reduce.matches?0:now*.002;
 const amp=small?18:Math.min(h*.052,48);
 const px=active?x:start+range*.53;
 const grad=pen.createLinearGradient(start,0,w,0);
 grad.addColorStop(0,'#d0ff4900');grad.addColorStop(.26,'#ceff56');
 grad.addColorStop(.63,'#ebffbd');grad.addColorStop(1,'#d1ff5200');
 pen.strokeStyle=grad;
 for(let k=0;k<9;k++){
  pen.beginPath();pen.globalAlpha=k===0?.96:.32;pen.lineWidth=k===0?1.9:.85;
  for(let u=0;u<=range;u+=2){
   const v=u/range,d=start+u-px;
   const near=Math.exp(-d*d/(small?2600:9600)),envelope=Math.sin(v*Math.PI);
   const offset=active?Math.max(-amp*2,Math.min(amp*2,y-base))*near:0;
   const wave=(Math.sin(24*v-t+k*.22)+.42*Math.sin(56*v+t*1.3-k*.36))*(.45+.55*Math.sin(v*9+t*.55));
   pen.lineTo(start+u,base+offset+amp*envelope*(wave*(.85+near*.66+strength)+.45*Math.sin(11*v+t+k*.3)));
  }
  pen.stroke();
 }
 pen.globalAlpha=1;
 if(active&&!small){
  const glow=pen.createRadialGradient(x,y,0,x,y,115);
  glow.addColorStop(0,'#ccff522b');glow.addColorStop(1,'#ccff5200');
  pen.fillStyle=glow;pen.fillRect(x-115,y-115,230,230);
  pen.strokeStyle='#d2ff50aa';pen.lineWidth=1;
  pen.beginPath();pen.arc(x,y,16+strength*10,0,Math.PI*2);pen.stroke();
 }
 bursts=bursts.filter(b=>now-b.start<630);
 for(const b of bursts){
  const a=(now-b.start)/630;pen.globalAlpha=1-a;pen.fillStyle='#d2ff50';pen.strokeStyle='#d2ff50';
  const bx=small?w*(.16+b.i*.22):b.x;
  for(let i=0;i<18;i++){
   const angle=i*2.39996,r=(25+95*a)*(1+(i%3)*.25);
   pen.beginPath();pen.arc(bx+Math.cos(angle)*r,base+Math.sin(angle)*r,Math.max(0,2.7*(1-a)),0,7);pen.fill();
  }
 }
 if(!reduce.matches)meters.forEach((el,i)=>el.style.transform='scaleY('+(1+strength*.78*Math.sin(i*3.8+t))+')');
 strength*=.83;pen.globalAlpha=1;
}
frame=requestAnimationFrame(draw);

return ()=>{
 controller.abort();
 if(copy&&original)copy.textContent=original;
 observer.disconnect();
 cancelAnimationFrame(frame);
 clearTimeout(timer);
 if(ctx) void ctx.close();
 for(const el of [...pads,...labels])clearTimeout(el.end);
 for(const selector of ['.wave','.pads','.grid'])$(selector).replaceChildren();
 title.textContent='Tu sonido.';
 beat.onclick=$('.start').onclick=$('.reset').onclick=$('input').oninput=null;
};
}
