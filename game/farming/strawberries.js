export const PLOTS = ['first-cake-1','first-cake-2','first-cake-3'];
export const GROWTH_MS = 20000;
export const REQUIRED_STRAWBERRIES = 3;
const storyCrop = state => state.story.firstCake.status === 'active' && state.story.firstCake.step === 'grow-strawberries';

const active=state=>storyCrop(state)||state.onboarding.stage==="complete"||state.life.active?.career==="farmer";
/** The first story crop. Displaying growth never writes or restarts a timer. */
export function createStrawberryGarden({store, now=Date.now}) {
 function snapshot() {
  const state=store.read(), enabled=active(state);
  return {enabled, complete:state.story.firstCake.step==='bake-with-bonnie',
   strawberries:state.inventory.strawberry??0,
   harvested:PLOTS.filter(id=>state.farming.plots[id]?.stage==='harvested').length,
   plots:PLOTS.map(id=>{
    const plot=state.farming.plots[id];
    const stage=!plot||plot.stage==='harvested'&&state.onboarding.stage==='complete'?'empty':plot.stage==='growing'&&plot.readyAt!==null&&now()>=plot.readyAt?'ready':plot.stage;
    return {id,stage,seconds:stage==='growing'?Math.max(0,Math.ceil((plot.readyAt-now())/1000)):0};
   })};
 }
 function act(id) {
  if(!PLOTS.includes(id))throw Error('ערוגה לא מוכרת');
  const state=store.read();
  if(!active(state))throw Error('הערוגות מחכות למשימת התותים עם מומו');
  const plot=state.farming.plots[id], time=now();
  const cycle=(plot?.cycle??0)+(plot?.stage==='harvested'?1:0);
  const key='farm:'+id+(cycle?':'+cycle:'');
  if(!plot||plot.stage==='empty'||plot.stage==='harvested'&&state.onboarding.stage==='complete')return store.commit(key+':plant',{plot:{id,cycle,crop:'strawberry',stage:'planted',plantedAt:time,wateredAt:null,readyAt:null,harvestedAt:null}});
  if(plot.crop!=='strawberry')throw Error('בערוגה הזו יש גידול אחר');
  if(plot.stage==='planted')return store.commit(key+':water',{plot:{...plot,id,stage:'growing',wateredAt:Math.max(time,plot.plantedAt),readyAt:Math.max(time,plot.plantedAt)+GROWTH_MS}});
  if(['growing','ready'].includes(plot.stage)){
   if(plot.wateredAt===null||plot.readyAt===null||time<plot.readyAt)throw Error('התות עדיין גדל. נחכה עד שיהיה בשל');
   const last=storyCrop(state)&&(state.inventory.strawberry??0)+1>=REQUIRED_STRAWBERRIES;
   return store.commit(key+':harvest',{plot:{...plot,id,stage:'harvested',harvestedAt:time},grant:{strawberry:1},...(last?{quest:{action:'complete-step',expectedStep:'grow-strawberries'}}:{})});
  }
  return {applied:false,persisted:true,state};
 }
 return {snapshot,act};
}
