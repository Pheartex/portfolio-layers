// HADAL'ın, Işın İzleyici'nin ve önceki portfolyonun derlenmiş hâlini public/isler/ içine kopyalar; "Siteyi aç" düğmeleri buraya gider.
// Kullanım: node araclar/siteler.mjs   (o projelerden biri yeniden derlenince çalıştır). Kaynak klasörlere dokunmaz.
import fs from 'node:fs';import path from 'node:path';
const kok=path.resolve(import.meta.dirname,'..'),masa=path.resolve(kok,'../..');
const boy=d=>fs.readdirSync(d,{recursive:true,withFileTypes:true}).filter(x=>x.isFile()).reduce((a,x)=>a+fs.statSync(path.join(x.parentPath,x.name)).size,0);
for(const [ad,kaynak,atla] of [['hadal',path.join(masa,'sıte/hadal-v2/dist')],['isin',path.join(masa,'isin-izleyici/v2/yayin')],['sahne',path.join(masa,'portfolyo/yayin'),'isler']]){
  const hedef=path.join(kok,'public/isler',ad);if(!fs.existsSync(path.join(kaynak,'index.html'))){console.log(`${ad}: atlandı, derlenmiş site yok (${kaynak})`);continue}
  fs.rmSync(hedef,{recursive:true,force:true});fs.cpSync(kaynak,hedef,{recursive:true,filter:s=>!atla||path.relative(kaynak,s).split(path.sep)[0]!==atla});
  // Önceki portfolyonun HADAL ve Işın İzleyici düğmeleri yandaki kopyalara çevrilir
  if(ad==='sahne')for(const s of ['index.html','en/index.html']){const d=path.join(hedef,s);fs.writeFileSync(d,fs.readFileSync(d,'utf8').replaceAll('isler/hadal/','../hadal/').replaceAll('isler/isin/',s==='index.html'?'../isin/':'../isin/en/').replace('Sahnelerin içine gir','Siteyi aç').replace('Step inside the scenes','Open the site'))}
  console.log(`${ad}: ${(boy(hedef)/1e6).toFixed(1)} MB`);
}
