import {POPA_CLIPS} from '../popa-clips.js';
import {readSewn} from './sewn-storage.js';
import {sewnHangerPreview} from './wardrobe.js';

const base=new URL('../assets/characters/lola/',import.meta.url);
const manualFit={"face/neutral/right-eye":{"x":0,"y":0,"scaleX":1.5,"scaleY":1.2,"rotation":0},"face/neutral/left-eye":{"x":0,"y":0,"scaleX":1.5,"scaleY":1.2,"rotation":0},"face/neutral/mouth":{"x":0,"y":11,"scaleX":1.2,"scaleY":1.2,"rotation":0},"flower":{"x":442.5493150684931,"y":534.2839041095891,"width":60,"height":60,"rotation":-8,"pivotX":473,"pivotY":561,"z":60},"tail":{"x":518.9359589041096,"y":558.016095890411,"width":112.95,"height":112.05,"rotation":-17,"pivotX":576,"pivotY":615,"z":20},"uniform-sleeve-left":{"x":368.87671232876704,"y":490.0616438356164,"width":70,"height":85,"rotation":40,"pivotX":401,"pivotY":535,"z":75},"uniform-clipboard":{"x":586.8082191780821,"y":520.2123287671233,"width":75,"height":93,"rotation":0,"pivotX":546,"pivotY":538,"z":80},"uniform-sleeve-right":{"x":511.3424657534247,"y":494.1712328767123,"width":70,"height":85,"rotation":-42,"pivotX":546,"pivotY":538,"z":75},"uniform-jacket":{"x":376.86986301369865,"y":435.23287671232873,"width":205,"height":185,"rotation":0,"pivotX":475,"pivotY":580,"z":85},"uniform-skirt":{"x":365.6301369863014,"y":544.4520547945206,"width":224,"height":118,"rotation":0,"pivotX":475,"pivotY":580,"z":41},"head":{"x":308.8,"y":307.67,"width":342.4,"height":254.66,"rotation":0,"pivotX":480,"pivotY":526,"z":90},"worn/storybook":{"x":341.50124657534246,"y":452.0273972602739,"width":270,"height":230,"rotation":0,"pivotX":0,"pivotY":0,"z":70},"worn/lotus-fairy":{"x":361.3039726027397,"y":428.7397260273973,"width":240,"height":250,"rotation":0,"pivotX":0,"pivotY":0,"z":70}};
const compatibleLooks=new Set(['storybook','lotus-fairy']);
const partName=file=>file.split('/').pop().replace(/\.png$/,'');
const faceParts={
 neutral:['eye_open_left','eye_open_right','mouth_closed'],happy:['eye_happy_left','eye_happy_right','mouth_happy'],
 surprised:['eye_open_left','eye_open_right','mouth_surprised'],content:['eye_happy_left','eye_happy_right','mouth_closed'],
 sleepy:['eye_happy_left','eye_happy_right','mouth_closed']
};
const facePositions={eye_open_left:[76,102,52,57],eye_open_right:[214,103,45,51],eye_happy_left:[78,112,51,31],eye_happy_right:[210,111,50,43],mouth_closed:[137,150,59,55],mouth_happy:[140,148,50,65],mouth_surprised:[139,149,51,64],nose:[139,126,51,39],blush_left:[27,136,66,44],blush_right:[246,136,53,53]};
const motionMap={left:'arm_left',right:'arm_right',leftFoot:'leg_left',rightFoot:'leg_right',tail:'tail',head:'head',body:'dress'};
const LABEL={idle:'מנוחה',walk:'הליכה',wave:'נפנוף',happy:'שמחה',curious:'סקרנות',interact:'אינטראקציה',hold:'החזקה',pet:'ליטוף',rest:'מנוחה'};
function url(file){return new URL(file,base).href;}
function placement(node,x,y,w,h){Object.assign(node.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});}
function pose(values,amplify=1){return `translate(${(values.x||0)*amplify}px,${(values.y||0)*amplify}px) rotate(${values.rotate||0}deg) scale(${values.scaleX||values.scale||1},${values.scaleY||values.scale||1})`;}

