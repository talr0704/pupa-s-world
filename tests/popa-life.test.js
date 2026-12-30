const test=require('node:test'),assert=require('node:assert/strict');
async function setup(){
 const api=await import('../game/progress/state.js');
 const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 const store=api.createProgressStore({storage});
 const old=api.initialState();delete old.life;
 old.onboarding={stage:'complete',career:'farmer',character:'popa'};old.wallet.coins=7;
 storage.setItem(api.STATE_KEY,JSON.stringify(old));
 return {store,api,reload:()=>api.createProgressStore({storage}).read()};
}
test('migration, repeat planting and guarded first delivery',async()=>{
 const {store,reload}=await setup();
 const {createStrawberryGarden,PLOTS}=await import('../game/farming/strawberries.js');
 let now=5;
 const garden=createStrawberryGarden({store,now:()=>now});
 store.commit('meet',{npc:{id:'milli',dialogue:'first-meeting'},quest:{action:'accept-invitation'}});
 store.commit('order',{order:{action:'accept',career:'farmer'}});
 const id=store.read().life.active.id;
 for(let i=0;i<2;i++){
  for(const plot of PLOTS){garden.act(plot);garden.act(plot);}
  now+=22000;for(const plot of PLOTS)garden.act(plot);
  if(!i)assert.throws(()=>store.commit(id,{order:{action:'deliver',id}}));
 }
 store.commit(id,{order:{action:'deliver',id}});
 assert.equal(store.commit(id,{order:{action:'deliver',id}}).applied,false);
 assert.equal(reload().inventory.strawberry,3);
 assert.equal(reload().wallet.coins,25);
 assert.equal(reload().life.completed.length,1);
});
test('five businesses, service receipts, loyalty and community festival',async()=>{
 const {store,reload,api}=await setup();
 for(let i=0;i<10;i++){
  const career=api.CAREERS[i%5];
  store.commit('accept:'+i,{order:{action:'accept',career}});
  const o=reload().life.active;
  assert.throws(()=>store.commit('wrong',{order:{action:'deliver',id:'old'}}));
  for(let n=0;n<o.quantity;n++){
   const job=o.item?{grant:{[o.item]:1}}:{service:career,coins:20};
   const key='work:'+i+':'+n;
   store.commit(key,job);assert.equal(store.commit(key,job).applied,false);
  }
  const before=store.read().wallet.coins;
  store.commit(o.id,{order:{action:'deliver',id:o.id}});
  assert.equal(reload().wallet.coins,before+o.reward+(i===9?100:0));
 }
 assert.equal(api.chapter(reload()),7);assert.equal(reload().life.festival.length,5);
 assert.equal(reload().onboarding.career,'farmer');
 assert.equal(reload().life.completed.length,10);
 assert.deepEqual(reload().inventory,{});
});
test('bakery receipts, protected story ingredients and delivery without double sale',async()=>{
 const {store,reload}=await setup();
 const {serve}=await import('../game/baking/production.js');
 store.commit('crop',{grant:{strawberry:3}});
 store.commit('meet',{npc:{id:'milli',dialogue:'first-meeting'},quest:{action:'accept-invitation'}});
 assert.throws(()=>store.commit('market',{order:{action:'sell',career:'farmer'}}));
 serve(store,0,'cake');
 assert.equal(reload().inventory.strawberry,undefined);
 assert.equal(serve(store,0,'cake').applied,false);
 assert.throws(()=>store.commit('market',{order:{action:'sell',career:'chef'}}));
 store.commit('handoff',{handoff:true});
 assert.throws(()=>store.commit('hand2',{handoff:true}));
 assert.equal(reload().story.firstCake.status,'completed');
 for(let i=1;i<10;i++)serve(store,i,'recipe:'+i);
 assert.equal(reload().wallet.coins,257);
 assert.equal(Object.keys(reload().recipes.completed).length,10);
 assert.equal(reload().life.work.chef,10);
});
test('orders reserve the requested stock, sale removes only extras, upgrades unlock at level two',async()=>{
 const {store,api,reload}=await setup();
 store.commit('accept',{order:{action:'accept',career:'designer'}});
 for(let i=0;i<2;i++)store.commit('sew:'+i,{grant:{'sewn-garment':1}});
 store.commit('sell',{order:{action:'sell',career:'designer'}});
 assert.throws(()=>store.commit('sell2',{order:{action:'sell',career:'designer'}}));
 store.commit('send',{order:{action:'deliver',id:reload().life.active.id}});
 const price=api.offer(reload(),'designer').reward;
 store.commit('upgrade',{order:{action:'upgrade',career:'designer'}});
 assert.equal(api.offer(reload(),'designer').reward,price+3);
 assert.throws(()=>store.commit('upgrade2',{order:{action:'upgrade',career:'designer'}}));
});

test('Lola shares a daily strawberry only after trust is earned',async t=>{
 const data=new Map();
 global.location={search:''};
 global.sessionStorage=global.localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 global.matchMedia=()=>({matches:false});
 t.after(()=>{for(const name of ['location','sessionStorage','localStorage','matchMedia'])delete global[name];});
 const {progressStore:store}=await import('../game/progress/store.js?v=life1');
 const {chatWithNeighbor}=await import('../game/world/street-chat.js');
 let choices,choose;
 const dialog={open:()=>true,show:(id,text,options,handle)=>{choices=options;choose=handle;}};
 const visit=()=>chatWithNeighbor(dialog,null,{setScale(){},play(){}},'לולה',{},()=>{});
 visit();choose(choices.find(c=>c.gift==='coins'));
 assert.ok(!choices.some(c=>c.basket));
 for(let i=0;i<3;i++)store.commit('prior:'+i,{visit:'lola'});
 visit();choose(choices.find(c=>c.basket));
 visit();assert.ok(!choices.some(c=>c.basket));
 assert.equal(store.read().inventory.strawberry,1);
 assert.equal(store.read().life.friends.lola,4);
});

test('shop objective follows the active order across refresh and handoff',async()=>{
 const {store,reload}=await setup();
 const {objectiveLabel}=await import('../game/progress/objective.js');
 store.commit('ask',{order:{action:'accept',career:'farmer'}});
 assert.equal(objectiveLabel(reload(),'chef'),'');
 assert.match(objectiveLabel(reload(),'farmer'),/0\/3/);
 store.commit('picked',{grant:{strawberry:3}});
 assert.match(objectiveLabel(reload(),'farmer'),/מוכן למסירה/);
 store.commit('give',{order:{action:'deliver',id:reload().life.active.id}});
 assert.equal(objectiveLabel(reload(),'farmer'),'');
});
