/* The barcode reader behind food/scan.js. To build it again: npm i @zxing/library@0.21.3 esbuild, then
   npx esbuild tools/food/scan-src.js --bundle --minify --format=iife --target=safari16 --outfile=food/scan.js */
import RGBLuminanceSource from '@zxing/library/esm/core/RGBLuminanceSource';
import BinaryBitmap from '@zxing/library/esm/core/BinaryBitmap';
import HybridBinarizer from '@zxing/library/esm/core/common/HybridBinarizer';
import GlobalHistogramBinarizer from '@zxing/library/esm/core/common/GlobalHistogramBinarizer';
import EAN13Reader from '@zxing/library/esm/core/oned/EAN13Reader';
import EAN8Reader from '@zxing/library/esm/core/oned/EAN8Reader';
import UPCEReader from '@zxing/library/esm/core/oned/UPCEReader';
import DecodeHintType from '@zxing/library/esm/core/DecodeHintType';
const hints=new Map([[DecodeHintType.TRY_HARDER,true]]);
const readers=[new EAN13Reader(),new EAN8Reader(),new UPCEReader()];
// Grey levels in, the digits under the bars out, or null.
self.BPScan=(grey,w,h)=>{
 const src=new RGBLuminanceSource(grey,w,h);
 for(const B of [GlobalHistogramBinarizer,HybridBinarizer])for(const r of readers)try{const t=r.decode(new BinaryBitmap(new B(src)),hints).getText();if(/^\d{8,13}$/.test(t))return t}catch(e){}
 return null;
};