/** The same public character controls as createPopa, with Lola's own calibrated pivots. */
export async function createLola(mount,{scale=1,autoplay='idle',label='לולה',realtor=false}={}){
 const [layout,...originalClips]=await Promise.all(['assembly.json','animations/idle.json','animations/wave.json','animations/bounce.json'].map(async file=>{const r=await fetch(url(file));if(!r.ok)throw Error('Cannot load Lola: '+file);return r.json();}));
 const clips=Object.assign({},...originalClips);
 const root=document.createElement('div');root.className='lola-browser';root.setAttribute('role','img');root.setAttribute('aria-label',label);
 const frame=document.createElement('div');frame.className='lola-frame';const globalMotion=document.createElement('div');globalMotion.className='lola-global';const character=document.createElement('div');character.className='lola-character';globalMotion.append(character);frame.append(globalMotion);root.append(frame);mount.append(root);
 const nodes=new Map(),animations=[];let timer=0,blinkTimer=0,destroyed=false,action='stop',outfit='default';
 function setScale(value){if(!Number.isFinite(value)||value<=0)throw RangeError('Invalid Lola scale');const f=.73*value;root.style.width=440*value+'px';root.style.height=475*value+'px';frame.style.left=-180*f+'px';frame.style.top=-175*f+'px';frame.style.transform=`scale(${f})`;}
 setScale(scale);
 const loads=[];
 for(const [index,layer] of layout.layersBackToFront.entries()){
  if(layer.visible===false)continue;
  const name=partName(layer.file),motion=document.createElement('div'),img=document.createElement('img');
  motion.className='lola-motion lola-layer';motion.dataset.sceneMotion='lola-'+name;motion.style.zIndex=String((layer.zIndex??index)*10);
  motion.style.transformOrigin=`${layer.pivotX}px ${layer.pivotY}px`;
  img.className='lola-part';img.alt='';img.draggable=false;img.src=url(name==='head'?'Head/head_clean.png':layer.file);
  loads.push(img.decode().then(()=>placement(img,layer.centerX-img.naturalWidth*layer.scaleX/2,layer.centerY-img.naturalHeight*layer.scaleY/2,img.naturalWidth*layer.scaleX,img.naturalHeight*layer.scaleY)));
  img.style.transform=`rotate(${layer.clockwiseDegrees||0}deg)`;
  motion.append(img);character.append(motion);nodes.set(name,{motion,img,layer});
 }
 await Promise.all(loads);
 // The source head contains a fixed expression. Cover only its interior so its outline stays intact.
 function applyFit(n,v){if(!n||!v)return;placement(n.img,v.x,v.y,v.width,v.height);n.img.style.transform=`rotate(${v.rotation}deg)`;n.motion.style.transformOrigin=`${v.pivotX}px ${v.pivotY}px`;n.motion.style.zIndex=String(v.z);}
 for(const [k,v] of Object.entries(manualFit))if(!k.includes('/'))applyFit(nodes.get(k),v);
 const head=nodes.get('head'),face=document.createElement('div');face.className='lola-face';
 const headLayer=head.layer;
 placement(face,manualFit.head.x,manualFit.head.y,320,238);
 face.style.transform=`scale(${manualFit.head.width/320},${manualFit.head.height/238})`;face.style.transformOrigin='top left';head.motion.append(face);
 const eye=(x,closed)=>closed?`<path d="M${x-19} 133 Q${x} 108 ${x+19} 133" fill="none" stroke="#49210e" stroke-width="9" stroke-linecap="round"/>`:`<ellipse cx="${x}" cy="129" rx="14" ry="20" fill="#49210e"/><ellipse cx="${x-4}" cy="121" rx="4" ry="5" fill="#fff4e7"/>`;
 function setExpression(expression='neutral',blinking=false){
  const closed=blinking||['happy','content','sleepy'].includes(expression);
  const mouth=expression==='surprised'?'<ellipse cx="156" cy="158" rx="10" ry="13" fill="#49210e"/>':expression==='happy'?'<path d="M136 145 Q156 158 176 145 Q172 178 156 178 Q140 178 136 145Z" fill="#e97e79" stroke="#49210e" stroke-width="4" stroke-linejoin="round"/>':'<path d="M136 145 Q145 155 156 145 Q167 155 176 145" fill="none" stroke="#49210e" stroke-width="4" stroke-linecap="round"/>';
  face.dataset.expression=expression;face.innerHTML=`<svg viewBox="0 0 320 238" width="320" height="238"><g data-feature="left-eye">${eye(92,closed)}</g><g data-feature="right-eye">${eye(225,closed)}</g><g data-feature="mouth">${mouth}</g></svg>`;
  for(const f of ['left-eye','right-eye','mouth']){const v=manualFit['face/'+expression+'/'+f]||manualFit['face/neutral/'+f];const t=face.querySelector('[data-feature="'+f+'"]');if(!v||!t)continue;const r=t.getBBox(),cx=r.x+r.width/2,cy=r.y+r.height/2;t.setAttribute('transform',`translate(${v.x} ${v.y}) translate(${cx} ${cy}) rotate(${v.rotation}) scale(${v.scaleX} ${v.scaleY}) translate(${-cx} ${-cy})`);}
 }
 function clearMotion(){clearTimeout(timer);clearTimeout(blinkTimer);for(const a of animations)a.cancel();animations.length=0;}
 function animatePart(name,frames,duration,loop){const entry=nodes.get(name);if(!entry||frames.length<2)return;animations.push(entry.motion.animate(frames,{duration,iterations:loop?Infinity:1,fill:'none',easing:'ease-in-out'}));}
 function original(name){const c=clips[name];if(!c)return false;const duration=c.duration*1000;
  for(const part of new Set(c.keyframes.map(k=>k.part))){const frames=c.keyframes.filter(k=>k.part===part).sort((a,b)=>a.time-b.time).map(k=>({offset:k.time/c.duration,transform:pose(k.values)}));animatePart(part,frames,duration,c.loop);}
  // Jacket, skirt and sleeves follow the same calibrated motion as their attached parts.
  if(outfit==='realtor')for(const [id,source] of [['uniform-jacket','dress'],['uniform-skirt','dress'],['uniform-sleeve-left','arm_left'],['uniform-sleeve-right','arm_right'],['uniform-clipboard','arm_right']]){
    const target=nodes.get(id);if(!target)continue;const frames=c.keyframes.filter(k=>k.part===source).sort((a,b)=>a.time-b.time).map(k=>({offset:k.time/c.duration,transform:pose(k.values)}));if(frames.length>1)animations.push(target.motion.animate(frames,{duration,iterations:c.loop?Infinity:1}));
  }
  if(outfit!=='default'&&outfit!=='realtor'){const frames=c.keyframes.filter(k=>k.part==='dress').sort((a,b)=>a.time-b.time).map(k=>({offset:k.time/c.duration,transform:pose(k.values)}));if(frames.length>1)animations.push(worn.animate(frames,{duration,iterations:c.loop?Infinity:1}));}
  return true;
 }
 function adapted(name){const c=POPA_CLIPS[name];if(!c)return;
  for(const [track,source] of Object.entries(c.tracks)){if(track==='wrapper'||track==='body'){
   const target=track==='wrapper'?globalMotion:character;
   animations.push(target.animate(source.map(p=>({offset:p[0],transform:`translate(${p[1]*2}px,${p[2]*2}px) rotate(${p[3]}deg) scale(${p[4]},${p[5]})`})),{duration:c.duration,iterations:c.loop?Infinity:1}));continue;}
   const part=motionMap[track];if(!part)continue;const frames=source.map(p=>({offset:p[0],transform:`translate(${p[1]*2}px,${p[2]*2}px) rotate(${track==='left'?p[3]*-.42:track==='right'?p[3]*.42:p[3]}deg) scale(${p[4]},${p[5]})`}));
   for(const id of track==='head'?['head','wool_cap','ear_left','ear_right','bow']:track==='left'? [part,'uniform-sleeve-left']:track==='right'?[part,'uniform-sleeve-right','uniform-clipboard']:[part])animatePart(id,frames,c.duration,c.loop);
  }
 }
 function play(name){if(destroyed)throw Error('Lola instance destroyed');if(!POPA_CLIPS[name])throw Error('Unknown Lola clip '+name);clearMotion();action=name;
  const c=POPA_CLIPS[name];setExpression(c.expression);
  for(const id of ['wool_cap','ear_left','ear_right','bow','flower']){
   const entry=nodes.get(id);if(entry)entry.motion.style.transformOrigin=`${manualFit.head.pivotX}px ${manualFit.head.pivotY}px`;
  }
  adapted(name);
  if(c.blink||name==='walk'){const blink=()=>{if(destroyed||action!==name)return;setExpression(c.expression,true);blinkTimer=setTimeout(()=>{setExpression(c.expression);blinkTimer=setTimeout(blink,2200+Math.random()*1800)},155)};blinkTimer=setTimeout(blink,1700);}
  if(!c.loop)timer=setTimeout(()=>{if(action===name)play('idle')},c.duration+80);
  return Promise.resolve();
 }
 function stop(){clearMotion();action='stop';setExpression('neutral');}
 const uniform=[['uniform-skirt','skirt',479,624,224,118,41],['uniform-jacket','jacket',479,553,207,178,42],['uniform-sleeve-left','sleeve_left',375,549,78,85,65],['uniform-sleeve-right','sleeve_right',575,549,78,85,75],['uniform-clipboard','clipboard',605,590,72,93,77]];
 const worn=document.createElement('div');worn.className='lola-worn lola-layer';worn.style.zIndex='43';const wornImg=new Image();wornImg.alt='';worn.append(wornImg);character.append(worn);nodes.set('worn',{motion:worn,img:wornImg});
 for(const [id,file,x,y,w,h,z]of uniform){const motion=document.createElement('div');motion.className='lola-motion lola-layer lola-uniform';motion.style.zIndex=String(z);motion.style.transformOrigin=`${id.includes('sleeve')?(id.endsWith('left')?'399px':'555px'):'475px'} ${id.includes('sleeve')?'532px':'580px'}`;const img=new Image();img.src=url('realtor/'+file+'.png');img.alt='';placement(img,x-w/2,y-h/2,w,h);img.className='lola-part';const limb=id==='uniform-sleeve-left'?'arm_left':id==='uniform-sleeve-right'||id==='uniform-clipboard'?'arm_right':null;if(limb){const l=nodes.get(limb).layer;motion.style.transformOrigin=`${l.pivotX}px ${l.pivotY}px`;if(id.includes('sleeve'))img.style.transform=`rotate(${l.clockwiseDegrees}deg)`;}motion.append(img);character.append(motion);nodes.set(id,{motion,img});}
 for(const [k,v] of Object.entries(manualFit))if(k.startsWith("uniform-"))applyFit(nodes.get(k),v);
 const outfitBase=nodes.get('dress');
 function wear(id,asset,fitId=id){outfit=id;const uniformOn=id==='realtor';for(const el of character.querySelectorAll('.lola-uniform'))el.hidden=!uniformOn;
  outfitBase.motion.hidden=uniformOn||id!=='default';nodes.get('bag').motion.hidden=uniformOn||id!=='default';nodes.get('flower').motion.hidden=uniformOn;worn.hidden=!asset;wornImg.src=asset||'';
  if(asset){const fit=()=>{if(outfit!==id)return;const calibrated=manualFit["worn/"+fitId];if(calibrated){applyFit(nodes.get("worn"),calibrated);return;}const ratio=wornImg.naturalWidth/wornImg.naturalHeight;const h=Math.min(180,250/ratio),w=h*ratio;placement(wornImg,479-w/2,526,w,h);};wornImg.onload=fit;if(wornImg.complete&&wornImg.naturalWidth)fit();}
  if(action!=='stop')play(action);
 }
 function attachItem(element){nodes.get('uniform-clipboard').motion.append(element);}
 function clearItem(){nodes.get('uniform-clipboard').motion.querySelectorAll(':scope > :not(img)').forEach(n=>n.remove());}
 const controller={editorNodes:nodes,editorFace:face,element:character,root,get action(){return action},get clips(){return Object.keys(POPA_CLIPS)},play,stop,setScale,setExpression,wear,attachItem,clearItem,destroy(){if(destroyed)return;destroyed=true;clearMotion();root.remove()}};
 wear(realtor?'realtor':'default');
 if(autoplay)play(autoplay);
 if(window.popaSceneAnimations)for(const name of controller.clips)window.popaSceneAnimations.registerAction('lola:'+mount.id+':'+name,'לולה — '+LABEL[name],()=>controller.play(name));
 return controller;
}

