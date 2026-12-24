import {AUTO_RULE_ID,migratePresets} from './core.mjs';
export async function configureAuto(enabled){
  // Clean up the previous version's redirect. Now the original PDF stays in its own tab.
  await chrome.declarativeNetRequest.updateDynamicRules({removeRuleIds:[AUTO_RULE_ID]});
  await chrome.storage.local.set({autoCapture:enabled});
  return enabled;
}
export async function restoreSettings(){
  const {presets,presetVersion,autoCapture}=await chrome.storage.local.get(['presets','presetVersion','autoCapture']);
  if(presetVersion!==1)await chrome.storage.local.set({presets:migratePresets(presets,presetVersion),presetVersion:1});
  await chrome.sidePanel.setPanelBehavior({openPanelOnActionClick:true});
  return configureAuto(autoCapture!==false);
}
