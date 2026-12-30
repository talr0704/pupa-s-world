export const STATE_KEY = 'popaProgressV1';
export const LEGACY_KEY = 'popaWorldV1';
export const FIRST_QUEST_STEPS = ['meet-milli', 'grow-strawberries', 'bake-with-bonnie', 'deliver-cake'];
export const CAREERS = ['chef', 'beautician', 'hairdresser', 'farmer', 'designer'];
export const HOUSES = ['coastal', 'garden', 'storybook'];
const clone = value => structuredClone(value);
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const identifier = value => typeof value === 'string' && !['constructor', 'prototype', '__proto__'].includes(value) && /^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,149}$/.test(value);
const count = value => Number.isSafeInteger(value) && value >= 0 && value < 10000000;
const timestamp = value => Number.isSafeInteger(value) && value >= 0;
function require(condition, message) { if (!condition) throw Error(message); }
function quantities(value) {
 require(record(value), 'Invalid inventory');
 for (const [id, amount] of Object.entries(value)) require(identifier(id) && count(amount), 'Invalid item quantity');
}
// Progress is part of the existing V1 snapshot and uses the same receipt ledger.
export const market={
 chef:{item:'strawberry-cake',quantity:1,price:25},
 designer:{item:'sewn-garment',quantity:1,price:25},
 farmer:{item:'strawberry',quantity:3,price:18}
};
const counters=()=>Object.fromEntries(CAREERS.map(id=>[id,0]));
function newLife(sales){
 return {upgrades:{},xp:Object.fromEntries(CAREERS.map(id=>[id,sales[id]*10])),reputation:0,
  work:counters(),friends:{lola:0,momo:0},active:null,completed:[],festival:[]};
}
function validateLife(state){
 const life=state.life??=newLife(state.career.sales);
 life.upgrades??={};
 require(record(life.upgrades)&&Object.entries(life.upgrades).every(([id,n])=>CAREERS.includes(id)&&count(n)&&n<=4),'Invalid upgrades');
 require(record(life)&&count(life.reputation)&&record(life.friends)&&count(life.friends.lola)&&count(life.friends.momo),'Invalid neighborhood');
 for(const values of [life.xp,life.work])require(record(values)&&CAREERS.every(id=>count(values[id])),'Invalid profession');
 require(Array.isArray(life.festival)&&new Set(life.festival).size===life.festival.length&&life.festival.every(id=>CAREERS.includes(id)),'Invalid festival');
 require(Array.isArray(life.completed),'Invalid history');
 const ids=new Set();
 for(const order of [...life.completed,...(life.active===null?[]:[life.active])]){
  require(record(order)&&identifier(order.id)&&!ids.has(order.id)&&CAREERS.includes(order.career)&&['lola','momo'].includes(order.customer)&&count(order.reward)&&count(order.quantity)&&order.quantity>0&&count(order.start)&&count(order.level)&&order.level>=1&&order.level<=5&&typeof order.festival==='boolean'&&(order.item===null||identifier(order.item)),'Invalid order');
  ids.add(order.id);
 }
}
export const levelOf=(state,id)=>Math.min(5,1+Math.floor(state.life.xp[id]/20));
export const friendship=(state,id)=>['היכרות','קשר ראשון','אמון','חברות','חברות קרובה'][Math.min(4,Math.floor(state.life.friends[id]/2))];
export function chapter(state){
 const l=state.life;
 return l.reputation>=5?7:l.completed.length>=4?6:l.completed.length>=3?5:l.completed.length?4:l.active?3:state.onboarding.stage==='complete'?2:1;
}
export function offer(state,career){
 require(CAREERS.includes(career),'Unknown profession');
 const life=state.life,level=levelOf(state,career),festival=life.reputation>=5&&!life.festival.includes(career);
 const sequence=life.completed.filter(o=>o.career===career).length;
 const item={chef:['strawberry-cake','cookies','pancakes','pizza','icecream'][sequence%level],designer:'sewn-garment',farmer:'strawberry'}[career]??null;
 const quantity=(career==='farmer'?3:1)+(level>=3?1:0)+(level>=5?1:0);
 const customer=(sequence+CAREERS.indexOf(career))%2?'momo':'lola';
 const reward=3*(life.upgrades[career]??0)+(item?(career==='farmer'?18:25):8)*quantity/(career==='farmer'?3:1)+5*(level-1)+(festival?12:0)+Math.min(5,life.friends[customer]);
 return {id:'order:'+career+':'+life.completed.length,career,level,item,customer,quantity,reward,festival,start:life.work[career]};
}
export function available(state,item){
 const q=state.story.firstCake;
 let reserved=0;
 if(q.status==='active'){
  if(item==='strawberry-cake'&&q.step==='deliver-cake')reserved=1;
  if(item==='strawberry'&&['grow-strawberries','bake-with-bonnie'].includes(q.step))reserved=3-(state.baking?.strawberries??0);
 }
 return Math.max(0,(state.inventory[item]??0)-reserved);
}
export function orderCount(state,order){
 return order.item?available(state,order.item):state.life.work[order.career]-order.start;
}
export function surplus(state,career){
 const sale=market[career];
 if(!sale)return 0;
 const order=state.life.active;
 return Math.max(0,available(state,sale.item)-(order?.item===sale.item?order.quantity:0));
}
function handleOrder(state,request){
 const life=state.life,order=life.active;
 if(request.action==='upgrade'){
  const id=request.career,tier=life.upgrades[id]??0;
  require(CAREERS.includes(id)&&tier<levelOf(state,id)-1&&state.wallet.coins>=10,'Upgrade unavailable');
  state.wallet.coins-=10;life.upgrades[id]=tier+1;
  return;
 }
 if(request.action==='sell'){
  const id=request.career,sale=market[id];
  require(CAREERS.includes(id)&&sale&&surplus(state,id)>=sale.quantity,'Reserved goods');
  exchange(state,{[sale.item]:sale.quantity});
  state.wallet.coins+=sale.price;
  state.career.sales[id]++;
  state.life.xp[id]+=3;
  return;
 }
 if(request.action==='accept'){
  require(!order,'Finish the current order');
  life.active=offer(state,request.career);
  return;
 }
 require(request.action==='deliver'&&order&&order.id===request.id&&orderCount(state,order)>=order.quantity,'Order not ready');
 if(order.item){
  exchange(state,{[order.item]:order.quantity});
  state.career.sales[order.career]++;
 }
 state.wallet.coins+=order.reward;
 life.xp[order.career]+=15;
 life.friends[order.customer]+=2;
 life.reputation++;
 life.completed.push(order);
 life.active=null;
 if(order.festival){
  life.festival.push(order.career);
  if(life.festival.length===CAREERS.length){
   state.wallet.coins+=100;
   life.reputation+=5;
   life.friends.lola+=2;life.friends.momo+=2;
  }
 }
}
function work(state,id,xp){
 require(CAREERS.includes(id),'Unknown activity');
 state.life.work[id]++;
 state.life.xp[id]+=xp;
}

