// Açılış ve kapanış: ad, projelerin sayısı kadar kata ayrılır. Bütün çizim yazı tipinden çıkarılmış iki yolun paralel izdüşümü.
import {UST,ALT} from './ad.js';
import {ara,azHareket,boyutla,izdusum,kis,RAD,uyan,yumusak,ZEMIN} from './dongu.js';
const U=new Path2D(UST),A=new Path2D(ALT),X0=-2,Y0=-700,X1=3952,Y1=875,EN=X1-X0,BOY=Y1-Y0,AD='#f4f5f7';
// Aralıklar em cinsinden: kapalı katlar arası, seçili katın üstü ve altı, beyaz adın altı
const DAR=.18,GENIS=.82,TEPE=.24;

export class Ad{
  /** katlar: üstten alta {n, resim()} ; kutu(w,h,acik): yığının sığacağı yer; hedef(i): çizginin gideceği nokta ya da null */
  constructor(c,katlar,{kutu,duz,hedef,acik=1,sec=0}){Object.assign(this,{c,g:c.getContext('2d'),katlar,kutu,duz,hedef,acik,sec,ea:0,eb:0,ha:0,hb:0,yazi:0});this.don=[Math.PI];
    this.k=katlar.map((_,i)=>({z:0,dolu:+(i===sec),satir:1}));this.oturt();this.adim=this.adim.bind(this)}
  /** Seçime göre her katın yüksekliği; en alttaki 0 */
  hedefler(){const z=[],n=this.katlar.length;let y=0;for(let i=n-1;i>=0;i--){z[i]=y;y+=i===this.sec||i-1===this.sec?GENIS:DAR}z.tepe=z[0]+(this.sec===0?GENIS:TEPE);return z}
  oturt(){const h=this.hedefler();this.k.forEach((k,i)=>{k.z=h[i];k.dolu=+(i===this.sec);k.satir=+(i<=this.sec)});this.tepe=h.tepe}
  secim(i){if(i===this.sec)return;this.sec=i;uyan(this.adim)}
  egil(x,y){this.ha=y*2.2;this.hb=x*3;uyan(this.adim)}
  adim(dt){const h=this.hedefler(),v=1-Math.exp(-dt*9);let f=0;const git=(o,a,b)=>{const d=b-o[a];if(Math.abs(d)<.0012){o[a]=b;return}o[a]+=d*v;f=1};
    this.k.forEach((k,i)=>{git(k,'z',h[i]);git(k,'dolu',+(i===this.sec));git(k,'satir',+(i<=this.sec))});git(this,'tepe',h.tepe);git(this,'ea',this.ha);git(this,'eb',this.hb);this.ciz();return f}
  ciz(){const {w,h,o}=boyutla(this.c),g=this.g;if(!w||!h)return;const e=yumusak(this.acik),a=(55+this.ea)*RAD*e,b=(-31+this.eb)*RAD*e,[m0,m1,m2,m3]=izdusum(a,b),sa=Math.sin(a),K=this.kutu(w,h),D=this.duz(w,h);
    // Ölçek: açık hâl kutusuna, kapalı hâl düz adın kutusuna sığar
    const [n0,n1,n2,n3]=izdusum(55*RAD,-31*RAD),gen=(EN*n0+BOY*-n1/Math.cos(55*RAD))/1000,yuk=(EN*-n1+BOY*n3)/1000+(DAR*(this.katlar.length-2)+GENIS*2+TEPE-DAR)*Math.sin(55*RAD);
    const Fa=Math.min(K.w/gen,K.h/yuk),Fd=Math.min(D.w/EN,D.h/BOY)*1000,F=ara(Fd,Fa,e)/1000;
    const cx=ara(D.x+D.w/2,K.x+K.w/2,e),cy=ara(D.y+D.h/2,K.y+K.h/2,e),orta=this.tepe/2,yer=z=>cy-(z-orta)*F*1000*sa*e,ox=-(X0+X1)/2,oy=-(Y0+Y1)/2;
    const koy=z=>{const y=yer(z);g.setTransform(o*F*m0,o*F*m1,o*F*m2,o*F*m3,o*(cx+F*(m0*ox+m2*oy)),o*(y+F*(m1*ox+m3*oy)));return y};
    g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.clearRect(0,0,this.c.width,this.c.height);g.lineJoin='miter';g.miterLimit=3;
    this.yerler=[];const kalin=kis(2.6*F*1000/200,1.6,3)/F;
    for(let i=this.katlar.length-1;i>=0;i--){const k=this.k[i],kat=this.katlar[i],im=kat.resim?.(),d=im?k.dolu:0;if(e<.004)break;
      koy(k.z);this.yerler[i]=k.z;
      // Seçili katın çevresi boşalır: altındaki çizgiler harflerin arasından görünmez
      if(d>.01){g.globalAlpha=d*yumusak(e*2-1);g.strokeStyle=ZEMIN;g.lineJoin='round';g.lineWidth=290;g.stroke(U);g.stroke(A);g.lineJoin='miter'}
      g.lineWidth=kalin*2;g.strokeStyle=kat.n;g.fillStyle=ZEMIN;
      const harf=(p,s)=>{if(s<.01)return;g.globalAlpha=s;if(d<.99){g.stroke(p);g.fill(p)}if(d>.01){g.save();g.clip(p);g.globalAlpha=s*d;g.drawImage(im,X0,Y0,EN,BOY);g.restore()}};
      harf(U,k.satir);harf(A,1)}
    koy(this.tepe);g.globalAlpha=1;g.fillStyle=AD;g.fill(U);g.strokeStyle=ZEMIN;g.lineWidth=52;g.stroke(A);g.fill(A);
    // Adlara giden çizgiler: K harfinin sağ alt ucundan, önce yatay, sonra satırın hizasına
    g.setTransform(o,0,0,o,0,0);const cz=yumusak((this.acik-.62)/.38);if(this.hedef&&cz>0)this.katlar.forEach((kat,i)=>{const t=this.hedef(i);if(!t)return;const x=cx+F*(m0*(X1-14+ox)+m2*(Y1+oy-14)),y=yer(this.k[i].z)+F*(m1*(X1-14+ox)+m3*(Y1+oy-14)),s=this.k[i].dolu,N=[[x+7,y],[Math.max(x+22,t.x-92),y],[t.x-44,t.y],[t.x-12,t.y]];
      g.strokeStyle=kat.n;g.lineWidth=ara(2,4,s);g.lineJoin='round';g.beginPath();g.moveTo(...N[0]);let kal=cz*N.slice(1).reduce((u,p,j)=>u+Math.hypot(p[0]-N[j][0],p[1]-N[j][1]),0);for(let j=1;j<4&&kal>0;j++){const l=Math.hypot(N[j][0]-N[j-1][0],N[j][1]-N[j-1][1]),q=Math.min(1,kal/(l||1));g.lineTo(ara(N[j-1][0],N[j][0],q),ara(N[j-1][1],N[j][1],q));kal-=l}g.stroke()});
    this.durum={F,m:[m0,m1,m2,m3],cx,yer,ox,oy}}
  /** İmlecin üstünde durduğu kat. Önce harfin kendisine, bulamazsa harf aralarını da kapsayan geniş kenarına bakar */
  bul(x,y){const d=this.durum;if(!d||this.acik<1)return -1;const [a,b,c,e]=d.m,det=a*e-b*c,g=this.g,iste=z=>{const X=(x-d.cx)/d.F,Y=(y-d.yer(z))/d.F;return [(e*X-c*Y)/det-d.ox,(-b*X+a*Y)/det-d.oy]};
    g.save();g.setTransform(1,0,0,1,0,0);g.lineWidth=150;let r=-1;for(const f of ['isPointInPath','isPointInStroke'])for(let i=0;i<this.k.length&&r<0;i++){const [u,v]=iste(this.k[i].z);if(this.k[i].satir>.5&&g[f](U,u,v)||g[f](A,u,v))r=i}g.restore();return r}
}

