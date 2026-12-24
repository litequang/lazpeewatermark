import {validateUrl,SAPO_PATTERN} from './core.mjs';
import {restoreSettings} from './rules.mjs';
chrome.runtime.onInstalled.addListener(()=>restoreSettings().catch(e=>console.warn('LazPee: không thể bật tự mở',e.message)));
chrome.runtime.onStartup.addListener(()=>restoreSettings().catch(e=>console.warn('LazPee: không thể phục hồi tự mở',e.message)));
chrome.action.onClicked.addListener(async tab=>{
  let url=null;try {url=validateUrl(tab.url||'')}catch{}
  const view=await chrome.tabs.create({url:chrome.runtime.getURL('editor.html'),active:false});
  if(url) await chrome.storage.session.set({['source:'+view.id]:url});
  await chrome.tabs.update(view.id,{active:true});
});
chrome.runtime.onMessage.addListener((msg,sender,respond)=>{
  if(msg?.type!=='open-original'||sender.id!==chrome.runtime.id||!sender.url?.startsWith(chrome.runtime.getURL('editor.html')))return;
  (async()=>{let tab;try{
    const url=validateUrl(msg.url);tab=await chrome.tabs.create({url:'about:blank',active:true});
    // Tab-specific higher priority allow prevents recursive capture. Removed on close.
    await chrome.declarativeNetRequest.updateSessionRules({addRules:[{id:1000000+tab.id,priority:10,action:{type:'allow'},condition:{regexFilter:SAPO_PATTERN,isUrlFilterCaseSensitive:true,tabIds:[tab.id],resourceTypes:['main_frame'],requestMethods:['get']}}]});
    await chrome.tabs.update(tab.id,{url});respond({ok:true});
  }catch(e){if(tab)await chrome.tabs.remove(tab.id).catch(()=>{});respond({ok:false,error:e.message});}})();
  return true;
});
chrome.tabs.onRemoved.addListener(id=>{
  chrome.storage.session.remove('source:'+id).catch(()=>{});
  chrome.declarativeNetRequest.updateSessionRules({removeRuleIds:[1000000+id]}).catch(()=>{});
});
