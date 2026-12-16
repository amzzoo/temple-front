// Local demo only. Use actual door anchors so neither the server nor the walk mesh changes.
export function visit(world){
 const q=new URLSearchParams(globalThis.location?.search??'')
 if(!q.has('demo')||!q.has('visit'))return null
 const key=q.get('visit'),side=key==='east'?-1:1
 if(!world.regions?.lecture1||!world.regions?.lecture2||!world.objects.burner)return null
 if(key==='sweep'){
   const o=world.objects.leaf3
   return {key,pt:{x:o.x-.65,z:o.z+1.11},cam:{yaw:2.11,pitch:.24,dist:3.74}}
 }
 if(key==='inside')return {key,pt:{x:0,z:world.regions.hall.door.z-9.1},cam:{yaw:0,pitch:-.069,dist:7.9}}
 if(key==='gate')return {key,pt:{x:1,z:world.spawn.z-4},cam:{yaw:Math.PI-.14,pitch:-.046,dist:7.5}}
 if(key==='hall')return {key,pt:{x:1.95,z:world.objects.burner.z+17.5},cam:{yaw:.076,pitch:-.078,dist:9.7}}
 if(!['east','west'].includes(key))return null
 const door=world.regions[side===1?'lecture1':'lecture2']?.door
 if(!door)return null
 if(key==='east')return {key,pt:{x:door.x-6.5,z:door.z-6.36},cam:{yaw:-Math.PI/2-.67,pitch:-.028,dist:6.42}}
 return {key,pt:{x:door.x+side*(globalThis.innerWidth<600?8.76:7.1),z:door.z+side*2.52},cam:{yaw:side*Math.PI/2-.25,pitch:-.042,dist:7.72}}
}

export function visitBar(key,toggle,changeHeight){
 const css=document.createElement('style')
 css.textContent=`
 #toast{bottom:auto;top:calc(118px + var(--safe-t));left:auto;right:14px;transform:none;font-size:12px}
 #top .brand{text-shadow:0 1px 4px #291704,0 1px 8px #261507}
 #banner.demo{top:calc(109px + var(--safe-t));justify-content:flex-start;padding-left:14px}
 #banner.demo>span{font-size:11px;padding:4px 9px;background:#271b16aa}
 @media(max-width:868px){#toast{top:calc(156px + var(--safe-t))}#banner.demo{top:auto;bottom:calc(116px + var(--safe-b,0px));justify-content:center;padding:0}}
 `
 document.head.append(css)
 const bar=document.createElement('nav')
 bar.setAttribute('aria-label','院落预览')
 bar.style.cssText='position:fixed;z-index:20;top:calc(69px + var(--safe-t));left:12px;display:flex;flex-wrap:wrap;gap:3px;font:13px serif;background:#271b16c9;border:1px solid #eac58f5c;border-radius:18px;padding:3px;max-width:min(94vw,905px)'
 const style='border:0;color:#ffe2b2;padding:5px 7px;text-decoration:none;cursor:pointer;border-radius:16px;font:inherit;white-space:nowrap;background:'
 for(const [id,title,h] of [['west','西院砖堂',8.5],['east','林下精舍',15.5],['hall','大殿',8.5],['inside','殿内',9],['sweep','扫地',9],['gate','山门',8.5]]){
  const a=document.createElement('a')
  a.href='?demo&enter&visit='+id+'&weather=clear&hour='+h
  a.textContent=title
  a.style.cssText=style+(key===id?'#ad552f':'transparent')
  bar.append(a)
 }
 const action=(label,detail)=>{
   const el=document.createElement('button')
   el.textContent=label
   el.style.cssText=style+'#885426'
   el.onclick=()=>{document.dispatchEvent(new CustomEvent('temple-visit',{detail}));el.blur()}
   bar.append(el)
 }
 if(['west','east','hall'].includes(key))action('走进去','enter')
 if(key==='sweep')action('扫一堆','sweep')

 const button=document.createElement('button')
 button.textContent=new URLSearchParams(location.search).has('classic')?'看新景':'看原景'
 button.style.cssText=style+'#856740'
 button.onclick=()=>{button.textContent=toggle()?'看原景':'看新景';button.blur()}
 bar.append(button)
 if(key==='west'||key==='east'){
  const classic=new URLSearchParams(location.search).has('classic')
  const link=document.createElement('a')
  link.textContent=classic?'新版 13米':'原版 8米'
  link.style.cssText=style+'#665637'
  const url=new URL(location.href)
  if(classic)url.searchParams.delete('classic')
  else url.searchParams.set('classic','1')
  link.href=url.href
  bar.append(link)
 }
 if(!new URLSearchParams(location.search).has('classic')){
   const heights=[['舒展',.76],['挺拔',1],['参天',1.32]]
   const group=document.createElement('div')
   group.setAttribute('role','group')
   group.setAttribute('aria-label','树高')
   group.style.cssText='display:flex;align-items:center;padding-left:9px;gap:2px;color:#e3d8a9;background:#26331fcf;border-radius:16px'
   group.append('树高')
   let current=2
   try{current=Number(sessionStorage.getItem('groveHeightTall')??2)}catch{}
   const choose=n=>{
     if(!heights[n])n=2
     const [label,factor]=heights[n]
     for(const b of group.children){
       b.style.background=b.textContent===label?'#657638':'transparent'
       b.setAttribute('aria-pressed',String(b.textContent===label))
     }
     changeHeight(factor)
     try{sessionStorage.setItem('groveHeightTall',String(n))}catch{}
   }
   heights.forEach(([name],i)=>{
     const b=document.createElement('button')
     b.textContent=name;b.style.cssText=style+'transparent'
     b.onclick=()=>{if(button.textContent==='看新景')button.click();choose(i);b.blur()}
     group.append(b)
   })
   bar.append(group)
   choose(current)
 }
 document.body.append(bar)
 return ()=>{css.remove();bar.remove()}
}
