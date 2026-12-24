import * as pdfjs from './vendor/pdf.min.mjs';
import {validateUrl,classify,DEFAULTS,PRESET_VERSION,LABELS,clampRect,sourceFromHash,migratePresets} from './core.mjs';
import {configureAuto} from './rules.mjs';
import {printPdfHere} from './print.mjs';
import {previewKey,currentUrl,ownsPreview,canApply} from './preview.mjs';
import {validateTikTokShopUrl,knownPromo,paintPromo} from './promo.mjs';
pdfjs.GlobalWorkerOptions.workerSrc=new URL('./vendor/pdf.worker.min.mjs',import.meta.url).href;
const $=i=>document.getElementById(i), orig=$('original'), overlay=$('overlay');
let pdf,bytes,pages=[],promoRects=[],promoLink='',promoEnabled=false,index=0,presets=structuredClone(DEFAULTS),busy=false,renderTask=null,seq=0,drag=null,sourceUrl=null,stale=false,manual=false,queued=null,autoEnabled=true,panelMode=location.pathname.endsWith('/panel.html'),panelWindow=null,selectedSource=null,autoApply=false,autoEvaluating=false,activePdfTab=null,activePreview=null;
const storage=globalThis.chrome?.storage;
const footerFace=new FontFace('LazPeeExpanded', 'url('+new URL('./fonts/LazPeeWide-Bold.woff',import.meta.url).href+')', {weight:'700'});
const fontReady=footerFace.load().then(face=>document.fonts.add(face)).catch(e=>console.warn('Footer font unavailable',e.message));
const footerFont='LazPeeExpanded, Arial, sans-serif';
const status=t=>$('status').textContent=t;
const extensionBase=()=>globalThis.chrome?.runtime?.getURL('')||'chrome-extension://unavailable/';
const setBusy=b=>{busy=b;const locked=b||!pdf||stale;const mode=$('batch-mode');if(mode)mode.textContent=ownsPreview(activePdfTab,activePreview,extensionBase())?'PHIẾU NỘI BỘ':'PDF gốc';$('load-url').disabled=b;$('file').disabled=b;$('export').disabled=locked;$('print-internal').disabled=locked;$('open-internal').disabled=locked;$('original-btn').disabled=locked;$('apply-current').disabled=locked||!panelMode||!canApply(activePdfTab,sourceUrl,activePreview,extensionBase());$('restore-current').disabled=b||!panelMode||!ownsPreview(activePdfTab,activePreview,extensionBase());};
function preset(){return presets[$('preset').value];}
function syncFields(){let r=preset();$('enabled').checked=r.enabled;$('custom').value=r.text;$('footer-theme').value=r.theme;for(const k of ['x','y','w','h']) $(k).value=(r[k]*100).toFixed(1);draw();}
function readFields(){const r=preset();Object.assign(r,clampRect(Object.fromEntries(['x','y','w','h'].map(k=>[k,Number($(k).value)/100]))));for(const item of Object.values(presets)){item.text=$('custom').value;item.theme=$('footer-theme').value;}r.enabled=$('enabled').checked;syncFields();}
function actualPreset(i){const kind=pages[i];return kind==='unknown'?null:presets[kind];}
function paintFooter(ctx,r,w,h,outline=false){
 const x=r.x*w,y=r.y*h,rw=r.w*w,rh=r.h*h,dark=r.theme!=='light';
 ctx.fillStyle=dark?'#000':'#fff';ctx.fillRect(x,y,rw,rh);
 const lines=String(r.text||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean).slice(0,5);
 ctx.save();ctx.beginPath();ctx.rect(x,y,rw,rh);ctx.clip();ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.fillStyle=dark?'#fff':'#000';
 // Use natural glyph widths, no horizontal scale. Fit all lines as one vertical block.
 const maxW=rw*.96,gap=rh*.025,maxH=rh*.96-gap*Math.max(0,lines.length-1);
 ctx.font='700 100px '+footerFont;
 const fitted=lines.map(line=>{
   const metric=ctx.measureText(line),ink=Math.max(1,metric.actualBoundingBoxAscent+metric.actualBoundingBoxDescent);
   const size=Math.min(maxW/Math.max(1,metric.width)*100,rh*.96/Math.max(1,lines.length)*1.35/ink*100);
   return {line,size,ink:ink*size/100};
 });
 const fit=Math.min(1,maxH/Math.max(1,fitted.reduce((sum,l)=>sum+l.ink,0)));
 const rows=fitted.map(l=>{
   ctx.font='700 '+(l.size*fit)+'px '+footerFont;const m=ctx.measureText(l.line);
   return {...l,font:ctx.font,ascent:m.actualBoundingBoxAscent,height:m.actualBoundingBoxAscent+m.actualBoundingBoxDescent};
 });
 let top=y+(rh-rows.reduce((sum,l)=>sum+l.height,0)-gap*Math.max(0,rows.length-1))/2;
 for(const row of rows){ctx.font=row.font;ctx.fillText(row.line,x+rw/2,top+row.ascent);top+=row.height+gap;}

 ctx.restore();if(outline){ctx.strokeStyle='#16a77e';ctx.lineWidth=2;ctx.strokeRect(x,y,rw,rh);}
}
function draw(){const ctx=overlay.getContext('2d');ctx.clearRect(0,0,overlay.width,overlay.height);if(!pdf||!$('preview').checked)return;const r=actualPreset(index);if(r?.enabled)paintFooter(ctx,r,overlay.width,overlay.height,true);if(promoEnabled&&promoLink&&promoRects[index])paintPromo(ctx,promoRects[index],overlay.width,overlay.height,promoLink,true);if(drag){const q=drag.rect;ctx.strokeStyle='#167b75';ctx.lineWidth=2;ctx.strokeRect(q.x*overlay.width,q.y*overlay.height,q.w*overlay.width,q.h*overlay.height);}}
async function render(){if(!pdf)return;const ticket=++seq;if(renderTask){renderTask.cancel();try{await renderTask.promise}catch{}}
 const p=await pdf.getPage(index+1);if(ticket!==seq)return;const vp=p.getViewport({scale:Math.min(2,560/p.getViewport({scale:1}).width)});orig.width=overlay.width=Math.ceil(vp.width);orig.height=overlay.height=Math.ceil(vp.height);$('paper').style.minWidth='0';$('paper').style.minHeight='0';$('empty').hidden=true;
 renderTask=p.render({canvasContext:orig.getContext('2d'),viewport:vp});try{await renderTask.promise}catch(e){if(e.name!=='RenderingCancelledException')throw e;return;}if(ticket!==seq)return;
 $('page').textContent=(index+1)+' / '+pages.length;$('kind').textContent=LABELS[pages[index]];$('prev').disabled=index===0;$('next').disabled=index===pages.length-1;if(pages[index]!=='unknown'){$('preset').value=pages[index];syncFields();}draw();
}
async function load(data){await fontReady;if(data.length>60*1024*1024)throw Error('PDF quá 60 MB');if(new TextDecoder().decode(data.slice(0,5))!=='%PDF-')throw Error('Không phải PDF');const task=pdfjs.getDocument({data:new Uint8Array(data),isEvalSupported:false,disableFontFace:false,standardFontDataUrl:new URL('./vendor/standard_fonts/',import.meta.url).href,cMapUrl:new URL('./vendor/cmaps/',import.meta.url).href,cMapPacked:true});const next=await task.promise;if(next.numPages>500){await next.destroy();throw Error('Tối đa 500 trang cho bản demo');}
 const found=[],rects=[];for(let i=1;i<=next.numPages;i++){const p=await next.getPage(i),t=await p.getTextContent(),v=p.getViewport({scale:1}),items=t.items.filter(x=>typeof x.str==='string'),kind=classify(items,v);found.push(kind);rects.push(knownPromo(items,v,kind));if(i%10===0)status('Đang phân tích '+i+'/'+next.numPages+' trang');}
 if(pdf)await pdf.destroy();pdf=next;bytes=new Uint8Array(data);pages=found;promoRects=rects;index=0;if($('batch-number')){$('batch-number').textContent=String(pages.length);}const c={};pages.forEach(k=>c[k]=(c[k]||0)+1);$('summary').textContent=Object.entries(c).map(([k,n])=>LABELS[k]+': '+n).join(' | ');await render();updatePromo();status('Đã đọc '+pages.length+' trang. Bản gốc không thay đổi.');}
