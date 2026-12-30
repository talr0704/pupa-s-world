import {createStoryDialog} from '../story/dialog.js';
import {chatWithNeighbor} from './street-chat.js';
import {createMomo,createMomoWardrobe} from '../momo.js';
import {progressStore,readProfile,actionId} from '../progress/store.js?v=4';
import {createPopa} from '../../popa-browser.js?v=scene1';
import {mountFirstMeeting} from '../story/first-meeting.js?v=chat1';
import {createLola,createLolaWardrobe} from '../lola.js';
import {createWardrobe} from '../wardrobe.js?v=sewnfix1';
import {createStreet,STREET_WIDTH,STREET_HEIGHT,CHARACTER_SCALE,WALK_Y,MOMO_X} from './street.js?v=13';
const $=id=>document.getElementById(id),root=new URL('../../',import.meta.url);
const locations={shops:'הרחוב והחנויות',bakery:'מטבח האפייה',tailor:'סטודיו התפירה',wardrobe:'בגדים חדשים',post:'בית הדואר', 'home-care':'טיפול בבית',party:'מסיבת תותים',achievements:'תגים ומטבעות',garden:'כלי הגינה'};
const names={'salon-front':'מספרה','manicure-front':'ציפורניים','garden-gate':'לגינה','home-door':'הביתה','bed-frame':'ערוגה','watering-can':'משפך','strawberry':'תות','bowl':'קערה','whisk':'מטרפה','oven':'תנור','flour-bag':'קמח','egg':'ביצה','milk':'חלב','milk-jug':'כד חלב','fridge':'מקרר','door':'דלת','sponge':'בסיס עוגה','icing':'ציפוי','bakery-front':'מאפייה','tailor-front':'חנות תפירה','seed-bag':'זרעי תות','basket':'סל','apple':'תפוח','piping-bag':'שק זילוף','counter-frame':'ארונית מטבח','counter-top':'משטח עבודה','plant-grown':'שתיל תות','leaf':'עלה','flower':'פרח'};
let catalog,scene='shops',group,page=0,objects=[],selected=null,editing=false,popa,wardrobe,street,arrival;
const storefronts={'salon-front':{destination:'salon',color:'salon'},'manicure-front':{destination:'manicure',color:'manicure'},'garden-gate':{destination:'game',url:'game.html?garden=1',simple:true},
 'bakery-front':{color:'coral',display:['07-baking-ingredients','sponge'],destination:'bakery'},
 'tailor-front':{color:'lilac',display:['17-storefronts','dress-form'],destination:'tailor'}
};
const careerInfo={designer:{name:'מעצבת אופנה',item:'sewn-garment',quantity:1,reward:25,order:'עיצוב בגד חדש',visit:'tailor.html',visitLabel:'למתפרה'},chef:{name:'שפית',item:'strawberry-cake',quantity:1,reward:25,order:'עוגת תות לשכנה',visit:'bakery.html',visitLabel:'למאפייה'},farmer:{name:'חקלאית',item:'strawberry',quantity:3,reward:18,order:'סל של שלושה תותים',visit:'game.html?garden=1',visitLabel:'לגינה'},hairdresser:{name:'ספרית',order:'עיצוב שיער ללקוחה',visit:'salon.html',visitLabel:'למספרה'},beautician:{name:'קוסמטיקאית',order:'טיפול ציפורניים ללקוחה',visit:'manicure.html',visitLabel:'לפינת הטיפוח'}};
function renderCareerBoard(){
 const board=$('career-board');board.hidden=scene!=='shops'||editing;if(board.hidden)return;
 const state=progressStore.read();$('street-coins').textContent=state.wallet.coins;const career=state.onboarding.career,info=careerInfo[career];
 $('career-name').textContent=info?`${info.name} · רמה ${1+Math.floor(state.career.sales[career]/3)}`:'הקריירה שלך בעיר';
 const reserved=career==='chef'&&state.story.firstCake.status==='active'&&state.story.firstCake.step==='deliver-cake';
 $('career-order').textContent=reserved?'העוגה הראשונה מיועדת למומו. אחרי שתמסרי אותה, תוכלי למכור עוגות נוספות כאן.':info?.item?`${info.order} · במלאי ${state.inventory[info.item]??0}/${info.quantity} · ${info.reward} מטבעות`:info?'סיימי טיפול ללקוחה ותקבלי מטבעות בסוף השירות.':'בחרי קריירה כדי לקבל הזמנה ראשונה.';
 const sell=$('career-sell');sell.hidden=!info?.item;sell.disabled=reserved||!info?.item||(state.inventory[info.item]??0)<info.quantity;sell.textContent=info?.item?`מסירה ללקוחה · ${info.reward} ✦`:'';
 const visit=$('career-visit');visit.href=info?.visit??'game.html?onboarding=1';visit.textContent=info?.visitLabel??'לבחירת קריירה';
 $('career-switch').hidden=!info;
}
function mountCareerBoard(){
 $('career-board-toggle').onclick=()=>{const body=$('career-board-body');body.hidden=!body.hidden;$('career-board-toggle').setAttribute('aria-expanded',String(!body.hidden));renderCareerBoard();};
 $('career-sell').onclick=()=>{const snapshot=progressStore.read(),career=snapshot.onboarding.career,info=careerInfo[career];if(!info?.item||$('career-sell').disabled)return;
  try{const result=progressStore.commit(actionId('npc-order'),{consume:{[info.item]:info.quantity},coins:info.reward,careerSale:career});message(result.applied?`ההזמנה נמסרה! קיבלת ${info.reward} מטבעות.`:'ההזמנה כבר נמסרה.');renderCareerBoard();}
  catch{message('חסרים תוצרים להזמנה. הכיני אותם בקריירה שלך.');renderCareerBoard();}
 };
 $('career-switch').onclick=()=>{const choices=$('career-choices');choices.hidden=!choices.hidden;if(choices.childElementCount)return;
  for(const [id,info]of Object.entries(careerInfo)){const button=document.createElement('button');button.type='button';button.textContent=info.name;button.onclick=()=>{try{progressStore.commit(actionId('career'),{setup:{action:'switch-career',value:id}});choices.hidden=true;renderCareerBoard();message(`בחרת במסלול ${info.name}.`)}catch{message('אפשר להחליף קריירה אחרי בחירת בית וקריירה ראשונה.')}};choices.append(button)}
 };
 window.addEventListener('storage',renderCareerBoard);
}
const groups=()=>catalog.groups.filter(g=>g.scene===scene);
const asset=(group,id)=>catalog.groups.find(g=>g.id===group)?.parts.find(p=>p.id===id);
const maxObjectWidth=()=>scene==='shops'?900:650;
const key=()=>`popa.world-scene.${scene}.${scene==='shops'?'v10':'v1'}`;
function message(text){$('status').textContent=text;}
function save(){try{localStorage.setItem(key(),JSON.stringify(objects));message('סידור הסצנה נשמר בדפדפן הזה.');}catch{message('השמירה אינה זמינה — הסידור בביקור הזה זמני.');}}
function add(part,{x=50,y=48,width=180}={}){if(objects.length>=60){message('אפשר להציב עד 60 פריטים בסצנה.');return;}objects.push({id:crypto.randomUUID(),asset:part.asset,x,y,width,rotation:0,layer:objects.length+1});selected=objects.at(-1).id;render();save();}
function initial(){
 objects=[];const insert=(g,id,x,y,width)=>{const p=asset(g,id);if(p)objects.push({id:crypto.randomUUID(),asset:p.asset,x,y,width,rotation:0,layer:objects.length+1});};
 if(scene==='shops'){
  for(const [part,x] of [['bakery-front',19],['tailor-front',39],['salon-front',59],['manicure-front',79]]){
   const width=700,[artWidth,artHeight]=asset('17-storefronts',part).size;
   const height=width*artHeight/artWidth;
   insert('17-storefronts',part,x,100*(729-height*.50)/STREET_HEIGHT,width);
  }
  insert('17-storefronts','garden-gate',95,75,185);
  insert('17-storefronts','plant',99,79,75);
 }
 if(scene==='bakery'){
  insert('08-oven-and-counter','oven',66,55,182);
  insert('08-oven-and-counter','door',66,58,151);
  insert('10-strawberry-garden','basket',18,87,185);
  insert('07-baking-ingredients','bowl',41,88,161);
  insert('07-baking-ingredients','whisk',45,81,99);
  insert('07-baking-ingredients','plate',82,87,145);
 }
 if(scene==='tailor'){for(const [i,p]of groups()[0].parts.slice(0,5).entries())insert(groups()[0].id,p.id,20+i*16,50,i===0?300:170);}
 if(scene==='garden'){insert('10-strawberry-garden','bed-frame',50,67,600);insert('10-strawberry-garden','plant-grown',50,45,200);insert('10-strawberry-garden','watering-can',75,65,170);insert('10-strawberry-garden','basket',25,75,180);}
 if(!objects.length){for(const [i,p]of groups()[0].parts.slice(0,6).entries())insert(groups()[0].id,p.id,18+i%3*30,28+Math.floor(i/3)*42,i===0?280:180);}
}
function animateDoor(button){
 button.dataset.doorOpen='true';
 if(button.classList.contains('world-sign'))return button.animate([{transform:'translate(-50%,-50%) scale(1)'},{transform:'translate(-50%,-54%) scale(1.06)'},{transform:'translate(-50%,-50%) scale(1)'}],{duration:480});
 const custom=button.querySelector('.custom-world-door');if(custom){custom.contentWindow.postMessage('popa-open','*');return button.animate([{opacity:1},{opacity:1}],{duration:850});}
 const image=button.querySelector('.shop-door-open');
 return image.animate([{opacity:0},{opacity:1}],{duration:220});
}
function cancelArrival(){
 clearTimeout(arrival);
 for(const door of $('objects').querySelectorAll('[data-door-open]')){
  delete door.dataset.doorOpen;
  door.querySelector('.custom-world-door')?.contentWindow.postMessage('popa-close','*');for(const motion of door.querySelector('.shop-door-open')?.getAnimations()??[])motion.cancel();
 }
}
function openStore(button){
 if(editing||window.popaSceneAnimations?.active||!button.isConnected)return;
 const store=storefronts[button.dataset.store];
 cancelArrival();
 const worldX=Number(button.dataset.doorX),worldY=Number(button.dataset.doorY);
 street.walkTo(worldX,worldY,()=>{
  if(!button.isConnected||editing)return;
  const finish=()=>location.assign(store.url??store.destination+'.html');
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){finish();return;}
  if(['salon-front','manicure-front'].includes(button.dataset.store)){finish();return;}
  const motion=animateDoor(button);
  arrival=setTimeout(finish,Number(motion.effect.getTiming().duration)+100);
 });
}
function fillStorefront(button,part,item){
 const store=storefronts[part.id];
 if(!store)return;
 button.dataset.store=part.id;
 button.dataset.doorX=String(item.x/100*STREET_WIDTH+item.width*(part.id==='garden-gate'||part.id==='home-door'?0:.247));
 button.dataset.doorY=String(item.y/100*STREET_HEIGHT+item.width*part.size[1]/part.size[0]*.46);
 if(part.id==='garden-gate'||part.id==='home-door'){
  button.classList.add('world-sign');
  const sign=button.querySelector('img');
  sign.src='assets/world/new/'+(part.id==='garden-gate'?'garden-sign':'home-sign')+'.webp';
  sign.style.objectFit='contain';
  return;
 }
 if(['salon-front','manicure-front'].includes(part.id))return;
 if(store.simple){const door=document.createElement('span');door.className='shop-door shop-door-open simple-door';button.append(door);return;}
 for(const [side,state] of [['left','closed'],['right','open']]){
  const image=new Image();
  image.className='shop-door shop-door-'+state;
  image.dataset.sceneMotion=part.id+'-door-'+state;
  image.alt='';
  image.src=new URL(asset('17-storefronts','door-'+store.color+'-'+side).asset,root);
  button.append(image);
 }
 const display=store.display?asset(...store.display):null;
 if(display){
  const image=new Image();image.alt='';image.className='shop-window-display';
  image.src=new URL(display.asset,root);button.append(image);
 }
 window.popaSceneAnimations?.registerAction('world:object:shops:door:'+part.id,
  'פתיחת הדלת · '+names[part.id],()=>animateDoor(button));
}
function enterNearest(x){
 const nearby=[...$('objects').querySelectorAll('[data-door-x]')].sort((a,b)=>Math.abs(x-Number(a.dataset.doorX))-Math.abs(x-Number(b.dataset.doorX)))[0];
 if(nearby&&Math.abs(x-Number(nearby.dataset.doorX))<155)openStore(nearby);
}
function render(){
 $('objects').replaceChildren();
 const rect=$('stage').getBoundingClientRect(),height=scene==='bakery'?1400*941/1672:750;
 const fitted=Math.min(rect.width/1400,rect.height/height);
 const {width,height:sceneHeight,scale,left,top}=scene==='shops'?street.measure():
  {width:1400,height,scale:fitted,left:(rect.width-1400*fitted)/2,top:(rect.height-height*fitted)/2};
 if(scene!=='shops')popa.setScale(innerHeight<520?.17:.32);
 for(const item of objects){const part=catalog.groups.flatMap(g=>g.parts).find(p=>p.asset===item.asset);if(!part)continue;
 const button=document.createElement('button');button.type='button';button.dataset.object=item.id;button.setAttribute('aria-label',names[part.id]??'פריט מאויר');button.setAttribute('aria-pressed',String(editing&&selected===item.id));
 const signRatio=part.id==='home-door'?814/929:part.id==='garden-gate'?725/622:null;
 Object.assign(button.style,{left:(left+item.x/100*width*scale)+'px',top:(top+item.y/100*sceneHeight*scale)+'px',width:item.width*scale+'px',height:item.width*scale*(signRatio??part.size[1]/part.size[0])+'px',zIndex:item.layer,transform:`translate(-50%,-50%) rotate(${item.rotation}deg)`});
 const img=new Image();img.src=new URL(item.asset,root);img.alt='';button.append(img);
 if(scene==='shops')fillStorefront(button,part,item);
 window.popaSceneAnimations?.registerAction('world:object:'+scene+':'+part.id,(names[part.id]??'פריט מאויר')+' — תגובה',()=>{button.animate([{filter:'brightness(1)'},{filter:'brightness(1.12)'},{filter:'brightness(1)'}],{duration:350});});
 button.onclick=()=>{selected=item.id;if(editing){inspect();for(const b of $('objects').children)b.setAttribute('aria-pressed',String(b===button));}else if(scene==='shops'&&button.dataset.store)openStore(button);else{popa.play('curious');button.animate([{filter:'brightness(1)'},{filter:'brightness(1.12)'},{filter:'brightness(1)'}],{duration:350});message(names[part.id]??'בחרת פריט מהאיורים שהעלית. אפשר לסדר אותו במצב סידור הפריטים.');}};
 button.onpointerdown=e=>{if(!editing)return;selected=item.id;inspect();const start={x:e.clientX,y:e.clientY,ix:item.x,iy:item.y};button.setPointerCapture(e.pointerId);button.onpointermove=e=>{item.x=Math.max(2,Math.min(98,start.ix+(e.clientX-start.x)/(width*scale)*100));item.y=Math.max(3,Math.min(95,start.iy+(e.clientY-start.y)/(sceneHeight*scale)*100));button.style.left=(left+item.x/100*width*scale)+'px';button.style.top=(top+item.y/100*sceneHeight*scale)+'px';};button.onpointerup=()=>{button.onpointermove=null;save();};};
 $('objects').append(button);
 }
 inspect();
}
function inspect(){const item=objects.find(o=>o.id===selected);$('inspector').hidden=!editing||!item;if(item){$('size').value=item.width;$('rotation').value=item.rotation;}}
function shelf(){
 const options=groups();if(!options.some(g=>g.id===group))group=options[0].id;
 $('groups').replaceChildren(...options.map(g=>new Option(g.title,g.id)));$('groups').value=group;
 const parts=options.find(g=>g.id===group).parts,pages=Math.ceil(parts.length/10);page=Math.min(page,pages-1);$('page').textContent=`${page+1} / ${pages}`;$('previous').disabled=page===0;$('next').disabled=page===pages-1;$('items').replaceChildren();
 for(const part of parts.slice(page*10,page*10+10)){const b=document.createElement('button'),img=new Image();b.type='button';img.src=new URL(part.asset,root);img.alt='';b.append(img,document.createTextNode(names[part.id]??`פריט ${parts.indexOf(part)+1}`));b.onclick=()=>{add(part);message('הפריט נוסף לסצנה. אפשר להזיז ולשנות גודל במצב סידור.');};$('items').append(b);}
 $('fitting').hidden=scene!=='wardrobe';
 if(scene==='wardrobe'){for(const look of wardrobe.entries.filter(l=>l.id.startsWith('uploaded-')||l.id.startsWith('sewn-'))){const b=document.createElement('button');b.textContent='למדוד: '+look.label;b.onclick=async()=>{try{await wardrobe.wear(look.id);const result=progressStore.updateProfile(actionId('outfit'),state=>{state.outfit=look.id;});message(result.persisted?'הלבוש נשמר גם במשחק. אפשר להתאים אותו בסטודיו הבגדים.':'הלבוש מוצג כרגע. השמירה אינה זמינה בביקור הזה.');}catch{message('לא הצלחנו להציג את הלבוש.');}};$('items').prepend(b);}}
}
function syncStreetUI(){
 $('size').max=String(maxObjectWidth());
 const isStreet=scene==='shops';
 document.body.dataset.streetArranging=String(isStreet&&editing);
 $('locations').hidden=isStreet&&!editing;
 document.querySelector('.shelf').hidden=isStreet&&!editing;
 $('street-controls').hidden=!isStreet;
 $('tailor-visit').hidden=scene!=='tailor';
 renderCareerBoard();
}
function navigate(id){if(scene!==id)window.startSceneLoading?.();if(!Object.hasOwn(locations,id))id='shops';clearTimeout(arrival);document.body.dataset.motionWorld=id;scene=id;$('stage').dataset.scene=id;group=null;page=0;selected=null;$('title').textContent=locations[id];history.replaceState(null,'','?scene='+id+(new URLSearchParams(location.search).get('animationEdit')==='1'?'&animationEdit=1':''));for(const b of $('locations').children)b.setAttribute('aria-current',String(b.dataset.scene===id));
 let hasSaved=false;try{const saved=JSON.parse(localStorage.getItem(key()));hasSaved=Array.isArray(saved);objects=hasSaved?saved.filter(o=>catalog.groups.some(g=>g.parts.some(p=>p.asset===o.asset))&&['x','y','width','rotation','layer'].every(k=>Number.isFinite(o[k]))&&o.width>=40&&o.width<=maxObjectWidth()&&o.x>=0&&o.x<=100&&o.y>=0&&o.y<=100).slice(0,60):[];}catch{objects=[];}
 if(scene==='shops'&&hasSaved){
  objects=objects.filter(item=>catalog.groups.flatMap(g=>g.parts).find(p=>p.asset===item.asset)?.id!=='home-door');
  for(const item of objects){
   const part=catalog.groups.flatMap(g=>g.parts).find(p=>p.asset===item.asset);
   if(['bakery-front','tailor-front','salon-front','manicure-front'].includes(part?.id)&&item.width===650){
    const oldY=100*(729-650*part.size[1]/part.size[0]*.5)/STREET_HEIGHT;
    if(Math.abs(item.y-oldY)<.01){item.width=700;item.y=100*(729-700*part.size[1]/part.size[0]*.5)/STREET_HEIGHT;}
   }
   if(part?.id==='home-door'&&item.x===4&&item.y===66&&item.width===160)Object.assign(item,{x:5,y:77,width:220});
   if(part?.id==='garden-gate'&&item.x===95&&item.y===68&&item.width===230)Object.assign(item,{y:75,width:185});
  }
 }
 street.setActive(scene==='shops');
 syncStreetUI();
 if(!hasSaved)initial();render();shelf();
 if(scene==='shops')window.popaSceneAnimations?.registerAction('world:object:shops:walk',(readProfile().character==='lola'?'לולה':'פופה')+' — הליכה ברחוב',()=>popa.play('walk'));
 message(scene==='shops'?'חיצים להליכה · לחצי על חנות כדי להיכנס':scene==='garden'?'כלי הגינה שלך. לגידול התותים במשימה חזרי הביתה ולחצי לגינה.':'בחרי אביזר מהמדף כדי לשלב אותו בסצנה. סידור נשמר בדפדפן.');}
