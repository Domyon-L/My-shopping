import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {boot} from './helpers.mjs';
import {normalizePlanetGoods,filterPlanetGoods,featuredPlanetGoods,planetCount} from '../dist/planet-goods-core.mjs';
import {isListed} from '../dist/catalog-core.mjs';
const config=JSON.parse(fs.readFileSync('catalog/planet-goods.json','utf8'));
const {items}=JSON.parse(fs.readFileSync('catalog/reviewed-catalog.json','utf8'));
const data=normalizePlanetGoods(config,items);

test('planet goods configuration is editable and does not invent product identity',()=>{
 assert.equal(config.schema_version,1);
 assert.equal(planetCount(data).entries,8);
 assert.equal(planetCount(data).collections,2);
 assert.equal(planetCount(data).bound,4);
 assert.deepEqual(data.invalidProductIds,[]);
 assert(config.sourcePolicy.includes('2026-11-25'));
 assert.deepEqual(config.platformRules['身体护肤'],['京东','淘宝']);
 assert(data.entries.every(x=>x.platforms.length===2&&x.platforms[0]==='京东'&&x.platforms[1]==='淘宝'));
 assert.equal(config.collections.flatMap(c=>c.items).filter(x=>x.sourceCheckedAt==='2026-11-25').length,8);
 assert(data.entries.filter(x=>x.sourceURL).length>=6);
 for(const entry of data.entries){
  assert(typeof entry.label==='string'&&entry.label.length);
  assert('image' in entry&&'actionURL' in entry&&'note' in entry,'missing customisation slot: '+entry.id);
  if(entry.actionURL)assert(entry.actionURL.startsWith('https://'));
  if(entry.image)assert(entry.image.startsWith('https://'));
  if(entry.product)assert(items.some(x=>x.id===entry.product.id));
  else assert.equal(entry.badge,'待关联商品');
 }
 const changed=structuredClone(config);
 changed.collections[0].items[0].productId=999999;
 changed.collections[0].items[0].actionUrl='javascript:alert(1)';
 const checked=normalizePlanetGoods(changed,items);
 assert(checked.invalidProductIds.includes(999999));
 assert.equal(checked.entries.find(x=>x.id==='yz-barrier-cream').product,null);
 assert.equal(checked.entries.find(x=>x.id==='yz-barrier-cream').actionURL,'');
});

test('purchase platforms follow category rules and single-item overrides win',()=>{
 const custom=structuredClone(config);
 custom.collections.push({id:'clothes',title:'衣服穿戴',platformCategory:'衣服穿戴',description:'',items:[{id:'shoe',label:'测试鞋',note:'',tags:['衣服穿戴'],productId:null,searchQuery:'鞋'}]});
 custom.collections.push({id:'components',title:'电子元件',platformCategory:'电子电器',description:'',items:[{id:'mcu1',label:'测试元件',note:'',tags:[],productId:null,searchQuery:'元件'}]});
 const resolved=normalizePlanetGoods(custom,items);
 assert.deepEqual(resolved.entries.find(x=>x.id==='shoe').platforms,['拼多多','淘宝']);
 assert.deepEqual(resolved.entries.find(x=>x.id==='mcu1').platforms,['拼多多','京东']);
 const override=structuredClone(custom);override.collections.at(-2).items[0].platforms=['淘宝'];
 assert.deepEqual(normalizePlanetGoods(override,items).entries.find(x=>x.id==='shoe').platforms,['淘宝']);
 const unsafe=structuredClone(config);unsafe.collections[0].items[0].sourceUrl='javascript:alert(1)';
 assert.equal(normalizePlanetGoods(unsafe,items).entries[0].sourceURL,'');
});

test('tag filters and featured cards follow configuration order',()=>{
 assert.equal(filterPlanetGoods(data,'面霜类').length,4);
 assert.equal(filterPlanetGoods(data,'护手霜类').length,4);
 assert.equal(filterPlanetGoods(data,'保湿').length,8);
 const featured=featuredPlanetGoods(data,4);
 assert.equal(featured.length,4);
 assert(featured.every(x=>x.recommended===true));
 assert.equal(new Set(featured.map(x=>x.id)).size,4);
 assert.deepEqual(featuredPlanetGoods(data,2).map(x=>x.id),featured.slice(0,2).map(x=>x.id));
 const shorter=structuredClone(config);shorter.meta.featuredLimit=2;
 assert.equal(featuredPlanetGoods(normalizePlanetGoods(shorter,items)).length,2);
});

