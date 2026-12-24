let outstanding=null;
export async function printPdfHere(pdfjs,data,report=()=>{}){
  if(outstanding)throw Error('Một lệnh in đang mở. Đóng hộp thoại in trước.');
  const doc=await pdfjs.getDocument({data:new Uint8Array(data),isEvalSupported:false,standardFontDataUrl:new URL('./vendor/standard_fonts/',import.meta.url).href,cMapUrl:new URL('./vendor/cmaps/',import.meta.url).href,cMapPacked:true}).promise;
  const urls=[];let frame=null,cleanupTimer=null;let cleaned=false;
  const clear=()=>{if(cleaned)return;cleaned=true;clearTimeout(cleanupTimer);frame?.remove();for(const u of urls)URL.revokeObjectURL(u);outstanding=null;};
  outstanding={clear};
  try{
    if(doc.numPages>100)throw Error('Lô quá 100 trang: dùng Mở PDF nội bộ (dự phòng).');
    let size=null,totalPixels=0;
    const imgs=[];
    for(let i=1;i<=doc.numPages;i++){
      const p=await doc.getPage(i),v=p.getViewport({scale:1}),hi=p.getViewport({scale:300/72});
      if(!size)size=[v.width,v.height];else if(Math.abs(size[0]-v.width)>.1||Math.abs(size[1]-v.height)>.1)throw Error('Lô có nhiều khổ giấy: dùng Mở PDF nội bộ (dự phòng).');
      totalPixels+=Math.ceil(hi.width)*Math.ceil(hi.height);if(totalPixels>300000000)throw Error('Lô quá lớn: dùng Mở PDF nội bộ (dự phòng).');
      const c=document.createElement('canvas');c.width=Math.ceil(hi.width);c.height=Math.ceil(hi.height);
      await p.render({canvasContext:c.getContext('2d',{alpha:false}),viewport:hi}).promise;
      const png=await new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('Không render được trang in')),'image/png'));
      const u=URL.createObjectURL(png);urls.push(u);imgs.push(u);c.width=c.height=0;p.cleanup();
      if(i%10===0||i===doc.numPages)report('Đang chuẩn bị in '+i+'/'+doc.numPages+' trang (300 DPI)…');
    }
    frame=document.createElement('iframe');frame.id='lazpee-print-frame';frame.setAttribute('aria-hidden','true');frame.style.cssText='position:fixed;left:-10000px;top:0;width:1px;height:1px;border:0;';document.body.append(frame);
    const d=frame.contentDocument;d.title='LazPee - Bản in nội bộ';
    const css=d.createElement('style');css.textContent='@page { size: '+size[0]+'pt '+size[1]+'pt; margin:0; } html,body{margin:0;padding:0;} img{display:block;width:'+size[0]+'pt;height:'+size[1]+'pt;page-break-after:always;break-after:page;object-fit:fill;} img:last-child{page-break-after:auto;break-after:auto;}';d.head.append(css);
    for(const url of imgs){const im=d.createElement('img');im.src=url;d.body.append(im);await im.decode();}
    await new Promise(r=>setTimeout(r,100));
    frame.contentWindow.addEventListener('afterprint',clear,{once:true});cleanupTimer=setTimeout(clear,10*60*1000);
    frame.contentWindow.focus();frame.contentWindow.print();
    report('Đã yêu cầu mở hộp thoại in. Chọn đúng khổ giấy / tỉ lệ 100%. Nếu không hiện, dùng Mở PDF nội bộ.');
  }catch(e){clear();throw e;}finally{await doc.destroy();}
}
