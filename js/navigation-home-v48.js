/* TGK V4.8 · "Inicio" regresa a la cabecera real.
   La barra blanca es sticky: hacer scroll al ancla #inicio ocultaba el inicio de la hero. */
(() => {
  function backToTop(event){
    const link=event.target?.closest?.('a[href="#inicio"]');
    if(!link)return;
    event.preventDefault();
    const clean=location.pathname+location.search;
    if(location.hash==='#inicio')history.replaceState(history.state,'',clean);
    window.scrollTo({top:0,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  }
  document.addEventListener('click',backToTop);
  function recoverDeepLink(){
    if(location.hash!=='#inicio')return;
    history.replaceState(history.state,'',location.pathname+location.search);
    requestAnimationFrame(()=>window.scrollTo({top:0,behavior:'instant'}));
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',recoverDeepLink,{once:true});
  else recoverDeepLink();
  window.addEventListener('pageshow',recoverDeepLink);
})();