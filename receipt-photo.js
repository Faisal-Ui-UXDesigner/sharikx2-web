import {RECEIPT_MAX_BYTES,verifiedReceiptBlob,receiptError} from './receipt.js';

export async function prepareReceiptPhoto(file){
 const header=new Uint8Array(await file.slice(0,32).arrayBuffer());
 const signature=String.fromCharCode(...header);
 const heif=signature.slice(4,8)==='ftyp'&&/(heic|heix|hevc|hevx|mif1|msf1)/.test(signature.slice(8));
 if(!heif)return verifiedReceiptBlob(file);
 if(file.size>25*1024*1024)throw receiptError('PHOTO_TOO_LARGE','اختر صورة HEIC أصغر من 25 ميجابايت.');
 const url=URL.createObjectURL(file),image=new Image();
 try{
  image.src=url;
  await image.decode();
  const {naturalWidth:width,naturalHeight:height}=image;
  if(!width||!height)throw Error();
  const scale=Math.min(1,2048/Math.max(width,height)),canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(width*scale));canvas.height=Math.max(1,Math.round(height*scale));
  const context=canvas.getContext('2d');
  context.fillStyle='#fff';context.fillRect(0,0,canvas.width,canvas.height);
  context.drawImage(image,0,0,canvas.width,canvas.height);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.88));
  if(!blob||blob.size>RECEIPT_MAX_BYTES)throw Error();
  return await verifiedReceiptBlob(blob);
 }catch{throw receiptError('PHOTO_CONVERSION_FAILED','تعذر تحويل HEIC على هذا المتصفح. التقط صورة جديدة أو اختر JPEG أو PNG.');}
 finally{URL.revokeObjectURL(url);}
}
