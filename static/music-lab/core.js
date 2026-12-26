const $=id=>document.getElementById(id), put=(id,s)=>$(id).textContent=s, on=(id,f)=>$(id).onclick=f,cl=(a,b)=>$(a).classList.toggle('sel',b);
let ctx,playing,interval,active=[true,false,false,false],seq=0,fx=false,built=true;
function compose(){put('ask','搬进来时，'+$('then').value+'。搬走时，'+$('now').value+'。写三组日常对白。女生只说一句愿望，男生唱两句回应。别写“分手”，用前后同一件东西，唱出她已经不在了。')}
function update(){ $('sly').value='[Chorus]\n'+$('lyrics').value.trim()+'\n\n[Instrumental Break]'}
$('now').oninput=$('then').oninput=compose;$('lyrics').oninput=update;compose();update();
function dl(b,n){const u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=n;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000)}
const colors=['#ffca83','#8ce2b9','#c5b2ff','#ff9b80'];
const svg=(a,c)=>'<svg viewBox="0 0 '+a.length*3+' 42" preserveAspectRatio="none">'+a.map((v,i)=>'<rect x="'+(i*3)+'" width="2.25" y="'+(21-20*v)+'" height="'+(40*v)+'" fill="'+c+'" rx=".9"/>').join('')+'</svg>';
async function mix(mode){
const voice=mode==='v'||mode==='m',len=mode==='a'?D[0].len:mode==='d'?D.demo.len:mode==='v'?D[fx&&built?'wet':'dry'].len:Math.max(D.base.len,+$('delay').value+D.dry.len+(fx&&built?.35:0)),o=new (window.OfflineAudioContext||window.webkitOfflineAudioContext)(2,Math.round(len*48000),48000);
async function add(k,t,g,ph=false,skip=0){const s=o.createBufferSource();s.buffer=await get(k);let tail=s;
if(ph){for(const [type,f] of [['highpass',455],['highpass',455],['lowpass',3670],['lowpass',3670]]){const a=o.createBiquadFilter();a.type=type;a.frequency.value=f;tail.connect(a);tail=a}const dc=o.createDynamicsCompressor();dc.threshold.value=-20;dc.ratio.value=2;tail.connect(dc);tail=dc;g*=1.15}
const a=o.createGain();a.gain.value=g;tail.connect(a);a.connect(o.destination);s.start(t,skip)}
if(mode==='a')await Promise.all(active.map((yes,i)=>yes?add(i,0,1):null));if(mode==='d')await add('demo',0,1);
if(mode==='m')await add('base',0,1);
if(voice){let w=built&&fx,t=mode==='v'?0:+$('delay').value-(w?.54:0);await add(w?'wet':'dry',Math.max(0,t),+$('vol').value/100,fx&&!built,Math.max(0,-t))}
const out=await o.startRendering();let max=.98;for(let j=0;j<2;j++){const a=out.getChannelData(j);for(let k=0;k<a.length;k++)max=Math.max(max,Math.abs(a[k]))}if(max>.98){for(let j=0;j<2;j++){const a=out.getChannelData(j);for(let k=0;k<a.length;k++)a[k]*=.98/max}}return out}
function makeWav(a){const n=a.length,bytes=new ArrayBuffer(44+4*n),d=new DataView(bytes);const wr=(i,t)=>[...t].forEach((c,j)=>d.setUint8(i+j,c.charCodeAt(0)));wr(0,'RIFF');d.setUint32(4,36+4*n,true);wr(8,'WAVEfmt ');d.setUint32(16,16,true);[1,2].forEach((x,i)=>d.setUint16(20+i*2,x,true));d.setUint32(24,48000,true);d.setUint32(28,192000,true);d.setUint16(32,4,true);d.setUint16(34,16,true);wr(36,'data');d.setUint32(40,n*4,true);for(let ch=0;ch<2;ch++){const l=a.getChannelData(ch);for(let k=0;k<n;k++)d.setInt16(44+4*k+ch*2,Math.round(32767*l[k]),true)}return new Blob([bytes],{type:'audio/wav'})}
function timeline(){const s=+$('delay').value,l=D.dry.len,e=s+l,m=+$('male').value,G=m-e,d=Math.max(D.base.len,e,m);const p=t=>(t/d*100).toFixed(3)+'%';
 $('back').innerHTML='<div style="width:'+p(D.base.len)+'">'+svg(D.base.wave,colors[0])+'</div><div style="left:'+p(m)+'" id="pin"></div><div id="tick"></div>';
 $('lane').innerHTML='<div style="position:absolute;left:'+p(s)+';width:'+p(l)+'">'+svg(D.dry.wave,colors[1])+'</div>';
 put('ma','男声 '+m.toFixed(2)+' 秒');put('pos','女声 '+s.toFixed(2)+' 秒');put('gap',Math.abs(G)<.005?'无间隔':(G>0?'间隔 ':'重叠 ')+Math.abs(G).toFixed(2)+' 秒');
 put('desc',fx?'只处理女声　·　高通 455 Hz　低通 3670 Hz':'原始说话声　·　没有手机滤镜');cl('raw',!fx);cl('tel',fx)}
for(const k of ['vol','delay','male'])$(k).oninput=()=>{stop();timeline();put('tips','拖好后先合听，再导出混音。')};
for(const k of ['raw','tel'])on(k,()=>{stop();fx=k==='tel';timeline();put('tips','点「只听女声」比较处理前后。')});
on('align',()=>{$('delay').value=+$('male').value-D.dry.len-1;$('delay').oninput()});timeline();
const orig={base:D.base,dry:D.dry};function wavImg(a){let l=a.getChannelData(0),w=Math.max(1,Math.floor(l.length/145)),peaks=Array.from({length:145},(_,i)=>{let x=0;for(let j=i*w;j<(i+1)*w&&j<l.length;j+=4)x=Math.max(x,Math.abs(l[j]));return x});return peaks.map(a=>a/Math.max(.01,...peaks))}
for(const k of ['base','dry'])$(k==='base'?'bfile':'vfile').onchange=async e=>{const f=e.target.files[0];if(!f)return;stop();try{if(f.size>140000000)throw Error();const b=await synth().decodeAudioData(await f.arrayBuffer());if(b.duration>420||b.duration<.1)throw Error();D[k]={buff:b,wave:wavImg(b),len:b.duration};put(k==='base'?'bn':'vn','自选 · '+b.duration.toFixed(2)+' 秒');if(k==='base'){$('delay').max=b.duration;$('male').value=Math.min(b.duration,4.69)}else built=false;timeline();put('tips','已载入。请按自己的音频调整回答时间。')}catch{put('tips','请使用可解码的音频，0.1–420 秒且小于 140 MB。')}e.target.value=''};
on('reset',()=>{stop();Object.assign(D,orig);built=true;fx=false;$('delay').max=5;$('delay').value=1.56;$('vol').value=77;$('male').value=4.69;put('bn','尾声 · 11.80 秒');put('vn','千问 B 版 · 3.13 秒');put('tips','已恢复原素材');timeline()})
