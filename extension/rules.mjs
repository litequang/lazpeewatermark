import {AUTO_RULE_ID,redirectRule,migratePresets} from './core.mjs';
export async function configureAuto(enabled){
  const addRules=enabled?[redirectRule(chrome.runtime.getURL('editor.html'))]:[];
  await chrome.declarativeNetRequest.updateDynamicRules({removeRuleIds:[AUTO_RULE_ID],addRules});
  await chrome.storage.local.set({autoCapture:enabled});
  return enabled;
}
export async function restoreSettings(){
  const {presets,presetVersion,autoCapture}=await chrome.storage.local.get(['presets','presetVersion','autoCapture']);
  if(presetVersion!==1)await chrome.storage.local.set({presets:migratePresets(presets,presetVersion),presetVersion:1});
  return configureAuto(autoCapture!==false);
}
