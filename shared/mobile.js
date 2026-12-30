(() => {
  if (window.top !== window) return;
  const portrait = matchMedia('(orientation: portrait) and (max-width: 767px) and (any-pointer: coarse)');
  const prompt = document.createElement('dialog');
  prompt.id = 'rotate-phone';
  prompt.dir = 'rtl';
  prompt.setAttribute('aria-labelledby','rotate-heading');
  prompt.setAttribute('aria-describedby','rotate-help');
  prompt.innerHTML = `<svg aria-hidden="true" viewBox="0 0 128 104" width="128" fill="none" stroke="#75452f" stroke-width="4" stroke-linecap="round">
    <rect x="13" y="32" width="102" height="60" rx="12" fill="#a6dfcc"/>
    <rect x="22" y="40" width="76" height="44" rx="6" fill="#fff9e9"/>
    <circle cx="106" cy="62" r="2" fill="#75452f"/>
    <path d="M35 21Q64 -5 93 21M78 21H94L91 6"/>
    <path fill="#ffacac" d="M60 74C20 48 56 43 60 55C64 43 100 48 60 74Z" stroke-width="2"/>
  </svg><h2 id="rotate-heading">סובבי את הטלפון לרוחב</h2>
  <p id="rotate-help">ככה יהיה יותר מקום לשחק עם פופה!</p>
  <small>אם המסך לא מסתובב, בדקי שנעילת הסיבוב כבויה.</small>`;
  prompt.addEventListener('cancel',event=>event.preventDefault());
  document.documentElement.append(prompt);
  let paused;
  function sync(){
    if (portrait.matches) {
      if (!prompt.open) prompt.showModal();
      const video=document.querySelector('.arrival-video');
      if(video && !video.paused){paused=video;video.pause();}
    } else {
      if(prompt.open) prompt.close();
      if(paused?.isConnected) paused.play().catch(()=>{});
      paused=null;
    }
  }
  document.addEventListener('play',e=>{
    if(portrait.matches && e.target.matches('.arrival-video')) sync();
  },true);
  for (const type of ['keydown','keyup','keypress']) {
    window.addEventListener(type,event=>{
      if(prompt.open){event.stopImmediatePropagation();event.preventDefault();}
    },true);
  }
  portrait.addEventListener('change',sync);
  window.addEventListener('pageshow',sync);
  sync();
})();
