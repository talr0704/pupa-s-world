import {createPopa} from '../popa-browser.js';
import {createMomo} from './momo.js';
import {progressStore,actionId} from './progress/store.js?v=4';
import {createLola} from './lola.js';

const $=id=>document.getElementById(id);
const careers={designer:['מעצבת אופנה','assets/scenes/shops/props/17-storefronts/images/tailor-front.png','תופרים ומעצבים בגדים'],chef:['שפית','assets/scenes/shops/props/17-storefronts/images/bakery-front.png','אופים ומגישים הזמנות'],beautician:['קוסמטיקאית','assets/scenes/manicure/props/nail-polish/colors/pink/brush.png','מעצבים ציפורניים'],hairdresser:['ספרית','assets/scenes/salon/props/hairdryer/images/hairdryer.png','מעצבים תסרוקות'],farmer:['חקלאית','assets/scenes/garden/basket.svg','מגדלים וקוטפים תוצרת']};
const houses={coastal:['בית החוף','בית נעים להתחלה'],garden:['בית הגינה','פינה פורחת ליד הגינה'],storybook:['בית האגדות','בית צבעוני ברחוב הקטן']};

export function mountArrival({onComplete}){
 const panel=$('arrival-panel'),content=$('arrival-content');
 let forced=false;
 let realtorActor;
 let previews=[];
 const commit=(action,value)=>progressStore.commit(actionId('arrival'),{setup:{action,value}});
 const button=(label,action)=>{const b=document.createElement('button');b.type='button';b.className='arrival-action';b.textContent=label;b.onclick=action;return b;};
 function reveal(){
  realtorActor?.destroy();realtorActor=null;previews.forEach(p=>p.destroy());previews=[];
  const step=forced?'intro':progressStore.read().onboarding.stage;
  if(step==='complete'){panel.hidden=true;onComplete?.();return;}
  panel.hidden=false;panel.dataset.step=step;content.replaceChildren();
  if(step==='intro'){
   let advanced=false;
   const advance=()=>{if(advanced)return;advanced=true;forced=false;video.pause();if(progressStore.read().onboarding.stage==='complete'){panel.hidden=true;onComplete?.();return;}commit('intro');reveal()};
   const frame=document.createElement('iframe');frame.className='intro-wood';frame.src='assets/world/new/wood-frame.html';frame.tabIndex=-1;frame.setAttribute('aria-hidden','true');
   const video=document.createElement('video');video.className='arrival-video';video.src='assets/world/new/intro.mp4';video.autoplay=true;video.muted=true;video.playsInline=true;video.preload='auto';video.controls=false;video.onended=advance;
   video.onerror=()=>{const replay=button('נסי להפעיל את הסרטון',()=>video.play());content.append(replay)};
   content.append(frame,video,button('דלגי על הפתיח',advance));
   video.play().catch(()=>{if(!video.isConnected)return;content.append(button('הפעילי את סרטון הפתיחה',()=>video.play()))});
  }else if(step==='character'){
   const title=document.createElement('h1');title.textContent='עם מי נתחיל את הסיפור?';
   const cards=document.createElement('div');cards.className='arrival-options character-options';
   for(const [name,label,create] of [['popa','פופה',createPopa],['lola','לולה',createLola],['momo','מומו',createMomo]]){
    const b=document.createElement('button');b.className='arrival-choice';b.type='button';b.innerHTML=`<span class="character-portrait"></span><strong>${label}</strong><small>להתחלת ההרפתקה</small>`;
    const portrait=b.querySelector('.character-portrait');b.onclick=()=>{commit('character',name);reveal()};cards.append(b);
    create(portrait,{scale:.32,autoplay:'idle'}).then(actor=>{if(portrait.isConnected)previews.push(actor);else actor.destroy()}).catch(console.error);
   }
   content.append(title,cards);
  }else if(step==='house'){
   const realtor=document.createElement('div');realtor.className='arrival-realtor';
   const actor=document.createElement('div');actor.className='arrival-realtor-actor';actor.id='arrival-lola';actor.setAttribute('aria-label','לולה סוכנת הנדל״ן');
   const speech=document.createElement('p');speech.textContent='שלום, אני לולה! בחרי בית במפת העיר ואראה לך איפה מתחיל הסיפור שלך.';
   realtor.append(actor,speech);
   const title=document.createElement('h1');title.textContent='איזה בית מתאים לך?';
   const cards=document.createElement('div');cards.className='arrival-house-map';cards.setAttribute('role','group');cards.setAttribute('aria-label','מפת בתים לבחירה');
   for(const [id,[label,description]] of Object.entries(houses)){
    const b=document.createElement('button');b.className='arrival-map-house house-choice';b.dataset.house=id;b.type='button';b.setAttribute('aria-label',label+' — '+description);
    b.innerHTML=`<strong>${label}</strong>`;
    b.onclick=()=>{commit('house',id);reveal()};cards.append(b);
   }
   const city=document.createElement('div');city.className='arrival-house-scene';city.append(realtor,cards);content.append(title,city);
   createLola(actor,{scale:.48,realtor:true,autoplay:'wave',label:'לולה, סוכנת הנדל״ן'}).then(instance=>{if(actor.isConnected)realtorActor=instance;else instance.destroy()}).catch(console.error);
  }else if(step==='career'){
   const title=document.createElement('h1');title.textContent='מה תרצי לעשות בעיר?';
   const copy=document.createElement('p');copy.textContent='בחרי קריירה להתחלה. בהמשך אפשר לעבור למסלול אחר.';
   const cards=document.createElement('div');cards.className='arrival-options career-options';
   for(const [id,[label,img,description]] of Object.entries(careers)){
    const b=document.createElement('button');b.className='arrival-choice';b.type='button';b.innerHTML=`<span class="career-art ${id}" aria-hidden="true"><i></i><b></b><em></em></span><strong>${label}</strong><small>${description}</small>`;
    b.onclick=()=>{commit('career',id);reveal()};cards.append(b);
   }
   content.append(title,copy,cards);
  }
  content.querySelector('button:not(:disabled)')?.focus({preventScroll:true});
 }
 window.popaSceneAnimations?.registerAction('home:arrival-city','פתיח העיר — תנועה במשחק',()=>{forced=true;reveal()});
 return {open(force=false){forced=force;reveal()},get active(){return !panel.hidden}};
}
