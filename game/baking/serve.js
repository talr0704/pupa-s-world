import {progressStore,actionId} from '../progress/store.js?v=life1';
import {serve} from './production.js';
let ticket=actionId('kitchen');
window.beginDish=()=>{ticket=actionId('kitchen');};
window.serveDish=index=>{
 let message;
 try{
  const result=serve(progressStore,index,ticket);
  message=result.message+(result.persisted?'':' · השמירה זמנית');
 }catch{message='לא ניתן למסור. בדקי שיש לך שלושה תותים לעוגה.';}
 const note=document.createElement('div');
 note.setAttribute('role','status');
 note.style.cssText='position:fixed;bottom:15px;left:50%;transform:translateX(-50%);z-index:2147483647;background:#fff6dc;border:3px solid #8d5b3c;border-radius:14px;padding:10px 15px;font:600 15px Arial,sans-serif;color:#65422c;text-align:center';
 note.textContent=message;document.body.append(note);setTimeout(()=>note.remove(),4500);
};
