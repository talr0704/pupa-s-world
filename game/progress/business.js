import {progressStore} from './store.js?v=life1';
import {objectiveLabel} from './objective.js';

const career={bakery:'chef',tailor:'designer',salon:'hairdresser',manicure:'beautician'}[location.pathname.split('/').pop().split('.')[0]];
const exit=document.querySelector('#worldExit,.street-return');
if(exit&&career){
 const task=document.createElement('small');
 task.setAttribute('role','status');
 exit.append(task);
 function refresh(){
  const label=objectiveLabel(progressStore.read(),career);
  task.style.display=label?'block':'none';
  task.textContent=label;
 }
 progressStore.subscribe(refresh);
 window.addEventListener('pageshow',refresh);
 refresh();
}
