import fs from 'node:fs';import assert from 'node:assert/strict';
import {getDocument} from 'pdfjs-dist/legacy/build/pdf.mjs';
import {classify,validateUrl,clampRect,redirectRule,sourceFromHash,SAPO_PATTERN,migratePresets,DEFAULTS} from '../extension/core.mjs';
import {PDFDocument,StandardFonts} from 'pdf-lib';
const v={height:100,convertToViewportPoint:(x,y)=>[x,100-y]};
const it=(str,y)=>({str,transform:[1,0,0,1,0,y]});
assert.equal(classify([it('TikTok',50),it('Order ID',5),it('Package ID',4)],v),'tiktok');
assert.equal(classify([it('Mã vận đơn',95),it('Mã đơn hàng',60),it('Gọi 1900',4),it('Giao hàng toàn quốc',2)],v),'shopee-service');
assert.equal(classify([it('Shopee',50)],v),'unknown');
assert.equal(classify([it('TikTok',50),it('Package ID',4)],v),'unknown');
assert.throws(()=>validateUrl('https://evil.example/test.pdf'));
assert.throws(()=>validateUrl('https://s3-ap-southeast-1.amazonaws.com/other/foo.pdf'));
assert.ok(validateUrl('https://s3-ap-southeast-1.amazonaws.com/sapo-sale-channels/shopee/123/shipping_label/sample.pdf'));
assert.ok(clampRect({x:.9,y:.9,w:.5,h:.5}).w<=.1);
const url='https://s3-ap-southeast-1.amazonaws.com/sapo-sale-channels/shopee/123/shipping_label/sample.pdf?x=abc%20z';
assert.match(url,new RegExp(SAPO_PATTERN));assert.equal(sourceFromHash('#source='+url),url);
assert.doesNotMatch('https://s3-ap-southeast-1.amazonaws.com/another-bucket/test.pdf',new RegExp(SAPO_PATTERN));
assert.doesNotMatch('https://s3-ap-southeast-1.amazonaws.com.evil.test/sapo-sale-channels/shopee/123/shipping_label/sample.pdf',new RegExp(SAPO_PATTERN));
const rule=redirectRule('chrome-extension://fake/editor.html');assert.deepEqual(rule.condition.resourceTypes,['main_frame']);assert.deepEqual(rule.condition.requestMethods,['get']);
assert.equal(rule.action.redirect.regexSubstitution,'chrome-extension://fake/editor.html#source='+String.raw`\1`);
const old=migratePresets({tiktok:{x:.2,y:.9,w:.5,h:.04,text:'saved',enabled:true}},undefined);
assert.equal(old.tiktok.y,.926);assert.equal(old.tiktok.h,.06);assert.equal(old.tiktok.text,DEFAULTS.tiktok.text);assert.equal(migratePresets({tiktok:{...old.tiktok,y:.8}},1).tiktok.y,.8);
assert.equal(DEFAULTS['shopee-other'].enabled,true);
assert.equal(migratePresets({'shopee-other':{...DEFAULTS['shopee-other'],enabled:false}},1)['shopee-other'].enabled,true);
assert.equal(migratePresets({'shopee-other':{...DEFAULTS['shopee-other'],enabled:false}},2)['shopee-other'].enabled,false);
for(const r of Object.values(DEFAULTS)){assert.equal(r.theme,'dark');assert.equal(r.text,'Túi Bánh Mì Hà Nội - Hotline: 0904689162\nĐẶT MẪU THƯƠNG HIỆU RIÊNG TỪ 5000 TÚI');}
assert.equal(migratePresets({tiktok:{...old.tiktok,text:'THÔNG TIN SHOP'}},1).tiktok.text,DEFAULTS.tiktok.text);
assert.equal(migratePresets({tiktok:{...old.tiktok,theme:'light'}},1).tiktok.theme,'light');
assert.equal(migratePresets({tiktok:{...old.tiktok,theme:'invalid'}},1).tiktok.theme,'dark');
const synced=migratePresets({tiktok:{...DEFAULTS.tiktok,text:'Shared',theme:'light'},'shopee-other':{...DEFAULTS['shopee-other'],text:'Different',enabled:false,x:.1}},3);
assert.equal(synced['shopee-other'].text,'Shared');assert.equal(synced['shopee-other'].theme,'light');assert.equal(synced['shopee-other'].enabled,false);assert.equal(synced['shopee-other'].x,.1);

