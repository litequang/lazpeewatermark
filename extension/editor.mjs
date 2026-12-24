import * as pdfjs from './vendor/pdf.min.mjs';
import {validateUrl,classify,DEFAULTS,LABELS,clampRect} from './core.mjs';
pdfjs.GlobalWorkerOptions.workerSrc=new URL('./vendor/pdf.worker.min.mjs',import.meta.url).href;
const $=i=>document.getElementById(i), orig=$('original'), overlay=$('overlay');
let pdf,bytes,pages=[],index=0,presets=structuredClone(DEFAULTS),busy=false,renderTask=null,seq=0,drag=null;
const storage=globalThis.chrome?.storage;
const status=t=>$('status').textContent=t;
const setBusy=b=>{busy=b;$('load-url').disabled=b;$('file').disabled=b;$('export').disabled=b||!pdf;$('original-btn').disabled=b||!pdf;};
function preset(){return presets[$('preset').value];}
function syncFields(){let r=preset();$('enabled').checked=r.enabled;$('custom').value=r.text;for(const k of ['x','y','w','h']) $(k).value=(r[k]*100).toFixed(1);draw();}
function readFields(){const r=preset();Object.assign(r,clampRect(Object.fromEntries(['x','y','w','h'].map(k=>[k,Number($(k).value)/100]))));r.text=$('custom').value;r.enabled=$('enabled').checked;syncFields();}
function actualPreset(i){const kind=pages[i];return kind==='unknown'?null:presets[kind];}
function paintFooter(ctx,r,w,h,outline=false){
 const x=r.x*w,y=r.y*h,rw=r.w*w,rh=r.h*h;ctx.fillStyle='#fff';ctx.fillRect(x,y,rw,rh);
 const lines=String(r.text||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean).slice(0,5);
 lines.push('BẢN NỘI BỘ • KHÔNG DÁN KIỆN');
 ctx.save();ctx.beginPath();ctx.rect(x,y,rw,rh);ctx.clip();ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#000';
 const step=rh/(lines.length+.2);let size=Math.min(step*.83,rw*.06);
 for(const line of lines){ctx.font='bold '+size+'px Arial,sans-serif';while(ctx.measureText(line).width>rw*.94&&size>2){size*=.92;ctx.font='bold '+size+'px Arial,sans-serif';}}
 lines.forEach((line,i)=>{ctx.font=(i===0||i===lines.length-1?'bold ':'')+size+'px Arial,sans-serif';ctx.fillText(line,x+rw/2,y+step*(i+.6));});
 ctx.restore();if(outline){ctx.strokeStyle='#16a77e';ctx.lineWidth=2;ctx.strokeRect(x,y,rw,rh);}
}
function draw(){const ctx=overlay.getContext('2d');ctx.clearRect(0,0,overlay.width,overlay.height);if(!pdf||!$('preview').checked)return;const r=actualPreset(index);if(r?.enabled)paintFooter(ctx,r,overlay.width,overlay.height,true);if(drag){const q=drag.rect;ctx.strokeStyle='#167b75';ctx.lineWidth=2;ctx.strokeRect(q.x*overlay.width,q.y*overlay.height,q.w*overlay.width,q.h*overlay.height);}}
async function render(){if(!pdf)return;const ticket=++seq;if(renderTask){renderTask.cancel();try{await renderTask.promise}catch{}}
 const p=await pdf.getPage(index+1);if(ticket!==seq)return;const vp=p.getViewport({scale:Math.min(2,560/p.getViewport({scale:1}).width)});orig.width=overlay.width=Math.ceil(vp.width);orig.height=overlay.height=Math.ceil(vp.height);$('paper').style.minWidth='0';$('paper').style.minHeight='0';$('empty').hidden=true;
 renderTask=p.render({canvasContext:orig.getContext('2d'),viewport:vp});try{await renderTask.promise}catch(e){if(e.name!=='RenderingCancelledException')throw e;return;}if(ticket!==seq)return;
 $('page').textContent=(index+1)+' / '+pages.length;$('kind').textContent=LABELS[pages[index]];$('prev').disabled=index===0;$('next').disabled=index===pages.length-1;if(pages[index]!=='unknown'){$('preset').value=pages[index];syncFields();}draw();
}
async function load(data){if(data.length>60*1024*1024)throw Error('PDF quá 60 MB');if(new TextDecoder().decode(data.slice(0,5))!=='%PDF-')throw Error('Không phải PDF');const task=pdfjs.getDocument({data:new Uint8Array(data),isEvalSupported:false,disableFontFace:false,standardFontDataUrl:new URL('./vendor/standard_fonts/',import.meta.url).href,cMapUrl:new URL('./vendor/cmaps/',import.meta.url).href,cMapPacked:true});const next=await task.promise;if(next.numPages>500){await next.destroy();throw Error('Tối đa 500 trang cho bản demo');}
 const found=[];for(let i=1;i<=next.numPages;i++){const p=await next.getPage(i),t=await p.getTextContent(),v=p.getViewport({scale:1});found.push(classify(t.items.filter(x=>typeof x.str==='string'),v));if(i%10===0)status('Đang phân tích '+i+'/'+next.numPages+' trang');}
 if(pdf)await pdf.destroy();pdf=next;bytes=new Uint8Array(data);pages=found;index=0;const c={};pages.forEach(k=>c[k]=(c[k]||0)+1);$('summary').textContent=Object.entries(c).map(([k,n])=>LABELS[k]+': '+n).join(' | ');await render();status('Đã đọc '+pages.length+' trang. Bản gốc không thay đổi.');}
