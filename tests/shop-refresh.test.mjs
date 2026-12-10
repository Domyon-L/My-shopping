import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {boot} from './helpers.mjs';
import {filterCatalog,freshState} from '../dist/catalog-core.mjs';
const reviewed=JSON.parse(fs.readFileSync('catalog/reviewed-catalog.json','utf8'));
const {items}=reviewed;

// Documented prices expire 30 days after the check date, so the documented-only
// value pool is empty once the batch goes stale. The homepage value section must
// fall back to the 100-yuan channel (which includes dated historical references,
// labelled as such) instead of leaving a blank area. The batch was re-verified
// on 2026-12-10, so the stale date used here is 31 days after that check.
test('value picks fall back to historical references once documented prices expire',()=>{
 const now=new Date('2027-01-10T12:00:00+08:00');
 assert.equal(filterCatalog(items,{...freshState(),scope:'documented',max:100},[],now).length,0);
 const xs=filterCatalog(items,{...freshState(),valueMode:'hundred'},[],now);
 assert(xs.length>0);
 assert(xs.every(x=>x.price.max<=100));
 assert(xs.slice(0,3).every(x=>x.price.kind==='historical'));
});

test('value section shows historical picks and brand section hides when no brand pick is current',()=>{
 const historicalOnly={meta:reviewed.meta,items:items.filter(x=>x.price.kind==='historical')};
 const b=boot({},{catalog:historicalOnly});try{
  const {$,w}=b;
  assert.equal($('#valuePicks').children.length,3);
  assert.equal($('.value-spotlight').hidden,false);
  assert.equal($('#valuePicks').children[0].querySelector('.pick-label').textContent,'¥100 以内 · 历史参考价');
  assert.equal($('.brand-spotlight').hidden,true);
  assert.deepEqual(b.errors,[]);
 }finally{b.dom.window.close();}
});

test('product cards render merchant photos where the catalog has one',()=>{
 const b=boot();try{
  const {$,w}=b;
  // Cards without a photo keep the imageless layout (no placeholder).
  const plain=[...w.document.querySelectorAll('#products .product-card')].filter(c=>!c.querySelector('.product-picture'));
  assert(plain.length>0);
  $('#search').value='凝胶中性墨水圆珠笔芯';
  $('#search').dispatchEvent(new w.Event('input',{bubbles:true}));
  b.advance(200);
  const card=w.document.querySelector('#products .product-card[data-product="2135"]');
  assert(card,'expected the MUJI pen refill card in the results');
  const img=card.querySelector('.product-picture img');
  assert(img,'expected a merchant photo on the card');
  assert(img.src.includes('muji.com.cn'));
  assert.equal(img.getAttribute('loading'),'lazy');
  assert.equal(img.getAttribute('decoding'),'async');
  assert.deepEqual(b.errors,[]);
 }finally{b.dom.window.close();}
});

test('a merchant photo that fails to load falls back to the type icon',()=>{
 const b=boot();try{
  const {$,w}=b;
  $('#search').value='凝胶中性墨水圆珠笔芯';
  $('#search').dispatchEvent(new w.Event('input',{bubbles:true}));
  b.advance(200);
  const card=w.document.querySelector('#products .product-card[data-product="2135"]');
  const img=card.querySelector('.product-picture img');
  assert(img);
  img.dispatchEvent(new w.Event('error'));
  assert.equal(card.querySelector('.product-picture img'),null);
  assert.equal(card.querySelector('.product-picture').classList.contains('has-photo'),false);
  assert(card.querySelector('.product-picture .media-fallback svg'));
  assert.deepEqual(b.errors,[]);
 }finally{b.dom.window.close();}
});

test('returning visitors go straight to the shop',()=>{
 const b=boot({'domyon-visited':'true'},{entry:true});try{
  const {$,w}=b;
  assert.equal($('#storefront').hidden,false);
  assert.equal($('#entryScreen').hidden,true);
  assert(w.document.body.classList.contains('shop-active'));
  assert.deepEqual(b.errors,[]);
 }finally{b.dom.window.close();}
});

test('header category menu lists the same types as the rail and starts a fresh browse',()=>{
 const b=boot();try{
  const {$,w,click}=b;
  assert.equal($('#categoryMenu').hidden,true);
  click('#categoryMenuButton');
  assert.equal($('#categoryMenu').hidden,false);
  assert.equal($('#categoryMenuButton').getAttribute('aria-expanded'),'true');
  const menuTypes=[...w.document.querySelectorAll('#categoryMenu button')].map(x=>x.dataset.menuType);
  const railTypes=[...w.document.querySelectorAll('#categories button')].map(x=>x.dataset.type);
  assert.deepEqual(menuTypes,railTypes);
  assert(menuTypes.includes('学习办公'));
  click('#categoryMenu [data-menu-type="学习办公"]');
  assert.equal($('#categoryMenu').hidden,true);
  assert.equal($('#breadcrumb').textContent,'学习办公');
  const railCount=w.document.querySelector('#categories [data-type="学习办公"] small').textContent;
  assert.equal($('#resultCount').textContent,railCount+' 件');
  click('#categoryMenuButton');
  w.document.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
  assert.equal($('#categoryMenu').hidden,true);
  assert.deepEqual(b.errors,[]);
 }finally{b.dom.window.close();}
});

test('built entry has one bundled stylesheet and Open Graph tags',()=>{
 const html=fs.readFileSync('dist/index.html','utf8');
 const links=[...html.matchAll(/<link rel="stylesheet"[^>]*>/g)];
 assert.equal(links.length,1);
 assert(links[0][0].includes('bundle.'));
 const bundle=links[0][0].match(/bundle\.([a-f0-9]+)\.css/);
 assert(bundle&&fs.existsSync('dist/assets/bundle.'+bundle[1]+'.css'));
 assert(html.includes('<meta property="og:title" content="精品之城">'));
 assert(html.includes('<meta property="og:description"'));
 assert(html.includes('<meta property="og:type" content="website">'));
 const ogImage=html.match(/<meta property="og:image" content="([^"]+)">/);
 assert(ogImage);
 // The build uses the PNG brand card when dist/og-image.png is present and
 // falls back to the SVG mark when it is absent (the PNG cannot travel
 // through the text-only sync); either fingerprinted asset is a valid image.
 assert(ogImage[1].startsWith('https://domyon-l.github.io/My-shopping/assets/'));
 assert(/og-image\.[a-f0-9]+\.png$|domyon-mark\.[a-f0-9]+\.svg$/.test(ogImage[1]));
 assert(fs.existsSync('dist/assets/'+ogImage[1].split('/assets/')[1]));
});
