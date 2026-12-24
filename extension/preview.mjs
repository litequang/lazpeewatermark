import {validateUrl} from './core.mjs';
export const previewKey=id=>'lazpee-preview:'+id;
export function currentUrl(tab){return tab?.pendingUrl||tab?.url||'';}
export function ownsPreview(tab,rec,extensionBase){
 return !!rec&&rec.tabId===tab?.id&&typeof rec.blobUrl==='string'&&rec.blobUrl.startsWith('blob:'+extensionBase)&&(rec.viewerUrl ? rec.viewerUrl.startsWith(extensionBase+'viewer.html#')&&currentUrl(tab)===rec.viewerUrl : currentUrl(tab)===rec.blobUrl);
}
export function canApply(tab,source,rec,extensionBase){
 if(!tab?.active||!source)return false;
 try{if(validateUrl(currentUrl(tab))===validateUrl(source))return true;}catch{}
 try{return ownsPreview(tab,rec,extensionBase)&&validateUrl(rec.source)===validateUrl(source);}catch{return false;}
}
