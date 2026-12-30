import {createStoryDialog} from './dialog.js';
import {mountLayeredCharacter} from '../../shared/layered-character.js?v=momo-motion1';
import {createMomoPlayer} from '../../shared/momo-motion.js?v=timeline2';
import {mountMomoExpressions} from '../../shared/momo-expressions.js?v=larger-eyes2';
import {progressStore} from '../progress/store.js?v=life1';

export function conversationEntry(state) {
 const quest = state.story.firstCake;
 if (quest.status === 'completed') return 'completed';
 if (quest.status === 'active' && quest.step === 'bake-with-bonnie') return 'baking';
 if (quest.status === 'active' && quest.step !== 'meet-milli') return quest.step === 'grow-strawberries' ? 'growing' : 'later';
 return state.story.npcs.milli.met ? 'returning' : 'greeting';
}

export function acceptInvitation(store = progressStore) {
 const state = store.read();
 if (state.story.firstCake.status === 'completed' || (state.story.firstCake.status === 'active' && state.story.firstCake.step !== 'meet-milli')) return {applied: false, state};
 return store.commit('quest:first-cake:invitation', {
  npc: {id: 'milli', dialogue: 'first-meeting'},
  quest: {action: 'accept-invitation'},
 });
}

export async function mountFirstMeeting({world, onApproach, onStart, onClose, onProgress, dialog = createStoryDialog(world)}) {
 const response = await fetch(new URL('../../assets/story/first-cake.json?v=bake-momo2', import.meta.url), {cache: 'no-cache'});
 if (!response.ok) throw Error('לא ניתן לטעון את השיחה עם מומו');
 const data = await response.json();
 const npc = document.createElement('button'); npc.type = 'button'; npc.id = 'milli-npc'; npc.className = 'story-npc'; npc.setAttribute('aria-pressed', 'false');
 const title = document.createElement('span'); title.className='story-npc-label'; title.textContent = 'לדבר עם מומו';
 let characterView, avatar, player, restTimer;
 function scheduleRest() { clearTimeout(restTimer); if(world.id==='stage')return; restTimer=setTimeout(()=>{if(panel.hidden&&!npc.hidden)player?.play('rest');},24000); }
 if(data.npc.assembly){
  avatar=document.createElement('span');avatar.className='story-npc-avatar';
  const load=async path=>{const response=await fetch(new URL('../../'+path,import.meta.url),{cache:'no-cache'});if(!response.ok)throw Error('לא ניתן לטעון אנימציות של מומו');return response.json();};
  const review=await load(data.npc.animationReview);
  const animated=review.status==='approved'&&review.gameEnabled;
  characterView=await mountLayeredCharacter(avatar,{assemblyUrl:new URL('../../'+data.npc.assembly,import.meta.url),expectedId:data.npc.character,motionRig:animated,headFollowers:review.headFollowers});
  if(animated){
   const source=await load(data.npc.animations);
   const clips=Object.fromEntries(review.approvedClips.map(id=>[id,source[id]]));
   const face=await mountMomoExpressions({images:new Map([...characterView.nodes].map(([name,node])=>[name,node.img])),groups:new Map([...characterView.nodes].map(([name,node])=>[name,node.group])),getScaleY:name=>player?.poses[name]?.scaleY??1});
   player=createMomoPlayer(characterView,{clips,face});player.play('idle');player.setVisible(true);
  }
  npc.classList.add('story-npc-assembled');npc.append(avatar);
 } else if (data.npc.portrait) { const image = new Image(); image.src = new URL('../../' + data.npc.portrait, import.meta.url).href; image.alt = ''; npc.append(image); }
 npc.append(title); world.append(npc);
 const questButton = document.createElement('button'); questButton.type = 'button'; questButton.id = 'first-quest'; questButton.className = 'first-quest'; world.append(questButton);
 const {panel, close, status} = dialog;
 let returnFocus = npc;
 function refresh() {
  const state = progressStore.read(), quest = state.story.firstCake;
  questButton.replaceChildren();
  const heading = document.createElement('strong'), step = document.createElement('span');
  heading.textContent = quest.status === 'not-started' ? 'ההרפתקה הראשונה שלך' : data.title;
  step.textContent = quest.status === 'not-started' ? 'הכירי את מומו' : data.steps[quest.step];
  if(state.onboarding.character==='lola')heading.textContent=heading.textContent.replaceAll('פופה','לולה');
  questButton.append(heading, step);
  questButton.setAttribute('aria-label', `${heading.textContent} · ${step.textContent} · לדבר עם מומו`);
 }
 function render(id, initial=false) {
  const node = data.nodes[id]; if (!node) throw Error('שיחה לא מוכרת');
  clearTimeout(restTimer);
  player?.play(initial?'wave':id==='accepted'||id==='completed'?'happy':id==='plan'||id==='reminder'?'curious':'talk',{next:'talk'});
  let text = progressStore.read().onboarding.character==='lola'?node.text.replaceAll('פופה','לולה'):node.text;
  const choices = [...node.choices];
  const state=progressStore.read();
  if(id==='later'&&state.story.firstCake.step==='deliver-cake'){
   text='איזה ריח מתוק! הבאת את העוגה שאפינו יחד?';
   choices.splice(0,1,{label:'כן, העוגה בשבילך!',action:'deliver'});
  }
  if(id==='completed'&&state.life.friends.momo>=4)text='חברה שלי, זוכרת את העוגה הראשונה שלנו? אשמח להיפגש שוב לפיקניק!';
  if(state.life.active?.customer==='momo'||id==='completed')choices.push({label:'נבדוק את לוח ההזמנות',action:'board'});
  if (world.id==='stage' && ['accepted','growing'].includes(id)) {
   if (id==='accepted') {
    text='איזה כיף! נשתול שלושה שתילי תות, נשקה אותם ונקטוף את התותים לעוגה כשיבשילו. נצא עכשיו?';
    choices[0]={label:'אשאר בינתיים במדרחוב', close:true};
   }
   choices.unshift({label:'בוא נלך לגינה', action:'garden'});
  }
  dialog.show(id, text, choices, choice => {
    if(choice.action==='board'){close();document.getElementById('career-board-toggle')?.click();return;}
    if(choice.action==='deliver'){
     try{
      const result=progressStore.commit('street:first-cake:deliver',{handoff:true});
      render('completed');onProgress();
      status.textContent=result.applied?'תודה! קיבלת 25 מטבעות ו־15 ניסיון באפייה.':'כבר מסרת לי את העוגה.';
     }catch{status.textContent='העוגה עדיין לא בסל.';}
     return;
    }
    if (choice.action === 'garden') { close();location.assign('game.html?garden=1');return; }
    if (choice.action === 'bakery') { close();location.assign('bakery.html');return; }
    if (choice.action === 'accept') {
     try { const result = acceptInvitation(); refresh(); onProgress(); status.textContent = result.applied === false ? 'המשימה כבר התחילה' : result.persisted === false ? 'המשימה התחילה, אך השמירה אינה זמינה. ההתקדמות כרגע זמנית.' : 'המשימה נשמרה'; render(result.state.story.firstCake.step==='bake-with-bonnie'?'baking':'accepted'); }
     catch { status.textContent = 'לא הצלחנו להתחיל את המשימה. אפשר לנסות שוב.'; }
    } else render(choice.next);
  });
 }
 function beginConversation() {
  if (!panel.hidden) return;
  const entry = conversationEntry(progressStore.read());
  dialog.open(data.npc.name, returnFocus, avatar, () => {
   player?.play('idle');scheduleRest();
   npc.setAttribute('aria-pressed','false');
   onClose();
  });
  onStart();
  progressStore.commit('visit:momo:'+new Date().toISOString().slice(0,10),{visit:'momo'});
  const met = progressStore.commit('npc:milli:met', {npc: {id: 'milli'}});
  status.textContent = met.persisted === false ? 'השמירה אינה זמינה כרגע — הביקור הזה זמני.' : '';
  render(entry,true); refresh();
 }
 function approach() { returnFocus = document.activeElement; onApproach({id: 'milli', label: 'מומו', npc: 'milli'}, npc); }
 npc.onclick = approach; questButton.onclick = approach;
 const unsubscribe = progressStore.subscribe(refresh); refresh();scheduleRest();
 return {
  walk(){player?.play('walk');}, beginConversation, get isOpen() { return !panel.hidden; },
  setVisible(visible) { if (!visible) close(); npc.hidden = questButton.hidden = !visible; player?.setVisible(visible); clearTimeout(restTimer); if(visible){player?.play('idle');scheduleRest();} },
  destroy() { close(); clearTimeout(restTimer); unsubscribe(); player?.destroy(); characterView?.destroy(); npc.remove(); questButton.remove(); panel.remove(); },
 };
}