export function acilis(kok){
  const c=kok.querySelector('canvas'),liste=kok.querySelector('.katlar'),bag=[...liste.querySelectorAll('a')],ad=bag.map(a=>a.querySelector('b')),dar=()=>innerWidth<900,resimler=[];
  const yukle=i=>{if(resimler[i])return;resimler[i]={};fetch(bag[i].dataset.g).then(y=>y.blob()).then(y=>createImageBitmap(y)).then(b=>{resimler[i].b=b;uyan(A1.adim)}).catch(()=>{})};
  const N=bag.map((a,i)=>({n:getComputedStyle(a).getPropertyValue('--n').trim(),resim:()=>resimler[i]?.b}));let H=[];
  const A1=new Ad(c,N,{sec:1,acik:azHareket.matches?1:0,hedef:i=>H[i],
    kutu:(w,h)=>dar()?{x:14,y:H.ust,w:w-28,h:H.alt-H.ust}:{x:Math.max(24,w*.028),y:78,w:H.x-90-Math.max(24,w*.028),h:h-78-30},
    duz:(w,h)=>dar()?{x:20,y:H.ust,w:w-40,h:H.alt-H.ust}:{x:44,y:70,w:w-88,h:h-110}});
  const olc=()=>{const k=c.getBoundingClientRect(),L=liste.getBoundingClientRect(),m=kok.querySelector('.kim').getBoundingClientRect();H=dar()?[]:ad.map(b=>{const r=b.getBoundingClientRect();return {x:L.left-k.left,y:r.top-k.top+r.height*.54}});H.x=L.left-k.left;H.ust=m.bottom-k.top+14;H.alt=L.top-k.top-12;A1.ciz()};
  yukle(1);olc();new ResizeObserver(olc).observe(kok);document.fonts.ready.then(olc);
  const sec=i=>{if(i<0)return;yukle(i);A1.secim(i);bag.forEach((a,j)=>a.classList.toggle('sec',j===i))};sec(1);
  bag.forEach((a,i)=>{a.addEventListener('pointerenter',e=>e.pointerType==='mouse'&&sec(i));a.addEventListener('focus',()=>sec(i))});
  let sonX=-99,sonY=0,kilit=0;
  c.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;const r=c.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,i=A1.bul(x,y);c.style.cursor=i>=0?'pointer':'';if(i<0||i===A1.sec||performance.now()<kilit||Math.hypot(x-sonX,y-sonY)<10)return;sonX=x;sonY=y;kilit=performance.now()+420;sec(i)});
  // Kat açılırken imlecin altından kayar; imleç yerinden oynamadıysa tıklama açılan kata sayılır
  c.addEventListener('click',e=>{const r=c.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,i=Math.hypot(x-sonX,y-sonY)<10?A1.sec:A1.bul(x,y);if(i<0)return;if(i===A1.sec)bag[i].click();else sec(i)});
  if(!azHareket.matches&&matchMedia('(hover:hover)').matches)kok.addEventListener('pointermove',e=>A1.egil(e.clientX/innerWidth*2-1,e.clientY/innerHeight*2-1),{passive:true});
  // Bir kez: düz ad katlarına ayrılır
  const ac=()=>kok.classList.add('acik');if(azHareket.matches){ac();A1.ciz()}else{let t=-.28;const f=dt=>{t+=dt;A1.acik=kis(t/1.35);A1.ciz();if(t>.85)ac();return t<1.35};f(0);uyan(f)}
  (window.requestIdleCallback||setTimeout)(()=>bag.forEach((_,i)=>yukle(i)),{timeout:4000});
  // Dokunmatik ekranda üstüne gelmek yok: katlar sırayla kendini gösterir, dokununca durur
  if(!matchMedia('(hover:hover)').matches&&!azHareket.matches){let dur=0;c.addEventListener('pointerdown',()=>dur=1);setInterval(()=>{if(!dur&&!document.hidden&&scrollY<innerHeight*.6)sec((A1.sec+1)%bag.length)},2600)}
  return A1;
}
export function kapanis(kok,renkler){
  const c=kok.querySelector('canvas'),A2=new Ad(c,renkler.map(n=>({n})),{sec:-1,acik:azHareket.matches?0:1,kutu:(w,h)=>({x:w*.06,y:0,w:w*.88,h}),duz:(w,h)=>{const s=w<900?20:44;return {x:s,y:h-(w-2*s)*BOY/EN,w:w-2*s,h:(w-2*s)*BOY/EN}}});let gorunur=false;
  const bak=()=>{if(!gorunur)return;const r=c.getBoundingClientRect(),son=document.documentElement.scrollHeight-innerHeight-scrollY;if(!azHareket.matches)A2.acik=kis(son/(r.height*.95)-.03);A2.ciz()};
  new IntersectionObserver(([e])=>{gorunur=e.isIntersecting;bak()}).observe(c);new ResizeObserver(bak).observe(c);addEventListener('scroll',()=>gorunur&&uyan(()=>{bak()}),{passive:true});
}