export function initialState() {
 return {
  version: 1, revision: 0, updatedAt: 0,
  life:newLife(counters()),
  wallet: {coins: 0, peak: 0}, inventory: {},
  home: {rug: false, house: null}, appearance: {outfit: 'default',outfits:{popa:'default',lola:'default'}},
  onboarding: {stage: 'intro', character: 'popa', career: null},
  career: {sales: {chef: 0, beautician: 0, hairdresser: 0, farmer: 0, designer: 0}},
  activities: {garden: {best: 0, rounds: 0}, manicure: {lastRewardId: null}},
  story: {
   firstCake: {status: 'not-started', step: 'meet-milli'},
   npcs: {milli: {met: false, dialogues: []}, bonnie: {met: false, dialogues: []}},
  },
  farming: {plots: {}}, recipes: {completed: {}}, receipts: {},
 };
}
export function validateState(state) {
 require(record(state) && state.version === 1, 'Unsupported progress version');
 // An existing save predates the new arrival flow; keep its progress and open the city directly.
 state.home ??= {rug: false};
 state.appearance.outfits ??= {popa:state.appearance.outfit,lola:'default'};
 state.appearance.outfits.lola ??= 'default';
 if(state.home.house===undefined)state.home.house='coastal';
 state.onboarding ??= {stage: 'complete', character: 'popa', career: null};
 state.career ??= {sales: {chef: 0, beautician: 0, hairdresser: 0, farmer: 0, designer: 0}};
 if(record(state.career.sales))for(const id of CAREERS)state.career.sales[id] ??= 0;
 require(count(state.revision) && timestamp(state.updatedAt), 'Invalid progress revision');
 require(record(state.wallet) && count(state.wallet.coins), 'Invalid wallet');
 state.wallet.peak = Math.max(state.wallet.coins, count(state.wallet.peak) ? state.wallet.peak : 0);
 quantities(state.inventory);
 require(typeof state.home?.rug === 'boolean' && (state.home.house===null||HOUSES.includes(state.home.house)) && identifier(state.appearance?.outfit)&&identifier(state.appearance.outfits.popa)&&identifier(state.appearance.outfits.lola), 'Invalid home or outfit');
 require(['intro','character','house','career','complete'].includes(state.onboarding?.stage)&&['popa','lola','mao','momo'].includes(state.onboarding?.character)&&(state.onboarding.career===null||CAREERS.includes(state.onboarding.career)), 'Invalid onboarding');
 require(record(state.career?.sales)&&CAREERS.every(id=>count(state.career.sales[id])), 'Invalid career progress');
 validateLife(state);
 const garden = state.activities?.garden, manicure = state.activities?.manicure;
 require(count(garden?.best) && count(garden?.rounds), 'Invalid garden progress');
 require(manicure && (manicure.lastRewardId === null || identifier(manicure.lastRewardId)), 'Invalid manicure progress');
 const quest = state.story?.firstCake;
 require(quest && ['not-started', 'active', 'completed'].includes(quest.status), 'Invalid quest status');
 require(quest.status === 'completed' ? quest.step === 'completed' : FIRST_QUEST_STEPS.includes(quest.step), 'Invalid quest step');
 require(quest.status !== 'not-started' || quest.step === FIRST_QUEST_STEPS[0], 'Invalid initial quest');
 for (const id of ['milli', 'bonnie']) {
  const npc = state.story.npcs?.[id];
  require(typeof npc?.met === 'boolean' && Array.isArray(npc.dialogues) && npc.dialogues.every(identifier) && new Set(npc.dialogues).size === npc.dialogues.length, 'Invalid NPC progress');
 }
 require(record(state.farming?.plots), 'Invalid farming progress');
 for (const [id, plot] of Object.entries(state.farming.plots)) {
  require(count(plot.cycle??0),'Invalid growing cycle');
  require(identifier(id) && record(plot) && (plot.crop === null || identifier(plot.crop)), 'Invalid crop');
  require(['empty', 'planted', 'growing', 'ready', 'harvested'].includes(plot.stage), 'Invalid crop stage');
  for (const key of ['plantedAt', 'wateredAt', 'readyAt', 'harvestedAt']) require(plot[key] === null || timestamp(plot[key]), 'Invalid crop timestamp');
  require(plot.stage === 'empty' ? plot.crop === null : identifier(plot.crop) && timestamp(plot.plantedAt), 'Crop state does not match planting data');
  for (const key of ['wateredAt', 'readyAt', 'harvestedAt']) if (plot[key] !== null) require(plot.plantedAt !== null && plot[key] >= plot.plantedAt, 'Crop dates are out of order');
  if (plot.stage === 'harvested') require(timestamp(plot.harvestedAt), 'Harvest timestamp missing');
 }
 if(state.baking!==undefined){
  const b=state.baking;
  require(record(b)&&['prep','mixed','baking','baked','decorated','packed'].includes(b.stage),'Invalid baking stage');
  require(Number.isInteger(b.strawberries)&&b.strawberries>=0&&b.strawberries<=3&&Number.isInteger(b.mixes)&&b.mixes>=0&&b.mixes<=3,'Invalid baking ingredients');
  require(b.readyAt===null||timestamp(b.readyAt),'Invalid baking timer');
  require(b.decoration===null||b.decoration==='strawberry','Invalid cake decoration');
  require(record(b.ingredients)&&['flour','egg','milk'].every(key=>typeof b.ingredients[key]==='boolean'),'Invalid pantry ingredients');
  require((b.mixes===0||b.strawberries===3&&Object.values(b.ingredients).every(Boolean))&&(b.stage!=='prep'||b.mixes<3),'Invalid mixing state');
  require(b.stage==='prep'||b.strawberries===3&&b.mixes===3&&Object.values(b.ingredients).every(Boolean),'Incomplete cake ingredients');
  require(!['baking','baked','decorated','packed'].includes(b.stage)||timestamp(b.readyAt),'Missing oven timer');
  require(!['decorated','packed'].includes(b.stage)||b.decoration==='strawberry','Missing cake decoration');
 }
 quantities(state.recipes?.completed);
 require(record(state.receipts) && Object.entries(state.receipts).every(([id, date]) => identifier(id) && timestamp(date)), 'Invalid reward receipts');
 return state;
}
export function profileOf(state) {
 return {coins: state.wallet.coins, best: state.activities.garden.best, rounds: state.activities.garden.rounds,
  rug: state.home.rug, house:state.home.house, character:state.onboarding.character, career:state.onboarding.career,
  outfit: state.appearance.outfits[state.onboarding.character]??'default', ...(state.activities.manicure.lastRewardId ? {manicureReward: state.activities.manicure.lastRewardId} : {})};
}
export function migrateLegacy(legacy = {}) {
 const state = initialState();
 if (!record(legacy)) return state;
 if(Object.keys(legacy).length){state.onboarding.stage='complete';state.home.house='coastal';}
 for (const key of ['coins', 'best', 'rounds']) if (count(legacy[key])) {
  if (key === 'coins') state.wallet.peak = state.wallet.coins = legacy[key]; else state.activities.garden[key] = legacy[key];
 }
 state.home.rug = legacy.rug === true;
 if (identifier(legacy.outfit)){state.appearance.outfit = legacy.outfit;state.appearance.outfits.popa=legacy.outfit;}
 if (identifier(legacy.manicureReward) && identifier('manicure:' + legacy.manicureReward)) {
  state.activities.manicure.lastRewardId = legacy.manicureReward;
  state.receipts['manicure:' + legacy.manicureReward] = 0;
 }
 return state;
}
function exchange(state, consume = {}, grant = {}) {
 quantities(consume); quantities(grant);
 for (const [id, amount] of Object.entries(consume)) require((state.inventory[id] ?? 0) >= amount, 'Not enough items: ' + id);
 for (const [id, amount] of Object.entries(consume)) state.inventory[id] -= amount;
 for (const [id, amount] of Object.entries(grant)) state.inventory[id] = (state.inventory[id] ?? 0) + amount;
 for (const id of Object.keys(state.inventory)) if (!state.inventory[id]) delete state.inventory[id];
}
export function applyCommand(state, command) {
 require(record(command), 'Invalid progress command');
 const keys = ['baking', 'consume', 'grant', 'coins', 'npc', 'plot', 'quest', 'recipe', 'manicureReward', 'setup', 'careerSale','order','service','visit','handoff'];
 require(Object.keys(command).every(key => keys.includes(key)), 'Unknown progress command');
 if(command.order)handleOrder(state,command.order);
 if(command.visit){
  require(['momo','lola'].includes(command.visit),'Unknown resident');
  state.life.friends[command.visit]++;
 }
 if(command.handoff){
  require(state.story.firstCake.status==='active'&&state.story.firstCake.step==='deliver-cake','No cake due');
  exchange(state,{'strawberry-cake':1});
  state.story.firstCake={status:'completed',step:'completed'};
  state.wallet.coins+=25;state.life.xp.chef+=15;state.life.reputation++;state.life.friends.momo+=2;
 }
 if(command.careerSale){
  for(const [item,n] of Object.entries(command.consume??{})){
   const reserved=state.life.active?.item===item?state.life.active.quantity:0;
   require(available(state,item)>=n+reserved,'Reserved for delivery');
  }
 }
 exchange(state, command.consume, command.grant);
 if(command.service){
  require(['hairdresser','beautician'].includes(command.service),'Invalid service');
  work(state,command.service,5);state.career.sales[command.service]++;
 }
 if(command.recipe)work(state,'chef',5);
 if(command.grant?.['sewn-garment'])work(state,'designer',5);
 if(command.plot?.stage==='harvested'&&command.grant?.strawberry)work(state,'farmer',2);
 if (command.coins !== undefined) { require(Number.isSafeInteger(command.coins), 'Invalid coin change'); state.wallet.coins += command.coins; }
 if (command.npc) {
  const {id, dialogue} = command.npc;
  require(['milli', 'bonnie'].includes(id), 'Unknown NPC');
  state.story.npcs[id].met = true;
  if (dialogue !== undefined) {
   require(identifier(dialogue), 'Invalid dialogue');
   if (!state.story.npcs[id].dialogues.includes(dialogue)) state.story.npcs[id].dialogues.push(dialogue);
  }
 }
 if (command.plot) {
  const {id, ...plot} = command.plot; require(identifier(id), 'Invalid plot ID');
  state.farming.plots[id] = clone(plot);
 }
 if (command.baking !== undefined) state.baking=clone(command.baking);
 if (command.recipe !== undefined) {
  require(identifier(command.recipe), 'Invalid recipe');
  state.recipes.completed[command.recipe] = (state.recipes.completed[command.recipe] ?? 0) + 1;
 }
 if (command.quest) {
  const quest = state.story.firstCake;
  if (command.quest.action === 'accept-invitation') {
   require((quest.status === 'not-started' || (quest.status === 'active' && quest.step === 'meet-milli')) && state.story.npcs.milli.met && state.story.npcs.milli.dialogues.includes('first-meeting'), 'First meeting is not complete');
   quest.status = 'active'; quest.step = 'grow-strawberries';
   if((state.inventory.strawberry??0)>=3)quest.step='bake-with-bonnie';
  } else if (command.quest.action === 'start') {
   require(quest.status === 'not-started', 'Quest already started'); quest.status = 'active';
  } else {
   require(command.quest.action === 'complete-step' && quest.status === 'active' && command.quest.expectedStep === quest.step, 'Quest step does not match');
   const next = FIRST_QUEST_STEPS.indexOf(quest.step) + 1;
   quest.step = FIRST_QUEST_STEPS[next] ?? 'completed';
   if (quest.step === 'completed') quest.status = 'completed';
  }
 }
 if (command.manicureReward !== undefined) state.activities.manicure.lastRewardId = command.manicureReward;
 if(command.setup){
  const {action,value}=command.setup;
  if(action==='intro'){require(['intro','character','house','career','complete'].includes(state.onboarding.stage),'Invalid arrival step');state.onboarding.stage='character';}
  else if(action==='character'){require(state.onboarding.stage==='character'&&['popa','lola','momo'].includes(value),'Character is not ready');state.onboarding.character=value;state.onboarding.stage='house';}
  else if(action==='house'){require(state.onboarding.stage==='house'&&HOUSES.includes(value),'Invalid house selection');state.home.house=value;state.onboarding.stage='career';}
  else if(action==='career'){require(state.onboarding.stage==='career'&&CAREERS.includes(value),'Invalid career selection');state.onboarding.career=value;state.onboarding.stage='complete';}
  else if(action==='switch-career'){require(state.onboarding.stage==='complete'&&CAREERS.includes(value),'Invalid career');state.onboarding.career=value;}
  else throw Error('Unknown arrival action');
 }
 if(command.careerSale){const id=command.careerSale;require(CAREERS.includes(id)&&state.onboarding.career===id,'Career sale does not match selected career');state.career.sales[id]++;}
 return validateState(state);
}

