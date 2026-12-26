"use strict";
D.end={path:'audio/end.mp3',len:11.8};
let muted=false,looped=false,bus,toastID,started=0,masterNodes=[],gains=[],modeNow='',owner=null;
const slots=['钢琴','指弹吉他','大提琴','鼓与贝斯'];
const names={start:'从头放',heard:'试听小样',listen:'试听尾声',solo:'只听女声',hearall:'合听',save:'导出伴奏',bounce:'导出混音 WAV'};
function bell(txt){put('notice',txt);$('notice').hidden=false;clearTimeout(toastID);toastID=setTimeout(()=>$('notice').hidden=true,2800)}
function btn(key,txt){
 const e=$(key);e.replaceChildren();if(!txt&&!['save','bounce'].includes(key)){let a=document.createElement('span');a.className='playicon';e.append(a)}
 e.append(txt||names[key]);
}
function synth(){
 if(!ctx||ctx.state==='closed'){
  const AC=window.AudioContext||window.webkitAudioContext;
  ctx=new AC();bus=ctx.createGain();bus.gain.value=muted?0:1;
  if(!muted)bus.connect(ctx.destination);
 }
 return ctx;
}
function get(k){
 const v=D[k];if(v.buff)return Promise.resolve(v.buff);
 if(v.job)return v.job;
 v.job=(async()=>{try{
   const r=await fetch(v.path);if(!r.ok)throw Error('asset');
   const raw=await r.arrayBuffer();let b=await synth().decodeAudioData(raw);v.buff=b;return b;
 } finally{delete v.job}})();return v.job;
}
function stop(){
 ++seq;clearInterval(interval);
 for(let s of masterNodes){s.onended=null;try{s.stop();s.disconnect()}catch{}}
 masterNodes=[];gains=[];if(owner)btn(owner);owner=null;
 if(modeNow==='a'){put('time','0.00 / 6.15 秒');$('progress').style.width=0;$('head').hidden=true}
 if(modeNow==='m'&&$('tick'))$('tick').style.display='none';
 modeNow='';document.body.classList.remove('spinning');
}
function setTab(id,reveal=false){
 if(!['write','arr','sing','mix'].includes(id))id='arr';
 stop();
 for(const p of document.querySelectorAll('main section'))p.hidden=p.id!==id;
 for(const b of document.querySelectorAll('nav button')){
  const yes=b.dataset.tab===id;b.classList.toggle('on',yes);if(yes)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')
 }
 if(reveal&&$('bench').getBoundingClientRect().top<0)$('bench').scrollIntoView({block:'start'});
}
function goto(id){history.replaceState(null,'','#'+id);setTab(id,true)}
for(const b of document.querySelectorAll('nav button'))b.onclick=()=>goto(b.dataset.tab);
on('go',()=>goto('arr'));on('toMix',()=>goto('mix'));
window.addEventListener('hashchange',()=>setTab(location.hash.slice(1)));
window.addEventListener('pagehide',stop);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
async function copy(t){
 try{await navigator.clipboard.writeText(t)}
 catch{const a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();let ok=false;try{ok=document.execCommand('copy')}catch{}a.remove();if(!ok){prompt('请长按文字复制',t);return}}
 bell('已复制到剪贴板')
}
for(const [k,t] of Object.entries({copy1:'ask',arrange:'cmd',csing:'sly',csty:'st',ctts:'tts'}))on(k,()=>copy($(t).value??$(t).textContent));
on('share',()=>{stop();$('qr').showModal()});on('close',()=>$('qr').close());on('url',async()=>{$('qr').close();await copy(new URL('./',location.href).href)});
$('qr').onclick=e=>{if(e.target===$('qr')&&!e.target.contains(document.activeElement))$('qr').close()};
$('tracks').innerHTML=slots.map((v,i)=>'<button class="lane" style="--c:'+colors[i]+'" aria-label="'+v+'"><strong>'+v+'</strong>'+svg(D[i].wave,colors[i])+'<i></i></button>').join('')+'<div id="head" hidden></div>';
const tracks=[...document.querySelectorAll('#tracks button')];
function mark(){
 tracks.forEach((el,i)=>{el.setAttribute('aria-pressed',active[i]);let g=gains[i];if(g)g.gain.setTargetAtTime(active[i]?1:0,ctx.currentTime,.009)});
 const ct=active.filter(Boolean).length;put('cnt',ct+' / 4 轨');cl('only',ct===1&&active[0]);cl('all',ct===4);
 $('only').setAttribute('aria-pressed',ct===1&&active[0]);$('all').setAttribute('aria-pressed',ct===4);
 if(!ct&&modeNow==='a')stop();$('start').disabled=$('save').disabled=!ct;
 put('tip',ct?'点音轨随时开关，钢琴音量保持不变。':'先打开一条音轨。')
}
tracks.forEach((el,i)=>el.onclick=()=>{active[i]=!active[i];mark()});
on('only',()=>{active=[true,false,false,false];mark()});on('all',()=>{active.fill(true);mark()});
on('loop',()=>{looped=!looped;$('loop').setAttribute('aria-pressed',looped);if(modeNow==='a')masterNodes.forEach(s=>s.loop=looped);put('tip',looped?'开启循环，边听边切换乐器。':'已关闭循环。')});
on('mute',()=>{
 muted=!muted;
 if(bus){bus.disconnect();bus.gain.value=muted?0:1;if(!muted)bus.connect(ctx.destination)}
 $('mute').setAttribute('aria-pressed',muted);
 const tag=muted?'取消静音':'静音试听';$('mute').title=tag;$('mute').setAttribute('aria-label',tag);
 bell(muted?'网页已静音，导出文件仍有声音':'已恢复网页声音')
});
function frame(){
 if(!ctx||!masterNodes.length)return;
 let sec=Math.max(0,ctx.currentTime-started);
 if(modeNow==='a'){
  let L=D[0].len,p=looped?(sec%L)/L:Math.min(1,sec/L),r=$('tracks').querySelector('svg').getBoundingClientRect();
  put('time',(p*L).toFixed(2)+' / 6.15 秒');$('progress').style.width=(p*100)+'%';
  $('head').hidden=false;$('head').style.left=(r.left-$('tracks').getBoundingClientRect().left+r.width*p)+'px';
 }else if(modeNow==='m'){
  $('tick').style.display='block';$('tick').style.left=100*Math.min(1,sec/masterNodes[0].buffer.duration)+'%'
 }
}
async function perform(key,mode,fn){
 if(owner===key){stop();return}
 stop();owner=key;let rev=seq;modeNow=mode;btn(key,fn?'导出中…':'载入中…');
 try{
  const c=synth();if(!fn&&c.state!=='running')await c.resume();if(rev!==seq)return;
  if(fn){
   const out=await mix(mode);if(rev!==seq)return;
   dl(makeWav(out),fn);put(mode==='a'?'tip':'tips','导出完成 · '+fn+' · '+out.duration.toFixed(2)+' 秒');stop();return;
  }
  const bufs=mode==='a'?await Promise.all([0,1,2,3].map(get)):mode==='end'?[await get('end')]:mode==='d'?[await get('demo')]:[await mix(mode)];
  if(rev!==seq)return;
  for(const [i,b] of bufs.entries()){
   const s=c.createBufferSource();s.buffer=b;
   if(mode==='a'){
    s.loopEnd=D[0].len;s.loop=looped;
    const g=c.createGain();g.gain.value=active[i]?1:0;
    s.connect(g);g.connect(bus);gains.push(g)
   }else s.connect(bus);
   masterNodes.push(s)
  }
  masterNodes[0].onended=()=>{if(seq===rev)stop()};
  started=c.currentTime+.025;masterNodes.forEach(s=>s.start(started));btn(key,'停止');document.body.classList.add('spinning');
  interval=setInterval(frame,35);frame()
 }catch(e){if(rev!==seq)return;stop();bell('载入失败，请检查网络或用系统浏览器重试。')}
}
for(const [key,mode,fn] of [['start','a'],['heard','d'],['listen','end'],['solo','v'],['hearall','m'],['save','a','伴奏.wav'],['bounce','m','楼下-混音.wav']])on(key,()=>perform(key,mode,fn));
setTab(location.hash.slice(1));mark();
