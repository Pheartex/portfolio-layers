// "Tüm projeler": her yerden açılan tek ekranlık liste. Seçilen projeye uzun kaydırma olmadan, doğrudan gidilir.
export function dizin(d,git){
  for(const b of document.querySelectorAll('[data-tum]'))b.addEventListener('click',()=>d.showModal());
  d.querySelector('[data-kapat]').addEventListener('click',()=>d.close());
  d.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a||e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();
    const h=a.getAttribute('href'),p=document.querySelector(h);git(h);d.close();if(location.hash!==h)history.pushState(null,'',h);p.scrollIntoView({behavior:'instant'});p.focus({preventScroll:true})});
}
