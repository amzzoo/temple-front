import {EFFECTS,PRESETS,presetPatch,matchPreset} from './effects-config.js';
const REBUILD=new Set(['smooth','bevel','bamboo']);
// 面板只调用本机效果模块，不拿 send/Room/cfg。
export function mountEffectsPanel(root,effects,t){
 let timer=null,pending={},staged={};const rows=[];
 function flush(){clearTimeout(timer);effects.configure(pending);pending={};update();}
 function change(id,patch,immediate){
  if(REBUILD.has(id)){staged[id]={...staged[id],...patch};update();return;}
  pending[id]={...pending[id],...patch};
  if(immediate)flush();
  else{clearTimeout(timer);timer=setTimeout(flush,160);}
 }
 const readout=(param,value)=>t('fx_'+param)+' '+value+(param==='samples'||param==='range'?'×':'');
 const heading=document.createElement('h2'),note=document.createElement('p'),reset=document.createElement('button'),apply=document.createElement('button');note.className='envNote';reset.type=apply.type='button';
 root.append(heading,note);
 // 画质档：一次换一整组（effects-config.js 的 presetPatch），之后下面每一项照样能调；调过就显示"自定"。
 const presetRow=document.createElement('div'),presetLabel=document.createElement('label'),preset=document.createElement('select');
 presetRow.className='effectRow';preset.id='effectPreset';presetLabel.htmlFor=preset.id;
 for(const name of ['custom',...PRESETS]){const item=document.createElement('option');item.value=name;preset.append(item);}
 preset.options[0].disabled=true;
 presetRow.append(presetLabel,preset);root.append(presetRow);
 preset.addEventListener('change',()=>{const patch=presetPatch(preset.value,effects.mobile);if(!patch)return;clearTimeout(timer);pending={...pending,...patch};flush();});
 for(const [id,label,param,min,max,step]of EFFECTS){
  const row=document.createElement('div');row.className='effectRow';
  const title=document.createElement('label'),toggle=document.createElement('input'),name=document.createElement('span');toggle.type='checkbox';toggle.id='effect-'+id;title.htmlFor=toggle.id;title.append(toggle,name);
  toggle.addEventListener('change',()=>change(id,{on:toggle.checked},true));
  row.append(title);root.append(row);
  if(!param){
   rows.push({id,label,toggle,name});
   continue;
  }
  if(Array.isArray(min)){
   const select=document.createElement('select');select.id='effect-'+id+'-value';
   for(const choice of min){const item=document.createElement('option');item.value=choice;select.append(item);}
   select.addEventListener('change',()=>change(id,{[param]:Number(select.value)},true));
   row.append(select);rows.push({id,label,param,toggle,name,select});
   continue;
  }
  const rangeLabel=document.createElement('label'),range=document.createElement('input'),value=document.createElement('output');
  const upperLimit=Math.min(max,effects.limits?.[id]??max);
  range.type='range';range.min=min;range.max=upperLimit;range.step=step;
  range.id='effect-'+id+'-value';rangeLabel.htmlFor=range.id;rangeLabel.append(value);
  toggle.disabled=upperLimit===min;
  row.append(rangeLabel,range);
  range.addEventListener('input',()=>{value.textContent=readout(param,range.value);change(id,{[param]:Number(range.value)},false);});
  rows.push({id,label,param,toggle,name,range,value});
 }
 apply.id='effectApplyRebuild';
 root.append(apply,reset);
 apply.addEventListener('click',()=>{Object.assign(pending,staged);staged={};flush();});
 reset.addEventListener('click',()=>{clearTimeout(timer);pending={};staged={};effects.reset();update();});
 function update(){const options=effects.options;heading.textContent=t('fx_title');note.textContent=t('fx_note');reset.textContent=t('fx_reset');
  apply.textContent=t('fx_applyRebuild');apply.disabled=!Object.keys(staged).length;
  presetLabel.textContent=t('fx_preset');
  for(const option of preset.options)option.textContent=t('fx_preset_'+option.value);
  preset.value=matchPreset(Object.fromEntries(Object.keys(options).map(id=>[id,{...options[id],...pending[id]}])),effects.mobile);
  for(const {id,label,param,toggle,name,range,value,select} of rows){
   const current={...options[id],...pending[id],...staged[id]};
   toggle.checked=!toggle.disabled&&current.on;
   name.textContent=t(label);
   if(select){
    select.value=current[param];select.disabled=!toggle.checked;
    select.setAttribute('aria-label',t(label));
    for(const option of select.options){
     const choice=option.value;
     if(param==='bias')option.textContent=choice==='0'?t('fx_auto'):choice==='99'?t('fx_baseMip'):choice;
     else if(param==='pixelRatio')option.textContent=choice==='0'?t('fx_native'):choice+'×';
     else if(param==='distance')option.textContent=choice+' m';
     else if(param==='scale')option.textContent=t(choice==='0.5'?'fx_atlasHalf':'fx_atlasFull');
     else option.textContent=choice;
    }
   }
   if(!range)continue;
   range.value=current[param];
   range.disabled=!toggle.checked;
   range.setAttribute('aria-label',t(label)+' · '+t('fx_'+param));
   value.textContent=readout(param,range.value);
  }
 }update();return {update,dispose(){clearTimeout(timer);root.replaceChildren();}};
}