test('home cards filter by tag, open bound details and search unbound names',()=>{
 const b=boot();try{
  const {$,w,click}=b;
  assert.equal($('#planetSpotlightTitle').textContent,config.meta.title);
  assert.equal(w.document.querySelectorAll('#planetGoods .planet-card').length,4);
  assert($('#planetGoods [data-planet-entry="loccitane-shea"]'));
  assert($('#planetGoods [data-planet-entry="yz-barrier-cream"] .planet-platforms').textContent.includes('京东 / 淘宝'));
  assert($('#planetGoods [data-planet-entry="yz-barrier-cream"] .planet-source').getAttribute('href').startsWith('https://'));
  assert($('#planetGoods [data-planet-entry="yz-barrier-cream"] .planet-source-note').textContent.includes('2026-11-25')||$('#planetNote').textContent.includes('2026-11-25'));
  click('#planetTags [data-planet-tag="护手霜类"]');
  assert.equal(w.document.querySelectorAll('#planetGoods .planet-card').length,4);
  assert([...w.document.querySelectorAll('#planetGoods .planet-card')].every(x=>x.textContent.includes('护手霜类')));
  click('#planetGoods [data-planet-entry="loccitane-shea"] [data-detail]');
  assert($('#detailDialog').open);
  assert($('#detailTitle').textContent.includes('乳木果护手霜'));
  click('[data-close="detailDialog"]');
  click('.planet-explore');
  assert($('#planetDialog').open);
  assert.equal(w.document.querySelectorAll('#planetDialogContent .planet-card').length,4);
  click('#planetDialogTags [data-planet-tag="护手霜类"]');
  assert.equal(w.document.querySelectorAll('#planetDialogContent .planet-card').length,4);
  assert.equal(w.document.querySelectorAll('#planetDialogContent [data-planet-collection="face-cream"]').length,0);
  click('#planetDialogContent [data-planet-entry="nivea-hand-cream"] [data-planet-search]');
  assert(!$('#planetDialog').open);
  assert.equal($('#search').value,'妮维雅 护手霜');
  assert(Number.parseInt($('#resultCount').textContent,10)>0);
  assert.deepEqual(b.errors,[]);
 }finally{b.dom.window.close();}
});

test('planet entries stay reachable from hero, sidebar and the phone dock',()=>{
 const b=boot({}, {width:320});try{
  const {$,w,click}=b;
  assert($('.hero-shortcuts [data-planet-open]'));
  assert($('#categoryRail [data-planet-open]'));
  assert($('.mobile-dock [data-planet-open]'));
  click('.mobile-dock [data-planet-open]');
  assert($('#planetDialog').open);
  click('[data-close="planetDialog"]');
  click('.hero-shortcuts [data-planet-open]');
  assert($('#planetDialog').open);
  click('[data-close="planetDialog"]');
  click('#categoryRail [data-planet-open]');
  assert($('#planetDialog').open);
  assert.deepEqual(b.errors,[]);
 }finally{b.dom.window.close();}
});

test('detail action bar shortens the purchase path without adding invented links',()=>{
 const b=boot();try{
  const {$,w,click}=b;
  const product=w.CATALOG.items.find(x=>x.id===Number($('#products [data-product]').dataset.product));
  click('#products [data-product="'+product.id+'"] [data-detail]');
  assert($('#detailDialog').open);
  assert($('.detail-action-bar [data-favorite="'+product.id+'"]'));
  assert($('.detail-action-bar [data-detail-section="detailPriceSource"]'));
  assert($('.detail-action-bar [data-similar]'));
  const links=[...product.source.urls.map(s=>s.url),product.price.url].filter(u=>{try{return new URL(u).protocol==='https:';}catch{return false;}});
  const rendered=[...w.document.querySelectorAll('#detailContent a')].map(a=>a.getAttribute('href'));
  assert(rendered.length>=new Set(links).size);
  assert(rendered.every(u=>links.includes(u)));
  click('.detail-action-bar [data-similar]');
  assert(!$('#detailDialog').open);
  assert($('#breadcrumb').textContent.includes(product.type));
  assert.deepEqual(b.errors,[]);
 }finally{b.dom.window.close();}
});

test('static skeleton covers first paint and back-to-top follows scrolling',()=>{
 const entry=fs.readFileSync('dist/index.html','utf8');
 assert(entry.includes('class="product-skeleton"'));
 const b=boot();try{
  const {$,w}=b;
  assert.equal($('#products .product-skeleton'),null);
  assert($('#backToTop').hidden);
  Object.defineProperty(w,'scrollY',{value:900,configurable:true});
  w.dispatchEvent(new w.Event('scroll'));
  assert(!$('#backToTop').hidden);
  assert.deepEqual(b.errors,[]);
 }finally{b.dom.window.close();}
});

test('runtime still expires stale documented prices while the build snapshot stays fixed',()=>{
 const current=items.find(x=>x.price.kind==='documented'&&x.review.status==='documented');
 assert(current);
 assert(isListed(current,new Date('2026-10-15T12:00:00+08:00')));
 assert(!isListed(current,new Date('2026-12-15T12:00:00+08:00')));
 const planetCSS=fs.readFileSync('dist/planet-goods.css','utf8');
 const upgradeCSS=fs.readFileSync('dist/ui-upgrade.css','utf8');
 assert(planetCSS.includes('grid-template-columns:repeat(2,minmax(0,1fr))'));
 assert(upgradeCSS.includes('#backToTop'));
});