async function run(fn){if(busy)return;setBusy(true);try{await fn()}catch(e){status('Lỗi: '+e.message)}finally{setBusy(false);if(queued){const q=queued;queued=null;setTimeout(()=>capture(q),0)}}}
async function fromUrl(value){return run(async()=>{const u=validateUrl(value);sourceUrl=u;stale=true;$('fallback').disabled=!globalThis.chrome?.runtime?.sendMessage;status('Đang tải PDF từ Sapo…');const res=await fetch(u,{credentials:'omit',redirect:'error',cache:'no-store'});if(!res.ok)throw Error('HTTP '+res.status);if(Number(res.headers.get('content-length'))>60*1024*1024)throw Error('PDF quá lớn');await load(new Uint8Array(await res.arrayBuffer()));stale=panelMode&&!manual&&selectedSource!==u;if(stale)status('Chọn lại tab PDF Sapo đang cần in.');});}
$('load-url').onclick=()=>{manual=true;fromUrl($('url').value);};
$('file').onchange=e=>run(async()=>{const f=e.target.files[0];if(f){manual=true;sourceUrl=null;stale=true;await load(new Uint8Array(await f.arrayBuffer()));stale=false;}});
$('prev').onclick=()=>{if(index>0){index--;render().catch(e=>status(e.message));}};
$('next').onclick=()=>{if(index<pages.length-1){index++;render().catch(e=>status(e.message));}};
$('preset').onchange=syncFields;$('preview').onchange=draw;
for(const k of ['x','y','w','h','enabled','custom','footer-theme']) $(k).addEventListener('change',readFields);
$('save').onclick=async()=>{readFields();if(storage?.local)await storage.local.set({presets,presetVersion:PRESET_VERSION});else localStorage.setItem('presets',JSON.stringify(presets));localStorage.setItem('presetVersion',String(PRESET_VERSION));status('Đã lưu cấu hình trên máy.');if(panelMode&&autoApply&&autoEnabled)await followTab();};
$('reset').onclick=()=>{presets[$('preset').value]=structuredClone(DEFAULTS[$('preset').value]);for(const item of Object.values(presets)){item.text=DEFAULTS.tiktok.text;item.theme=DEFAULTS.tiktok.theme;}syncFields();};
function point(e){const r=overlay.getBoundingClientRect();return {x:Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),y:Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))};}
overlay.onpointerdown=e=>{if(!pdf||pages[index]==='unknown'||!$('preview').checked)return;const p=point(e);drag={start:p,rect:{...p,w:0,h:0}};overlay.setPointerCapture(e.pointerId);};
overlay.onpointermove=e=>{if(!drag)return;const p=point(e),s=drag.start;drag.rect={x:Math.min(s.x,p.x),y:Math.min(s.y,p.y),w:Math.abs(p.x-s.x),h:Math.abs(p.y-s.y)};draw();};
overlay.onpointercancel=()=>{drag=null;draw();};
overlay.onpointerup=e=>{if(!drag)return;const r=drag.rect;drag=null;if(r.w>.02&&r.h>.02){$('preset').value=pages[index];Object.assign(preset(),clampRect(r),{enabled:true});syncFields();}draw();};
function openPdf(data){const url=URL.createObjectURL(new Blob([data],{type:'application/pdf'}));window.open(url,'_blank','noopener');setTimeout(()=>URL.revokeObjectURL(url),180000);}
$('original-btn').onclick=()=>{if(bytes)openPdf(bytes);};
$('fallback').onclick=async()=>{try{if(!sourceUrl)return;const r=await chrome.runtime.sendMessage({type:'open-original',url:sourceUrl});if(!r?.ok)throw Error(r?.error||'Không mở được link gốc');}catch(e){status('Lỗi: '+e.message);}};
$('auto').onchange=async()=>{try{const enabled=$('auto').checked;await configureAuto(enabled);autoEnabled=enabled;if(!enabled&&autoApply){await storage.local.set({autoApplyInternal:false});autoApply=false;updateAutoPill();}status(autoEnabled?'Đã bật tự nhận link PDF Sapo.':'Đã tắt tự nhận và tự áp dụng.');if(autoEnabled){manual=false;await followTab();}}catch(e){$('auto').checked=autoEnabled;status('Không đổi được chế độ: '+e.message);}};
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='p'&&bytes&&!busy&&!stale){e.preventDefault();openPdf(bytes);}});

