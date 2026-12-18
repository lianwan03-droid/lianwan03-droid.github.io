// Coordinates are CSS pixels for input and effects, viewport fractions for flight paths.
const PI = Math.PI, TAU = PI * 2, rand = (a,b) => a + (b-a)*Math.random();
const clamp = (n,lo,hi) => Math.min(hi,Math.max(lo,n));
const colors = {
  lime: ['#d4ff21','#83d400','#255b09','#f7ffb0'],
  violet: ['#b779ff','#8d26ff','#360583','#f3d3ff'],
  gold: ['#ffcc22','#ff8b06','#b44400','#fff9af'],
  bomb: ['#ff334d','#f91b3c','#7b0017','#ffd3d0']
};
function path(c,p,closed=true) {
  c.beginPath(); c.moveTo(p[0],p[1]);
  for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
  if(closed)c.closePath();
}
function fill(c,p,col) { path(c,p); c.fillStyle=col; c.fill(); }
function line(c,p,col,width=1) {
  path(c,p,false); c.lineWidth=width; c.strokeStyle=col; c.stroke();
}
function dot(c,x,y,r,col) {
  c.beginPath(); c.arc(x,y,r,0,TAU); c.fillStyle=col; c.fill();
}
function gradient(g,...stops) {
  for(const [at,color] of stops) g.addColorStop(at,color);
  return g;
}
function surface(w,h) {
  const b=document.createElement('canvas');
  b.width=Math.ceil(w); b.height=Math.ceil(h);
  return b;
}
function flare(c,x,y,r,col) {
  fill(c,[x,y-r,x+.115*r,y-.14*r,x+r*.71,y,x+.115*r,y+.14*r,x,y+r,
    x-.115*r,y+.14*r,x-r*.71,y,x-.115*r,y-.14*r],col);
}

// Paint the expensive glass facets once; each split half uses the original sprite.
function makeGem(kind) {
  const sprite=surface(400,400), c=sprite.getContext('2d');
  const [a,b,d,h]=colors[kind];
  c.translate(200,200);
  const glow=gradient(c.createRadialGradient(0,0,50,0,0,198),[0,a+'a6'],[.4,b+'46'],[1,b+'00']);
  dot(c,0,0,199,glow);
  if(kind==='bomb'){
    const spikes=[];
    for(let i=0;i<24;i++){
      const t=i*PI/12, r=i%2?75:111;
      spikes.push(Math.sin(t)*r,Math.cos(t)*r);
    }
    fill(c,spikes,d); c.strokeStyle=a; c.lineWidth=5; c.stroke();
    dot(c,0,0,83,a); dot(c,0,0,75,'#27051c');
    for(let i=0;i<12;i++){
      c.rotate(PI/6);
      fill(c,[-10,-76,0,-107,9,-76],a);
      fill(c,[-9,-74,-1,-100,0,-79],h);
    }
    dot(c,0,0,66,'#130b1c'); c.strokeStyle=b; c.lineWidth=4; c.stroke();
    c.rotate(.7854);
    c.shadowColor=a; c.shadowBlur=9;
    for(let i=0;i<2;i++) {
      c.fillStyle=a; c.fillRect(-51,-12,102,24);
      c.fillStyle='#fff4e9'; c.fillRect(-45,-7,90,14);
      c.rotate(PI/2);
    }
    return sprite;
  }
  const hex=[0,-100,87,-50,87,50,0,100,-87,50,-87,-50];
  fill(c,hex,d);
  c.shadowColor=a; c.shadowBlur=14; c.lineWidth=6; c.strokeStyle=a; c.stroke();
  c.shadowBlur=0;
  const facets=[h,a,b,d,b,a];
  for(let i=0;i<6;i++){
    const k=(2*i+2)%12, x=hex[i*2], y=hex[i*2+1], X=hex[k], Y=hex[k+1];
    fill(c,[x,y,X,Y,0,-3],facets[i]);
    fill(c,[x,y,X,Y,x*.45+X*.25,y*.45+Y*.25],i%2?'#ffffff55':'#15002744');
    fill(c,[x,y,x*.45+X*.25,y*.45+Y*.25,0,-3],i%2?'#1500273b':'#ffffff59');
    line(c,[x,y,0,-3],'#ffffffab',2);
  }
  fill(c,[-87,-50,0,-100,87,-50,0,-8],'#ffffff3b');
  line(c,[-87,-50,0,-3,87,-50],h,4);
  line(c,[0,-3,0,100],a,4);
  fill(c,[0,100,-87,50,-86,15,0,82],a+'6b');
  fill(c,[-83,-49,0,-98,55,-65,-80,-32],'#ffffff60');
  fill(c,[-83,-25,57,-66,69,-59,-83,-17],'#ffffff88');
  fill(c,[48,71,87,-13,87,9,69,60],h+'8a');
  path(c,hex); c.lineWidth=5; c.strokeStyle='#ffffffee'; c.stroke();
  c.scale(.87,.87); path(c,hex); c.lineWidth=2; c.strokeStyle=h; c.stroke();
  if(kind==='gold') {
    path(c,[7,-70,-47,9,-7,9,-18,68,47,-15,9,-15,35,-70]);
    c.strokeStyle='#58220a'; c.lineWidth=13; c.lineJoin='round'; c.stroke();
    c.fillStyle='#fff'; c.fill();
  }
  return sprite;
}

