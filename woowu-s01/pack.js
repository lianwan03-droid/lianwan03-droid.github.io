document.addEventListener('click',async ev=>{
 const a=ev.target.closest('a[download]')
 if(!a||original||!a.href.endsWith('.zip'))return
 ev.preventDefault()
 if(a.dataset.busy)return
 const name=a.href.split('/').pop(),[list,end]=bundles[name.slice(0,-4)],text=a.textContent,parts=[]
 const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
 a.dataset.busy=1
 try{
 for(const [header,path,size] of list){
 a.textContent='打包中 '+(parts.length/2+1)+' / '+list.length
 const res=await fetch(path),file=await res.blob()
 if(!res.ok||file.size!==size)throw Error(path)
 parts.push(bytes(header),file)
 }
 parts.push(bytes(end))
 const url=URL.createObjectURL(new Blob(parts,{type:'application/zip'})),link=document.createElement('a')
 link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),60000)
 }catch(err){alert('资源读取失败，请重试。'+err.message)}
 finally{a.textContent=text;delete a.dataset.busy}
})
