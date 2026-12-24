import {validateUrl} from './core.mjs';
import {restoreSettings} from './rules.mjs';
chrome.runtime.onInstalled.addListener(()=>restoreSettings().catch(e=>console.warn('LazPee: không thể cấu hình panel',e.message)));
chrome.runtime.onStartup.addListener(()=>restoreSettings().catch(e=>console.warn('LazPee: không thể phục hồi panel',e.message)));
// Open the source only following a click; unlike v1.0 no redirect rule is active.
chrome.runtime.onMessage.addListener((msg,sender,respond)=>{
  const allowed=[chrome.runtime.getURL('editor.html'),chrome.runtime.getURL('panel.html')];
  if(msg?.type!=='open-original'||sender.id!==chrome.runtime.id||!allowed.some(u=>sender.url?.startsWith(u)))return;
  (async()=>{try{await chrome.tabs.create({url:validateUrl(msg.url),active:true});respond({ok:true});}catch(e){respond({ok:false,error:e.message});}})();
  return true;
});

chrome.tabs.onRemoved.addListener(id=>chrome.storage.session.remove(['lazpee-preview:'+id,'lazpee-skip:'+id]).catch(()=>{}));