async function makeInternal(){
 await fontReady;readFields();const doc=await PDFLib.PDFDocument.load(bytes);doc.setTitle('LazPee - PHIẾU NỘI BỘ');const entries=doc.getPages();
 let applied=0,qrApplied=0;
 if(promoEnabled)validateTikTokShopUrl(promoLink);
 for(let i=0;i<entries.length;i++){
   const p=entries[i],r=actualPreset(i),promo=promoEnabled&&promoLink?promoRects[i]:null;
   if((!r?.enabled&&!promo)||p.getRotation().angle!==0)continue;
   const box=p.getCropBox(),m=p.getMediaBox();if(box.x!==m.x||box.y!==m.y||box.width!==m.width||box.height!==m.height||m.x!==0||m.y!==0)continue;
   if(r?.enabled){
     const c=document.createElement('canvas');c.width=Math.ceil(box.width*r.w*4);c.height=Math.ceil(box.height*r.h*4);
     paintFooter(c.getContext('2d'),{...r,x:0,y:0,w:1,h:1},c.width,c.height);
     const png=await doc.embedPng(c.toDataURL('image/png'));p.drawImage(png,{x:r.x*box.width,y:(1-r.y-r.h)*box.height,width:r.w*box.width,height:r.h*box.height});
   }
   if(promo){
     const c=document.createElement('canvas');c.width=Math.ceil(box.width*promo.w*8);c.height=Math.ceil(box.height*promo.h*8);
     paintPromo(c.getContext('2d'),{x:0,y:0,w:1,h:1},c.width,c.height,promoLink);
     const png=await doc.embedPng(c.toDataURL('image/png'));p.drawImage(png,{x:promo.x*box.width,y:(1-promo.y-promo.h)*box.height,width:promo.w*box.width,height:promo.h*box.height});qrApplied++;
   }
   applied++;
 }
 if(!applied)throw Error('Không có trang nào bật mẫu phù hợp.');const output=await doc.save();
 status('Đã tạo '+applied+'/'+pages.length+' trang nội bộ'+(promoEnabled?' • QR TikTok '+qrApplied+' trang':'')+'.');return {output,applied,total:pages.length,qrApplied};
}
function confirmInternal(){return confirm('Bản chỉ dùng nội bộ. KHÔNG dán kiện hoặc bàn giao vận chuyển. Tiếp tục?');}
$('export').onclick=()=>run(async()=>{if(!confirmInternal())return;const {output:out}=await makeInternal();const obj=URL.createObjectURL(new Blob([out],{type:'application/pdf'}));const a=document.createElement('a');a.href=obj;a.download='LazPee-BAN-NOI-BO.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(obj),60000);});
$('print-internal').onclick=()=>{if(busy||!bytes||stale||!confirmInternal())return;run(async()=>{const {output:out}=await makeInternal();await printPdfHere(pdfjs,out,status);});};
$('open-internal').onclick=()=>{if(busy||!bytes||stale||!confirmInternal())return;const tab=window.open('about:blank','_blank');if(!tab){status('Bật quyền mở cửa sổ hoặc tải PDF nội bộ.');return;}run(async()=>{try{const {output:out}=await makeInternal();const obj=URL.createObjectURL(new Blob([out],{type:'application/pdf'}));tab.location.replace(obj);setTimeout(()=>URL.revokeObjectURL(obj),180000);}catch(e){tab.close();throw e;}});};
// Replace only the selected, validated Sapo PDF tab, with a distinct local PDF.
// The existing shipping-label bytes and S3 object are never modified.
function batchReport(rec){return Number.isInteger(rec?.applied)&&Number.isInteger(rec?.total)?'Đã chỉnh '+rec.applied+'/'+rec.total+' trang, giữ nguyên '+(rec.total-rec.applied)+' trang. ':'';}
async function getRecord(tabId){return tabId!=null?(await storage.session.get(previewKey(tabId)))[previewKey(tabId)]||null:null;}
async function verifiedPreviewTab(t,rec){
 if(!t||!rec||ownsPreview(t,rec,extensionBase()))return t;
 // Chrome may withhold URL for the extension viewer tab. Reach ONLY the exact
 // expected same-extension document, and never accept a different visible/pending URL.
 const expected=rec.viewerUrl;
 if(!expected?.startsWith(extensionBase()+'viewer.html#'))return t;
 const raw=currentUrl(t);
 if(raw&&raw!==expected&&raw!==expected.split('#')[0])return t;
 try{
   const proof=await chrome.runtime.sendMessage({type:'verify-viewer',tabId:t.id,viewerUrl:expected});
   if(proof?.ok&&proof.tabId===t.id&&proof.viewerUrl===expected)return {...t,url:expected,pendingUrl:undefined};
 }catch{}
 return t;
}
async function currentTab(){const t=(await chrome.tabs.query({active:true,windowId:panelWindow}))[0];return verifiedPreviewTab(t,await getRecord(t?.id));}
async function applyToCurrent(confirmed=false,automatic=confirmed){
 if(busy||!panelMode||!bytes||stale||(automatic&&(!autoApply||!autoEnabled))||(!confirmed&&!confirmInternal()))return;
 return run(async()=>{
   const target=await currentTab(),record=await getRecord(target?.id),original=sourceUrl;
   if(!canApply(target,original,record,extensionBase()))throw Error('Chọn đúng tab PDF Sapo đang in.');
   status('Đang tạo PDF nội bộ cho tab hiện tại…');const {output:out,applied,total,qrApplied}=await makeInternal();
   if(automatic&&(!autoApply||!autoEnabled)){status('Đã tắt tự áp dụng, giữ nguyên PDF gốc.');return;}
   const now=await currentTab(),previous=await getRecord(now?.id);
   if(now?.id!==target.id||!canApply(now,original,previous,extensionBase()))throw Error('Tab đã thay đổi, chưa áp dụng. Chọn lại đúng tab.');
   const blobUrl=URL.createObjectURL(new Blob([out],{type:'application/pdf'}));
   const viewerUrl=chrome.runtime.getURL('viewer.html')+'#'+crypto.randomUUID();const rec={tabId:now.id,source:original,blobUrl,viewerUrl,applied,total,qrApplied};const key=previewKey(now.id);
   try{
     await storage.session.set({[key]:rec});
     // Recheck the target after creating the local PDF and saving the recoverable source.
     const last=await currentTab();if(automatic&&(!autoApply||!autoEnabled))throw Error('Đã tắt tự áp dụng, giữ nguyên PDF gốc.');
     if(last?.id!==now.id||!canApply(last,original,previous,extensionBase()))throw Error('Tab không còn là PDF nguồn.');
     await chrome.tabs.update(now.id,{url:viewerUrl});
     activePreview=rec;activePdfTab={...now,url:viewerUrl,pendingUrl:viewerUrl};selectedSource=original;stale=false;
     if(previous?.blobUrl&&previous.blobUrl!==blobUrl)setTimeout(()=>URL.revokeObjectURL(previous.blobUrl),60000);
     status((automatic?'Đã tự áp dụng. ':'')+'Đang xem PHIẾU NỘI BỘ tại tab PDF. '+batchReport(rec)+'Bấm nút máy in trong trình xem PDF.');
   }catch(e){URL.revokeObjectURL(blobUrl);if(previous)await storage.session.set({[key]:previous});else await storage.session.remove(key);throw e;}
 });
}
$('apply-current').onclick=()=>applyToCurrent(false);
$('restore-current').onclick=()=>run(async()=>{
 const tab=await currentTab(),rec=await getRecord(tab?.id);
 if(!ownsPreview(tab,rec,extensionBase()))throw Error('Không phải tab PDF nội bộ đang áp dụng.');
 const original=validateUrl(rec.source);await storage.session.set({['lazpee-skip:'+tab.id]:original});await chrome.tabs.update(tab.id,{url:original});await storage.session.remove(previewKey(tab.id));setTimeout(()=>URL.revokeObjectURL(rec.blobUrl),60000);activePreview=null;activePdfTab={...tab,url:original,pendingUrl:original};selectedSource=original;stale=sourceUrl!==original;
 status('Đã quay về PDF gốc của Sapo.');
});
async function maybeAutoApply(u){
 if(autoEvaluating||busy||!autoApply||!autoEnabled||stale||sourceUrl!==u||selectedSource!==u||!pdf)return;
 autoEvaluating=true;
 try{
   const t=await currentTab();if(!canApply(t,u,null,extensionBase()))return;
   if((await storage.session.get('lazpee-skip:'+t.id))['lazpee-skip:'+t.id]===u){status('Đã giữ PDF gốc theo yêu cầu khôi phục.');return;}
   const {presets:saved,presetVersion}=await storage.local.get(['presets','presetVersion']);
   const savedPresets=migratePresets(saved,presetVersion);
   if(Object.keys(savedPresets).some(k=>savedPresets[k].text!==presets[k]?.text||savedPresets[k].enabled!==presets[k]?.enabled||savedPresets[k].theme!==presets[k]?.theme||['x','y','w','h'].some(f=>Math.abs(savedPresets[k][f]-presets[k]?.[f])>0.0001))){status('Lưu mẫu trong Cài đặt trước khi tự áp dụng.');return;}
   const missing={},unknown=pages.filter(k=>k==='unknown').length;
   for(const k of pages)if(k!=='unknown'&&!savedPresets[k]?.enabled&&!(k==='tiktok'&&promoEnabled&&promoLink))missing[k]=(missing[k]||0)+1;
   if(promoEnabled&&pages.some((k,i)=>k==='tiktok'&&!promoRects[i])){status('Giữ PDF gốc: có trang TikTok chưa khớp vùng quảng cáo QR.');return;}
   const disabledCount=Object.values(missing).reduce((a,b)=>a+b,0);
   if(!pages.length||unknown||disabledCount===pages.length){
     const reasons=[...(unknown?[unknown+' trang chưa nhận diện']:[]),...Object.entries(missing).map(([k,n])=>n+' trang '+(LABELS[k]||k)+' chưa bật mẫu')];
     status('Giữ PDF gốc: '+(reasons.join('; ')||'chưa có trang')+'. Kiểm tra và lưu mẫu trong Cài đặt.');return;
   }
   if(!autoApply||!autoEnabled||busy||stale||sourceUrl!==u||selectedSource!==u)return;
   await applyToCurrent(true);
 }finally{autoEvaluating=false;}
}
async function capture(url){
 if(!autoEnabled||!panelMode)return;let u;try{u=validateUrl(url);}catch{return;}
 if(busy){queued=u;stale=true;return;}
 if(sourceUrl===u&&pdf&&!stale){await maybeAutoApply(u);return;}
 manual=false;$('url').value=u;await fromUrl(u);
 await maybeAutoApply(u);
}
async function followTab(tab){
 if(!panelMode||!globalThis.chrome?.tabs)return;
 let t=tab||await currentTab();
 if(!t?.active||t.windowId!==panelWindow)return;
 activePreview=await getRecord(t.id);t=await verifiedPreviewTab(t,activePreview);activePdfTab=t;
 if(ownsPreview(t,activePreview,extensionBase())){
   selectedSource=validateUrl(activePreview.source);queued=null;
   if(autoEnabled&&(sourceUrl!==selectedSource||!pdf)){manual=false;$('url').value=selectedSource;await fromUrl(selectedSource);}
   stale=sourceUrl!==selectedSource||!pdf;setBusy(busy);
   if(!stale&&!busy)status('Đang xem PHIẾU NỘI BỘ. '+batchReport(activePreview)+'In bằng nút máy in trong trình xem PDF; có thể khôi phục bản gốc.');
   return;
 }
 let u;try{u=validateUrl(currentUrl(t));}catch{
   selectedSource=null;queued=null;if(!manual&&sourceUrl){stale=true;setBusy(busy);status('Chọn lại tab PDF Sapo đang cần in.');}else setBusy(busy);return;
 }
 if(activePreview&&!busy){const old=activePreview;activePreview=null;await storage.session.remove(previewKey(t.id));setTimeout(()=>URL.revokeObjectURL(old.blobUrl),60000);}
 selectedSource=u;setBusy(busy);if(autoEnabled)await capture(u);setBusy(busy);
}

// Separate 60×25 mm QR contact card. Never composited onto any shipping PDF.
let qrBitmap=null;
function drawCard(){
 const c=$('qr-card'),ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.strokeStyle='#151515';ctx.lineWidth=3;ctx.strokeRect(2,2,c.width-4,c.height-4);
 if(qrBitmap){const scale=Math.min(254/qrBitmap.width,254/qrBitmap.height);const w=qrBitmap.width*scale,h=qrBitmap.height*scale;ctx.imageSmoothingEnabled=false;ctx.drawImage(qrBitmap,150-w/2,150-h/2,w,h);ctx.imageSmoothingEnabled=true;}
 else{ctx.strokeStyle='#777';ctx.setLineDash([8,8]);ctx.strokeRect(23,23,254,254);ctx.setLineDash([]);ctx.fillStyle='#777';ctx.font='bold 25px Arial';ctx.textAlign='center';ctx.fillText('QR ZALO',150,155);}
 const lines=$('qr-text').value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean).slice(0,5);
 let size=Math.min(36,230/Math.max(1,lines.length)*.72);ctx.fillStyle='#111';ctx.textAlign='center';ctx.textBaseline='middle';
 for(const line of lines){ctx.font='bold '+size+'px Arial';while(ctx.measureText(line).width>390&&size>10){size*=.92;ctx.font='bold '+size+'px Arial';}}
 lines.forEach((line,i)=>{ctx.font=(i===0?'bold ':'')+size+'px Arial';ctx.fillText(line,503,150+(i-(lines.length-1)/2)*size*1.45);});
 $('qr-export').disabled=!qrBitmap;$('qr-print').disabled=!qrBitmap;
}
$('qr-file').onchange=async e=>{try{const f=e.target.files[0];if(!f)return;if(!['image/png','image/jpeg'].includes(f.type)||f.size>5*1024*1024)throw Error('Chọn ảnh PNG/JPG dưới 5 MB');const b=await createImageBitmap(f);if(b.width<64||b.height<64||b.width>4000||b.height>4000||Math.abs(b.width/b.height-1)>.15){b.close();throw Error('Chọn ảnh QR vuông, giữa 64 và 4000 px');}qrBitmap?.close();qrBitmap=b;drawCard();}catch(err){status(err.message);}};
$('qr-text').oninput=drawCard;
async function makeCard(){drawCard();const doc=await PDFLib.PDFDocument.create(),w=60*72/25.4,h=25*72/25.4,p=doc.addPage([w,h]);const img=await doc.embedPng($('qr-card').toDataURL('image/png'));p.drawImage(img,{x:0,y:0,width:w,height:h});return doc.save();}
$('qr-export').onclick=()=>run(async()=>{if(!qrBitmap)return;const out=await makeCard();const u=URL.createObjectURL(new Blob([out],{type:'application/pdf'}));const a=document.createElement('a');a.href=u;a.download='The-Lien-He-Rieng-60x25mm.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(u),60000);status('Đã xuất thẻ QR riêng. Quét thử QR trên bản in trước khi sử dụng.');});
$('qr-print').onclick=()=>run(async()=>{if(!qrBitmap)return;await printPdfHere(pdfjs,await makeCard(),status);});
drawCard();
function updatePromo(){
 const b=$('promo-toggle');if(!b)return;
 b.textContent='QR TikTok nội bộ: '+(promoEnabled?'Bật':'Tắt');b.setAttribute('aria-pressed',String(promoEnabled));
 const c=$('promo-demo'),ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);
 if(promoLink)paintPromo(ctx,{x:0,y:0,w:1,h:1},c.width,c.height,promoLink,true);
 else{ctx.fillStyle='#71828a';ctx.textAlign='center';ctx.font='24px Arial';ctx.fillText('Dán link TikTok chính chủ để xem trước',c.width/2,c.height/2);}
 draw();
}
$('promo-save').onclick=async()=>{try{
 const url=validateTikTokShopUrl($('promo-url').value);promoLink=url;$('promo-url').value=url;
 if(storage?.local)await storage.local.set({promoLink});else localStorage.setItem('promoLink',promoLink);
 updatePromo();status('Đã lưu link TikTok. Hãy kiểm tra đúng shop và bật QR TikTok nội bộ.');
}catch(e){status('Lỗi: '+e.message);}};
$('promo-toggle').onclick=async()=>{
 if(busy)return;if(!promoLink){if(panelMode)showView('qr');status('Nhập link TikTok chính chủ và lưu trước.');return;}
 const enable=!promoEnabled;
 if(enable&&!confirm('QR TikTok chỉ hiển thị trong PHIẾU NỘI BỘ. Không dùng bản này giao vận chuyển. Bật mẫu QR?'))return;
 try{
   if(storage?.local)await storage.local.set({promoEnabled:enable});else localStorage.setItem('promoEnabled',String(enable));
   promoEnabled=enable;updatePromo();const n=promoRects.filter(Boolean).length;
   status(enable?'Đã bật QR TikTok nội bộ; '+n+' trang khớp vùng quảng cáo.':'Đã tắt QR TikTok nội bộ.');
   if(panelMode&&pdf&&!stale&&n){const t=await currentTab();if((enable||ownsPreview(t,activePreview,extensionBase()))&&canApply(t,sourceUrl,activePreview,extensionBase())){if(!enable&&!pages.some(k=>presets[k]?.enabled)&&ownsPreview(t,activePreview,extensionBase()))$('restore-current').click();else await applyToCurrent(true,false);}}
 }catch(e){status('Lỗi: '+e.message);}
};
let autoSaving=false;
function updateAutoPill(){
 const pill=$('auto-pill');if(pill){pill.textContent='Tự áp dụng: '+(autoApply?'Bật':'Tắt');pill.setAttribute('aria-pressed',String(autoApply));pill.disabled=autoSaving;}
 const checkbox=$('auto-apply');checkbox.checked=autoApply;checkbox.disabled=autoSaving;
}
async function setAutoApply(enable){
 if(autoSaving){updateAutoPill();return;}
 if(enable===autoApply){updateAutoPill();return;}
 if(enable&&!confirm('Tự hiển thị PHIẾU NỘI BỘ cho lô PDF đang mở và lô mới đã nhận diện đầy đủ. Không dùng bản này giao vận chuyển, không tự gửi lệnh in. Bật chế độ này?')){updateAutoPill();return;}
 autoSaving=true;updateAutoPill();
 try{if(storage?.local){if(enable&&!autoEnabled){await configureAuto(true);autoEnabled=true;$('auto').checked=true;}await storage.local.set({autoApplyInternal:enable});}else localStorage.setItem('autoApplyInternal',String(enable));autoApply=enable;status(enable?'Đã bật tự áp dụng cho PDF đang mở và lô mới đủ điều kiện.':'Đã tắt tự áp dụng.');}
 catch(e){status('Không lưu được chế độ: '+e.message);}
 finally{autoSaving=false;updateAutoPill();}
 if(enable&&autoApply&&autoEnabled&&panelMode)await followTab();
}
$('auto-apply').onchange=()=>setAutoApply($('auto-apply').checked);
if($('auto-pill'))$('auto-pill').onclick=()=>setAutoApply(!autoApply);
function showView(view){
 for(const btn of document.querySelectorAll('[data-view]')){const active=btn.dataset.view===view;btn.setAttribute('aria-selected',String(active));const section=$('view-'+btn.dataset.view);if(section)section.hidden=!active;}
 if(view==='settings')draw();
}
for(const btn of document.querySelectorAll('[data-view]'))btn.onclick=()=>showView(btn.dataset.view);
async function init(){
 await fontReady;
 const local=storage?.local?await storage.local.get(['presets','presetVersion','autoCapture','autoApplyInternal','promoLink','promoEnabled']):{presets:JSON.parse(localStorage.getItem('presets')||'null'),presetVersion:Number(localStorage.getItem('presetVersion')),autoApplyInternal:localStorage.getItem('autoApplyInternal')==='true',promoLink:localStorage.getItem('promoLink'),promoEnabled:localStorage.getItem('promoEnabled')==='true'};
 presets=migratePresets(local.presets,local.presetVersion);syncFields();try{if(local.promoLink)promoLink=validateTikTokShopUrl(local.promoLink);}catch{}promoEnabled=!!promoLink&&local.promoEnabled===true;$('promo-url').value=promoLink;updatePromo();
 if(storage?.local&&local.presetVersion!==PRESET_VERSION)await storage.local.set({presets,presetVersion:PRESET_VERSION});
 $('auto-label').hidden=!globalThis.chrome?.tabs;
 autoEnabled=local.autoCapture!==false;autoApply=local.autoApplyInternal===true;updateAutoPill();$('auto').checked=autoEnabled;setBusy(false);
 if(panelMode&&globalThis.chrome?.tabs){
   panelWindow=(await chrome.windows.getCurrent()).id;
   chrome.tabs.onActivated.addListener(info=>{if(info.windowId===panelWindow)followTab().catch(e=>status(e.message));});
   chrome.tabs.onUpdated.addListener((id,change,tab)=>{if(tab.active&&tab.windowId===panelWindow&&(change.url||change.status==='complete'))followTab(tab).catch(e=>status(e.message));});
   chrome.runtime.onMessage.addListener((msg,sender)=>{
     if(msg?.type==='viewer-ready'&&sender.id===chrome.runtime.id&&sender.url?.startsWith(extensionBase()+'viewer.html')){
       followTab().catch(e=>status(e.message));
     }
   });
   await followTab();
 }
}
init().catch(e=>status(e.message));
