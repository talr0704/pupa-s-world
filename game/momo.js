import {mountLayeredCharacter} from '../shared/layered-character.js';
import {createMomoPlayer} from '../shared/momo-motion.js';
import {mountMomoExpressions} from '../shared/momo-expressions.js';
const base=new URL('../assets/characters/momo/',import.meta.url);
export async function createMomo(mount,{scale=1,autoplay='idle'}={}){
 const root=document.createElement('div');root.className='popa-browser momo-browser';root.style.position='relative';root.setAttribute('role','img');root.setAttribute('aria-label','מומו');mount.append(root);
 function setScale(s){root.style.width=440*s+'px';root.style.height=475*s+'px';}setScale(scale);
 const load=async p=>{const r=await fetch(new URL(p,base));if(!r.ok)throw Error(p);return r.json()};
 const [review,source]=await Promise.all([load('animations/review.json'),load('animations/approved.json')]);
 const view=await mountLayeredCharacter(root,{assemblyUrl:new URL('assembly.json',base),expectedId:'momo',motionRig:true,headFollowers:review.headFollowers});
 let player;const face=await mountMomoExpressions({images:new Map([...view.nodes].map(([n,v])=>[n,v.img])),groups:new Map([...view.nodes].map(([n,v])=>[n,v.group])),getScaleY:n=>player?.poses[n]?.scaleY??1});
 const clips=Object.fromEntries(review.approvedClips.map(id=>[id,source[id]]));player=createMomoPlayer(view,{clips,face});
 const aliases={interact:'curious',hold:'idle',pet:'happy',sit:'rest',stop:'idle'};let action='idle';function play(n){action=n;player.play(clips[n]?n:aliases[n]||'idle');}play(autoplay);player.setVisible(true);
 return {root,element:view.root,setScale,play,get action(){return action},stop(){play('idle')},clearItem(){},attachItem(){},destroy(){player.destroy();view.destroy();root.remove()}};
}
export async function createMomoWardrobe(){return {entries:[],looks:['default'],async refresh(){},async wear(){},destroy(){}};}
