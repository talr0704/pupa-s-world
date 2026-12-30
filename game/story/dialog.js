export function createStoryDialog(world) {
 const panel = document.createElement('div'); panel.id = 'story-dialog'; panel.className = 'overlay story-overlay'; panel.hidden = true;
 panel.innerHTML = '<section class="story-conversation" role="dialog" aria-modal="true" aria-labelledby="story-speaker"><header><h2 id="story-speaker"></h2><button id="story-close" type="button" aria-label="סגירת השיחה">סגירה ×</button></header><div id="story-avatar" class="story-live-avatar" hidden></div><p id="story-text" aria-live="polite"></p><div id="story-choices"></div><p id="story-save" role="status"></p></section>';
 world.append(panel);
 const $ = id => panel.querySelector('#story-' + id);
 let inertNodes = [], restore;
 function open(speaker, trigger, avatar, onClose) {
  if (!panel.hidden) return false;
  $('speaker').textContent = speaker;
  $('save').textContent = '';
  panel.hidden = false;
  const parent = avatar?.parentElement;
  if (avatar) { $('avatar').append(avatar); $('avatar').hidden = false; }
  inertNodes = [];
  for (let current = panel; current.parentElement && current !== document.body; current = current.parentElement) {
   for (const sibling of current.parentElement.children) if (sibling !== current) inertNodes.push([sibling, sibling.inert]);
  }
  inertNodes.forEach(([node]) => { node.inert = true; });
  restore = () => {
   if (avatar) { parent.prepend(avatar); $('avatar').hidden = true; }
   inertNodes.forEach(([node, value]) => { node.inert = value; });
   inertNodes = [];
   onClose();
   if (trigger?.isConnected && !trigger.hidden) trigger.focus({preventScroll:true});
  };
  return true;
 }
 function close() {
  if (panel.hidden) return;
  panel.hidden = true;
  restore();
  restore = null;
 }
 function show(id, text, choices, select) {
  panel.dataset.node = id;
  $('text').textContent = text;
  $('choices').replaceChildren();
  for (const choice of choices) {
   const button = document.createElement('button');
   button.type = 'button';
   button.textContent = choice.label;
   button.onclick = () => choice.close ? close() : select(choice);
   $('choices').append(button);
  }
  panel.firstElementChild.scrollTop = 0;
  $('choices').firstElementChild?.focus({preventScroll:true});
 }
 $('close').onclick = close;
 panel.addEventListener('keydown', event => {
  event.stopPropagation();
  if (event.key === 'Escape') { event.preventDefault(); close(); }
  if (event.key === 'Tab') {
   const buttons = [...panel.querySelectorAll('button:not(:disabled)')], first = buttons[0], last = buttons.at(-1);
   if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
   else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }
 });
 return {panel, open, close, show, status: $('save')};
}
