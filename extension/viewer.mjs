import {previewKey} from './preview.mjs';
import {validateUrl} from './core.mjs';
const status=t=>document.querySelector('#view-status').textContent=t;
let rec=null,tabId=null,localBlob=null;
chrome.runtime.onMessage.addListener((msg,sender,respond)=>{
 if(sender.id!==chrome.runtime.id||msg?.type!=='verify-viewer'||msg.tabId!==tabId||!rec||msg.viewerUrl!==location.href||rec.viewerUrl!==location.href)return;
 respond({ok:true,tabId,viewerUrl:location.href});
});
async function init(){
 const tab=await chrome.tabs.getCurrent();tabId=tab?.id;
 if(tabId==null)throw Error('Không nhận diện được tab PDF.');
 rec=(await chrome.storage.session.get(previewKey(tabId)))[previewKey(tabId)];
 if(!rec||rec.viewerUrl!==location.href||!rec.blobUrl.startsWith('blob:'+chrome.runtime.getURL('')))throw Error('Phiên PDF nội bộ không còn. Hãy quay về PDF gốc.');
 const original=validateUrl(rec.source);
 document.querySelector('#restore').onclick=async()=>{try{await chrome.storage.session.set({['lazpee-skip:'+tabId]:original});await chrome.tabs.update(tabId,{url:original});await chrome.storage.session.remove(previewKey(tabId));}catch(e){status(e.message);}};
 const response=await fetch(rec.blobUrl);if(!response.ok)throw Error('Không đọc được bản PDF cục bộ. Hãy quay về bản gốc.');
 const data=await response.arrayBuffer();if(new TextDecoder().decode(new Uint8Array(data,0,Math.min(5,data.byteLength)))!=='%PDF-')throw Error('Dữ liệu không đúng PDF.');
 localBlob=URL.createObjectURL(new Blob([data],{type:'application/pdf'}));
 const viewer=document.querySelector('#viewer');viewer.src=localBlob+'#toolbar=1&navpanes=1';
 const link=document.querySelector('#open-pdf');link.href=localBlob;link.hidden=false;
 status((Number.isInteger(rec.applied)&&Number.isInteger(rec.total)?'Đã chỉnh '+rec.applied+'/'+rec.total+' trang, giữ nguyên '+(rec.total-rec.applied)+' trang. ':'')+'Dùng nút máy in trong trình xem PDF phía dưới. Nếu không hiện, chọn Mở PDF nội bộ.');
 chrome.runtime.sendMessage({type:'viewer-ready',tabId,viewerUrl:location.href}).catch(()=>{});
}
document.querySelector('#restore').onclick=()=>history.back();
window.addEventListener('pagehide',()=>{if(localBlob)URL.revokeObjectURL(localBlob);});
init().catch(e=>status('Lỗi: '+e.message));
