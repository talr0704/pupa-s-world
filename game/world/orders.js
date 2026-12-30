import {progressStore,actionId} from '../progress/store.js?v=life1';
import {offer,orderCount,chapter,friendship,available,market,surplus} from '../progress/state.js?v=life1';

const names={lola:'לולה',momo:'מומו'};
import {goods} from '../progress/objective.js';
const preparation={chef:'אספי את המצרכים לפי המתכון והגישי בפעמון או בלחיצה על התוצר.',farmer:'שתלי, השקי וקטפי תותים בשלים לסל.',designer:'בחרי בד, גזרי ותפרי את כל החלקים.',hairdresser:'השלימי את בקשת הלקוחה במספרה עד לתשלום.',beautician:'קשטי וייבשי את כל הציפורניים וסיימי את הטיפול.'};
const ranks=['מתחילה','מתקדמת','מיומנת','מומחית','אלופה'];
const chapters=['התחלה חדשה','מגלים את השכונה','לקוח ראשון','מפתחים קריירה','שם בשכונה','חברים בשכונה','פסטיבל השכונה'];
const $=id=>document.getElementById('career-'+id);
let selected,careers,primary;
function objective(o){
 return (goods[o.item]??careers[o.career].order)+(o.quantity>1?' × '+o.quantity:'');
}
function feedback(message){$('feedback').textContent=message;}
export function renderOrders(){
 const s=progressStore.read(),l=s.life;
 document.getElementById('stage').classList.toggle('festival',l.festival.length===5);
 document.getElementById('street-coins').textContent=s.wallet.coins;
 if(primary!==s.onboarding.career){primary=s.onboarding.career;selected=null;}
 const id=l.active?.career??selected??s.onboarding.career??'chef';
 const o=l.active??offer(s,id),info=careers[id],who=names[o.customer];
 const count=orderCount(s,o),ready=count>=o.quantity;
 const reserved=o.item&&(s.inventory[o.item]??0)>available(s,o.item);
 $('name').textContent=info.name+' · '+ranks[o.level-1]+' · '+l.xp[id]+' ניסיון';
 const sale=market[id],tier=l.upgrades[id]??0;
 $('surplus').hidden=!sale||surplus(s,id)<sale.quantity;
 if(sale)$('surplus').textContent='מכירת עודפים · '+sale.quantity+' '+goods[sale.item]+' · '+sale.price+' מטבעות';
 $('upgrade').hidden=tier>=o.level-1||!!l.active;
 $('upgrade').disabled=s.wallet.coins<10;
 $('upgrade').textContent='שדרוג מקצועי ב־10 מטבעות · עוד 3 מטבעות לכל הזמנה עתידית';
 $('stats').textContent=chapters[chapter(s)-1]+' · '+l.reputation+' מוניטין · '+l.completed.length+' מסירות';
 $('festival').textContent=l.festival.length===5?'★ הפסטיבל נפתח! קיבלת 100 מטבעות':l.reputation>=5?'לפסטיבל חסרים עוד מסלולים — '+Object.keys(careers).filter(c=>!l.festival.includes(c)).map(c=>careers[c].name).join(' · '):'ב־5 נקודות מוניטין ייפתחו הזמנות הפסטיבל';
 $('list').hidden=!!l.active;
 for(const b of $('list').children)b.setAttribute('aria-pressed',String(b.dataset.id===id));
 $('customer').textContent=who+' · '+friendship(s,o.customer)+(o.festival?' · הזמנת פסטיבל':'');
 $('order').textContent=(o.customer==='momo'?'״אפשר להזמין לפיקניק שלי ':'״למפגש השכנות אשמח להזמין ')+objective(o)+'?״';
 $('reward').textContent='דרגה '+o.level+' · '+o.reward+' מטבעות · 15 ניסיון'+(!o.item?' בנוסף לשכר הטיפול':'');
 $('hint').textContent=ready?'הכול מוכן למסירה ל'+who:preparation[id]+' ('+count+'/'+o.quantity+')'+(reserved?' חלק מהמלאי שמור למומו.':'');
 $('sell').disabled=!!l.active&&!ready;
 $('sell').textContent=!l.active?'לקבל את ההזמנה':ready?'למסור ל'+who:'בהכנה';
 $('visit').href=info.visit;$('visit').textContent=info.visitLabel;
 $('visit').hidden=ready&&!!l.active;
 $('switch').hidden=!s.onboarding.career;
 $('target').hidden=!l.active;
 $('target').textContent=ready?'מוכן · למסירה בלוח':info.visitLabel+' · '+objective(o);
 $('board').classList.toggle('has-order',!!l.active);
 const quest=s.story.firstCake;
 $('story').hidden=quest.status!=='active';
 $('story').textContent=({'grow-strawberries':'למומו · לגדל 3 תותים','bake-with-bonnie':'למומו · לאפות את עוגת הבית','deliver-cake':'העוגה מוכנה · דברי עם מומו ברחוב'})[quest.step]??'פגשי את מומו';
 const cake=quest.step==='deliver-cake'&&quest.status==='active';
 $('story').href=quest.step==='bake-with-bonnie'?'bakery.html':'game.html?garden=1';
 $('story').onclick=cake?e=>{e.preventDefault();$('board-toggle').click();document.getElementById('milli-npc')?.click();}:null;
}
export function mountOrders(info,refresh){
 careers=info;
 for(const [id,career] of Object.entries(info)){
  const b=document.createElement('button');b.type='button';b.dataset.id=id;b.textContent=career.name;
  b.onclick=()=>{selected=id;feedback('');refresh();};
  $('list').append(b);
 }
 $('board-toggle').onclick=()=>{
  const body=$('board-body');body.hidden=!body.hidden;
  $('board-toggle').setAttribute('aria-expanded',String(!body.hidden));
  if(!body.hidden){selected=null;feedback('');body.scrollTop=0;}
  refresh();
 };
 $('target').onclick=()=>{if($('board-body').hidden)$('board-toggle').click();};
 $('sell').onclick=()=>{
  const s=progressStore.read(),a=s.life.active;
  try{
   const result=a?progressStore.commit(a.id,{order:{action:'deliver',id:a.id}}):
    progressStore.commit(actionId('accept'),{order:{action:'accept',career:selected??s.onboarding.career??'chef'}});
   const bonus=a?.festival&&result.state.life.festival.length===5;
   feedback(!result.persisted?'השמירה זמנית בלבד':!result.applied?'כבר נמסר':a?
    names[a.customer]+(a.customer==='momo'?' שמח מאוד!':' אומרת ״בדיוק מה שרציתי!״')+' נוספו '+(a.reward+(bonus?100:0))+' מטבעות ו־15 ניסיון.':'ההזמנה נשמרה. בהצלחה!');
  }catch{feedback('בדקי שוב מה חסר להזמנה.');}
  refresh();$('board-body').scrollTop=0;
 };
 for(const [key,action] of [['surplus','sell'],['upgrade','upgrade']]){
  $(key).onclick=()=>{
   const s=progressStore.read(),career=s.life.active?.career??selected??s.onboarding.career??'chef';
   try{
    const result=progressStore.commit(actionId(action),{order:{action,career}});
    feedback(!result.persisted?'השינוי זמני בלבד':action==='sell'?'המכירה הושלמה!':'השדרוג נרכש ויחול מההזמנה הבאה.');
   }catch{feedback('אין מספיק מלאי פנוי או מטבעות.');}
   refresh();$('board-body').scrollTop=0;
  };
 }
 window.addEventListener('pageshow',refresh);
 progressStore.subscribe(refresh);
}
