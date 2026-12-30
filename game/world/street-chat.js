import {progressStore} from '../progress/store.js?v=4';

const giftId = 'street:welcome-gift';
const gifts = {
 coins: {label:'אשמח ל־5 מטבעות', command:{coins:5}, message:'הוספתי 5 מטבעות לארנק שלך.'},
 fruit: {label:'אשמח לתות לסל שלי', command:{grant:{strawberry:1}}, message:'הוספתי תות לסל שלך.'}
};

export function chatWithNeighbor(dialog, actor, npc, label, careers, refresh) {
 if (!dialog.open(label, actor, npc.root, () => npc.play('walk'))) return;
 npc.setScale(matchMedia('(max-width:700px), (max-height:520px)').matches ? .2 : .27);
 npc.play('wave');
 const state = progressStore.read();
 const career = careers[state.onboarding.career];
 const routes = [
  ...(career ? [{label:'אני רוצה לעבוד · '+career.visitLabel, url:career.visit}] : []),
  {label:'בא לי לגדל תותים בגינה', url:'game.html?garden=1'},
  {label:'אמשיך לטייל, נתראה!', close:true}
 ];
 if (career?.visit==='game.html?garden=1') routes[1]={label:'בא לי לתפור בגד חדש',url:'tailor.html'};
 function suggest(text) {
  dialog.show('outing', text, routes, choice => {
   dialog.close();
   location.assign(choice.url);
  });
 }
 if (Object.hasOwn(state.receipts,giftId)) {
  suggest('כיף לראות אותך שוב! '+(career?'יש לך היום משימה בעבודה — '+career.order+'. ':'')+'מה מתחשק לך לעשות?');
  return;
 }
 dialog.show('welcome','היי, איזו הפתעה נעימה! יש לי מתנת היכרות בשבילך. מה תבחרי? אפשר לבחור מתנה אחת.',[
  {label:gifts.coins.label, gift:'coins'},
  {label:gifts.fruit.label, gift:'fruit'},
  {label:'אולי אחר כך. מה אפשר לעשות בעיר?', explore:true},
  {label:'נדבר אחר כך',close:true}
 ],choice=>{
  if (choice.explore) return suggest('יש המון מה לעשות בעיר! לאן מתחשק לך ללכת?');
  const gift = gifts[choice.gift];
  try {
   const result = progressStore.commit(giftId,gift.command);
   refresh();
   if (!result.persisted) dialog.status.textContent='השמירה אינה זמינה כרגע. המתנה זמנית.';
   suggest((result.applied ? gift.message : 'כבר קיבלת מתנה.')+' מה מתחשק לך לעשות עכשיו?');
  } catch {
   dialog.status.textContent='לא הצלחתי להוסיף את המתנה. ננסה שוב?';
  }
 });
}
