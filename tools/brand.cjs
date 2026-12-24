// From the repo root, run node tools/brand.cjs with sharp installed.
// Paths are outlined, so the installed app never downloads a brand font.
const fs = require('node:fs');
const sharp = require('sharp');
const brand = require('../brand/identity.json');
const {nameParts, accent, glow, background, backlight, ink, symbol, wordmark} = brand;
// The app's own colour can differ from the logo's.
const app = brand.app || accent;
const name = nameParts.join('');
const read = path => fs.readFileSync(path, 'utf8');
const write = fs.writeFileSync;
const svg = (width,height,body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" fill-rule="evenodd">${body}</svg>`;
const mark = color => `<path fill="${color}" d="${symbol}"/>`;
const type = color => `<g fill="${color}" transform="translate(27 2) skewX(-21)">${wordmark.map(([x,d])=>`<path transform="translate(${x})" d="${d}"/>`).join('')}</g>`;
const full = (a,b) => svg(618,644,`<g transform="translate(63 0)">${mark(a)}</g><g transform="translate(0 572)">${type(b)}</g>`);
const horizontal = (a,b) => svg(840,180,`<g transform="scale(.338)">${mark(a)}</g><g transform="translate(205 54)">${type(b)}</g>`);
// Use the same theme tokens as the plate, including in light mode.
const header = horizontal('var(--mark,var(--acc))','var(--ink)').replace('<path fill="var(--mark,var(--acc))"','<path fill="var(--mark,var(--acc))" stroke="var(--rim,none)" stroke-width="15" stroke-linejoin="round" paint-order="stroke"').replace('<svg ',`<svg role="img" aria-label="${name}" `);
// The icon is the lit sign from the gym wall: icy letters, a deeper blue glow round them and a little of it on the wall behind.
const icon = (size,scale) => svg(size,size,`<defs><filter id="g" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="34"/></filter><radialGradient id="w"><stop offset="0" stop-color="${backlight}"/><stop offset="1" stop-color="${background}"/></radialGradient></defs><rect width="100%" height="100%" fill="url(#w)"/><g transform="translate(${size/2} ${size/2}) scale(${size*scale/532}) translate(-245.5 -266)"><g filter="url(#g)" opacity=".85">${mark(glow)}</g>${mark(accent)}</g>`);
async function build(){
  if(nameParts.length!==2 || !nameParts.every(p=>/^[A-Za-z0-9]+$/.test(p))) throw Error('Expected two alphanumeric name parts');
  write('brand/mark.svg',svg(491,532,mark(accent)));
  write('brand/logo.svg',full(accent,ink));
  write('brand/header.svg',horizontal(accent,ink));
  write('brand/wordmark.svg',svg(618,72,type(ink)));
  for(const color of ['black','white']) {
    write('brand/logo-'+color+'.svg',full(color,color));
    write('brand/mark-'+color+'.svg',svg(491,532,mark(color)));
  }
  const icons = [32,180,192,512,1024,'maskable'];
  for(const key of icons){
    const n=key==='maskable'?512:key;
    const scale=key==='maskable'?.60:n===32?.82:.684;
    await sharp(Buffer.from(icon(n*3,scale))).resize(n,n).flatten({background}).png().toFile('icon-'+key+'.png');
  }
  const mf=JSON.parse(read('manifest.webmanifest'));
  const prev=mf.name;
  mf.name=mf.short_name=name;
  mf.description=mf.description.replaceAll(prev,name);
  const rev=require('node:crypto').createHash('sha256').update(JSON.stringify(brand)+read(__filename)).digest('hex').slice(0,10);
  const asset = key => 'icon-'+key+'.png?v='+rev;
  mf.icons=[192,512,'maskable'].map(key=>{
    const n=key==='maskable'?512:key;
    return {src:asset(key),sizes:n+'x'+n,type:'image/png',purpose:key==='maskable'?'maskable':'any'};
  });
  write('manifest.webmanifest',JSON.stringify(mf,null,1)+'\n');
  const html=read('index.html').replaceAll(prev,name).replaceAll(prev.toUpperCase(),name.toUpperCase())
    .replace(/<div class="gl-word">.*?<\/div>/,`<div class="gl-word"><span>${nameParts[0]}</span><span>${nameParts[1]}</span></div>`)
    .replace(/i<\d+\?'#e3e6e7':ink/,`i<${nameParts[0].length}?'#e3e6e7':ink`)
    .replace(/<h1 id="ttl" class="logo">.*?<\/h1>/,`<h1 id="ttl" class="logo">${header}</h1>`)
    .replace(/sport:\["Sport","dark","#[\da-f]+"/i,`sport:["Sport","dark","${app}"`);
  const version = str=>str.replace(/((?:icon-(?:\d+|maskable)\.png|manifest\.webmanifest)\?v=)[\w-]+/g,(_,prefix)=>prefix+rev);
  const sw=read('sw.js').replaceAll(prev,name);
  const next=version(sw);
  let page=version(html);
  // the page and the service worker carry the same number, so an open app can tell when it is behind
  if(sw!==next) write('sw.js',next.replace(/gym-log-v(\d+)/,(_,v)=>{page=page.replace(/const BUILD=\d+/,'const BUILD='+(+v+1));return 'gym-log-v'+(+v+1)}));
  write('index.html',page);
}
build().catch(err=>{console.error(err);process.exitCode=1});
