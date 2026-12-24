import {chromium} from 'playwright-core';
import serverless from '@sparticuz/chromium';
import http from 'node:http';
import {PDFDocument,StandardFonts,PDFName,PDFDict} from 'pdf-lib';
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
 if(!process.env.SAMPLE_TIKTOK){const d=await PDFDocument.create(),f=await d.embedFont(StandardFonts.Helvetica);const page=d.addPage([298,420]);page.drawText('TikTok',{x:10,y:390,font:f});page.drawText('Order ID: TEST',{x:160,y:15,size:6,font:f});page.drawText('Package ID: TEST',{x:160,y:8,size:6,font:f});for(const [str,y] of [['Nhan uu dai den 40Tr',247.37],['VND khi mo shop moi',256.22],['tren TikTok.',265.07],['Quet QR ngay!',273.92]])page.drawText(str,{x:64.67,y:420-y,size:7.68,font:f});await fs.writeFile(input,await d.save());}
 const mixedInput=process.env.MIXED_SHOPEE||path.join(tmp,'mixed-shopee.pdf');
 if(!process.env.MIXED_SHOPEE){
   const d=await PDFDocument.create(),f=await d.embedFont(StandardFonts.Helvetica);
   for(let i=0;i<3;i++){const pg=d.addPage([297.12,419.04]);pg.drawText('Ma van don: TEST',{x:10,y:395,size:10,font:f});pg.drawText('Ma don hang: TEST',{x:10,y:280,size:10,font:f});pg.drawText(i===0?'Duoc dong kiem - Chuyen hoan':'Goi 1900 - Giao hang toan quoc',{x:10,y:12,size:8,font:f});}
   await fs.writeFile(mixedInput,await d.save());
 }
 function imageCount(pg){return pg.node.Resources()?.lookupMaybe(PDFName.of('XObject'),PDFDict)?.keys().length||0;}
 if(real){
 const worker=ctx.serviceWorkers()[0];
 await p.waitForFunction(async()=>(await chrome.sidePanel.getPanelBehavior()).openPanelOnActionClick===true,{timeout:30000});
 assert.equal((await worker.evaluate(()=>chrome.declarativeNetRequest.getDynamicRules())).length,0);
 const fake='https://s3-ap-southeast-1.amazonaws.com/sapo-sale-channels/shopee/123/shipping_label/fixture.pdf?fixture=1';
 const doc=await fs.readFile(input);
 await ctx.route(fake,async route=>{if(route.request().resourceType()==='document'){await route.fulfill({contentType:'text/html',body:'ORIGINAL PDF TAB'});}else await route.fulfill({contentType:'application/pdf',body:doc});});
 const panel=await ctx.newPage();panel.on('dialog',d=>d.accept());await panel.goto(base+'/panel.html');await panel.locator('#apply-current').waitFor();assert.equal(await panel.locator('#view-settings').isVisible(),false);await panel.locator('#tab-settings').click();assert.equal(await panel.locator('#auto').isVisible(),true);await panel.locator('#tab-main').click();assert.equal(await panel.locator('#view-settings').isVisible(),false);
 const originalTab=await ctx.newPage();await originalTab.bringToFront();await originalTab.goto(fake);await originalTab.getByText('ORIGINAL PDF TAB').waitFor();
 await panel.locator('#status').filter({hasText:'Đã đọc'}).waitFor({timeout:30000});
 assert.equal(await panel.locator('#url').inputValue(),fake);assert.equal(originalTab.url(),fake);assert.equal(await panel.locator('#apply-current').isEnabled(),true);
 await panel.evaluate(()=>document.querySelector('#apply-current').click());
 await panel.locator('#status').filter({hasText:'Đang xem PHIẾU NỘI BỘ'}).waitFor({timeout:30000});
 await originalTab.waitForURL(/chrome-extension:\/\/[^/]+\/viewer\.html#/,{timeout:30000});
 await originalTab.locator('#view-status').filter({hasText:'Dùng nút máy in'}).waitFor({timeout:30000});
 const frameSrc=await originalTab.locator('#viewer').getAttribute('src');assert.match(frameSrc,/^blob:chrome-extension:/);
 const generated=await originalTab.evaluate(async u=>Array.from(new Uint8Array(await (await fetch(u.split('#')[0])).arrayBuffer())),frameSrc);
 const changed=await PDFDocument.load(Uint8Array.from(generated));assert.equal(changed.getTitle(),'LazPee - PHIẾU NỘI BỘ');assert.equal(changed.getPageCount(),(await PDFDocument.load(doc)).getPageCount());
 await panel.waitForFunction(()=>!document.querySelector('#restore-current').disabled,undefined,{timeout:15000});assert.equal(await panel.locator('#restore-current').isEnabled(),true);
 await panel.evaluate(()=>document.querySelector('#restore-current').click());
 await originalTab.waitForURL(fake,{timeout:30000});await originalTab.getByText('ORIGINAL PDF TAB').waitFor();
 await panel.waitForFunction(()=>document.querySelector('#restore-current').disabled,undefined,{timeout:15000});assert.equal(await panel.locator('#restore-current').isEnabled(),false);
 console.log('PASS native-tab local PDF replacement and restore original');
 // QR toggle in the main panel uses the separate saved TikTok destination,
 // known promo layout only, and returns to original via restore.
 await panel.evaluate(()=>document.querySelector('#tab-qr').click());
 await panel.locator('#promo-url').fill('https://www.tiktok.com/@sample_shop');
 await panel.evaluate(()=>document.querySelector('#promo-save').click());
 await panel.locator('#status').filter({hasText:'Đã lưu link TikTok'}).waitFor();
 await panel.evaluate(()=>document.querySelector('#tab-main').click());
 // The simulated panel is a background tab; keep the current PDF target active.
 await originalTab.bringToFront();
 await panel.evaluate(()=>document.querySelector('#promo-toggle').click());
 await originalTab.waitForURL(/chrome-extension:\/\/[^/]+\/viewer\.html#/,{timeout:30000});
 await originalTab.locator('#view-status').filter({hasText:'Dùng nút máy in'}).waitFor({timeout:30000});
 assert.equal(await panel.locator('#promo-toggle').getAttribute('aria-pressed'),'true');
 await originalTab.locator('#restore').click();await originalTab.waitForURL(fake,{timeout:30000});
 await panel.waitForFunction(()=>!document.querySelector('#apply-current').disabled,undefined,{timeout:15000});
 await panel.evaluate(()=>document.querySelector('#promo-toggle').click());
 await panel.waitForFunction(()=>document.querySelector('#promo-toggle').getAttribute('aria-pressed')==='false',undefined,{timeout:15000});
 assert.equal(await panel.locator('#promo-toggle').getAttribute('aria-pressed'),'false');
 assert.equal(originalTab.url(),fake);
 console.log('PASS main TikTok QR toggle and original restore');
 // New lot automatically previews only after explicit opt-in. Restoring it
 // suppresses re-application for that exact link in this tab.
 await panel.evaluate(()=>document.querySelector('#auto-pill').click());
 await panel.waitForFunction(()=>document.querySelector('#auto-pill').getAttribute('aria-pressed')==='true',undefined,{timeout:15000});
 assert.equal(await panel.locator('#auto-pill').getAttribute('aria-pressed'),'true');
 assert.equal(await panel.locator('#auto-apply').isChecked(),true);
 await panel.evaluate(()=>document.querySelector('#auto-pill').click());
 await panel.locator('#status').filter({hasText:'Đã tắt tự áp dụng'}).waitFor({timeout:15000});
 assert.equal(await panel.locator('#auto-pill').getAttribute('aria-pressed'),'false');assert.equal(await panel.locator('#auto-apply').isChecked(),false);
 await panel.evaluate(()=>document.querySelector('#auto-pill').click());
 await panel.waitForFunction(()=>document.querySelector('#auto-pill').getAttribute('aria-pressed')==='true',undefined,{timeout:15000});
 console.log('PASS one-click main auto toggle synchronizes settings');
 const fake2=fake.replace('fixture=1','fixture=2');
 await ctx.route(fake2,async route=>{if(route.request().resourceType()==='document'){await route.fulfill({contentType:'text/html',body:'ORIGINAL PDF TAB 2'});}else await route.fulfill({contentType:'application/pdf',body:doc});});
 await originalTab.goto(fake2).catch(()=>{});
 await originalTab.waitForURL(/chrome-extension:\/\/[^/]+\/viewer\.html#/,{timeout:30000});
 await originalTab.locator('#view-status').filter({hasText:'Dùng nút máy in'}).waitFor({timeout:30000});
 await originalTab.locator('#restore').click();
 await originalTab.waitForURL(fake2,{timeout:30000});await originalTab.getByText('ORIGINAL PDF TAB 2').waitFor();
 await new Promise(r=>setTimeout(r,800));assert.equal(originalTab.url(),fake2);
 console.log('PASS explicit auto apply on new lot and no reapply after restore');
 // Enable after the PDF is already loaded; no manual Apply click needed.
 await panel.evaluate(()=>document.querySelector('#auto-pill').click());
 await panel.waitForFunction(()=>document.querySelector('#auto-pill').getAttribute('aria-pressed')==='false',undefined,{timeout:15000});
 const fake3=fake.replace('fixture=1','fixture=3');
 await ctx.route(fake3,async route=>{if(route.request().resourceType()==='document'){await route.fulfill({contentType:'text/html',body:'ORIGINAL PDF TAB 3'});}else await route.fulfill({contentType:'application/pdf',body:doc});});
 await originalTab.goto(fake3);await originalTab.getByText('ORIGINAL PDF TAB 3').waitFor();
 await panel.locator('#status').filter({hasText:'Đã đọc'}).waitFor({timeout:30000});
 await panel.evaluate(()=>document.querySelector('#auto-pill').click());
 await originalTab.waitForURL(/chrome-extension:\/\/[^/]+\/viewer\.html#/,{timeout:30000});
 await originalTab.locator('#view-status').filter({hasText:'Dùng nút máy in'}).waitFor({timeout:30000});
 await originalTab.locator('#restore').click();await originalTab.waitForURL(fake3,{timeout:30000});
 await new Promise(r=>setTimeout(r,800));assert.equal(originalTab.url(),fake3);
 console.log('PASS enable auto after current source has loaded');

 // All three recognized Shopee pages are enabled by default.
 const mixedUrl=fake.replace('fixture=1','fixture=mixed');
 const mixedBytes=await fs.readFile(mixedInput);
 await ctx.route(mixedUrl,async route=>{if(route.request().resourceType()==='document')await route.fulfill({contentType:'text/html',body:'ORIGINAL MIXED PDF'});else await route.fulfill({contentType:'application/pdf',body:mixedBytes});});
 await originalTab.goto(mixedUrl).catch(()=>{});
 await originalTab.waitForURL(/chrome-extension:\/\/[^/]+\/viewer\.html#/,{timeout:30000});
 await originalTab.locator('#view-status').filter({hasText:'Đã chỉnh 3/3 trang, giữ nguyên 0 trang'}).waitFor({timeout:30000});
 const mixSrc=await originalTab.locator('#viewer').getAttribute('src');
 const mixOut=await originalTab.evaluate(async u=>Array.from(new Uint8Array(await (await fetch(u.split('#')[0])).arrayBuffer())),mixSrc);
 const origMix=await PDFDocument.load(mixedBytes),editMix=await PDFDocument.load(Uint8Array.from(mixOut));
 assert.equal(editMix.getPageCount(),3);assert.deepEqual(editMix.getPages().map(x=>x.getSize()),origMix.getPages().map(x=>x.getSize()));
 for(const idx of [0,1,2])assert.equal(imageCount(editMix.getPage(idx)),imageCount(origMix.getPage(idx))+1);
 await originalTab.locator('#restore').click();await originalTab.waitForURL(mixedUrl,{timeout:30000});
 console.log('PASS automatic mixed Shopee batch: 3/3 edited, restore works');
 // Explicitly disabling one preset still skips its pages without blocking the rest.
 await panel.evaluate(()=>document.querySelector('#tab-settings').click());
 await panel.locator('#preset').selectOption('shopee-other');
 await panel.locator('#enabled').uncheck();
 await panel.evaluate(()=>document.querySelector('#save').click());
 await panel.locator('#status').filter({hasText:'Đã giữ PDF gốc'}).waitFor({timeout:30000});
 const partialUrl=fake.replace('fixture=1','fixture=partial');
 await ctx.route(partialUrl,async route=>{if(route.request().resourceType()==='document')await route.fulfill({contentType:'text/html',body:'ORIGINAL PARTIAL PDF'});else await route.fulfill({contentType:'application/pdf',body:mixedBytes});});
 await originalTab.bringToFront();await originalTab.goto(partialUrl).catch(()=>{});
 await originalTab.waitForURL(/chrome-extension:\/\/[^/]+\/viewer\.html#/,{timeout:30000});
 await originalTab.locator('#view-status').filter({hasText:'Đã chỉnh 2/3 trang, giữ nguyên 1 trang'}).waitFor({timeout:30000});
 const partialSrc=await originalTab.locator('#viewer').getAttribute('src');
 const partialOut=await originalTab.evaluate(async u=>Array.from(new Uint8Array(await (await fetch(u.split('#')[0])).arrayBuffer())),partialSrc);
 const partialDoc=await PDFDocument.load(Uint8Array.from(partialOut));
 assert.equal(imageCount(partialDoc.getPage(0)),imageCount(origMix.getPage(0)));
 for(const idx of [1,2])assert.equal(imageCount(partialDoc.getPage(idx)),imageCount(origMix.getPage(idx))+1);
 await originalTab.locator('#restore').click();await originalTab.waitForURL(partialUrl,{timeout:30000});
 await panel.evaluate(()=>document.querySelector('#tab-main').click());
 console.log('PASS explicitly disabled other layout remains unchanged, 2/3 automatically edited');
 const other=await ctx.newPage();await other.bringToFront();await other.goto('about:blank');await panel.locator('#status').filter({hasText:'Chọn lại tab PDF'}).waitFor({timeout:30000});assert.equal(await panel.locator('#apply-current').isEnabled(),false);
 await panel.close();await originalTab.close();await other.close();await p.bringToFront();
 console.log('PASS actual MV3 side panel configuration, active PDF detection, no interception and stale batch lock');
}
await p.locator('#file').setInputFiles(input);await p.locator('#status').filter({hasText:'Đã đọc'}).waitFor({timeout:90000});let summary=await p.locator('#summary').innerText();assert.equal(await p.locator('#x').inputValue(),'3.5');assert.equal(await p.locator('#y').inputValue(),'92.6');assert.equal(await p.locator('#w').inputValue(),'93.0');assert.equal(await p.locator('#h').inputValue(),'6.0');assert.match(summary,/TikTok: [17]/);
 const defaultText='Túi Bánh Mì Hà Nội - Hotline: 0904689162\nĐẶT MẪU THƯƠNG HIỆU RIÊNG TỪ 5000 TÚI';
 assert.equal(await p.locator('#custom').inputValue(),defaultText);
 assert.equal(await p.locator('#footer-theme').inputValue(),'dark');
 const bandPixel=()=>p.locator('#overlay').evaluate(c=>Array.from(c.getContext('2d').getImageData(Math.round(c.width*.045),Math.round(c.height*.931),1,1).data));
 assert.deepEqual(await bandPixel(),[0,0,0,255]);
 const spans=await p.locator('#overlay').evaluate(c=>{
   const ctx=c.getContext('2d'),x=Math.ceil(c.width*.035+2),y=Math.ceil(c.height*.926+2),w=Math.floor(c.width*.93-4),h=Math.floor(c.height*.06-4),d=ctx.getImageData(x,y,w,h).data;
   return [0,1].map(k=>{let left=w,right=-1;for(let j=Math.floor(k*h/2);j<Math.floor((k+1)*h/2);j++)for(let i=0;i<w;i++){const a=(j*w+i)*4;if(d[a]>210&&d[a+1]>210&&d[a+2]>210){left=Math.min(left,i);right=Math.max(right,i);}}return (right-left+1)/w;});
 });
 assert.ok(spans.every(n=>n>.78),'both default lines fit naturally in the band: '+spans);
 assert.ok(await p.evaluate(()=>document.fonts.check('700 20px LazPeeExpanded')));
 const defaultDL=p.waitForEvent('download');await p.locator('#export').click();const defaultPdf=await defaultDL;await defaultPdf.saveAs(process.env.DEFAULT_OUTPUT||path.join(tmp,'default-footer.pdf'));
 await p.locator('#footer-theme').selectOption('light');assert.deepEqual(await bandPixel(),[255,255,255,255]);
 await p.locator('#save').click();
 const savedTheme=await p.evaluate(async()=>globalThis.chrome?.storage?.local?(await chrome.storage.local.get('presets')).presets.tiktok.theme:JSON.parse(localStorage.getItem('presets')).tiktok.theme);
 assert.equal(savedTheme,'light');
 await p.locator('#preset').selectOption('shopee-service');assert.equal(await p.locator('#footer-theme').inputValue(),'light');assert.equal(await p.locator('#custom').inputValue(),defaultText);
 await p.locator('#preset').selectOption('tiktok');
 await p.locator('#reset').click();assert.equal(await p.locator('#footer-theme').inputValue(),'dark');assert.deepEqual(await bandPixel(),[0,0,0,255]);
 console.log('PASS default content, dark/light preview, persistence, reset and full-width text: '+spans);
 await p.locator('#custom').fill('SHOP DEMO - Kiểm hàng');await p.locator('#save').click();await p.locator('#preset').selectOption('shopee-other');assert.equal(await p.locator('#custom').inputValue(),'SHOP DEMO - Kiểm hàng');await p.locator('#preset').selectOption('tiktok');assert.match(await p.locator('#status').innerText(),/Đã lưu/);
 await p.locator('#preview').uncheck();assert.equal(await p.locator('#overlay').evaluate(c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(x=>x)),false);
 await p.locator('#preview').check();assert.equal(await p.locator('#overlay').evaluate(c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(x=>x)),true);
 await p.evaluate(()=>{window.__printProof=null;const obs=new MutationObserver(()=>{const f=document.querySelector('#lazpee-print-frame');if(f?.contentWindow){f.contentWindow.print=()=>{const d=f.contentDocument;window.__printProof={pages:d.querySelectorAll('img').length,css:d.querySelector('style').textContent};f.contentWindow.dispatchEvent(new Event('afterprint'));};obs.disconnect();}});obs.observe(document.body,{childList:true,subtree:true});});
 await p.locator('#print-internal').click();await p.waitForFunction(()=>window.__printProof!==null,{timeout:90000});const proof=await p.evaluate(()=>window.__printProof);assert.match(proof.css,/@page \{ size: 298pt 420pt/);assert.ok(proof.pages>=1);
 await p.locator('#status').filter({hasText:'Đã yêu cầu mở hộp thoại in'}).waitFor();console.log('PASS print-frame rendering and print callback (dialog stubbed)');
 // Observe the exact text drawn by the overlay renderer into the exported images.
 await p.evaluate(()=>{window.__overlayText=[];const fill=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(value,...args){window.__overlayText.push(String(value));return fill.call(this,value,...args);};});
 const dlP=p.waitForEvent('download',{timeout:90000});await p.locator('#export').click();const dl=await dlP;const out=process.env.DEMO_OUTPUT||path.join(tmp,'output.pdf');await dl.saveAs(out);const orig=await PDFDocument.load(await fs.readFile(input)),edited=await PDFDocument.load(await fs.readFile(out));assert.equal(edited.getPageCount(),orig.getPageCount());assert.deepEqual(edited.getPages().map(x=>x.getSize()),orig.getPages().map(x=>x.getSize()));
 assert.deepEqual([...new Set(await p.evaluate(()=>window.__overlayText))],['SHOP DEMO - Kiểm hàng']);
 await p.locator('#promo-url').fill('https://www.tiktok.com/@sample_shop');await p.locator('#promo-save').click();
 await p.locator('#status').filter({hasText:'Đã lưu link TikTok'}).waitFor();
 await p.locator('#promo-toggle').click();await p.locator('#status').filter({hasText:'Đã bật QR TikTok nội bộ'}).waitFor();
 await p.evaluate(()=>{window.__overlayText=[];});
 const promoDL=p.waitForEvent('download');await p.locator('#export').click();const promoFile=await promoDL;const promoOut=process.env.PROMO_OUTPUT||path.join(tmp,'promo-output.pdf');await promoFile.saveAs(promoOut);
 const promoDoc=await PDFDocument.load(await fs.readFile(promoOut));assert.equal(promoDoc.getTitle(),'LazPee - PHIẾU NỘI BỘ');assert.equal(promoDoc.getPageCount(),orig.getPageCount());assert.ok((await fs.stat(promoOut)).size>(await fs.stat(out)).size);
 assert.deepEqual([...new Set(await p.evaluate(()=>window.__overlayText))],['SHOP DEMO - Kiểm hàng','ĐẶT MẪU RIÊNG','Quét QR vào TikTok Shop','Nhắn Shop để đặt mẫu']);
 console.log('PASS exported footer and QR contain only configured text, no internal warning drawn');
 await p.locator('#promo-toggle').click();console.log('PASS internal TikTok QR preview and export, not original PDF');
 if(process.env.SAMPLE_SHOPEE){await p.locator('#file').setInputFiles(process.env.SAMPLE_SHOPEE);await p.locator('#status').filter({hasText:'Đã đọc 79'}).waitFor({timeout:90000});assert.match(await p.locator('#summary').innerText(),/dịch vụ: 64/);assert.match(await p.locator('#summary').innerText(),/khác: 15/);assert.match(await p.locator('#kind').innerText(),/Shopee/);}
 // Exercise the same mixed-page PDF export locally (real samples optional, never committed).
 await p.locator('#file').setInputFiles(mixedInput);
 await p.locator('#status').filter({hasText:'Đã đọc 3'}).waitFor({timeout:90000});
 assert.match(await p.locator('#summary').innerText(),/dịch vụ: 2/);assert.match(await p.locator('#summary').innerText(),/khác: 1/);
 const mixedDL=p.waitForEvent('download');await p.locator('#export').click();const mixFile=await mixedDL;
 const mixOutPath=process.env.MIXED_OUTPUT||path.join(tmp,'mixed-output.pdf');await mixFile.saveAs(mixOutPath);
 const initialMixed=await PDFDocument.load(await fs.readFile(mixedInput)),finalMixed=await PDFDocument.load(await fs.readFile(mixOutPath));
 assert.equal(finalMixed.getPageCount(),3);
 for(const idx of [0,1,2])assert.equal(imageCount(finalMixed.getPage(idx)),imageCount(initialMixed.getPage(idx))+1);
 console.log('PASS mixed Shopee PDF export applies all three pages');
 const fakeQR=await p.evaluate(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,128,128);x.fillStyle='#000';x.fillRect(16,16,32,32);x.fillRect(80,80,32,32);return c.toDataURL('image/png').split(',')[1];});
 await p.locator('#qr-file').setInputFiles({name:'synthetic.png',mimeType:'image/png',buffer:Buffer.from(fakeQR,'base64')});
 await p.locator('#qr-export').waitFor({state:'visible'});await p.waitForFunction(()=>!document.querySelector('#qr-export').disabled);
 const cardDL=p.waitForEvent('download');await p.locator('#qr-export').click();const cd=await cardDL;const cf=path.join(tmp,'card.pdf');await cd.saveAs(cf);const card=await PDFDocument.load(await fs.readFile(cf));assert.equal(card.getPageCount(),1);assert.ok(Math.abs(card.getPage(0).getWidth()*25.4/72-60)<.01);
 console.log('PASS separate contact card, no shipping page modification');
 console.log('PASS '+(real?'MV3 extension':'Chromium editor served locally')+', file recognition, settings, preview toggle and export page sizes/order');
}finally{await ctx.close();if(browser)await browser.close();if(server)server.close();await fs.rm(tmp,{recursive:true,force:true});}