$('groups').onchange=()=>{group=$('groups').value;page=0;shelf();};$('previous').onclick=()=>{page--;shelf();};$('next').onclick=()=>{page++;shelf();};$('arrange').onclick=()=>{editing=!editing;$('arrange').setAttribute('aria-pressed',String(editing));clearTimeout(arrival);syncStreetUI();render();};
for(const [id,field]of [['size','width'],['rotation','rotation']])$(id).oninput=()=>{const item=objects.find(o=>o.id===selected);if(item){item[field]=Number($(id).value);render();save();}};
$('front').onclick=()=>{const item=objects.find(o=>o.id===selected);if(item){item.layer=Math.max(...objects.map(o=>o.layer))+1;render();save();}};$('remove').onclick=()=>{objects=objects.filter(o=>o.id!==selected);selected=null;render();save();};$('reset').onclick=()=>{initial();render();save();};
try{const response=await fetch(new URL('assets/world/catalog.json',root));if(!response.ok)throw Error('catalog');catalog=await response.json();const profile=readProfile(),isLola=profile.character==='lola';$('popa').setAttribute('aria-label',isLola?'לולה':'פופה');popa=profile.character==='momo'?await createMomo($('popa'),{scale:innerHeight<520?.17:.32,autoplay:'idle'}):isLola?await createLola($('popa'),{scale:innerHeight<520?.17:.32,autoplay:'idle'}):await createPopa($('popa'),{scale:innerHeight<520?.17:.32,autoplay:'idle'});wardrobe=profile.character==='momo'?await createMomoWardrobe():isLola?await createLolaWardrobe(popa):await createWardrobe(popa);const worn=profile.outfit;if(wardrobe.looks.includes(worn))await wardrobe.wear(worn);mountCareerBoard();
 street=createStreet({stage:$('stage'),actor:$('popa'),popa,controls:$('street-controls'),enterNearest,onManualMove:cancelArrival});
 document.addEventListener('popa:scene-edit',event=>{
  clearTimeout(arrival);
  if(!event.detail.active&&scene==='shops'){
   for(const door of $('objects').querySelectorAll('[data-door-open]'))delete door.dataset.doorOpen;
   if(popa.action==='walk')popa.play('idle');
  }
 });
 for(const [id,label]of Object.entries(locations)){const b=document.createElement('button');b.type='button';b.dataset.scene=id;b.textContent=label;b.onclick=()=>navigate(id);$('locations').append(b);}navigate(new URLSearchParams(location.search).get('scene')??'shops');mountStreetNPCs().catch(console.error).finally(()=>window.popaLoading?.ready());const observer=new ResizeObserver(()=>render());
 observer.observe($('stage'));
 window.addEventListener('pagehide',event=>{if(!event.persisted)observer.disconnect();});
 window.addEventListener('pageshow',event=>{if(event.persisted)cancelArrival();});
}catch(error){window.popaLoading?.fail();message('לא הצלחנו לטעון את הסצנה. נסי לרענן.');console.error(error);}
window.addEventListener('pagehide',event=>{if(event.persisted)return;clearTimeout(arrival);street?.destroy();wardrobe?.destroy();popa?.destroy();});

