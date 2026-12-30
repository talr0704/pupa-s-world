const test=require('node:test');
const assert=require('node:assert/strict');

test('six outfit milestones use the best balance and survive spending and reload',async()=>{
 const {outfitLock}=await import('../game/wardrobe.js');
 const {initialState,createProgressStore,STATE_KEY}=await import('../game/progress/state.js');
 const saved=initialState();
 saved.wallet={coins:24};
 const data=new Map([[STATE_KEY,JSON.stringify(saved)]]);
 const storage={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};
 const open=()=>createProgressStore({storage});
 const store=open();
 const ids=['chef','salon','tailor','gardener','post','singer'];
 for(const [i,name] of ids.entries()){
  const id='uploaded-'+name,goal=25*(i+1);
  assert.equal(outfitLock(id,store.read().wallet),goal);
  store.commit('earn:'+i,{coins:1});
  assert.equal(outfitLock(id,store.read().wallet),0);
  assert.equal(store.read().wallet.coins,goal);
  store.commit('spend:'+i,{coins:-goal});
  assert.equal(outfitLock(id,open().read().wallet),0);
  store.commit('save:'+i,{coins:goal+24});
 }
 assert.equal(outfitLock('uploaded-starter-chef',{coins:0}),0);
 assert.equal(outfitLock('sewn-1',{coins:0}),0);
});