// Night skyline. A seeded source keeps the buildings stable across orientation changes.
function city(w,h,dpr){
  let seed=3442;
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const cache=surface(w*dpr,h*dpr), c=cache.getContext('2d');
  c.scale(dpr,dpr);
  const s=Math.min(w,h), x0=w*.5, y0=h*.413, floor=h*.72, r=s*.18;
  c.fillStyle=gradient(c.createLinearGradient(0,0,0,h),[0,'#060413'],[.33,'#210b46'],
    [.62,'#5b1483'],[.72,'#dc62da'],[.721,'#260b4c'],[1,'#080418']);
  c.fillRect(0,0,w,h);
  c.fillStyle=gradient(c.createRadialGradient(x0,y0,0,x0,y0,s*.61),
    [0,'#dc48ff96'],[.63,'#640bee20'],[1,'#18042200']);
  c.fillRect(0,0,w,floor);
  for(let i=0;i<225;i++){
    const x=rnd()*w,y=rnd()*floor;
    dot(c,x,y,rnd()*1.1,'#ebcaff6a');
    if(i%17===0)flare(c,x,y,rnd()*4+2,'#f5ddffab');
  }
  c.save(); c.beginPath(); c.arc(x0,y0,r,0,TAU); c.clip();
  c.fillStyle=gradient(c.createLinearGradient(0,y0-r,0,y0+r),[0,'#ffb3eb'],[.43,'#d35cff'],[1,'#8003ff']);
  c.fillRect(x0-r,y0-r,2*r,2*r);
  for(let i=0;i<11;i++){
    c.fillStyle='#401469'; c.fillRect(x0-r,y0+r*(i*.126-.39),2*r,r*(.014+.007*i));
  }
  c.restore();
  for(const size of [1.13,1.165,1.9]){
    c.beginPath(); c.arc(x0,y0,r*size,0,TAU); c.strokeStyle='#e2a6ff33'; c.lineWidth=1; c.stroke();
  }
  for(let i=0;i<27;i++){
    const x=rnd()*w,y=(.28+rnd()*.35)*h;
    fill(c,[x,y,x+s*rnd()*.4,y-s*.006,x+s*.1,y+1],'#ff95fe20');
  }
  for(let layer=0;layer<2;layer++){
    let y=h*.51;
    for(let x=-1;x<w;){
      const dx=(.022+rnd()*.055)*s, ny=h*(.58+.04*layer)-s*(rnd()*.08+.14*Math.abs(x/w-.5));
      fill(c,[x,floor,x,y,x+dx,ny,x+dx,floor],layer?'#301053':'#551c83');
      fill(c,[x,y,x+dx,ny,x+dx*.74,ny+s*.04],layer?'#401466':'#672696');
      x+=dx-.25; y=ny;
    }
  }
  for(let layer=0;layer<3;layer++){
    const unit=s/175;
    for(let x=-unit;x<w;){
      const cols=3+Math.floor(rnd()*8), bw=cols*unit*1.35;
      const edge=Math.pow(Math.abs(x/w-.5)*2,2);
      const y=floor-s*(.04+(.095+.21*edge)*rnd()+edge*.13)*(1.2-layer*.25);
      const col=['#38125e','#1d0b40','#100722'][layer];
      c.fillStyle=col; c.fillRect(x,y,bw,floor-y);
      if(rnd()>.52)c.fillRect(x+bw*.22,y-unit*3,bw*.63,unit*4);
      if(rnd()>.65){
        const tip=y-unit*(4+14*rnd());
        line(c,[x+bw*.38,y,x+bw*.38,tip],col,unit*.48);
        dot(c,x+bw*.38,tip,1.3,'#fc4bbd');
      }
      c.fillStyle='#a550ff55'; c.fillRect(x,y,bw,1);
      c.fillStyle='#ea68ff42'; c.fillRect(x<x0?x+bw-2:x,y,2,floor-y);
      for(let i=1;i<cols;i++){
        const cx=x+i*unit*1.35;
        if(i===1&&rnd()>.6){
          c.fillStyle=rnd()>.7?'#c7ff2996':'#ed5bffae';
          c.fillRect(cx,y+unit*2,unit*.47,(floor-y)*rnd()*.7);
        } else for(let cy=y+unit*2;cy<floor;cy+=unit*1.9){
          if(rnd()>.24)continue;
          c.fillStyle=rnd()>.9?'#ffd2fc9c':'#b561ff69';
          c.fillRect(cx,cy,unit*.72,unit*.79);
        }
      }
      x+=bw-unit*rnd();
    }
  }
  for(let i=-20;i<=20;i++){
    const dx=s*i*.168;
    line(c,[x0+dx*.065,floor,x0+dx,h],'#962cff77',1.1);
  }
  c.fillStyle=gradient(c.createLinearGradient(0,floor,0,h),[0,'#c262ff5e'],[.22,'#6300ff16'],[1,'#16032900']);
  c.fillRect(0,floor,w,h-floor);
  line(c,[0,floor,w,floor],'#c460ff',1.8);
  c.fillStyle=gradient(c.createLinearGradient(0,0,w,0),[0,'#070215b0'],[.4,'#03041200'],[.6,'#03041200'],[1,'#070215b0']);
  c.fillRect(0,0,w,h);
  return cache;
}