async function mountStreetNPCs(){
 const layer=document.createElement('div');layer.id='street-npcs';$('stage').append(layer);
 const actor=document.createElement('button');actor.type='button';actor.className='street-npc';actor.setAttribute('aria-label','שיחה עם '+(readProfile().character==='lola'?'פופה':'לולה'));layer.append(actor);
 const isLola=readProfile().character!=='lola';const npc=await (isLola?createLola:createPopa)(actor,{scale:.25,autoplay:'walk'});
 let x=STREET_WIDTH*.36,dir=1,last=0;const label=isLola?'לולה':'פופה';
 const dialog=createStoryDialog($('stage'));
 actor.onclick=()=>{
  cancelArrival();
  street.walkTo(x-110,WALK_Y,()=>chatWithNeighbor(dialog,actor,npc,label,careerInfo,renderCareerBoard));
 };
 function frame(t){if(!layer.isConnected)return;layer.hidden=scene!=='shops';const dt=Math.min(50,t-(last||t));last=t;if(!dialog.panel.hidden){requestAnimationFrame(frame);return;}x+=dir*dt*.035;if(x>STREET_WIDTH*.43||x<STREET_WIDTH*.30){dir*=-1;}const scale=parseFloat($('stage').style.getPropertyValue('--street-width'))/STREET_WIDTH||1;const top=parseFloat($('stage').style.getPropertyValue('--street-top'))||0;actor.style.left=x*scale+'px';actor.style.top=top+WALK_Y*scale+'px';npc.setScale(scale*CHARACTER_SCALE);requestAnimationFrame(frame)}requestAnimationFrame(frame);
 if(readProfile().character==='momo')return;
 const quest=await mountFirstMeeting({dialog,world:$('stage'),onApproach:()=>{cancelArrival();street.walkTo(MOMO_X-110,WALK_Y,()=>quest.beginConversation())},onStart(){},onClose(){},onProgress:renderCareerBoard});quest.setVisible(true);const momo=$('milli-npc');momo.style.cssText='position:absolute;right:auto;bottom:auto;transform:translate(-50%,-96%);z-index:905'; const updateMomo=()=>{if(!momo.isConnected)return;const stage=$('stage');const scale=parseFloat(stage.style.getPropertyValue('--street-width'))/STREET_WIDTH||1;const camera=parseFloat(stage.style.getPropertyValue('--street-x'))||0;const top=parseFloat(stage.style.getPropertyValue('--street-top'))||0;momo.hidden=scene!=='shops';momo.style.left=(MOMO_X*scale+camera)+'px';momo.style.top=(top+WALK_Y*scale)+'px';momo.style.width=(440*CHARACTER_SCALE*.86*scale)+'px';momo.style.height=(475*CHARACTER_SCALE*.86*scale)+'px';requestAnimationFrame(updateMomo)};updateMomo();$('first-quest').hidden=true;
}
