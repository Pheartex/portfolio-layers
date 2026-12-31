// Tek kare döngüsü: yalnızca bir şey değişirken döner. is(dt) doğru dönerse bir kare daha ister.
const isler=new Set();let istek=0,son=0;
const kare=t=>{istek=0;const dt=Math.min(.05,son?(t-son)/1000:.016);son=t;for(const f of [...isler])try{if(!f(dt))isler.delete(f)}catch(h){isler.delete(f);reportError(h)}if(isler.size)istek=requestAnimationFrame(kare);else son=0};
export const uyan=f=>{isler.add(f);istek||=requestAnimationFrame(kare)};
export const kis=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ara=(a,b,t)=>a+(b-a)*t,yumusak=x=>{x=kis(x);return x*x*(3-2*x)};
export const azHareket=matchMedia('(prefers-reduced-motion:reduce)');
/** Tuvali öğesinin boyuna getirir; g birimi CSS pikselidir */
export function boyutla(c){const o=Math.min(2,devicePixelRatio||1),w=c.clientWidth,h=c.clientHeight;if(c.width!==Math.round(w*o)||c.height!==Math.round(h*o)){c.width=Math.round(w*o);c.height=Math.round(h*o)}return {w,h,o}}
export const RAD=Math.PI/180,ZEMIN='#0b0c10';
/** Paralel izdüşüm: düzlem önce b kadar döner, sonra a kadar yatar. Dönen dizi canvas dönüşümünün ilk dört sayısı */
export const izdusum=(a,b)=>{const c=Math.cos(b),s=Math.sin(b),k=Math.cos(a);return [c,s*k,-s,c*k]};
