import {Arena} from './arena.js';
import {Camera} from './camera.js';
import {Sound} from './audio.js';

const $ = id => document.getElementById(id);
const show = (id,on) => { $(id).hidden = !on; };
const label = (id,v) => { if ($(id).textContent !== String(v)) $(id).textContent = v; };
const six = v => String(v).padStart(6,'0');
const save = (key,v) => {try {localStorage.setItem('neon-slash.'+key,v)} catch {}};
const read = key => {try {return localStorage.getItem('neon-slash.'+key)} catch {return null}};
const sound = new Sound();
const arena = new Arena($('field'), (name,combo) => sound.play(name,combo));
let phase='menu', isCam=false, light=false, readyAt=0, count=0, lastCount=0, lastSeen=0, lastUp=0, upSince=0, resumeFrom='';
let best = Number(read('best')) || 0;
let audible = read('sound')!=='off';
let previous=0;
const camera = new Camera($('video'),{
  status: text => label('status',text),
  progress: amount => { $('percent').style.transform='scaleX('+amount+')'; },
  ready: mode => {
    light=mode;
    if (phase !== 'load' && phase !== 'setup') return;
    readyAt=performance.now(); upSince=lastUp=0;
    setPhase('setup');
    label('badge',light?'轻量动作检测':'等待双手入镜');
    label('gesture',light?'举手挥动，准备开始':'举起任意一只手，保持 1 秒');
    label('advice',light?'保持设备稳定，挥手划过晶体':'向后退一点，让肩膀和双手出现在画面中');
  },
  hands: points => {
    if(!['setup','count','play'].includes(phase))return;
    const now=performance.now();
    for(const id of [0,1]) if(!points.some(p=>p.id===id)) arena.release(id);
    for(const p of points) arena.point(p.id,p.x,p.y,now);
    if(points.length) lastSeen=now;
    if(phase!=='setup')return;
    if(!light)label('badge',points.length===2?'双手已识别':points.length?'单手已识别':'等待双手入镜');
    if(points.some(p=>p.raised)){
      if(!upSince || now-lastUp>280) upSince=now;
      lastUp=now;
      const progress=(now-upSince)/(light?650:1000);
      $('start').style.background='linear-gradient(90deg, #fff '+progress*100+'%, var(--lime) 0)';
      if(progress>=1)begin();
    } else if(now-lastUp>250){
      upSince=0;
      $('start').style.background='';
    }
  },
  error: hint => {
    sound.music(false);
    setPhase('error');
    panel('CAMERA','摄像头未连接',hint,'重新连接',startCam,'鼠标 / 触屏试玩',manual);
  }
});

