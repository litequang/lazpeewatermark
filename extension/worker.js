import {validateUrl} from './core.mjs';
chrome.action.onClicked.addListener(async tab=>{
  let url=null;try {url=validateUrl(tab.url||'')}catch{}
  const view=await chrome.tabs.create({url:chrome.runtime.getURL('editor.html')});
  if(url) await chrome.storage.session.set({['source:'+view.id]:url});
});
chrome.tabs.onRemoved.addListener(id=>chrome.storage.session.remove('source:'+id));
