const $=s=>document.querySelector(s),main=$('main'),{assets:A,lessons:L}=studio,esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;'),num=n=>String(n).padStart(2,'0'),tm=t=>num(Math.floor(t/60))+':'+num(Math.floor(t%60)),lesson=id=>L.find(x=>x.id===id),chapter=id=>L.filter(x=>x.ep===id),live=Object.keys(A).filter(k=>A[k].path),uses=k=>L.filter(x=>x.refs.includes(k)),code=x=>!!x.source
let saved=new Set,timeout
try{saved=new Set(JSON.parse(localStorage.getItem('woowu-saved')||'[]'))}catch{}
function toast(s){clearTimeout(timeout);$('output').textContent=s;$('output').hidden=false;timeout=setTimeout(()=>$('output').hidden=true,2000)}
function save(k,b){saved.has(k)?saved.delete(k):saved.add(k);b.textContent=saved.has(k)?'♥':'♡';try{localStorage.setItem('woowu-saved',JSON.stringify([...saved]));toast(saved.has(k)?'已存入本机收藏夹':'已取消收藏')}catch{toast('当前浏览器只支持临时收藏')}if(location.hash==='#saved')render()}
function hd(t,s='',link='',label='查看全部'){return `<div class="row section"><div><small>${s}</small><h2>${t}</h2></div>${link?'<a class="more" href="#'+link+'">'+label+' ↗</a>':''}</div>`}
function pic(e){return `<picture><source media="(max-width:650px)" srcset="${e.id}/portrait.webp"><img src="${e.id}/wide.webp" alt="${e.title}"></picture>`}
function card(x){return `<a class="tile" href="#${x.id}"><div class="cover"><img loading="lazy" src="${x.poster}" alt="${x.title}"><span class="play">▶</span><span class="time">${x.dur}s</span></div><small>${x.ep} / ${x.key}</small>　<span class="tag">${x.kind}</span><h3>${x.title}</h3></a>`}
function cards(list){return '<div class="cards">'+list.map(card).join('')+'</div>'}
function hero(){return `<section class="hero"><article><small>WOOWU　/　SEASON 01</small><h1>挖物宇宙<br><strong>从设定到成片</strong></h1><p>为什么一扇硬币大的门能帮商家拍羽绒服？跟着两集奇幻喜剧，走完世界观、人物、剧本、生成和剪辑的十步创作过程。</p><div class="group"><a class="btn mint" href="#step/1">从世界观开始 →</a><a href="#book">写下一集 ↗</a></div></article><a class="reel" href="#EP02A"><img src="EP02/frames/hush.webp" alt="栗子示意挖物安静"><div class="row caption"><span>EP02　用一个「嘘」开场</span><span class="play">▶</span></div></a></section><div class="ribbon">${[['lessons','看原片，拆镜头'],['code','用代码做后期'],['library','按用途找素材']].map(([k,n],i)=>`<a href="#${k}"><small>0${i+1}</small> ${n}<span>↗</span></a>`).join('')}</div>`}
function home(){main.innerHTML=hero()+syllabus()+hd('分集作品','01　/　EPISODES　·　'+episodes.length+' / 8')+'<div class="grid">'+episodes.map(e=>`<article><a class="tile" href="#${e.id}"><div class="cover episode">${pic(e)}<span class="play">▶</span><span class="time">${e.dur}</span></div><small>${e.id}　 /　 ${chapter(e.id).length} 节拆解</small><h2>${e.title}</h2></a><p>${e.desc}</p><div class="group"><a class="btn primary" href="#${e.id}">播放成片</a><a class="btn" href="#${e.id}A">逐段学习 ↗</a></div></article>`).join('')+'</div>'+hd('从三个镜头开始','02　/　SHOT NOTES','lessons')+cards(['EP01B','EP02B','EP02C'].map(lesson))+'<section class="dark">'+hd('纯代码后期','03　/　CODE STUDIO','code')+cards(L.filter(code))+'</section>'+hd('常用素材','04　/　ASSETS','library','进入素材库')+grid(['r11','EP02lizi','r17','EP02bag'])}
function lead(k,t,p=''){return `<div class="lead"><small><a href="#">首页</a>　/　${k}</small><h1>${t}</h1>${p?'<p>'+p+'</p>':''}</div>`}
function list(isCode){main.innerHTML=lead(isCode?'CODE STUDIO':'SHOT NOTES',isCode?'纯代码后期':'片段课',isCode?'从输入素材、动作时点到渲染参数。每节都提供重编制作指令和对应的 Python 工程节选。':'每段都能独立播放。先看生成结果，再核对送入模型的附件和原始提示词，最后比较成片的剪辑。')+episodes.map(e=>hd(e.title,e.id,e.id,'查看成片')+cards(chapter(e.id).filter(x=>code(x)===isCode))).join('')}
function player(src,poster=''){return `<video id="movie" playsinline controls preload="metadata" src="${src}" ${poster?'poster="'+poster+'"':''}></video>`}
function episode(e,at){
let root=e.id+'/film/'
main.innerHTML=lead('S01　/　'+e.id,e.title,e.desc)+`<div class="layout"><div>${player(root+'main.mp4')}<div class="group">${e.sub?'<button class="primary" id="swap">切换字幕版</button>':''}<a id="film" download class="btn" href="${root}main.mp4">成片 720p ↓</a><a class="btn" href="#${e.id}A">从 A 段开始学 →</a></div></div><aside><h3>成片时间轴</h3>${e.times.map(([t,n])=>`<button class="chapter" onclick="seek(${t})"><span>${tm(t)}</span>${n}</button>`).join('')}</aside></div>`+hd('逐段拆解','从原始片段到后期')+cards(chapter(e.id))+hd('封面与制作记录','PRE-PRODUCTION')+grid([e.id+'portrait',e.id+'wide'])+e.prompts.map(([name,text,path])=>promptBox(name,text,e.id+'/'+path,false)).join('')
let v=$('#movie'),sub=false;if(at>0)v.currentTime=at
v.ontimeupdate=()=>document.querySelectorAll('aside button').forEach((b,i)=>b.classList.toggle('here',i===e.times.findLastIndex(([t])=>t<=v.currentTime)))
if(e.sub)$('#swap').onclick=()=>{let t=v.currentTime,running=!v.paused;sub=!sub;v.src=root+(sub?'sub':'main')+'.mp4';v.currentTime=t;$('#film').href=v.src;if(running)v.play();$('#swap').textContent=sub?'切换无字幕版':'切换字幕版'}
}
function seek(t){$('#movie').currentTime=t;$('#movie').play()}
function grid(keys,order=false){return '<div class="gallery">'+keys.map((k,i)=>asset(k,order?i+1:0)).join('')+'</div>'}
function asset(k,no){let a=A[k],p=a.path;return `<article class="asset">${!p?'<div class="missing">暂无原图</div>':p.endsWith('.mp4')?`<video controls playsinline preload="metadata" src="${p}"></video>`:`<img tabindex="0" loading="lazy" src="${p}" alt="${a.name}" onclick="preview('${k}')" onkeydown="if(event.key==='Enter')preview('${k}')">`}${p?`<button title="收藏素材" class="heart" onclick="save('${k}',this)">${saved.has(k)?'♥':'♡'}</button>`:''}<div class="row"><b>${no?'<em>'+num(no)+'</em> ':''}${a.name}</b>${p?`<a href="${p}" download title="下载素材">↓</a>`:''}</div><span class="meta">${a.note||a.cat}${!no&&uses(k).length?' · '+uses(k).length+' 段使用':''}</span></article>`}
function preview(k){let a=A[k],d=$('dialog');$('dialog div').innerHTML=`<img src="${a.path}" alt="${a.name}"><h3>${a.name}</h3><p>${a.note||a.cat}</p><div class="group"><a class="btn primary" download href="${a.path}">下载素材 ↓</a>${uses(k).map(x=>`<a class="btn" href="#${x.id}" onclick="this.closest('dialog').close()">${x.ep} · ${x.key} ↗</a>`).join('')}</div>`;d.showModal()}
function library(fav){
let keys=live.filter(k=>!fav||saved.has(k))
main.innerHTML=lead(fav?'MY COLLECTION':'RESOURCE LIBRARY',fav?'我的收藏':'创作素材库',fav?'收藏保存在当前浏览器。点击素材可回到使用它的片段。':'按用途或片段查找素材。点开图片查看关联片段，点击爱心存到本机。')+`<div class="filters"><input id="query" placeholder="搜索栗子、护目镜、雪山…" aria-label="搜索素材"><select id="range" aria-label="筛选片段"><option value="">所有片段</option>${L.map(x=>'<option value="'+x.id+'">'+x.ep+' '+x.key+' · '+x.title+'</option>').join('')}</select></div><div class="filters" id="cats">${['全部',...new Set(keys.map(k=>A[k].cat))].map(t=>'<button>'+t+'</button>').join('')}</div><div id="matches"></div>`
let cat='全部'
function filter(){let x=lesson($('#range').value),q=$('#query').value.trim().toLowerCase(),items=keys.filter(k=>(!x||x.refs.includes(k)||x.extra.includes(k))&&(cat==='全部'||A[k].cat===cat)&&[A[k].name,A[k].note,A[k].cat,...uses(k).map(l=>l.title)].join(' ').toLowerCase().includes(q));document.querySelectorAll('#cats button').forEach(b=>b.classList.toggle('on',b.textContent===cat));$('#matches').innerHTML=items.length?'<p>共 '+items.length+' 项</p>'+grid(items):'<p>这里还没有匹配的素材。<a href="#library">查看全部素材 ↗</a></p>'}
$('#query').oninput=$('#range').onchange=filter;document.querySelectorAll('#cats button').forEach(b=>b.onclick=()=>{cat=b.textContent;filter()});filter()
}
function promptBox(label,text,path,open=true,py=false){return `<details class="panel" ${open?'open':''}><summary>${label}</summary><pre class="${py?'py':''}">${esc(text)}</pre><div class="group"><button class="primary" onclick="copyText(this)">复制${py?'代码':'提示词'}</button>${path?'<a class="btn" download href="'+path+'">下载 TXT ↓</a>':''}</div></details>`}
async function copyText(b){let el=b.parentElement.previousElementSibling;try{await navigator.clipboard.writeText(el.textContent);toast('已复制到剪贴板')}catch{getSelection().selectAllChildren(el);toast('已选中，请手动复制')}}
function detail(x){
let c=code(x),ep=episodes.find(e=>e.id===x.ep),u=chapter(x.ep),next=u[u.indexOf(x)+1],is2=x.ep==='EP02'
main.innerHTML=lead(`<a href="#${x.ep}">${x.ep}　${ep.title}</a>　/　${x.key}`,x.title)+`<div class="layout"><div>${player(x.src,x.poster)}<div class="row"><div class="group"><span class="tag">${c?'Python · 60 fps':'HappyWan · 24 fps'}</span><b>${x.dur} 秒</b><a download href="${x.src}">片段 ↓</a></div>${x.at===null?'<span class="muted">长版备选 · 未入正片</span>':'<a class="btn" href="#'+x.ep+'/'+x.at+'">对照成片 '+tm(x.at)+' ↗</a>'}</div></div><aside><h3>本集课程</h3>${u.map(y=>`<a class="chapter ${y.id===x.id?'here':''}" href="#${y.id}"><span>${y.key}</span>${y.title}</a>`).join('')}<hr style="border:0;border-top:1px solid #ddd"><div class="group"><a href="#${x.id}/refs">素材 ↓</a><a href="#${x.id}/prompt">提示词 ↓</a>${c?'<a href="#'+x.id+'/python">代码 ↓</a>':''}</div></aside></div>${workbench(x)}<div class="guide"><h3>${x.tips[0]}</h3><div class="steps">${x.tips.slice(1).map((t,i)=>'<p><b>0'+(i+1)+'</b>'+t+'</p>').join('')}</div></div><div id="refs">${hd(c?'工程用到的素材':'实际提交的附件','01　/　INPUTS　·　'+x.refs.length+' 项','library','全部素材')}</div>`+
(c?'<p>使用原工程图像。画布操作与结果为本地模拟，未调用在线生成服务。</p>':'<p class="note">按生成回执的附件顺序排列，编号与提示词中的图号可能不同。'+(is2?'本段包含首集的参考帧。复拍时请按照提示词里的角色与场景说明重新挂图。':'')+'部分图片提供便于浏览的 WebP 副本，无法取回的图保留位置。</p>')+grid(x.refs,true)+
(x.extra.length?'<h3 style="margin-top:26px">复拍参考与剧照</h3><p>以下为补充素材，未计入上方附件数。</p>'+grid(x.extra):'')+
'<div id="prompt">'+hd(c?'如何让 AI 写出这段动画':'当时的生成提示词','02　/　PROMPT')+'</div>'+
(c?'<p>先说明素材和交付规格，再把动画拆到秒，最后写验收条件。下面的指令根据成品和源码重编，可替换商品、时长和动作。</p>':'<p>平台实际请求原文。先核对附件角色，再复制到自己的项目中。</p>')+
promptBox(c?'纯代码制作指令 · 根据工程重编':'生成原文 · '+x.ep+' / '+x.key,x.prompt,x.path)+
(x.rewrite?promptBox('复拍简版 · 归档重编',x.rewrite,'',false):'')+
(c?'<div id="python">'+hd('对应的实现','03　/　PYTHON')+'</div><p>实际工程节选。变量和绘图函数依赖原项目，不能单独运行。</p>'+promptBox(x.source,x.snippet,'',true,true):'')+
`<div class="row section"><a href="#${x.ep}">← 回到本集</a><a class="btn primary" href="#${next?next.id:'library'}">${next?'下一节 · '+next.title:'进入素材库'} →</a></div>`
}
function render(){let [id,target]=location.hash.slice(1).split('/'),e=episodes.find(x=>x.id===id),x=lesson(id);$('dialog').close();document.title=(x?.title||e?.title||'创作手册')+' · 挖物宇宙';document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('current',a.hash.slice(1)===(x?code(x)?'code':'lessons':e||id==='step'||id==='book'?'':id)));if(id==='step')step(Number(target));else if(id==='book')book();else if(x)detail(x);else if(e)episode(e,+target);else if(id==='library'||id==='saved')library(id==='saved');else if(id==='lessons'||id==='code')list(id==='code');else home();scrollTo(0,0);if(id==='step'&&document.querySelector(".read .here"))document.querySelector(".read aside").scrollLeft=document.querySelector(".read .here").offsetLeft-50;if(x&&target)document.getElementById(target)?.scrollIntoView()}
const stops={
 EP01D:[[.04,'主图起幅'],[1.22,'退回画布'],[2.66,'点击下载'],[3.2,'对勾反馈'],[4.35,'回到商品']],
 EP01E:[[1.2,'画布构图'],[5.11,'拉链起飞'],[5.392,'面料跟进'],[7.8,'扫光'],[11.72,'收尾']],
 EP02D:[[1.13,'选中'],[2.35,'点击抠图'],[3.22,'确认'],[3.6,'占位'],[4.22,'并排结果'],[6.6,'提手细节']],
 EP02E:[[.2,'局部显现'],[.596,'放大峰值'],[.765,'完整原标'],[.96,'文案进场'],[1.35,'定格']],
 EP01A:[[.5,'脚步起镜'],[4,'摊位横移'],[12.96,'成片剪出点'],[14,'对照舍弃镜头']],
 EP02C:[[4.46,'触碰'],[5.67,'对焦'],[6.71,'提手特写'],[8.04,'演示接点']]
}
function freeze(t,b){const v=$('#movie');v.pause();v.currentTime=t;document.querySelectorAll('.stops button').forEach(z=>z.classList.toggle('on',z===b));v.scrollIntoView({block:'center',behavior:'smooth'})}
function workbench(x){let s=x.stops||stops[x.id];if(!s)return ''
return '<div class="stops"><h3>关键帧观察</h3><p class="muted">点击时点暂停画面，时间从本段开头计算。</p><div class="group">'+s.map(([t,label])=>`<button onclick="freeze(${t},this)">${t}s　${label}</button>`).join('')+'</div></div>'+(x.id==='EP02D'?`<div class="compare"><div class="wipe"><img src="EP02/clips/market.png" alt="原图"><img src="EP02/clips/matte_local.png" alt="透明蒙版"><i></i><input type="range" min="0" max="100" value="50" aria-label="原图与蒙版对比" oninput="this.parentNode.style.setProperty('--cut',this.value+'%')"></div><article><small>BEFORE　/　AFTER</small><h2>提手里面，抠干净了吗？</h2><p>拖动分界线。左边是从市场照片裁出的原图，右边是本地蒙版在白底上的效果。先看两个提手之间的空隙，再看皮革内缘的浅色缝线。</p><a class="btn" download href="EP02/clips/matte_local.png">下载透明 PNG ↓</a></article></div>`:'')}
onhashchange=render;render()