/** Local adapter. The canonical snapshot is written once per action; legacy is a compatibility mirror. */
export function createProgressStore({storage, now = Date.now} = {}) {
 if (storage === undefined) { try { storage = globalThis.localStorage; } catch { storage = null; } }
 let memory, volatile = false, protectedSave = false;
 const listeners = new Set();
 function read() {
  if (volatile) return clone(memory);
  try {
   const raw = storage?.getItem(STATE_KEY);
   if (raw !== null && raw !== undefined) {
    try { memory = validateState(JSON.parse(raw)); }
    catch { protectedSave = true; volatile = true; memory ??= initialState(); }
   } else {
    let legacy = {}; try { legacy = JSON.parse(storage?.getItem(LEGACY_KEY) ?? '{}'); } catch {}
    memory = migrateLegacy(legacy);
   }
  } catch { protectedSave = true; volatile = true; memory ??= initialState(); }
  return clone(memory);
 }
 function persist(state) {
  memory = clone(state); let persisted = false;
  if (!protectedSave) {
   try { if (storage) { storage.setItem(STATE_KEY, JSON.stringify(state)); persisted = true; volatile = false; } } catch {}
  }
  if (!persisted) volatile = true;
  if (persisted) {
   try {
    let legacy = {}; try { legacy = JSON.parse(storage.getItem(LEGACY_KEY) ?? '{}'); } catch {}
    if (!record(legacy)) legacy = {};
    storage.setItem(LEGACY_KEY, JSON.stringify({...legacy, ...profileOf(state)}));
   } catch { /* The canonical save remains valid if the compatibility mirror fails. */ }
  }
  for (const listener of listeners) { try { listener(clone(state)); } catch {} }
  return persisted;
 }
 function commit(id, mutate) {
  require(identifier(id), 'Invalid action ID'); const state = read();
  if (Object.hasOwn(state.receipts, id)) return {applied: false, persisted: !volatile, state};
  const next = clone(state); mutate(next); next.receipts[id] = now(); next.revision++; next.updatedAt = now(); validateState(next);
  return {applied: true, persisted: persist(next), state: clone(next)};
 }
 return {
  read,
  initialize() { const state = read(); return {state, persisted: persist(state)}; },
  commit(id, command) { return commit(id, state => applyCommand(state, command)); },
  updateProfile(id, update) {
   return commit(id, state => {
    const profile = profileOf(state); update(profile);
    if(profile.rounds>state.activities.garden.rounds)state.life.xp.farmer+=2;
    state.wallet.coins = profile.coins; state.activities.garden = {best: profile.best, rounds: profile.rounds};
    state.home.rug = profile.rug; state.appearance.outfit = profile.outfit;state.appearance.outfits[state.onboarding.character]=profile.outfit;
   });
  },
  subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
  exportJSON() { return JSON.stringify(read(), null, 2); },
  importJSON(json) {
   const state = validateState(JSON.parse(json)); read();
   require(!protectedSave, 'Existing save is corrupt or from a newer version; it was not overwritten');
   return {state: clone(state), persisted: persist(state)};
  },
 };
}