function setPhase(next) {
  phase=next;
  document.body.dataset.phase=next;
  document.body.classList.toggle('usingCam',isCam);
  show('loader',next==='load');
  show('setup',next==='setup');
  show('countdown',next==='count');
  show('back',next==='setup');
  show('hud',['count','play','paused'].includes(next));
  show('hold',next==='count'||next==='play');
  show('lost',false);
  show('dialog',false);
  $('menu').inert=next!=='menu';
  document.querySelector('header').inert=false;
  arena.clearInput();
}
function panel(kicker,title,message,accept,action,other,action2){
  show('dialog',true);
  $('menu').inert=true;
  document.querySelector('header').inert=true;
  label('kicker',kicker);label('heading',title);label('message',message);
  show('message',!!message);
  show('results',phase==='end');
  show('rules',phase==='menu');
  show('other',!!other);show('home',phase!=='menu' && phase!=='paused');
  show('close',phase==='menu'||phase==='error');
  label('accept',accept);$('accept').onclick=action;
  label('other',other||'');$('other').onclick=action2||null;
  $('dialog').firstElementChild.scrollTop=0;
  $('accept').focus({preventScroll:true});
}
function home(){
  camera.stop();
  sound.music(false);
  isCam=false;light=false;
  setPhase('menu');label('record',six(best));
}
function startCam(){
  sound.unlock();sound.music(false);sound.play('select');
  isCam=true;light=false;arena.reset();
  setPhase('load');
  arena.tick(0,performance.now(),false,true);
  $('start').style.background='';
  readyAt=performance.now();
  show('lite',false);
  camera.start();
}
function manual(){
  camera.stop();isCam=false;light=false;
  sound.unlock();sound.music(false);
  begin();
}
function begin(){
  arena.reset();
  setPhase('count');count=3;lastCount=0;
  label('tip',isCam?'挥动双手，切碎晶体':'移动鼠标或滑动手指，切碎晶体');
  hud();
}
function hud(){
  label('score',six(arena.score));
  label('time',Math.ceil(arena.remaining));
  $('time').classList.toggle('final',arena.remaining<=10);
  $('timer').style.transform='scaleX('+(arena.remaining/60)+')';
  label('combo',arena.combo>1?arena.combo+' 连击':'');
  label('boost',arena.boost>0?'双倍得分 ×2　'+Math.ceil(arena.boost)+' 秒':'');
}
function pause(){
  if(phase!=='play'&&phase!=='count')return;
  resumeFrom=phase;
  setPhase('paused');
  sound.music(false);sound.play('pause');
  panel('PAUSE','游戏暂停',isCam?'摄像头仍在使用，返回主页即可关闭。':'','继续游戏',resume,'返回主页',home);
}
function resume(){
  sound.unlock();setPhase(resumeFrom);
  lastSeen=performance.now();
  if(phase==='play')sound.music(true);
}
function finish(){
  sound.music(false);camera.stop();
  const record=arena.score>best;
  if(record){best=arena.score;save('best',best)}
  sound.play(record?'record':'end');
  setPhase('end');
  label('total',six(arena.score));label('hits',arena.hits);label('chain',arena.maxCombo);label('best',best);
  panel(record?'NEW RECORD':'TIME UP',record?'刷新最高分！':'挑战结束','','再玩一局',isCam?startCam:manual,isCam?'鼠标 / 触屏试玩':'开启体感游戏',isCam?manual:startCam);
}
function icon(id,href,title){
  $(id).querySelector('use').setAttribute('href','#'+href);
  $(id).title=title;$(id).setAttribute('aria-label',title);
}
function muted(){
  icon('mute',audible?'on':'off',audible?'关闭声音':'开启声音');
  if(audible!==sound.enabled)sound.enable(audible);
}
$('mute').onclick=()=>{
  audible=!audible;save('sound',audible?'on':'off');muted();
  if(audible)sound.play('select');
};
show('expand',document.fullscreenEnabled);
$('expand').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();
  else await document.documentElement.requestFullscreen()}catch{show('expand',false)}
};
document.addEventListener('fullscreenchange',()=>{
  const full=!!document.fullscreenElement;
  icon('expand',full?'small':'full',full?'退出全屏':'全屏游戏');
});
$('camera').onclick=startCam;
$('manual').onclick=manual;
$('lite').onclick=()=>camera.fallback();
$('switch').onclick=()=>camera.fallback();
$('back').onclick=$('close').onclick=home;
for(const el of document.querySelectorAll('[data-action="home"]'))el.onclick=home;
$('start').onclick=begin;
$('guide').onclick=()=>{
  for(const [id,kind] of [['gem','lime'],['gold','gold'],['bomb','bomb']]){
    if(!$(id).src)$(id).src=arena.sprites[kind].toDataURL();
  }
  panel('HOW TO PLAY','玩法说明','','知道了',home);
};
$('hold').onclick=pause;
window.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||e.repeat)return;
  if(phase==='paused')resume();
  else if(phase==='play'||phase==='count')pause();
  else home();
});
function resize(){arena.resize($('app').clientWidth,$('app').clientHeight)}
new ResizeObserver(resize).observe($('app'));
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){
    if(phase==='load'||phase==='setup')home();
    else pause();
  }
});
window.addEventListener('pagehide',home);
const canvas=$('field');
function point(e){
  if(!isCam && (phase==='play'||phase==='count')){
    arena.point(e.pointerId,e.clientX,e.clientY,performance.now());
  }
}
canvas.onpointerdown=e=>{
  if(!isCam)canvas.setPointerCapture(e.pointerId);
  point(e);
};
canvas.onpointermove=point;
canvas.onpointercancel=canvas.onpointerleave=e=>arena.release(e.pointerId);
canvas.onpointerup=e=>{if(e.pointerType!=='mouse')arena.release(e.pointerId)};
canvas.oncontextmenu=e=>e.preventDefault();
for(let i=0;i<26;i++){
  const mote=document.createElement('i');
  mote.style.cssText='left:'+Math.random()*95+'%;top:'+Math.random()*112+'%;animation-delay:-'+Math.random()*8+'s;animation-duration:'+(4+Math.random()*5)+'s';
  if(i%3)mote.style.background='#c994ff';
  $('sparks').append(mote);
}
function frame(now){
  const dt=Math.min(.15,(now-previous)/1000);
  previous=now;
  if(phase==='load')show('lite',camera.playing && now-readyAt>2200);
  if(isCam && ['setup','count','play'].includes(phase))camera.update(now);
  if(phase==='count'){
    count-=dt;
    if(count<=0){
      setPhase('play');lastSeen=now;sound.play('go');sound.music(true);
    }else if(Math.ceil(count)!==lastCount){
      lastCount=Math.ceil(count);label('num',lastCount);sound.play('tick');
      if(!arena.reduce)$('num').animate([{transform:'scale(1.25)',opacity:.45},{transform:'scale(1)',opacity:1}],{duration:230});
    }
  }
  if(['setup','count','play'].includes(phase)){
    const lost=isCam&&!light&&phase==='play'&&now-lastSeen>1700;
    show('lost',lost);
    arena.tick(dt,now,phase==='play'&&!lost,isCam);
    if(phase==='play'){
      hud();
      if(arena.done)finish();
    }
  }
  requestAnimationFrame(frame);
}
muted();home();requestAnimationFrame(frame);