async function run(fn){if(busy)return;setBusy(true);try{await fn()}catch(e){status('Lỗi: '+e.message)}finally{setBusy(false)}}
async function fromUrl(value){return run(async()=>{const u=validateUrl(value);status('Đang tải PDF từ Sapo…');const res=await fetch(u,{credentials:'omit',redirect:'error',cache:'no-store'});if(!res.ok)throw Error('HTTP '+res.status);if(Number(res.headers.get('content-length'))>60*1024*1024)throw Error('PDF quá lớn');await load(new Uint8Array(await res.arrayBuffer()));});}
$('load-url').onclick=()=>fromUrl($('url').value);
$('file').onchange=e=>run(async()=>{const f=e.target.files[0];if(f)await load(new Uint8Array(await f.arrayBuffer()));});
$('prev').onclick=()=>{if(index>0){index--;render().catch(e=>status(e.message));}};
$('next').onclick=()=>{if(index<pages.length-1){index++;render().catch(e=>status(e.message));}};
$('preset').onchange=syncFields;$('preview').onchange=draw;
for(const k of ['x','y','w','h','enabled','custom']) $(k).addEventListener('change',readFields);
$('save').onclick=async()=>{readFields();if(storage?.local)await storage.local.set({presets});else localStorage.setItem('presets',JSON.stringify(presets));status('Đã lưu cấu hình trên máy.');};
$('reset').onclick=()=>{presets[$('preset').value]=structuredClone(DEFAULTS[$('preset').value]);syncFields();};
function point(e){const r=overlay.getBoundingClientRect();return {x:Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),y:Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))};}
overlay.onpointerdown=e=>{if(!pdf||pages[index]==='unknown'||!$('preview').checked)return;const p=point(e);drag={start:p,rect:{...p,w:0,h:0}};overlay.setPointerCapture(e.pointerId);};
overlay.onpointermove=e=>{if(!drag)return;const p=point(e),s=drag.start;drag.rect={x:Math.min(s.x,p.x),y:Math.min(s.y,p.y),w:Math.abs(p.x-s.x),h:Math.abs(p.y-s.y)};draw();};
overlay.onpointercancel=()=>{drag=null;draw();};
overlay.onpointerup=e=>{if(!drag)return;const r=drag.rect;drag=null;if(r.w>.02&&r.h>.02){$('preset').value=pages[index];Object.assign(preset(),clampRect(r),{enabled:true});syncFields();}draw();};
function openPdf(data){const url=URL.createObjectURL(new Blob([data],{type:'application/pdf'}));window.open(url,'_blank','noopener');setTimeout(()=>URL.revokeObjectURL(url),180000);}
$('original-btn').onclick=()=>{if(bytes)openPdf(bytes);};
$('export').onclick=()=>run(async()=>{readFields();if(!confirm('Chỉ xuất bản thử nội bộ, KHÔNG dùng để dán kiện hoặc bàn giao vận chuyển. Tiếp tục?'))return;const doc=await PDFLib.PDFDocument.load(bytes);const entries=doc.getPages();let applied=0;for(let i=0;i<entries.length;i++){const p=entries[i],r=actualPreset(i);if(!r?.enabled||p.getRotation().angle!==0)continue;const box=p.getCropBox(),m=p.getMediaBox();if(box.x!==m.x||box.y!==m.y||box.width!==m.width||box.height!==m.height||m.x!==0||m.y!==0)continue;const c=document.createElement('canvas');c.width=Math.ceil(box.width*r.w*4);c.height=Math.ceil(box.height*r.h*4);paintFooter(c.getContext('2d'),{...r,x:0,y:0,w:1,h:1},c.width,c.height);const png=await doc.embedPng(c.toDataURL('image/png'));p.drawImage(png,{x:r.x*box.width,y:(1-r.y-r.h)*box.height,width:r.w*box.width,height:r.h*box.height});applied++;}
 if(!applied)throw Error('Không có trang nào bật mẫu phù hợp.');const output=await doc.save();const obj=URL.createObjectURL(new Blob([output],{type:'application/pdf'}));const a=document.createElement('a');a.href=obj;a.download='LazPee-BAN-NOI-BO.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(obj),60000);status('Đã xuất '+applied+'/'+pages.length+' trang có footer nội bộ; các trang khác giữ nguyên.');});
async function init(){const saved=storage?.local?(await storage.local.get('presets')).presets:JSON.parse(localStorage.getItem('presets')||'null');if(saved)for(const k of Object.keys(DEFAULTS))if(saved[k])presets[k]={...DEFAULTS[k],...clampRect(saved[k]),text:String(saved[k].text||'').slice(0,160),enabled:!!saved[k].enabled};syncFields();if(storage?.session&&chrome.tabs){try{const tab=await chrome.tabs.getCurrent();if(tab?.id){const key='source:'+tab.id;let source;for(let i=0;i<12&&!source;i++){source=(await storage.session.get(key))[key];if(!source)await new Promise(r=>setTimeout(r,100));}if(source){await storage.session.remove(key);$('url').value=source;await fromUrl(source);}}}catch(e){status('Mở PDF thủ công nếu cần.');}}}
init().catch(e=>status(e.message));
