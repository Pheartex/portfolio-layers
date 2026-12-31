// Geliştirme sunucusu: node araclar/gelistir.mjs   (http://localhost:5200)
import {createServer} from 'vite';
const s=await createServer({root:new URL('..',import.meta.url).pathname.slice(1).replaceAll('%20',' ')});await s.listen();s.printUrls();
