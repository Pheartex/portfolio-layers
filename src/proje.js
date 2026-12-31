// Proje sahnesi: dört levha açık (yatık, aralıklı) başlar; kaydırınca doğrulup tek kareye kapanır. Kapalıyken adlar katmanlar arasında geçirir.
import {ara,azHareket,boyutla,izdusum,kis,RAD,uyan,yumusak,ZEMIN} from './dongu.js';
const EA=50*RAD,EB=-23*RAD,UST=62; // UST: telefonda sahnenin kapandığı yer, üst çubuğun hemen altı
const genis=matchMedia('(min-width:900px)');
// Bir bağlantıyla gidilen proje: yol boyunca yalnızca onun resimleri iner ve çözülür, aradan geçilenler bekler
let gidilen=null;
// Her resim bir kez iner; sıkıştırılmış hâli (hepsi 3 MB'tan az) bellekte kalır, geri dönünce beklenmez
const torba=new Map(),al=(u,priority)=>{let s=torba.get(u);if(!s){s=fetch(u,{priority}).then(y=>{if(!y.ok)throw Error(u+' '+y.status);return y.blob()});torba.set(u,s);s.catch(()=>torba.delete(u))}return s};
export function proje(kok){
  const $=q=>kok.querySelector(q),yol=$('.yol'),sahne=$('.sahne'),bas=$('.bas'),alan=$('.alan'),c=$('canvas'),g=c.getContext('2d'),kunye=$('.kunye'),acik=$('.acik'),dugme=[...kok.querySelectorAll('.etiket button')].sort((a,b)=>a.dataset.k-b.dataset.k),etiket=$('.etiket');
  const im=[...alan.querySelectorAll('img')],[s0,s1]=kok.dataset.serit.split(',').map(Number),dik=kok.classList.contains('dik'),ARALIK=dik?.25:.18,st=getComputedStyle(kok),n=st.getPropertyValue('--n').trim(),oran=+st.getPropertyValue('--oran');
  let sec=3,p=0,hp=0,ustu=-1,yakin=false,O=null;const gor=[1,1,1,1],kal=[0,0,0,0];
  // Katman resimlerini <img> değil bu dosya indirir (<img> yalnızca JavaScript kapalıyken): sıra ve öncelik böyle belirlenir. Sahne yaklaşınca arka planda çözülür, uzaklaşınca çözülmüş hâli bırakılır
  const gen=im.map(r=>r.srcset.split(',').map(x=>x.trim().split(' ')).map(([u,w])=>[u,parseInt(w)])),adres=i=>{const [k,b]=gen[i];return (genis.matches?dik?560:1100:innerWidth)*Math.min(2,devicePixelRatio||1)>k[1]*1.05?b[0]:k[0]};
  const hazir=[0,0,0,0],gerek=()=>gidilen?gidilen===kok:yakin,birak=()=>{for(let i=0;i<4;i++){hazir[i]?.close?.();hazir[i]=0}};let hata=0;
  const coz=()=>{for(const i of [3,2,1,0]){if(!gerek()||hazir[i])continue;hazir[i]=1;al(adres(i),'high').then(y=>createImageBitmap(y)).then(b=>{if(!(yakin||gerek())||hazir[i]!==1)return b.close();hazir[i]=b;hata=0;if(yakin)uyan(adim)}).catch(()=>{if(hazir[i]===1)hazir[i]=0;if(hata++<12)setTimeout(coz,500+hata*250)})}};
  const olc=()=>{const s=sahne.getBoundingClientRect(),W=c.clientWidth,H=c.clientHeight,gn=genis.matches;if(!W)return;
    const cr=(s1-s0)/oran,k=Math.cos(EB),q=-Math.sin(EB),ca=Math.cos(EA),sa=Math.sin(EA);let kutu,duz,ex=0;
    if(gn){ex=etiket.offsetLeft;const x=Math.max(20,W*.016),ust=74;kutu={x,y:ust,w:ex-84-x,h:H-ust-26};const by=bas.offsetTop+bas.offsetHeight+26,sol=bas.offsetLeft;
      if(dik){const h=H-ust-34,w=Math.min(h*oran,ex-60-(sol+bas.offsetWidth+30));duz={x:ex-60-w,y:ust+(h-w/oran)/2,w}}else{const w=Math.min(ex-60-sol,(H-by-34)*oran);duz={x:sol,y:by,w}}
    }else{kutu={x:8,y:4,w:W-16,h:H-8};const w=Math.min(W-40,(H-8)*oran);duz={x:(W-w)/2,y:H-w/oran-4,w}}
    // Üst levhanın kenarı sola doğru alçalır; başlığın ve özetin altından geçecek kadar aşağı itilir
    const sig=()=>Math.min(kutu.w/(k+cr*q),kutu.h/((q+cr*k)*ca+3*ARALIK*sa));if(gn){const oz=bas.querySelector('p'),sagp=bas.offsetLeft+oz.offsetWidth,alt=bas.offsetTop+bas.offsetHeight+14;for(let i=0;i<4;i++){const xB=kutu.x+sig()*k,y=Math.max(72,alt-Math.max(0,xB-sagp)*q*ca/k);kutu.y=y;kutu.h=H-y-22}
      // Alçak ekranda özetin altı dar kalır; sağında daha büyük sığıyorsa yığın oraya geçer
      const A={...kutu},wa=sig();kutu.x=sagp+34;kutu.w=ex-84-kutu.x;kutu.y=76;kutu.h=H-98;if(sig()<wa*1.12)Object.assign(kutu,A)}
    const w=sig();O={W,H,gn,kutu,duz,ex,w,dz:ARALIK*w*sa};
    // Kapalı hâlde adlar görüntünün üst hizasından alta dizilir
    if(gn){const boy=Math.max(...dugme.map(d=>d.children[0].offsetHeight+d.children[1].scrollHeight))+12;O.boy=boy;O.fark=Math.max(0,boy-O.dz);const sira=dugme[0].children[0].offsetHeight+12;O.ty=[];let y=dik?Math.max(duz.y,86):duz.y;for(let i=3;i>=0;i--){O.ty[i]=y-3;y+=sira}kunye.style.top=y+14+'px'}};
  const hedefP=()=>{if(azHareket.matches)return 1;if(genis.matches){const r=yol.getBoundingClientRect();return kis(-r.top/(r.height-innerHeight))}return kis(1-(alan.getBoundingClientRect().top-UST)/(innerHeight*.27))};
  function adim(dt){if(!O)olc();if(!O)return false;let f=0;const git=(o,a,b,v)=>{const d=b-o[a];if(Math.abs(d)<.002){o[a]=b;return}o[a]+=d*(1-Math.exp(-dt*v));f=1};
    hp=hedefP();const P={p};git(P,'p',hp,14);p=P.p;for(let i=0;i<4;i++){git(gor,i,+(i<=sec),12);git(kal,i,ustu<0||p>.5?0:i>=ustu?1:-1,10)}ciz();return f}
  function ciz(){const {w:W,h:H,o}=boyutla(c);if(O.W!==W||O.H!==H)olc();const e=yumusak((p-.07)/.80),ez=yumusak((p-.07)/.62),a=EA*(1-e),b=EB*(1-e),[m0,m1,m2,m3]=izdusum(a,b),{kutu,duz,gn}=O;
    const y0=ara(s0,0,e),y1=ara(s1,1,e),w=ara(O.w,duz.w,e)*(1-(dik?.16:.03)*Math.sin(Math.PI*e)),h=w/oran*(y1-y0),cx=ara(kutu.x+kutu.w/2,duz.x+duz.w/2,e),cy=ara(kutu.y+kutu.h/2,duz.y+duz.w/oran/2,e),dz=O.dz*(1-ez);
    g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,c.width,c.height);g.imageSmoothingQuality='high';const uc=[];
    for(let i=0;i<4;i++){const d=ara(1,gor[i],e);const y=cy-(i-1.5)*dz-kal[i]*13*(1-e)-(1-gor[i])*46*e;uc[i]=[cx+m0*w/2+m2*h/2,y+m1*w/2+m3*h/2];if(d<.01)continue;
      g.setTransform(o*m0,o*m1,o*m2,o*m3,o*cx,o*y);g.globalAlpha=d*ara(.9,1,e);g.fillStyle=ZEMIN;g.fillRect(-w/2,-h/2,w,h);g.globalAlpha=d;const r=hazir[i];if(r&&r!==1){g.save();g.beginPath();g.rect(-w/2,-h/2,w,h);g.clip();g.drawImage(r,-w/2,-h/2-y0*w/oran,w,w/oran);
        // Yatık çizgi katmanları incelip solmasın diye ikinci kez basılır
        if(i<3&&e<.95){g.globalAlpha=d*(1-e)*.9;g.drawImage(r,-w/2,-h/2-y0*w/oran,w,w/oran)}g.restore()}
      const kc=1-yumusak((p-.7)/.2);if(kc>0){g.globalAlpha=d*kc;g.strokeStyle=n;g.lineWidth=i===ustu?4:2.25;g.strokeRect(-w/2,-h/2,w,h)}}
    if(!gn)return;
    // Çizgiler ve adlar
    const cz=1-yumusak((p-.07)/.25),t=yumusak((p-.12)/.6);g.setTransform(o,0,0,o,0,0);g.strokeStyle=n;
    const tas=Math.min(0,H-20-(uc[0][1]+1.9*O.fark-17+O.boy))*(1-ez);
    for(let i=0;i<4;i++){const y=uc[i][1]+kal[i]*13*(1-e)-(i-1.9)*O.fark*(1-ez)+tas;if(cz>0){g.globalAlpha=cz;g.lineWidth=i===ustu?4:2.25;g.beginPath();g.moveTo(uc[i][0]+3,uc[i][1]);g.lineTo(O.ex-46,uc[i][1]);g.lineTo(O.ex-14,y);g.stroke()}
      dugme[i].style.transform=`translateY(${ara(y-17,O.ty[i],t).toFixed(1)}px)`;dugme[i].style.setProperty('--s',(1-yumusak((p-.07)/.22)).toFixed(3))}
    g.globalAlpha=1;kunye.style.opacity=yumusak((p-.62)/.25);kunye.style.visibility=p>.62?'':'hidden';sahne.classList.toggle('duz',p>.55)}
  const secim=i=>{sec=i;dugme.forEach((d,j)=>d.setAttribute('aria-pressed',j===i));acik.textContent=dugme[i].querySelector('span').textContent;uyan(adim)};
  // Seçilen katman tek kare hâlinde görünsün diye sahnenin kapandığı yere kaydırır
  const kapat=()=>{if(hedefP()>.97)return;scrollTo({top:scrollY+(genis.matches?yol.getBoundingClientRect().bottom-innerHeight:alan.getBoundingClientRect().top-UST),behavior:'smooth'})};
  dugme.forEach((d,i)=>{d.addEventListener('click',()=>{secim(i);kapat()});
    d.addEventListener('focus',()=>d.matches(':focus-visible')&&kapat());
    d.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){ustu=i;uyan(adim)}});d.addEventListener('pointerleave',()=>{ustu=-1;uyan(adim)})});
  // Tuvalin belleği yalnızca sahne yakınken tutulur
  new IntersectionObserver(L=>{yakin=L.at(-1).isIntersecting;if(yakin){O=null;coz();uyan(adim)}else{c.width=c.height=0;if(gidilen!==kok)birak()}},{rootMargin:'70% 0px'}).observe(yol);
  new ResizeObserver(()=>{O=null;if(yakin)uyan(adim)}).observe(sahne);document.fonts.ready.then(()=>{O=null;if(yakin)uyan(adim)});
  return {kok,
    /** Resimleri indirir, çözmez */
    indir:oncelik=>Promise.allSettled([3,2,1,0].map(i=>al(adres(i),oncelik))),bak(){if(yakin)uyan(adim)},
    /** Bu projeye gidiliyor: resimleri yolda hazırlanır */
    git(){gidilen=kok;coz()},
    /** Yolculuk bitti: ekrandakiler kaldığı yerden sürer, uzaktakiler belleği geri verir */
    vardi(){gidilen=null;if(yakin)coz();else birak()}};
}
