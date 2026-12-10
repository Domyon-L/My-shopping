import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
const template=fs.readFileSync('catalog/index.template.html','utf8');
const pet=fs.readFileSync('catalog/pet-preserved.html','utf8');
if(!template.includes('{{PET}}'))throw new Error('Missing pet placeholder');
if(!template.includes('{{OG_IMAGE_TAGS}}'))throw new Error('Missing OG image placeholder');
// Keep editable sources stable; publish content-addressed assets so phones and
// desktops never reuse the previous release's scripts or styles after a reload.
const assetDir='dist/assets';
fs.rmSync(assetDir,{recursive:true,force:true});
fs.mkdirSync(assetDir,{recursive:true});
// One stylesheet instead of twelve render-blocking files. The bundle keeps
// the template's cascade order (refresh styles last); @charset may only
// appear once, at the top of the bundle, and the sources contain no url()
// references, so plain concatenation preserves the cascade.
const CSS_ORDER=['pet.css','app.css','cosmic.css','storefront.css','tech.css','refined.css','discovery.css','cyber.css','galactic.css','navigation.css','planet-goods.css','ui-upgrade.css','shop-refresh.css'];
let bundle='';
for(const name of CSS_ORDER){
  let css=fs.readFileSync('dist/'+name,'utf8');
  if(css.charCodeAt(0)===0xFEFF)css=css.slice(1);
  css=css.replace(/@charset\s+"[^"]*";/g,'');
  if(/@import/i.test(css))throw new Error('CSS bundle cannot contain @import: '+name);
  bundle+='/* '+name+' */\n'+css.trimEnd()+'\n';
}
fs.writeFileSync('dist/bundle.css','@charset "UTF-8";\n'+bundle);
const assets=new Map(),pending=new Set();
function fingerprint(name){
  if(assets.has(name))return assets.get(name);
  if(pending.has(name))throw new Error('Circular static dependency: '+name);
  if(path.basename(name)!==name)throw new Error('Unsupported asset path: '+name);
  pending.add(name);
  let content=fs.readFileSync('dist/'+name,'utf8');
  if(name.endsWith('.mjs'))content=content.replace(/(\b(?:from\s*|import\s*)['"])\.\/([^'"]+)(['"])/g,(_,prefix,dependency,suffix)=>prefix+'./'+fingerprint(dependency)+suffix);
  const ext=path.extname(name),hash=createHash('sha256').update(content).digest('hex').slice(0,12);
  const output=name.slice(0,-ext.length)+'.'+hash+ext;
  fs.writeFileSync(assetDir+'/'+output,content);
  pending.delete(name);assets.set(name,output);return output;
}
function fingerprintBinary(name){
  if(assets.has(name))return assets.get(name);
  if(path.basename(name)!==name)throw new Error('Unsupported asset path: '+name);
  const content=fs.readFileSync('dist/'+name);
  const ext=path.extname(name),hash=createHash('sha256').update(content).digest('hex').slice(0,12);
  const output=name.slice(0,-ext.length)+'.'+hash+ext;
  fs.writeFileSync(assetDir+'/'+output,content);
  assets.set(name,output);return output;
}
let ogImageTags;
if(fs.existsSync('dist/og-image.png')){
  const ogImage=fingerprintBinary('og-image.png');
  ogImageTags='<meta property="og:image" content="https://domyon-l.github.io/My-shopping/assets/'+ogImage+'">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">';
}else{
  // push-files cannot carry binaries, so a fresh checkout may not have the
  // brand card yet. Fall back to the existing SVG mark so the build still
  // succeeds; the PNG is used whenever it is present.
  console.warn('og-image.png missing; falling back to domyon-mark.svg for og:image');
  const mark=fingerprint('domyon-mark.svg');
  ogImageTags='<meta property="og:image" content="https://domyon-l.github.io/My-shopping/assets/'+mark+'">';
}
const html=template.replace('{{PET}}',pet).replace('{{OG_IMAGE_TAGS}}',ogImageTags).replace(/((?:src|href)=["'])\.\/([^"']+)(["'])/g,(_,prefix,name,suffix)=>prefix+'./assets/'+fingerprint(name)+suffix);
fs.writeFileSync('dist/index.html','\ufeff'+html);
console.log('Built Chinese UTF-8 entry and '+assets.size+' versioned assets');
