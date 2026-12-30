// Run before the first scene markup, including on the streaming kitchen and tailor pages.
(() => {
 const page = location.pathname.split('/').pop();
 function start(initial=false) {
 if(window.popaLoading)return window.popaLoading;
 const loading = document.createElement('dialog');
 loading.id = 'popa-loading';
 loading.setAttribute('aria-label','טעינת המסך');
 loading.style.cssText='position:fixed!important;inset:0!important;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;margin:0!important;padding:0!important;border:0!important;background:#c6c5ea!important;overflow:hidden!important';
 loading.oncancel = event => event.preventDefault();
 const root = document.createElement('div');
 loading.append(root);
 const shadow = root.attachShadow({mode:'open'});
 shadow.innerHTML = '<iframe title="פופה בדרך" src="loading.html?embedded" style="position:absolute;inset:0;width:100%;height:100%;border:0"></iframe><button hidden style="position:absolute;bottom:2%;left:50%;transform:translateX(-50%);padding:10px 18px;border-radius:20px;background:#fff6dc;color:#654432;border:2px solid #936547;cursor:pointer">לנסות שוב</button>';
 document.documentElement.append(loading);
 loading.showModal();
 const frame = shadow.querySelector('iframe'), retry = shadow.querySelector('button');
 retry.onclick = () => location.reload();
 let progress = 5, failed = false;
 function report(value) {
  if (failed) return;
  progress = Math.max(progress,value);
  frame.contentWindow?.postMessage({progress},location.origin);
 }
 frame.onload = () => report(progress);
 const slow = setTimeout(()=>retry.hidden=false,30000);
 function fail() {
  failed = true;
  retry.hidden = false;
  frame.contentWindow?.postMessage({error:true},location.origin);
 }
 let ready, reveal;
 const scene = new Promise(resolve => { ready = resolve; });
 const pending=[];
 window.popaLoading = {ready, fail, wait(task){pending.push(Promise.resolve(task).catch(error=>{console.error(error);fail();}));}, revealed:new Promise(resolve=>{ reveal=resolve; })};
 if (!initial || ['bakery.html','tailor.html'].includes(page)) ready();
 const loaded = !initial ? Promise.resolve() : new Promise(resolve => window.addEventListener('load',resolve,{once:true}));
 if(initial)document.addEventListener('DOMContentLoaded',()=>report(40),{once:true});
 const paint = () => new Promise(resolve=>requestAnimationFrame(resolve));
 async function finish(){
  await loaded;
  report(60);
  await scene;
  while(pending.length)await Promise.all(pending.splice(0));
  report(78);
  await paint();
  const images = [...document.images].filter(img=>img.currentSrc && img.getClientRects().length);
  let done=0;
  await Promise.all(images.map(async img=>{
   const src=img.currentSrc;
   try { await img.decode(); }
   catch(error){ if(img.isConnected && img.currentSrc===src && !img.naturalWidth) throw error; }
   report(78+Math.floor(20*++done/images.length));
  }));
  await document.fonts.ready;
  await paint();
  await paint();
  if(failed)return;
  report(100);
  clearTimeout(slow);
  await loading.animate([{opacity:1},{opacity:0}],{duration:matchMedia('(prefers-reduced-motion: reduce)').matches?0:220,fill:'forwards'}).finished;
  loading.close();
  loading.remove();
  delete window.popaLoading;
  reveal();
 }
 finish().catch(error=>{console.error(error);fail();});
 return window.popaLoading;
 }
 window.startSceneLoading=()=>{
  if(!window.popaSceneAnimations?.active)return start();
 };
 start(true);
})();
