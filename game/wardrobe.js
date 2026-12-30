import {readSewn} from './sewn-storage.js';
import { setOutfitBody } from '../shared/outfit-body.js?v=rounded-arms';
const thresholds = new Map([
  ['uploaded-chef',25], ['uploaded-salon',50], ['uploaded-tailor',75],
  ['uploaded-gardener',100], ['uploaded-post',125], ['uploaded-singer',150]
]);

export function outfitLock(id, wallet) {
  const goal=thresholds.get(id);
  return goal && Math.max(wallet.coins,wallet.peak??0)<goal ? goal : 0;
}

// Fitted clothes use the same design canvas, artwork offsets and attachment transforms as the studio.
export function sewnHangerPreview(partsArt){
  if(!partsArt?.length)return null;
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
  svg.setAttribute('xmlns',ns);svg.setAttribute('viewBox','0 0 440 475');
  svg.setAttribute('width','440');svg.setAttribute('height','475');
  const artwork=document.createElementNS(ns,'g');
  try{
    let definitionsAdded=false;
    for(const part of [...partsArt].sort((a,b)=>a.layer-b.layer)){
      if(!part.asset?.startsWith('data:image/svg+xml'))continue;
      const contents=part.asset.slice(part.asset.indexOf(',')+1);
      const source=new DOMParser().parseFromString(decodeURIComponent(contents),'image/svg+xml').documentElement;
      if(source.localName!=='svg')continue;
      if(!definitionsAdded){const defs=source.querySelector(':scope > defs');if(defs){svg.append(document.importNode(defs,true));definitionsAdded=true;}}
      const shape=source.querySelector('[data-garment-part]');
      if(shape)artwork.append(document.importNode(shape,true));
    }
    if(!artwork.children.length)return null;
    svg.append(artwork);
    Object.assign(svg.style,{position:'absolute',left:'-10000px',top:'0',visibility:'hidden',pointerEvents:'none'});
    document.body.append(svg);
    let bounds;
    try{bounds=artwork.getBBox()}finally{svg.remove();svg.removeAttribute('style');}
    if(!bounds||!Number.isFinite(bounds.width)||!Number.isFinite(bounds.height)||bounds.width<1||bounds.height<1)return null;
    const padding=7,x=Math.max(0,bounds.x-padding),y=Math.max(0,bounds.y-padding);
    const width=Math.min(440-x,bounds.x+bounds.width+padding-x),height=Math.min(475-y,bounds.y+bounds.height+padding-y);
    svg.setAttribute('viewBox',`${x} ${y} ${width} ${height}`);
    svg.setAttribute('width',String(width));svg.setAttribute('height',String(height));
    return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(svg));
  }catch(error){svg.remove();console.warn('Sewn wardrobe preview unavailable',error);return null;}
}
export async function createWardrobe(popa,store) {
  const locked=id=>store && outfitLock(id,store.read().wallet);
  const response=await fetch(new URL('../assets/characters/popa/outfits/catalog.json?v=uploaded-sheets-11',import.meta.url));
  if(!response.ok)throw Error('Cannot load wardrobe catalogue');
  const catalog=await response.json(),looks=new Map();
  let localDrafts=[];
  try{const data=JSON.parse(localStorage.getItem('popa.outfit-placements.v1')||'null');if(data?.character==='popa'&&Array.isArray(data.looks))localDrafts=data.looks;}catch{}
  for(const look of catalog.looks){
    let data;
    if(look.placements){const response=await fetch(new URL('../'+look.placements,import.meta.url),{cache:'no-cache'});if(!response.ok)throw Error('Cannot load fitted outfit');data=await response.json();}
    else {const saved=localDrafts.find(l=>l.id===look.id&&l.parts?.length===look.parts.length&&l.parts.every(p=>look.parts.some(ref=>ref.id===p.id&&ref.asset===p.asset)&&['x','y','width','height','rotation','layer'].every(key=>Number.isFinite(p[key]))&&p.width>0&&p.height>0));data={version:1,character:'popa',canvas:[440,475],looks:[saved??{id:look.id,parts:look.parts,hiddenBase:['shirt','pinafore','flower']}]};}
    const fit=data.looks?.find(l=>l.id===look.id);
    if(data.version!==1||data.character!=='popa'||JSON.stringify(data.canvas)!=='[440,475]'||!fit||fit.parts.length!==look.parts.length)throw Error('Invalid fitted outfit');
    const ids=new Set();
    for(const p of fit.parts){const original=look.parts.find(item=>item.id===p.id);
      if(!original||ids.has(p.id)||p.asset!==original.asset||!['body','head','left_arm','right_arm','foot_left','foot_right'].includes(p.attachment)||['x','y','width','height','rotation','layer'].some(key=>!Number.isFinite(p[key]))||p.width<=0||p.height<=0)throw Error('Invalid outfit part');ids.add(p.id);
    }
    looks.set(look.id,{look,fit});
  }
  let sewn=await readSewn();
  const character=popa.element,baseGroups=new Map([...character.querySelectorAll('.cat-part')].map(image=>[image.dataset.sprite,image.parentElement]));
  const originals=new Map([...baseGroups.values()].map(group=>{const outer=group.closest('.cat-layer');return [outer,outer.style.zIndex];}));
  const baseVisibility=new Map(['shirt','pinafore','flower'].map(id=>[id,baseGroups.get(id).style.visibility]));
  let mounted=[],raf=0,request=0,selected='default';
  function clear(){cancelAnimationFrame(raf);mounted.forEach(part=>part.outer.remove());mounted=[];for(const [outer,z]of originals)outer.style.zIndex=z;for(const [id,visibility]of baseVisibility)baseGroups.get(id).style.visibility=visibility;popa.root.style.overflow='';}
  function follow(){
    const body=getComputedStyle(baseGroups.get('head').closest('.cat-body-motion')),head=getComputedStyle(baseGroups.get('flower').closest('.cat-head-motion'));
    for(const part of mounted){const attachment=part.data.attachment;
      for(const [node,source]of [[part.body,attachment.startsWith('foot_')?null:body],[part.head,attachment==='head'?head:null],[part.limb,['left_arm','right_arm','foot_left','foot_right'].includes(attachment)?getComputedStyle(baseGroups.get(attachment)):null]]){
        node.style.transform=source?.transform??'none';if(source)node.style.transformOrigin=source.transformOrigin;
      }
    }
    raf=requestAnimationFrame(follow);
  }
  async function wear(id,{fabric,print='none'}={}){
    if(locked(id))throw Error('Outfit is locked');
    const token=++request;
    if(id==='default'){clear();setOutfitBody(character,false);selected=id;character.dataset.outfit=id;return;}
    const custom=sewn.find(g=>g.customId===id);
    if(custom){clear();for(const [outer,z]of originals)outer.style.zIndex=String(Number(z)*1000);for(const id of ['shirt','pinafore'])baseGroups.get(id).style.visibility='hidden';setOutfitBody(character,true);mounted=custom.partsArt.map(p=>{const outer=document.createElement('div'),body=document.createElement('div'),head=document.createElement('div'),limb=document.createElement('div'),image=new Image();outer.className='cat-group worn-layer';outer.style.zIndex=String(Math.round(p.layer*1000));for(const n of [body,head,limb])n.className='cat-group';image.src=p.asset;image.style.cssText='position:absolute;left:0;top:0;width:440px;height:475px;pointer-events:none';limb.append(image);head.append(limb);body.append(head);outer.append(body);character.append(outer);return {outer,body,head,limb,data:{attachment:'body'}}});selected=id;character.dataset.outfit=id;follow();return;}
    const item=looks.get(id);if(!item)throw Error('Unknown fitted outfit');
    const prepared=await Promise.all(item.fit.parts.filter(p=>p.visible).map(async p=>{
      const original=item.look.parts.find(part=>part.id===p.id),image=new Image();image.src=new URL('../'+(original.renderAsset??original.asset)+'?artwork=9',import.meta.url).href;image.alt='';image.draggable=false;image.dataset.wornPart=p.id;image.className='worn-clothing';
      await image.decode();const [nw,nh]=original.naturalSize,[aw,ah]=original.artworkSize??original.naturalSize,[dx,dy]=original.artworkOffset??[0,0],sx=p.width/nw,sy=p.height/nh;
      Object.assign(image.style,{position:'absolute',maxWidth:'none',objectFit:'fill',left:`${p.x-p.width/2+dx*sx}px`,top:`${p.y-p.height/2+dy*sy}px`,width:`${aw*sx}px`,height:`${ah*sy}px`,transformOrigin:`${(nw/2-dx)*sx}px ${(nh/2-dy)*sy}px`,transform:`rotate(${p.rotation}deg)`});
      let textile;
      if(fabric && /^(dress|skirt)_body$/.test(p.id)){
        textile=document.createElement('span');
        textile.style.cssText=image.style.cssText;
        Object.assign(textile.style,{
          backgroundImage:`${print},url("${fabric}")`,backgroundSize:'36px auto,36px auto',
          maskImage:`url("${image.src}")`,maskSize:'100% 100%',
          mixBlendMode:'multiply',opacity:'.7',pointerEvents:'none'
        });
        textile.setAttribute('aria-hidden','true');
      }
      const outer=document.createElement('div');outer.className='cat-group worn-layer';outer.style.zIndex=String(Math.round(p.layer*1000));const body=document.createElement('div'),head=document.createElement('div'),limb=document.createElement('div');for(const node of [body,head,limb])node.className='cat-group';limb.append(image);if(textile)limb.append(textile);head.append(limb);body.append(head);outer.append(body);
      return {outer,body,head,limb,data:p};
    }));
    if(token!==request)return;
    clear();for(const [outer,z]of originals)outer.style.zIndex=String(Number(z)*1000);
    for(const id of new Set([...(item.fit.hiddenBase??[]),'flower']))if(baseVisibility.has(id))baseGroups.get(id).style.visibility='hidden';
    setOutfitBody(character,true);mounted=prepared;for(const part of mounted)character.append(part.outer);popa.root.style.overflow='visible';selected=id;character.dataset.outfit=id;follow();
  }
  return {wear,async refresh(){sewn=await readSewn();},get selected(){return selected;},destroy(){request++;clear();setOutfitBody(character,false);},get looks(){const wallet=store?.read().wallet;return [...[...looks.keys()].filter(id=>!wallet||!outfitLock(id,wallet)),...sewn.map(g=>g.customId)]},get entries(){const wallet=store?.read().wallet;return [...sewn.map((g,i)=>({id:g.customId,label:"בגד שתפרתי "+(i+1),fitted:true,garments:g.partsArt,previewAsset:sewnHangerPreview(g.partsArt)})),...[...looks].map(([id,{look}])=>({id,lock:wallet?outfitLock(id,wallet):0,label:look.label,fitted:!!look.placements,garments:look.parts.filter(p=>/^(pajama|dress|coat|shirt|sweater|jacket|vest|cape|skirt)_body$/.test(p.id)).map(p=>({...p,asset:p.renderAsset??p.asset}))}))]}};
}
