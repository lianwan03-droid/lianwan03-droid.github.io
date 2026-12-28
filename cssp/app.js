'use strict';
const $=s=>document.querySelector(s), player=$('#player'), pane=$('#pane'), list=$('#films');
const dl='<svg aria-hidden="true"><use href="#dl"/></svg>';
const release='https://github.com/lianwan03-droid/lianwan03-droid.github.io/releases/download/cssp-20261229/woowu-cssp-';
const films=[
 {id:'ep03',title:'相亲桌',channel:'挖物宇宙 · 第 03 集',topic:'奇幻喜剧 · AI 扩图',seconds:'01:07',spec:['67.55 秒','1920 × 1080','60 fps'],size:'376 MB',
 headline:'一张相亲桌，怎么就长到了街对面？',intro:'客人想要一点私人空间，阿展就把咖啡桌拉长了。大家忙着看热闹，挖物却低头摸了摸桌沿。连木纹都能接上，那竖着拍的门头照，能不能接出两边的街景？',
 chapters:[[0,'一点私人空间','杯碟一响，桌子开始伸长。','shot0'],[19.7,'裁缝店的往事','上次让他把裤腿放长两寸，结果放到了下个路口。','shot2'],[39.55,'试试扩图','从竖版店照到横幅，看看两侧新出现的桌椅。','shot3'],[46.05,'回到相亲现场','阿展找到工作了，那对相亲的人呢？','shot4']],
 images:[['zhan.png','阿展定妆'],['front.png','挖物正面'],['back.png','挖物背面'],['expressions.png','护目镜表情'],['lizi.webp','栗子定妆'],['cafe.png','门头竖照'],['wide.png','扩图横幅']],
 prompts:[['zhan','阿展的角色定妆'],['cafe','咖啡馆门头竖照'],['wide','横幅扩图参数'],['A','第一段 · 再给我一点空间'],['B','第二段 · 往两边松一点'],['C','第三段 · 第一次相亲'],['pick','补镜 · 相片和长桌'],['ep0','竖版海报'],['ep1','横版海报']]},
 {id:'aigc',title:'它比我还困',channel:'挖物 AIGC',topic:'无对白喜剧 · 原生音效',seconds:'00:15',spec:['15.04 秒','1080 × 1920','24 fps'],size:'47 MB',
 headline:'闹钟睡着了，谁来叫醒它？',intro:'挖物伸手按闹钟，闹钟反倒钻进了枕头。镜头里只剩一双护目镜和两只红铃。打开声音，听听第二记呼噜响起时发生了什么。',chapters:[[0,'按了个空','铃锤先动，黄手慢了一拍。','bed0'],[2.4,'躲进枕头','棉布压住红铃，声音也跟着变闷。','bed1'],[6.5,'掖好枕角','挖物替闹钟盖好被子，自己也闭上了眼。','bed2'],[10,'谁在打呼噜','等到第二声，只让护目镜里的眼睛睁开。','bed3']],
 images:[['clock.png','闹钟白底图'],['front.png','挖物正面'],['back.png','挖物背面'],['expressions.png','护目镜表情'],['bed2.jpg','掖被角 · 剧照'],['aigc.jpg','惊醒 · 剧照']],
 prompts:[['sleep','15 秒完整分镜与声音'],['sl0','竖版海报'],['sl1','横版海报']]},
 {id:'xiaowang',title:'买闹钟，还送凳子？',channel:'小旺别玩啦',topic:'商品图实测 · AI 消除',seconds:'00:22',spec:['22 秒','1080 × 1920','60 fps'],size:'37 MB',
 headline:'蓝凳擦掉了，桌角怎么多了一层？',intro:'先用同一张闹钟白底图做两次布景。第一回，选区压到了桌角。第二回让凳子离展台远一点，再把两次结果放大，看看哪里还需要修。',
 chapters:[[0,'看看原图','蓝凳离柜台有多近？','scene'],[5.35,'第一次框选','矩形碰到了桌角，消除后木板错了位。','clean'],[10.5,'换个位置','重做布景，给蓝凳和阴影留足空间。','shop'],[16.1,'放大检查','桌沿和钟脚保住了，地面还有一块轻微的色差。','clean2']],
 images:[['clock.png','闹钟白底图'],['scene.png','第一轮布景'],['mask.png','第一轮选区'],['clean.png','第一轮结果'],['shop.png','第二轮布景'],['mask2.png','第二轮选区'],['clean2.png','第二轮结果']],
 prompts:[['scene','第一轮 · 木柜台布景'],['clean','第一轮 · 消除要求'],['shop','第二轮 · 给选区留出空隙'],['clean2','第二轮 · 消除要求']]}
];
const tabs=[...document.querySelectorAll('[data-pane]')];
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
let film,tab='story',timer;
function notify(s){let e=$('#toast');e.hidden=false;e.textContent=s;clearTimeout(timer);timer=setTimeout(()=>e.hidden=true,2200)}
async function copy(s){
 try{await navigator.clipboard.writeText(s);notify('已复制')}catch{window.prompt('请复制以下内容',s)}
}
function seek(t){
  document.querySelector('#pane video')?.pause();
  if(Number.isFinite(t)){player.currentTime=t;if(!player.readyState&&t>0)player.addEventListener('loadedmetadata',()=>{if(player.currentTime<t-.2)player.currentTime=t},{once:true})}
  player.play().catch(()=>{$('#play').hidden=false;notify('请再点一次播放，或直接下载成片')});
}
function setFilm(f){
  if(film===f)return;
  film=f;player.pause();player.controls=false;$('#play').hidden=false;
  player.src='media/'+f.id+'.mp4';player.poster='img/'+f.id+'.jpg';player.setAttribute('aria-label',f.title);
  $('#theater').style.setProperty('--back','url(img/'+f.id+'.jpg)');
  $('#theater').classList.toggle('vertical',f.id!=='ep03');
  $('#title').textContent=f.title;document.title=f.title+' · 挖物放映室';
  $('#details').innerHTML=[f.channel,...f.spec].map(t=>'<span>'+t+'</span>').join('');
  $('#getMovie').href='media/'+f.id+'.mp4';$('#getMovie').download=f.title+'.mp4';$('#getMovie').setAttribute('aria-label','下载成片');
  $('#package').href=f.id==='ep03'?'https://github.com/lianwan03-droid/lianwan03-droid.github.io/archive/d732d0fc997140c2899b49e7399c0f778710406d.zip':release+f.id+'.zip';$('#package small').textContent=f.size;
  $('#num').textContent='0'+(films.indexOf(f)+1)+' / 03';
  for(const b of list.children)b.setAttribute('aria-current',String(b.dataset.film===f.id))
}
function card(path,name,alt=''){
 const thumb=alt||path;
 return '<figure class="item"><button data-big="'+path+'" data-label="'+name+'" aria-label="放大'+name+'"><img loading="lazy" alt="'+name+'" src="img/'+thumb+'"></button><figcaption><b>'+name+'</b><a href="img/'+path+'" download>原图 ↓</a></figcaption></figure>'
}
function pair(a,b,title,body){return '<div><div class="pair" style="--x:66%"><img loading="lazy" alt="消除前" src="img/'+a+'.webp"><img loading="lazy" alt="消除后" src="img/'+b+'.webp"><span class="before">消除前</span><span class="after">消除后</span><i></i><input type="range" min="0" max="100" value="66" aria-label="拖动对比'+title+'"></div><h3>'+title+'</h3><p class="note">'+body+'</p></div>'}
function story(f){
 const blocks=f.chapters.map(([t,n,d,img])=>'<button class="shot" data-t="'+t+'"><img loading="lazy" src="img/'+img+(f.id==='xiaowang'?'.webp':'.jpg')+'" alt=""><span class="stamp"><i>0'+Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')+'</i>'+n+'</span><p>'+d+'</p></button>').join('');
 let more='';
 if(f.id==='ep03')more='<div class="subsec"><div class="section-head"><h2>门别动，把两边的街接出来</h2><a href="media/ep03.srt" download>下载对白字幕 ↓</a></div><p class="note">保留中间的门和遮阳篷，让街景向两侧延展。点击画面可放大原图。</p><div class="compare cafe">'+card('cafe.png','门头原图 · 3∶4','cafe.webp')+card('wide.png','挖物 AI 扩图 · 16∶9','wide.webp')+'</div><div class="section-head"><h2>单看 6.5 秒扩图演示</h2><a href="media/demo.mp4" download>下载演示 ↓</a></div><p class="lead">演示使用本次扩图的真实输入和输出。操作界面由代码复现，等待时间已压缩。</p><video controls playsinline preload="none" poster="img/wide.webp" src="media/demo.mp4" aria-label="扩图演示"></video></div>';
 if(f.id==='aigc')more='<div class="subsec"><div class="section-head"><h2>让声音讲完这段喜剧</h2></div><p class="lead">清脆的铃声、按空时的轻响、隔着布料的闷响，最后换成低低的鼾声。整条短片由 HappyWan 一次生成，保留原声和原生帧率。完整分镜与声音要求可在「提示词」中查看。</p></div>';
 if(f.id==='xiaowang')more='<div class="subsec"><div class="section-head"><h2>两次消除，拖动分界线对比</h2></div><div class="compare">'+pair('scene','clean','第一轮 · 看桌角','框选时压到了木柜台，桌面右下角多出一段。')+pair('shop','clean2','第二轮 · 看地面','选区避开了展台。蓝凳消失后，原位置上方还有一条浅浅的边界。')+'</div></div>';
 return '<div class="section-head"><h2>'+f.headline+'</h2><span class="tag">点击分镜，从这里播放</span></div><p class="lead">'+f.intro+'</p><div class="shots '+(f.id==='aigc'?'tall':'')+'">'+blocks+'</div>'+more
}
function update(){
 const [id,section]=location.hash.substring(1).split('/');
 const f=films.find(x=>x.id===id)||films[0];
 setFilm(f);tab=tabs.some(x=>x.dataset.pane===section)?section:'story';
 tabs.forEach(t=>t.setAttribute('aria-pressed',String(t.dataset.pane===tab)));
 pane.querySelector('video')?.pause();
 if(tab==='story'){pane.innerHTML=story(f);pane.querySelector('video')?.addEventListener('play',()=>player.pause())}
 if(tab==='covers'){const ext=f.id==='xiaowang'?'.jpg':'.png';
 pane.innerHTML='<div class="section-head"><h2>'+f.title+' · 横竖封面</h2><span class="tag">点击查看大图，或直接下载原文件</span></div><div class="grid covers">'+card(f.id+'-v'+ext,'竖版 3∶4',f.id+'-v.webp')+card(f.id+'-h'+ext,'横版 4∶3',f.id+'-h.webp')+'</div>'}
 if(tab==='materials'){pane.innerHTML='<div class="section-head"><h2>'+f.title+' · 素材</h2><a class="download" href="'+$('#package').href+'">'+dl+'下载本片工程</a></div><p class="lead">'+({ep03:'从角色定妆到门头照片。下方可分段预览拍摄素材。完整工程包含 1080p 原件、字幕和合成脚本。下载后直接打开成片即可，运行 render.py 时会自动合并原片分卷。',aigc:'人物设定、闹钟白底图与片中剧照。独立工程里还收录了原生视频、封面和提示词。',xiaowang:'两次布景、黑白选区和挖物返回的消除结果。独立工程还保留了视频合成和拟音脚本。'})[f.id]+'</p><div class="grid">'+f.images.map(([p,n])=>card(p,n,['zhan','clock','wide','cafe','scene','clean','shop','clean2'].includes(p.split('.')[0])?p.replace('.png','.webp'):p)).join('')+'</div>'}
 if(tab==='materials'&&f.id==='ep03')shotRoom();
 if(tab==='prompts'){pane.innerHTML='<div class="section-head"><h2>'+f.title+' · 提示词</h2><a class="download" href="notes/'+f.id+'.txt" download>'+dl+'下载本片提示词</a></div><p class="note">参考图按生成时的顺序编号。完整工程包含图片、视频和对应关系，重新生成时画面和动作可能不同。</p>'+f.prompts.map(([k,n],i)=>'<details class="tile" '+(i===0?'open':'')+'><summary><span>0'+(i+1)+'</span>'+n+'</summary><pre>'+esc(prompts[k])+'</pre><button data-copy="'+k+'">复制提示词</button></details>').join('')}
}
list.innerHTML=films.map(f=>'<button class="film" aria-label="选择'+f.title+'" data-film="'+f.id+'"><span class="thumb"><img alt="" src="img/'+f.id+'-h.webp"><span>'+f.seconds+'</span></span><span class="copy"><small>'+f.channel+'</small><b>'+f.title+'</b><em>'+f.topic+'</em></span></button>').join('');
function go(f,s){const h='#'+f+(s==='story'?'':'/'+s);if(h!==location.hash){history.pushState({},'',h);update()}}
list.addEventListener('click',e=>{const b=e.target.closest('[data-film]');if(!b)return;go(b.dataset.film,tab);if(innerWidth<=900)window.scrollTo({top:0,behavior:'smooth'})});
tabs.forEach(b=>b.onclick=()=>go(film.id,b.dataset.pane));
window.addEventListener('hashchange',update);
$('#play').onclick=()=>seek();player.onplay=()=>{player.controls=true;$('#play').hidden=true;pane.querySelector('video')?.pause()};player.onended=()=>{player.controls=false;$('#play').hidden=false};
$('#share').onclick=()=>copy(location.origin+location.pathname+'#'+film.id);
const light=$('#light');$('#close').onclick=()=>light.close();light.onclick=e=>{if(e.target===light)light.close()};
pane.addEventListener('input',e=>{if(e.target.type==='range')e.target.parentElement.style.setProperty('--x',e.target.value+'%')});
pane.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.big){$('#big').src='img/'+b.dataset.big;$('#orig').href='img/'+b.dataset.big;$('#big').alt=$('#imgtitle').textContent=b.dataset.label;light.showModal()}
 if(b.dataset.t){seek(+b.dataset.t);$('#theater').scrollIntoView({block:'center',behavior:'smooth'})}
 if(b.dataset.copy)copy(prompts[b.dataset.copy])});
