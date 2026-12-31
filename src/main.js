import {acilis,kapanis} from './acilis.js';
import {proje} from './proje.js';
import {dizin} from './dizin.js';
const kok=document.documentElement,projeler=[...document.querySelectorAll('.proje')],bag=[...document.querySelectorAll('.ust .isler a')];
acilis(document.querySelector('.acilis'));
const P=projeler.map(proje);kapanis(document.querySelector('.son'),projeler.map(p=>getComputedStyle(p).getPropertyValue('--n').trim()));
// Üst çubuk: açılıştan sonra proje adları gelir, bakılan proje kendi rengine geçer
let simdi=-2;const bak=()=>{for(const p of P)p.bak();const y=innerHeight*.45;let s=-1;projeler.forEach((p,i)=>{const r=p.getBoundingClientRect();if(r.top<y&&r.bottom>y)s=i});kok.classList.toggle('indi',scrollY>innerHeight*.72);if(s!==simdi){simdi=s;bag.forEach((a,i)=>i===s?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'))}};
addEventListener('scroll',bak,{passive:true});addEventListener('resize',bak);bak();
// Bir projeye tıklanınca resimleri varışı beklemeden, tıklandığı anda hazırlanır; üstüne gelince inmeye başlar
const bul=h=>P.find(p=>'#'+p.kok.id===h),hedef=e=>{const a=e.target.closest?.('a[href^="#"]');return a&&bul(a.getAttribute('href'))};
let bitis=0;const vardi=()=>{clearTimeout(bitis);bitis=0;for(const p of P)p.vardi()},git=p=>{if(!p)return;p.git();clearTimeout(bitis);bitis=setTimeout(vardi,2600)};
addEventListener('click',e=>git(hedef(e)),true);addEventListener('popstate',()=>git(bul(location.hash)));git(bul(location.hash));
for(const o of ['pointerover','focusin'])addEventListener(o,e=>hedef(e)?.indir('high'),{passive:true});
addEventListener('scrollend',()=>bitis&&vardi());
dizin(document.querySelector('.tum'),h=>git(bul(h)));
// Sayfa açıldıktan sonra kalan resimler arkada, sırayla iner; veri tasarrufu açıksa inmez
const ag=navigator.connection,arka=async()=>{if(ag?.saveData||/2g/.test(ag?.effectiveType))return;for(const p of P){while(bitis)await new Promise(r=>setTimeout(r,250));await p.indir('low')}for(const r of document.querySelectorAll('.ek img'))r.loading='eager'};
const acildi=()=>setTimeout(arka,1200);document.readyState==='complete'?acildi():addEventListener('load',acildi,{once:true});
