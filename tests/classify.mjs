import fs from 'node:fs';import assert from 'node:assert/strict';
import {getDocument} from 'pdfjs-dist/legacy/build/pdf.mjs';
import {classify,validateUrl,clampRect} from '../extension/core.mjs';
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
for (const [name,expected] of [['tiktok',7],['shopee',79]]){
 const file=process.env['SAMPLE_'+name.toUpperCase()]; if(!file)continue;
 const d=await getDocument({data:new Uint8Array(fs.readFileSync(file)),isEvalSupported:false,disableFontFace:true,verbosity:0}).promise;
 const counts={};
 for(let i=1;i<=d.numPages;i++){const p=await d.getPage(i);const kind=classify((await p.getTextContent()).items.filter(x=>typeof x.str==='string'),p.getViewport({scale:1}));counts[kind]=(counts[kind]||0)+1;}
 await d.destroy();console.log(name,counts);assert.equal(Object.entries(counts).filter(([k])=>k.startsWith(name)).reduce((a,[k,v])=>a+v,0),expected);
}
console.log('PASS classification and URL checks');