for (const [name,expected] of [['tiktok',7],['shopee',79]]){
 const file=process.env['SAMPLE_'+name.toUpperCase()]; if(!file)continue;
 const d=await getDocument({data:new Uint8Array(fs.readFileSync(file)),isEvalSupported:false,disableFontFace:true,verbosity:0}).promise;
 const counts={};
 for(let i=1;i<=d.numPages;i++){const p=await d.getPage(i);const kind=classify((await p.getTextContent()).items.filter(x=>typeof x.str==='string'),p.getViewport({scale:1}));counts[kind]=(counts[kind]||0)+1;}
 await d.destroy();console.log(name,counts);assert.equal(Object.entries(counts).filter(([k])=>k.startsWith(name)).reduce((a,[k,v])=>a+v,0),expected);
}
console.log('PASS classification and URL checks');
const manifest=JSON.parse(fs.readFileSync(new URL('../extension/manifest.json',import.meta.url),'utf8'));
for(const [size,icon] of Object.entries(manifest.icons)){
 const png=fs.readFileSync(new URL('../extension/'+icon,import.meta.url));
 assert.equal(png.subarray(1,4).toString(),'PNG');
 assert.equal(png.readUInt32BE(16),Number(size));assert.equal(png.readUInt32BE(20),Number(size));
}
for(const [size,icon] of Object.entries(manifest.action.default_icon))assert.equal(manifest.icons[size],icon);
console.log('PASS Chrome icon sizes and manifest references');

const {canApply,ownsPreview}=await import('../extension/preview.mjs');
const ex='chrome-extension://abc/',source='https://s3-ap-southeast-1.amazonaws.com/sapo-sale-channels/shopee/123/shipping_label/sample.pdf',blob='blob:'+ex+'123';
const rec={tabId:4,source,blobUrl:blob};
assert.ok(canApply({id:4,active:true,url:source},source,null,ex));
assert.ok(canApply({id:4,active:true,url:blob},source,rec,ex));
assert.equal(canApply({id:4,active:true,url:blob,pendingUrl:'https://example.com/'},source,rec,ex),false);
assert.equal(ownsPreview({id:5,active:true,url:blob},rec,ex),false);
assert.equal(canApply({id:4,active:false,url:source},source,null,ex),false);
console.log('PASS same-tab preview guards');
const {knownPromo,validateTikTokShopUrl}=await import('../extension/promo.mjs');
assert.equal(validateTikTokShopUrl('https://www.tiktok.com/@sample_shop'),'https://www.tiktok.com/@sample_shop');
assert.throws(()=>validateTikTokShopUrl('https://zalo.me/0900000000'));
assert.throws(()=>validateTikTokShopUrl('https://www.tiktok.com.evil.test/@sample_shop'));
assert.throws(()=>validateTikTokShopUrl('https://www.tiktok.com/@sample_shop?url=https://zalo.me'));
const promoViewport={width:298,height:420,convertToViewportPoint:(x,y)=>[x,y]};
const promoItems=[['Nhan uu dai den 40Tr',247.37],['VND khi mo shop moi',256.22],['tren TikTok.',265.07],['Quet QR ngay!',273.92]].map(([str,y])=>({str,transform:[1,0,0,1,64.67,y]}));
assert.ok(knownPromo(promoItems,promoViewport,'tiktok'));
assert.equal(knownPromo(promoItems,promoViewport,'shopee-service'),null);
assert.equal(knownPromo(promoItems.slice(1),promoViewport,'tiktok'),null);
assert.equal(knownPromo(promoItems,{...promoViewport,width:300},'tiktok'),null);
if(process.env.SAMPLE_TIKTOK){const d=await getDocument({data:new Uint8Array(fs.readFileSync(process.env.SAMPLE_TIKTOK)),isEvalSupported:false,disableFontFace:true,verbosity:0}).promise;let good=0;for(let n=1;n<=d.numPages;n++){const p=await d.getPage(n),v=p.getViewport({scale:1}),it=(await p.getTextContent()).items; if(knownPromo(it,v,classify(it.filter(x=>typeof x.str==='string'),v)))good++;}console.log('Actual TikTok promo match',good,'/',d.numPages);assert.equal(good,d.numPages);await d.destroy();}
console.log('PASS exact promo anchor and direct TikTok URL guards');
