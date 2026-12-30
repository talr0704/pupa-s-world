import {createPopa} from '../popa-browser.js';
import {createMomo} from './momo.js';
import {progressStore,actionId} from './progress/store.js?v=life1';
import {createLola} from './lola.js';

const $=id=>document.getElementById(id);
const careers={designer:['מעצבת אופנה','תופרים ומעצבים בגדים'],chef:['שפית','אופים ומגישים הזמנות'],beautician:['קוסמטיקאית','מעצבים ציפורניים'],hairdresser:['ספרית','מעצבים תסרוקות'],farmer:['חקלאית','מגדלים וקוטפים תוצרת']};
const houses={coastal:['בית החוף','בית נעים להתחלה'],garden:['בית הגינה','פינה פורחת ליד הגינה'],storybook:['בית האגדות','בית צבעוני ברחוב הקטן']};

export function mountArrival({onComplete}){
 const panel=$('arrival-panel'),content=$('arrival-content');
 let forced=false;
 let realtorActor;
 let previews=[];
 const commit=(action,value)=>progressStore.commit(actionId('arrival'),{setup:{action,value}});
 const button=(label,action)=>{const b=document.createElement('button');b.type='button';b.className='arrival-action';b.textContent=label;b.onclick=action;return b;};
 function reveal(){
  const loader=window.startSceneLoading?.();
  const wait=task=>loader ? loader.wait(task) : task.catch(console.error);
  realtorActor?.destroy();realtorActor=null;previews.forEach(p=>p.destroy());previews=[];
  const step=forced?'intro':progressStore.read().onboarding.stage;
  if(step==='complete'){panel.hidden=true;const done=onComplete?.();window.startSceneLoading?.()?.wait(done);return;}
  panel.hidden=false;panel.dataset.step=step;content.replaceChildren();
  const art={house:['world/new/map.webp'],career:['scenes/arrival/careers.webp','scenes/arrival/garland.svg','scenes/home/background/coastal-room.png']};
  for(const path of art[step]??[]){
   const image=new Image();
   image.src='assets/'+path;
   wait(image.decode());
  }
  if(step==='intro'){
   let advanced=false;
   const advance=()=>{if(advanced)return;advanced=true;forced=false;video.pause();if(progressStore.read().onboarding.stage==='complete'){panel.hidden=true;const done=onComplete?.();window.startSceneLoading?.()?.wait(done);return;}commit('intro');reveal()};
   const frame=document.createElement('iframe');frame.className='intro-wood';frame.src='assets/world/new/wood-frame.html';frame.tabIndex=-1;frame.setAttribute('aria-hidden','true');
   const video=document.createElement('video');video.className='arrival-video';video.src='assets/world/new/intro.mp4';video.autoplay=false;video.muted=true;video.playsInline=true;video.preload='auto';video.controls=false;video.onended=advance;
   video.onerror=()=>{const replay=button('נסי להפעיל את הסרטון',()=>video.play());content.append(replay)};
   content.append(frame,video,button('דלגי על הפתיח',advance));
   function playIntro(){
    if(!video.isConnected)return;
    const rotation=document.getElementById('rotate-phone');
    if(rotation?.open){rotation.addEventListener('close',playIntro,{once:true});return;}
    video.play().catch(error=>{
     if(!video.isConnected||error.name==='AbortError'||rotation?.open)return;
     video.controls=true;
    });
   }
   if(window.popaLoading)window.popaLoading.revealed.then(playIntro);else playIntro();
  }else if(step==='character'){
   const title=document.createElement('h1');title.textContent='עם מי נתחיל את הסיפור?';
   const cards=document.createElement('div');cards.className='arrival-options character-options';
   for(const [name,label,create] of [['popa','פופה',createPopa],['lola','לולה',createLola],['momo','מומו',createMomo]]){
    const b=document.createElement('button');b.className='arrival-choice';b.type='button';
    b.disabled=name!=='popa';
    b.innerHTML=`<span class="character-portrait"></span><strong>${label}</strong><small>${b.disabled?'בקרוב':'להתחלת ההרפתקה'}</small>`;
    const portrait=b.querySelector('.character-portrait');
    if(!b.disabled)b.onclick=()=>{commit('character',name);reveal()};
    cards.append(b);
    wait(create(portrait,{scale:name==='momo'?0.265:0.32,autoplay:'idle'}).then(actor=>{if(portrait.isConnected)previews.push(actor);else actor.destroy()}));
   }
   content.append(title,cards);
  }else if(step==='house'){
   const realtor=document.createElement('div');realtor.className='arrival-realtor';
   const actor=document.createElement('div');actor.className='arrival-realtor-actor';actor.id='arrival-lola';actor.setAttribute('aria-label','לולה סוכנת הנדל״ן');
   const speech=document.createElement('p');speech.textContent='ברוכה הבאה לשכונה, אני לולה! איזה בית תרצי? מהדלת תצאי למדרחוב. אפשר לאפות, לתפור, לעצב שיער וציפורניים או לגדל תותים בגינה.';
   realtor.append(actor,speech);
   const title=document.createElement('h1');title.textContent='איזה בית מתאים לך?';
   const cards=document.createElement('div');cards.className='arrival-house-map';cards.setAttribute('role','group');cards.setAttribute('aria-label','מפת בתים לבחירה');
   for(const [id,[label,description]] of Object.entries(houses)){
    const b=document.createElement('button');b.className='arrival-map-house house-choice';b.dataset.house=id;b.type='button';b.setAttribute('aria-label',label+' — '+description);
    b.innerHTML=`<strong>${label}</strong>`;
    b.onclick=()=>{commit('house',id);reveal()};cards.append(b);
   }
   const city=document.createElement('div');city.className='arrival-house-scene';city.append(realtor,cards);content.append(title,city);
   wait(createLola(actor,{scale:.48,realtor:true,autoplay:'wave',label:'לולה, סוכנת הנדל״ן'}).then(instance=>{if(actor.isConnected)realtorActor=instance;else instance.destroy()}));
  }else if(step==='career'){
   const title=document.createElement('h1');title.textContent='מה תרצי לעשות בעיר?';
   const copy=document.createElement('p');copy.textContent='בחרי קריירה להתחלה. בהמשך אפשר לעבור למסלול אחר.';
   const cards=document.createElement('div');cards.className='arrival-options career-options';
   for(const [id,[label,description]] of Object.entries(careers)){
    const b=document.createElement('button');b.className='arrival-choice';b.type='button';b.innerHTML=`<span class="career-art ${id}" aria-hidden="true"></span><strong>${label}</strong><small>${description}</small>`;
    b.onclick=()=>{
     commit('career',id);
     const tasks={
      chef:'במאפייה נכין את עוגת הבית ונקשט אותה.',
      designer:'במתפרה נבחר בד ונתפור בגד ראשון.',
      farmer:'בגינה נשתול, נשקה ונקטוף שלושה תותים.',
      hairdresser:'במספרה נפתח את הבקשה של הלקוחה ונעצב לה תסרוקת.',
      beautician:'בפינת הטיפוח נצבע ונקשט ציפורניים ללקוחה.'
     };
     panel.dataset.step='welcome';
     title.textContent='התחלה חדשה בתור '+label;
     copy.textContent=tasks[id]+' צאי מהבית דרך הדלת וקחי הזמנה מהלוח במדרחוב. כל החנויות פתוחות לך גם בהמשך.';
     const enter=button('הביתה',reveal);
     content.replaceChildren(title,copy,enter);
     enter.focus();
    };cards.append(b);
   }
   content.append(title,copy,cards);
  }
  content.querySelector('button:not(:disabled)')?.focus({preventScroll:true});
 }
 window.popaSceneAnimations?.registerAction('home:arrival-city','פתיח העיר — תנועה במשחק',()=>{forced=true;reveal()});
 return {open(force=false){forced=force;reveal()},get active(){return !panel.hidden}};
}
