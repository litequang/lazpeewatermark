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
 if(real){
 const worker=ctx.serviceWorkers()[0];
 await p.waitForFunction(async()=>!!(await chrome.declarativeNetRequest.getDynamicRules()).find(r=>r.id===101),{timeout:30000});
 const fake='https://s3-ap-southeast-1.amazonaws.com/sapo-sale-channels/shopee/123/shipping_label/fixture.pdf?fixture=1';
 const doc=await fs.readFile(input);
 await ctx.route(fake,async route=>{if(route.request().resourceType()==='document'){await route.fulfill({contentType:'text/html',body:'ORIGINAL BYPASS'});}else await route.fulfill({contentType:'application/pdf',body:doc});});
 await ctx.route('https://demo.mysapogo.com/print',r=>r.fulfill({contentType:'text/html',body:'<a id="print" target="_blank" href="'+fake+'">In</a>'}));
 const sapo=await ctx.newPage();await sapo.goto('https://demo.mysapogo.com/print');const popupP=ctx.waitForEvent('page');await sapo.locator('#print').click();const pop=await popupP;
 await pop.waitForURL(base+'/editor.html',{timeout:30000});
 await pop.locator('#status').filter({hasText:'Đã đọc'}).waitFor({timeout:30000});
 assert.equal(await pop.locator('#url').inputValue(),fake);assert.equal(await pop.evaluate(()=>location.hash),'');
 const originalP=ctx.waitForEvent('page');await pop.locator('#fallback').click();const originalTab=await originalP;await originalTab.waitForURL(fake,{timeout:30000});await originalTab.getByText('ORIGINAL BYPASS').waitFor({timeout:30000});await originalTab.close();await pop.close();await sapo.close();
 await p.locator('#auto').uncheck();await p.locator('#status').filter({hasText:'Đã tắt'}).waitFor();assert.equal((await worker.evaluate(()=>chrome.declarativeNetRequest.getDynamicRules())).length,0);
 await p.locator('#auto').check();await p.locator('#status').filter({hasText:'Đã bật'}).waitFor();assert.equal((await worker.evaluate(()=>chrome.declarativeNetRequest.getDynamicRules())).length,1);
 console.log('PASS actual extension redirects Sapo print tab, reads PDF, bypasses original, toggles interception');
}
await p.locator('#file').setInputFiles(input);await p.locator('#status').filter({hasText:'Đã đọc'}).waitFor({timeout:90000});let summary=await p.locator('#summary').innerText();assert.equal(await p.locator('#x').inputValue(),'3.5');assert.equal(await p.locator('#y').inputValue(),'92.6');assert.equal(await p.locator('#w').inputValue(),'93.0');assert.equal(await p.locator('#h').inputValue(),'6.0');assert.match(summary,/TikTok: [17]/);
 await p.locator('#custom').fill('SHOP DEMO - Kiểm hàng');await p.locator('#save').click();assert.match(await p.locator('#status').innerText(),/Đã lưu/);
 await p.locator('#preview').uncheck();assert.equal(await p.locator('#overlay').evaluate(c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(x=>x)),false);
 await p.locator('#preview').check();assert.equal(await p.locator('#overlay').evaluate(c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(x=>x)),true);
 const dlP=p.waitForEvent('download',{timeout:90000});await p.locator('#export').click();const dl=await dlP;const out=process.env.DEMO_OUTPUT||path.join(tmp,'output.pdf');await dl.saveAs(out);const orig=await PDFDocument.load(await fs.readFile(input)),edited=await PDFDocument.load(await fs.readFile(out));assert.equal(edited.getPageCount(),orig.getPageCount());assert.deepEqual(edited.getPages().map(x=>x.getSize()),orig.getPages().map(x=>x.getSize()));
 if(process.env.SAMPLE_SHOPEE){await p.locator('#file').setInputFiles(process.env.SAMPLE_SHOPEE);await p.locator('#status').filter({hasText:'Đã đọc 79'}).waitFor({timeout:90000});assert.match(await p.locator('#summary').innerText(),/dịch vụ: 64/);assert.match(await p.locator('#summary').innerText(),/khác: 15/);assert.match(await p.locator('#kind').innerText(),/Shopee/);}
 const fakeQR=await p.evaluate(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,128,128);x.fillStyle='#000';x.fillRect(16,16,32,32);x.fillRect(80,80,32,32);return c.toDataURL('image/png').split(',')[1];});
 await p.locator('#qr-file').setInputFiles({name:'synthetic.png',mimeType:'image/png',buffer:Buffer.from(fakeQR,'base64')});
 await p.locator('#qr-export').waitFor({state:'visible'});await p.waitForFunction(()=>!document.querySelector('#qr-export').disabled);
 const cardDL=p.waitForEvent('download');await p.locator('#qr-export').click();const cd=await cardDL;const cf=path.join(tmp,'card.pdf');await cd.saveAs(cf);const card=await PDFDocument.load(await fs.readFile(cf));assert.equal(card.getPageCount(),1);assert.ok(Math.abs(card.getPage(0).getWidth()*25.4/72-60)<.01);
 console.log('PASS separate contact card, no shipping page modification');
 console.log('PASS '+(real?'MV3 extension':'Chromium editor served locally')+', file recognition, settings, preview toggle and export page sizes/order');
}finally{await ctx.close();if(browser)await browser.close();if(server)server.close();await fs.rm(tmp,{recursive:true,force:true});}