export async function createLolaWardrobe(lola){
 const response=await fetch(new URL('../assets/characters/popa/outfits/catalog.json',import.meta.url));if(!response.ok)throw Error('Wardrobe catalog unavailable');const catalog=await response.json();
 let sewn=await readSewn();
 function entries(){const compatible=catalog.looks.filter(l=>compatibleLooks.has(l.id));return [
  ...compatible.map(l=>({id:l.id,label:l.label,fitted:true,previewAsset:new URL('../'+(l.parts.find(p=>p.id==='dress_body')?.renderAsset??l.parts.find(p=>p.id==='dress_body').asset),import.meta.url).href})),
  ...sewn.filter(g=>compatibleLooks.has(g.id)).map((g,i)=>({id:g.customId,fitId:g.id,label:'בגד שתפרתי '+(i+1),fitted:true,previewAsset:sewnHangerPreview(g.partsArt)}))
 ];}
 return {get entries(){return entries()},get looks(){return ['default',...entries().map(e=>e.id)]},async refresh(){sewn=await readSewn()},async wear(id){if(id==='default'){lola.wear('default');return;}const entry=entries().find(e=>e.id===id);if(!entry?.previewAsset)throw Error('Outfit does not fit Lola');lola.wear(id,entry.previewAsset,entry.fitId||id)},destroy(){}};
}
