import {norm} from './core.mjs';
// Only direct TikTok destinations. No shortened URLs, redirects, arbitrary QR images or external contact URLs.
export function validateTikTokShopUrl(input){
 const u=new URL(String(input).trim());
 if(u.protocol!=='https:'||u.port||u.username||u.password||u.search||u.hash)throw Error('Dùng link TikTok công khai trực tiếp, không có tham số/chuyển hướng.');
 if(!['www.tiktok.com','tiktok.com','shop.tiktok.com'].includes(u.hostname))throw Error('Chỉ nhận liên kết chính chủ trên TikTok.');
 const profile=/^\/@[A-Za-z0-9_.]{2,24}\/?$/.test(u.pathname);
 const shop=/^\/(?:shop|view\/shop)\/[A-Za-z0-9_/-]{2,70}\/?$/.test(u.pathname);
 if(!profile&&!shop)throw Error('Dán link hồ sơ @shop hoặc đường dẫn shop trực tiếp trên TikTok.');
 return u.href;
}
const anchors=[['nhanuudaiden40tr',64.67,247.37],['vndkhimoshopmoi',64.67,256.22],['trentiktok',64.67,265.07],['quetqrngay',64.67,273.92]];
// Exact known layout only; the adjacent logistics QR and weight/ID fields are excluded.
export function knownPromo(items,viewport,kind){
 if(kind!=='tiktok'||Math.abs(viewport.width-298)>0.3||Math.abs(viewport.height-420)>0.3)return null;
 const matched=anchors.every(([term,x,y])=>items.some(i=>{if(!i.str||norm(i.str)!==term)return false;const [ix,iy]=viewport.convertToViewportPoint(i.transform[4],i.transform[5]);return Math.abs(ix-x)<1.5&&Math.abs(iy-y)<1.5;}));
 if(!matched)return null;
 return {x:17.5/298,y:233.4/420,w:126.4/298,h:47.95/420};
}
export function paintPromo(ctx,r,w,h,link,outline=false){
 const url=validateTikTokShopUrl(link);const qr=globalThis.qrcode(0,'M');qr.addData(url);qr.make();
 const x=r.x*w,y=r.y*h,rw=r.w*w,rh=r.h*h;
 ctx.fillStyle='#fff';ctx.fillRect(x,y,rw,rh);ctx.save();ctx.beginPath();ctx.rect(x,y,rw,rh);ctx.clip();
 const n=qr.getModuleCount(),quiet=4,square=Math.min(rh*.95,rw*.37);
 const mod=Math.max(1,Math.floor(square/(n+quiet*2))),side=mod*(n+quiet*2);
 const qx=Math.ceil(x+rh*.025+(square-side)/2),qy=Math.ceil(y+(rh-side)/2);
 ctx.fillStyle='#000';for(let row=0;row<n;row++)for(let col=0;col<n;col++)if(qr.isDark(row,col))ctx.fillRect(qx+(col+quiet)*mod,qy+(row+quiet)*mod,mod,mod);
 const tx=x+rw*.39,tw=rw*.59,cx=tx+tw/2,lines=['ĐẶT MẪU RIÊNG','Quét QR vào TikTok Shop','Nhắn Shop để đặt mẫu','PHIẾU NỘI BỘ'];
 let size=Math.min(rh*.19,tw*.12);ctx.textAlign='center';ctx.textBaseline='middle';
 for(const line of lines){ctx.font='bold '+size+'px Arial';while(ctx.measureText(line).width>tw*.96&&size>2){size*=.92;ctx.font='bold '+size+'px Arial';}}
 lines.forEach((line,i)=>{ctx.font=(i===0||i===3?'bold ':'')+size+'px Arial';ctx.fillText(line,cx,y+rh*(i+.5)/4);});
 ctx.restore();if(outline){ctx.strokeStyle='#16a77e';ctx.lineWidth=2;ctx.strokeRect(x,y,rw,rh);}
}
