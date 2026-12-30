// Indices match the ten recipes in the playable kitchen.
export const products=['strawberry-cake','cookies','pancakes','pizza','pasta','toast','omelette','fried-egg','salad','icecream'];
export function serve(store,index,receipt){
 const item=products[index];
 if(!item)throw Error('Unknown recipe');
 const state=store.read(),q=state.story.firstCake;
 const story=index===0&&q.status==='active'&&q.step==='bake-with-bonnie';
 const order=state.life.active;
 const reserved=story||order?.item===item;
 const keep=reserved||index===0;
 const command={recipe:item};
 if(keep)command.grant={[item]:1};
 else command.coins=25;
 if(story){
  const needed=3-(state.baking?.strawberries??0);
  if(needed)command.consume={strawberry:needed};
  command.quest={action:'complete-step',expectedStep:'bake-with-bonnie'};
 }
 const result=store.commit(receipt,command);
 return {...result,message:!result.applied?'כבר הוגש':story?'העוגה שמורה למומו. דברי איתו במדרחוב.':keep?'נוסף למלאי · מסירה בלוח במדרחוב':'הוגש בהצלחה · 25 מטבעות נוספו לארנק'};
}
