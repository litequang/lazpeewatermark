export const S3_HOST = 's3-ap-southeast-1.amazonaws.com';
export function validateUrl(value) {
  const u = new URL(value);
  if (u.protocol !== 'https:' || u.hostname !== S3_HOST || u.port || u.username || u.password || !/^\/sapo-sale-channels\/[a-z0-9_-]+\/\d+\/shipping_label\/[a-zA-Z0-9_-]+\.pdf$/.test(u.pathname)) throw Error('Chỉ nhận link PDF shipping_label của Sapo.');
  u.hash = '';
  return u.href;
}
export function norm(v) {return String(v).toLocaleLowerCase('vi').normalize('NFKD').replace(/\p{M}/gu,'').replace(/đ/g,'d').replace(/[^a-z0-9]/g,'');}
export function classify(items, viewport) {
  const line = item => viewport.convertToViewportPoint(item.transform[4],item.transform[5])[1]/viewport.height;
  const all = norm(items.map(i=>i.str).join(' '));
  const top = norm(items.filter(i=>line(i)<.17).map(i=>i.str).join(' '));
  const bottom = norm(items.filter(i=>line(i)>.85).map(i=>i.str).join(' '));
  const t = all.includes('tiktok') && bottom.includes('orderid') && bottom.includes('packageid');
  const s = top.includes('mavandon') && all.includes('madonhang') && !(bottom.includes('orderid') && bottom.includes('packageid'));
  if(t===s) return 'unknown';
  if(t) return 'tiktok';
  return bottom.includes('goi1900') && bottom.includes('giaohangtoanquoc')?'shopee-service':'shopee-other';
}
export const DEFAULT_FOOTER_TEXT = 'Túi Bánh Mì Hà Nội - Hotline: 0904689162\nĐẶT MẪU THƯƠNG HIỆU RIÊNG TỪ 5000 TÚI';
export const PRESET_VERSION=3;
export const DEFAULTS = {
  tiktok:{x:.035,y:.926,w:.93,h:.06,text:DEFAULT_FOOTER_TEXT,theme:'dark',enabled:true},
  'shopee-service':{x:.035,y:.926,w:.93,h:.06,text:DEFAULT_FOOTER_TEXT,theme:'dark',enabled:true},
  'shopee-other':{x:.035,y:.926,w:.93,h:.06,text:DEFAULT_FOOTER_TEXT,theme:'dark',enabled:true}
};
export const LABELS={tiktok:'TikTok', 'shopee-service':'Shopee • có chân trang dịch vụ','shopee-other':'Shopee • mẫu chân trang khác',unknown:'Chưa xác định'};
export function clampRect(r){
  const n=(x,a,b)=>Math.max(a,Math.min(b,Number.isFinite(+x)?+x:a));
  const x=n(r.x,0,.95),y=n(r.y,0,.95);
  return {x,y,w:n(r.w,.03,1-x),h:n(r.h,.025,1-y)};
}

// Capture only a top-level GET navigation to the exact Sapo shipping-label path.
// Fetch/XHR (PDF bytes), other S3 objects and other PDF viewers are unaffected.
export const SAPO_PATTERN=String.raw`^(https://s3-ap-southeast-1\.amazonaws\.com/sapo-sale-channels/[a-z0-9_-]+/[0-9]+/shipping_label/[A-Za-z0-9_-]+\.pdf(\?[^#]*)?)$`;
export const AUTO_RULE_ID=101;
export function redirectRule(editorUrl){
  return {id:AUTO_RULE_ID,priority:1,action:{type:'redirect',redirect:{regexSubstitution:editorUrl+'#source=\\1'}},condition:{regexFilter:SAPO_PATTERN,isUrlFilterCaseSensitive:true,resourceTypes:['main_frame'],requestMethods:['get']}};
}
export function sourceFromHash(hash) {
  if(!hash.startsWith('#source='))return null;
  return validateUrl(hash.slice(8));
}
export function migratePresets(saved,version) {
  const result=structuredClone(DEFAULTS);
  const shared=saved?.tiktok??saved?.['shopee-service']??saved?.['shopee-other'];
  const text=version>=3?String(shared?.text??DEFAULT_FOOTER_TEXT).slice(0,160):DEFAULT_FOOTER_TEXT;
  const theme=shared?.theme==='light'?'light':'dark';
  for(const k of Object.keys(DEFAULTS)){
    const prior=saved?.[k];
    result[k]={...DEFAULTS[k],...(prior&&version>=1?clampRect(prior):{}),text,theme,
      enabled:prior&&!(k==='shopee-other'&&!(version>=2))?!!prior.enabled:DEFAULTS[k].enabled};
  }
  return result;
}
