import {orderCount} from './state.js?v=life1';
export const goods={'strawberry-cake':'עוגת הבית','sewn-garment':'בגד בתפירה אישית',strawberry:'תותים',cookies:'עוגיות',pancakes:'פנקייק',pizza:'פיצה',icecream:'גלידת תות'};
export function objectiveLabel(state,career){
 const order=state.life.active;
 if(order?.career!==career)return '';
 const count=orderCount(state,order);
 const customer=order.customer==='lola'?'לולה':'מומו';
 if(count>=order.quantity)return 'מוכן למסירה ל'+customer+' בלוח';
 const item=goods[order.item]??(career==='beautician'?'מניקור':'תסרוקת');
 return customer+' · '+item+' '+count+'/'+order.quantity;
}
