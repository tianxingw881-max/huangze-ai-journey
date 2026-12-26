document.querySelectorAll('pre').forEach(p=>{
 const b=document.createElement('button');b.textContent='复制提示词';p.after(b);
 b.onclick=p.onclick=async()=>{try{await navigator.clipboard.writeText(p.textContent);b.textContent='已复制';setTimeout(()=>b.textContent='复制提示词',2200)}catch{prompt('请长按复制',p.textContent)}}
})
