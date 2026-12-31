import fs from 'node:fs';
import path from 'node:path';
import {defineConfig} from 'vite';
import {sayfa} from './icerik.js';
// İki sayfanın gövdesi icerik.js'ten gelir: index.html Türkçe, en/index.html İngilizce.
const metin={name:'metin',handleHotUpdate({file,server}){if(file.endsWith('icerik.js'))server.restart()},
  transformIndexHtml:{order:'pre',handler(html,{filename}){if(!/%baslik%/.test(html))return html;const s=sayfa(/[\\/]en[\\/]index\.html$/.test(filename)?'en':'tr');return html.replaceAll('%baslik%',()=>s.baslik).replaceAll('%tanim%',()=>s.tanim).replace('<!--govde-->',()=>s.govde)}}};
// Geliştirme sunucusu public/ altındaki klasör adreslerini kendisi açmaz; isler/hadal/ → isler/hadal/index.html
const isler={name:'isler',configureServer(s){s.middlewares.use(yalitim);s.middlewares.use((q,r,n)=>{const [y,a]=q.url.split('?');if(/^\/isler\/.*\/$/.test(y))q.url=y+'index.html'+(a?'?'+a:'');n()})},configurePreviewServer(s){s.middlewares.use(yalitim)}};
// Işın İzleyici'nin iş parçacıkları belleği yalnızca bu başlıklarla paylaşır; onlarsız da çalışır, daha çok bellek ister
const yalitim=(q,r,n)=>{if(q.url.startsWith('/isler/isin/')){r.setHeader('Cross-Origin-Opener-Policy','same-origin');r.setHeader('Cross-Origin-Embedder-Policy','require-corp')}n()};
// Katman üretimi (araclar/katman/uret.html) çizdiği resmi buradan diske yazar; yalnızca geliştirme sunucusunda, yalnızca araclar/katman/ham içine
const kaydet={name:'kaydet',apply:'serve',configureServer(s){s.middlewares.use('/__kaydet',(q,r)=>{const ad=(new URL(q.url,'http://x').searchParams.get('ad')||'').replace(/[^\w.-]/g,''),d=path.join(import.meta.dirname,'araclar/katman/ham'),b=[];q.on('data',c=>b.push(c)).on('end',()=>{fs.mkdirSync(d,{recursive:true});fs.writeFileSync(path.join(d,ad),Buffer.concat(b));r.end('tamam')})})}};
// base './': site hangi adreste yayınlanırsa yayınlansın dosyalar bulunur.
export default defineConfig({base:'./',plugins:[metin,isler,kaydet],server:{port:5200,strictPort:true,fs:{allow:['..']}},preview:{port:5201},resolve:{dedupe:['three']},build:{target:'es2022',outDir:'yayin',emptyOutDir:true,rolldownOptions:{input:['index.html','en/index.html']}}});