export class Arena {
  constructor(canvas,sound=()=>{}){
    this.canvas=canvas; this.c=canvas.getContext('2d');
    this.sound=sound;
    this.sprites=Object.fromEntries(Object.keys(colors).map(k=>[k,makeGem(k)]));
    this.hands=new Map();
    this.swings=[]; this.t=0;
    this.reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    this.reset();
    this.resize(canvas.clientWidth || innerWidth,canvas.clientHeight || innerHeight);
  }
  resize(width,height){
    if(!width||!height)return;
    const dpr=Math.min(window.devicePixelRatio||1,2,Math.sqrt(4300000/(width*height)));
    if(this.w===width&&this.h===height&&this.dpr===dpr)return;
    this.w=width; this.h=height; this.dpr=dpr;
    this.s=Math.min(width,height);
    this.canvas.width=Math.round(width*dpr); this.canvas.height=Math.round(height*dpr);
    this.c.setTransform(dpr,0,0,dpr,0,0);
    this.back=null;
    this.clearInput();
  }
  reset(){
    this.score=0; this.combo=0; this.maxCombo=0; this.hits=0;
    this.remaining=60; this.boost=0; this.next=0;
    this.wave=0; this.goldAt=10; this.bombAt=6;
    this.flash=0; this.targets=[]; this.effects=[]; this.clearInput();
  }
  get done(){return this.remaining<=0}
  clearInput(){this.hands.clear();this.swings.length=0}
  release(id){this.hands.delete(id)}
  point(id,x,y,time=performance.now()){
    if(!Number.isFinite(x+y+time))return;
    let hand=this.hands.get(id);
    if(!hand){
      hand={trail:[],color:id%2?'#b679ff':'#cdff27'};
      this.hands.set(id,hand);
    }
    const p={x,y,time}, a=hand.p;
    if(a&&time>=a.time){
      const dt=time-a.time, dist=Math.hypot(x-a.x,y-a.y);
      // A wrist needs to move far enough to ignore landmark jitter. Accept long
      // mouse strokes, but never bridge a camera tracking dropout.
      if(!this.camera || (dt<270 && dist<this.w*.67+this.h*.18)){
        const limit=this.camera?Math.max(2,this.s*.005,this.s*dt*.000145):.85;
        if(dist>limit)this.swings.push({a,p});
      }else hand.trail.length=0;
      if(dt>180)hand.trail.length=0;
    }
    hand.p=p;
    hand.trail.push(p);
    if(hand.trail.length>54)hand.trail.shift();
  }
  spawn(){
    const elapsed=60-this.remaining, difficulty=elapsed/60, i=this.wave++;
    const wide=this.w/this.h;
    const span=this.camera?clamp(.42/wide,.195,.31):.318;
    const gold=elapsed>=this.goldAt, bomb=!gold&&elapsed>=this.bombAt;
    if(gold)this.goldAt+=14;
    if(bomb)this.bombAt+=rand(4.4,6.5);
    const side=i%2?1:-1;
    const triple=elapsed>17&&wide>.84&&Math.random()<.28;
    const count=triple?3:bomb||i%3===1||elapsed>24&&Math.random()<.54?2:1;
    const lanes=count===1?[side*(i===0?.39:rand(.22,.92))]:
      count===2?[side*rand(.62,1),-side*rand(.62,1)]:[side*.98,0,-side*.98];
    const duration=(this.camera?3.12:2.83)-.65*difficulty;
    const upper=clamp(Math.max(110/this.h,.24),.24,.49);
    const peak=clamp(this.camera?.4:.34,upper,.52)+rand(-.038,.066);
    lanes.forEach((lane,j)=>{
      const kind=gold&&j===0?'gold':bomb&&j===count-1?'bomb':(i+j)%2?'violet':'lime';
      const drift=clamp(-lane*span*.28+rand(-.036,.036),-.102,.102);
      this.targets.push({kind,mid:.5+lane*span,drift,
        peak:clamp(peak+(j%2?.115:0),upper,.59),age:-j*.085,
        duration:duration+rand(-.1,.1),angle:rand(-.45,.45),spin:rand(.7,1.7)*(lane<0?1:-1)});
    });
    this.next=elapsed+(this.camera?1.92:1.66)-.61*difficulty+(count-1)*.16;
  }
  cut(o,a,p){
    const {x,y,r,kind}=o, angle=Math.atan2(p.y-a.y,p.x-a.x);
    const color=colors[kind][0], bomb=kind==='bomb';
    let points;
    if(bomb){
      this.combo=0; points=-50;
      this.flash=.26; this.flashColor='#ff1433';
      this.sound('bomb',0);
    }else{
      this.combo++; this.hits++;
      this.maxCombo=Math.max(this.maxCombo,this.combo);
      if(kind==='gold'){
        this.boost=5; this.flash=.2; this.flashColor=color;
      }
      points=(100+Math.min(10,this.combo-1)*10)*(this.boost>0?2:1);
      this.sound(kind==='gold'?'boost':'hit',this.combo);
      for(const direction of [-1,1]) {
        const speed=r*rand(3,5.3);
        this.effects.push({type:'half',x,y,angle,kind,r,direction,rotation:o.rotation,
          vx:-Math.sin(angle)*speed*direction,vy:Math.cos(angle)*speed*direction-r*3,
          t:0,life:.47});
      }
    }
    this.score=Math.max(0,this.score+points);
    this.effects.push({type:'slash',x,y,r,color,angle,t:0,life:.28});
    for(let i=0;i<(this.reduce?5:19);i++){
      const dir=rand(0,TAU), speed=r*rand(1.8,8.2);
      this.effects.push({type:'spark',x,y,angle:dir,r:r*rand(.054,.156),
        color:i%3?color:'#fff',vx:Math.cos(dir)*speed,vy:Math.sin(dir)*speed-r*2,
        t:0,life:rand(.27,.57)});
    }
    this.effects.push({type:'text',x,y,r,color,points,t:0,life:.7});
  }
  update(dt){
    this.remaining=Math.max(0,this.remaining-dt);
    this.boost=Math.max(0,this.boost-dt);
    this.flash=Math.max(0,this.flash-dt);
    if(60-this.remaining>=this.next&&this.remaining>1.68)this.spawn();
    for(const fx of this.effects)fx.t+=dt;
    this.effects=this.effects.filter(fx=>fx.t<fx.life);
    const R=clamp(this.s*(this.camera?.069:.059),Math.min(26,this.s*.08),73);
    this.targets=this.targets.filter(o=>{
      o.age+=dt;
      const u=2*o.age/o.duration-1;
      o.x=this.w*(o.mid+o.drift*u);
      o.y=this.h*(o.peak+(1.12-o.peak)*u*u);
      o.r=R*(1-.17*u*u);
      o.rotation=o.kind==='bomb'?.19*Math.sin(o.age*4):o.kind==='gold'?.17*Math.sin(o.age*4):o.angle+o.age*o.spin;
      if(u>=1){
        if(o.kind!=='bomb'){
          if(this.combo>0)this.sound('miss',0);
          this.combo=0;
        }
        return false;
      }
      if(o.y>this.h+o.r)return true;
      const reach=o.r*(o.kind==='bomb'?.88:this.camera?1.52:1.16);
      for(const {a,p} of this.swings){
        const dx=p.x-a.x, dy=p.y-a.y;
        const amount=clamp(((o.x-a.x)*dx+(o.y-a.y)*dy)/(dx*dx+dy*dy),0,1);
        if((o.x-a.x-dx*amount)**2+(o.y-a.y-dy*amount)**2<=reach*reach){
          this.cut(o,a,p); return false;
        }
      }
      return true;
    });
  }
  background(){
    const {c,w,h,t,s}=this;
    if(!this.back)this.back=city(w,h,this.dpr);
    c.drawImage(this.back,0,0,w,h);
    for(let i=0;i<15;i++){
      const z=((i+t*.86)%15)/15, y=h*(.72+.28*z**2.7);
      line(c,[0,y,w,y],'#9b47ff64',.65+z);
    }
    for(let i=0;i<39;i++){
      const phase=(i*.289+t*(.035+i%5*.009))%1;
      const x=((i*.618+phase*.041)%1)*w, y=h*(.78-.7*phase);
      c.globalAlpha=Math.sin(PI*phase)*.63;
      line(c,[x,y,x+s*.002,y-s*(.003+i%4*.002)],i%6?'#db92ff':'#e0ff68',1.4);
    }
    c.globalAlpha=1;
  }
  drawTarget(o){
    const {c}=this, {x,y,r,kind,rotation}=o;
    c.save(); c.translate(x,y); c.rotate(rotation);
    c.drawImage(this.sprites[kind],-2*r,-2*r,4*r,4*r);
    if(kind!=='bomb'){
      flare(c,-.765*r,-.47*r,r*(.23+.115*Math.sin(o.age*7)),'#fff');
      if(kind==='gold') {
        c.rotate(this.t*2);
        for(let i=0;i<4;i++){
          c.rotate(PI/2);
          c.beginPath(); c.arc(0,0,r*1.27,0,1.02);
          c.strokeStyle='#ffe771'; c.lineWidth=2.5; c.stroke();
          flare(c,r*1.27,0,r*.18,'#fff');
        }
      }
    }
    c.restore();
  }
  drawEffect(f){
    const {c}=this, {r,t,life,color}=f;
    const u=t/life;
    c.save(); c.globalAlpha=1-u;
    c.translate(f.x,f.y);
    if(f.type==='text'){
      const size=clamp(r*.89,22,54)*(1+.26*Math.sin(Math.min(1,u*4)*PI));
      c.translate(0,-r*(.43+1.72*u)); c.transform(1,0,-.18,1,0,0);
      c.font='900 '+size+'px Arial,sans-serif'; c.textAlign='center';
      c.lineJoin='round'; c.lineWidth=size*.19; c.strokeStyle='#13061f';
      c.fillStyle=f.points<0?'#ff6378':'#ffffff';
      const text=(f.points>0?'+':'')+f.points;
      c.globalAlpha=Math.min(1,(1-u)*2.5);
      c.strokeText(text,0,0); c.fillText(text,0,0);
    }else if(f.type==='slash'){
      c.rotate(f.angle);
      c.strokeStyle=color; c.lineWidth=r*.069*(1-u);
      c.beginPath(); c.arc(0,0,r*(.61+1.65*u),0,TAU); c.stroke();
      const len=r*(2.7+2.1*u), d=r*.21*(1-u);
      fill(c,[-len,0,0,-d,len,.3,0,d],color);
      fill(c,[-len,0,0,-d*.43,len,0,0,d*.43],'#fff');
    }else if(f.type==='half'){
      c.translate(f.vx*t,f.vy*t+this.s*.99*t*t);
      c.rotate(f.angle+f.direction*t*2.5); c.scale(1-u*.33,1-u*.33);
      c.beginPath(); c.rect(-r*2,0,r*4,f.direction*r*2); c.clip();
      c.rotate(f.rotation-f.angle);
      c.drawImage(this.sprites[f.kind],-2*r,-2*r,4*r,4*r);
      c.rotate(f.angle-f.rotation);
      line(c,[-.88*r,0,.88*r,0],'white',.11*r);
    }else{
      c.translate(f.vx*t,f.vy*t+this.s*.47*t*t);
      c.rotate(f.angle+t*5);
      fill(c,[-r*2,0,r,-r*.46,r*.5,r*.65],color);
    }
    c.restore();
  }
  drawHands(now){
    const {c,camera}=this;
    const R=clamp(this.s*.029,13,28);
    c.save(); c.lineCap='round'; c.lineJoin='round';
    for(const {trail,p,color} of this.hands.values()){
      const age=Math.max(0,now-p.time);
      if(camera&&age>380)continue;
      while(trail.length&&now-trail[0].time>210)trail.shift();
      for(const [weight,alpha,col] of [[1.16,.18,color],[.69,.89,color],[.31,1,'#fff']]){
        for(let i=1;i<trail.length;i++){
          const a=trail[i-1], b=trail[i];
          const f=clamp(1-(now-b.time)/210,0,1);
          c.globalAlpha=alpha*f;
          line(c,[a.x,a.y,b.x,b.y],col,Math.max(.5,R*weight*f));
        }
      }
      c.save(); c.translate(p.x,p.y);
      c.globalAlpha=camera?clamp((380-age)/140,0,1):1;
      c.shadowBlur=R*.9; c.shadowColor=color;
      dot(c,0,0,R*.4,color); dot(c,0,0,R*.23,'#fff');
      c.rotate(this.t*2); c.lineWidth=2.3; c.strokeStyle=color;
      for(let i=0;i<3;i++){
        c.rotate(TAU/3); c.beginPath(); c.arc(0,0,R,0,1.59); c.stroke();
      }
      c.restore();
    }
    c.restore();
  }
  tick(dt,now,active,camera){
    this.camera=!!camera;
    if(!this.reduce)this.t+=dt;
    if(active&&!this.done)this.update(dt);
    this.swings.length=0;
    const {c,w,h}=this;
    if(camera)c.clearRect(0,0,w,h);
    else this.background();
    if(this.boost>0){
      const strength=.17+.04*Math.sin(this.t*8);
      c.globalAlpha=strength;
      c.fillStyle=gradient(c.createLinearGradient(0,0,w,0),[0,'#ffca1c'],[.13,'#ffb30000'],[.87,'#ffb30000'],[1,'#ffca1c']);
      c.fillRect(0,0,w,h); c.globalAlpha=1;
    }
    if(this.flash>0&&!this.reduce){
      c.globalAlpha=this.flash*.79; c.fillStyle=this.flashColor;
      c.fillRect(0,0,w,h); c.globalAlpha=1;
    }
    for(const o of this.targets)this.drawTarget(o);
    for(const f of this.effects)if(f.type!=='text')this.drawEffect(f);
    this.drawHands(now);
    for(const f of this.effects)if(f.type==='text')this.drawEffect(f);
  }
}