update();

function shotRoom(){
 const rows=[['a','01 · 桌子伸长','20 秒'],['b','02 · 门头照','20 秒'],['c','03 · 相亲现场','20 秒'],['pick','补镜 · 展开相片','8 秒'],['nosub','无字幕全片','67.55 秒']];
 const section=document.createElement('section');section.className='subsec raw-rushes';
 section.innerHTML='<div class="section-head"><h2>分段原片与无字幕版</h2><span class="tag">网页预览 540p　·　工程原件 1080p</span></div><div class="strip"><video id="rush" playsinline controls preload="none" poster="img/shot0.jpg" src="media/cut-a.mp4" aria-label="分段预览"></video><div class="rush-list">'+rows.map(([id,label,duration],i)=>'<button type="button" data-shot="'+id+'" aria-pressed="'+(i===0)+'"><b>'+label+'</b><span>'+duration+'</span></button>').join('')+'</div></div><p class="note">对照第三段和补镜，看看竖照片如何在剪辑里变成横幅，以及结尾怎样保住长桌的远景。</p>';
 pane.append(section);
 const vid=section.querySelector('video');
 vid.onplay=()=>player.pause();
 section.querySelectorAll('button').forEach(b=>{b.onclick=()=>{
   section.querySelectorAll('button').forEach(c=>c.setAttribute('aria-pressed',String(b===c)));
   vid.removeAttribute('poster');vid.src='media/cut-'+b.dataset.shot+'.mp4';vid.play().catch(()=>notify('可点击播放器继续播放'));
 }});
}