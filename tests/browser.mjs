import {chromium} from 'playwright-core';
import serverless from '@sparticuz/chromium';
import http from 'node:http';
import {PDFDocument,StandardFonts} from 'pdf-lib';
import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';import assert from 'node:assert/strict';
const tmp=await fs.mkdtemp(path.join(os.tmpdir(),'lazpee-test-'));
const ext=path.resolve('dist/LazPeeWatermark');
const real=!!process.env.CHROMIUM;
let server,browser,ctx,base;
if(real){ctx=await chromium.launchPersistentContext(path.join(tmp,'profile'),{headless:true,executablePath:process.env.CHROMIUM,ignoreDefaultArgs:['--disable-extensions'],args:['--no-sandbox','--disable-dev-shm-usage','--disable-extensions-except='+ext,'--load-extension='+ext],acceptDownloads:true});}
else{server=http.createServer(async(req,res)=>{try{const f=path.join(ext,new URL(req.url,'http://localhost').pathname);const data=await fs.readFile(f);const e=path.extname(f);res.setHeader('Content-Type',e==='.mjs'||e==='.js'?'text/javascript':e==='.html'?'text/html':e==='.css'?'text/css':'application/octet-stream');res.end(data);}catch{res.writeHead(404);res.end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));base='http://127.0.0.1:'+server.address().port;browser=await chromium.launch({executablePath:await serverless.executablePath(),args:serverless.args,headless:true});ctx=await browser.newContext({acceptDownloads:true});}

try{
 if(real){let worker=ctx.serviceWorkers()[0]||await ctx.waitForEvent('serviceworker',{timeout:30000});base='chrome-extension://'+new URL(worker.url()).hostname;}
 const p=await ctx.newPage();p.on('pageerror',err=>console.error('PAGE ERROR',err.message));p.on('dialog',d=>d.accept());
 await p.goto(base+'/editor.html');
 const input=process.env.SAMPLE_TIKTOK || path.join(tmp,'fixture.pdf');
 if(!process.env.SAMPLE_TIKTOK){const d=await PDFDocument.create(),f=await d.embedFont(StandardFonts.Helvetica);const page=d.addPage([298,420]);page.drawText('TikTok',{x:10,y:390,font:f});page.drawText('Order ID: TEST',{x:160,y:15,size:6,font:f});page.drawText('Package ID: TEST',{x:160,y:8,size:6,font:f});await fs.writeFile(input,await d.save());}
 await p.locator('#file').setInputFiles(input);await p.locator('#status').filter({hasText:'Đã đọc'}).waitFor({timeout:90000});let summary=await p.locator('#summary').innerText();assert.match(summary,/TikTok: [17]/);
 await p.locator('#custom').fill('SHOP DEMO - Kiểm hàng');await p.locator('#save').click();assert.match(await p.locator('#status').innerText(),/Đã lưu/);
 await p.locator('#preview').uncheck();assert.equal(await p.locator('#overlay').evaluate(c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(x=>x)),false);
 await p.locator('#preview').check();assert.equal(await p.locator('#overlay').evaluate(c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(x=>x)),true);
 const dlP=p.waitForEvent('download',{timeout:90000});await p.locator('#export').click();const dl=await dlP;const out=process.env.DEMO_OUTPUT||path.join(tmp,'output.pdf');await dl.saveAs(out);const orig=await PDFDocument.load(await fs.readFile(input)),edited=await PDFDocument.load(await fs.readFile(out));assert.equal(edited.getPageCount(),orig.getPageCount());assert.deepEqual(edited.getPages().map(x=>x.getSize()),orig.getPages().map(x=>x.getSize()));
 if(process.env.SAMPLE_SHOPEE){await p.locator('#file').setInputFiles(process.env.SAMPLE_SHOPEE);await p.locator('#status').filter({hasText:'Đã đọc 79'}).waitFor({timeout:90000});assert.match(await p.locator('#summary').innerText(),/dịch vụ: 64/);assert.match(await p.locator('#summary').innerText(),/khác: 15/);assert.match(await p.locator('#kind').innerText(),/Shopee/);}
 console.log('PASS '+(real?'MV3 extension':'Chromium editor served locally')+', file recognition, settings, preview toggle and export page sizes/order');
}finally{await ctx.close();if(browser)await browser.close();if(server)server.close();await fs.rm(tmp,{recursive:true,force:true});}
