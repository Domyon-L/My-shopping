import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {boot} from './helpers.mjs';

// First-screen products: the value row is the first section in <main>, so
// the first product cards sit directly under the header at desktop width.
test('value row is the first section in main, ahead of the hero',()=>{
 const b=boot();try{
  const {$,w}=b;
  const sections=[...w.document.querySelectorAll('#main > section')];
  assert(sections.length>0);
  assert.equal(sections[0].className,'value-spotlight');
  assert(sections.findIndex(s=>s.classList.contains('shop-banner'))>0);
  assert.equal($('#valuePicks').children.length,3);
  assert.deepEqual(b.errors,[]);
 }finally{b.dom.window.close();}
});

// First-visit auto-advance: with no interaction, the gate opens the passage
// after the channel duration, and the passage then enters the shop.
test('first visit auto-advances through the passage without a click',()=>{
 const b=boot({},{entry:true});try{
  const {$,w,advance}=b;
  assert.equal($('#storefront').hidden,true);
  assert.equal($('#entryScreen').hidden,false);
  advance(1500);
  assert($('#portalDialog').open);
  assert.equal($('#storefront').hidden,true);
  advance(1500);
  assert(!$('#portalDialog').open);
  assert.equal($('#storefront').hidden,false);
  assert.equal($('#entryScreen').hidden,true);
  assert.deepEqual(b.errors,[]);
 }finally{b.dom.window.close();}
});

// Any interaction with the gate cancels the auto-advance.
test('interacting with the entry gate cancels auto-advance',()=>{
 const b=boot({},{entry:true});try{
  const {$,w,click,advance}=b;
  click('#entryThemeToggle');
  advance(5000);
  assert(!$('#portalDialog').open);
  assert.equal($('#storefront').hidden,true);
  assert.equal($('#entryScreen').hidden,false);
  assert.deepEqual(b.errors,[]);
 }finally{b.dom.window.close();}
});

test('focusing the entry search cancels auto-advance',()=>{
 const b=boot({},{entry:true});try{
  const {$,w,advance}=b;
  $('#entrySearch').dispatchEvent(new w.Event('focusin',{bubbles:true}));
  advance(5000);
  assert(!$('#portalDialog').open);
  assert.equal($('#storefront').hidden,true);
  assert.deepEqual(b.errors,[]);
 }finally{b.dom.window.close();}
});

// Returning to the entrance never re-arms the auto-advance.
test('returning to the entrance does not re-arm auto-advance',()=>{
 const b=boot({},{entry:true});try{
  const {$,w,click,advance}=b;
  click('#entryBrowse');
  advance(1500);
  assert.equal($('#storefront').hidden,false);
  click('#backToEntry');
  assert.equal($('#storefront').hidden,true);
  assert.equal($('#entryScreen').hidden,false);
  advance(5000);
  assert(!$('#portalDialog').open);
  assert.equal($('#storefront').hidden,true);
  assert.deepEqual(b.errors,[]);
 }finally{b.dom.window.close();}
});

// Header category button: a labelled top-bar control at desktop width, and
// the built bundle must carry the explicit desktop visibility rule.
test('header category button is a labelled desktop control',()=>{
 const b=boot();try{
  const {$,w}=b;
  const button=$('#categoryMenuButton');
  assert(button);
  assert.equal(button.closest('header'),$('.header'));
  assert(button.textContent.includes('分类'));
  assert.equal(button.hasAttribute('hidden'),false);
  assert.equal(button.getAttribute('aria-controls'),'categoryMenu');
  const html=fs.readFileSync('dist/index.html','utf8');
  const bundle=html.match(/bundle\.([a-f0-9]+)\.css/);
  assert(bundle);
  const css=fs.readFileSync('dist/assets/bundle.'+bundle[1]+'.css','utf8');
  const flat=css.replace(/\s+/g,'');
  assert(flat.includes('.header.category-menu-wrap{display:block;}'));
  assert(flat.includes('.header.category-menu-button{display:inline-flex;visibility:visible;}'));
  assert.deepEqual(b.errors,[]);
 }finally{b.dom.window.close();}
});

// Premium finish smoke: one gold accent token, used by primary actions
// and prices in the built bundle; no remote font or CDN dependency.
test('premium finish uses one gold accent and no remote assets',()=>{
 const html=fs.readFileSync('dist/index.html','utf8');
 const bundle=html.match(/bundle\.([a-f0-9]+)\.css/);
 assert(bundle);
 const css=fs.readFileSync('dist/assets/bundle.'+bundle[1]+'.css','utf8');
 const flat=css.replace(/\s+/g,'');
 assert(css.includes('--gold:'));
 assert(flat.includes('.primary{background:var(--gold)'));
 assert(flat.includes('.product-pricestrong{color:var(--gold)'));
 assert(!/@import/i.test(css));
 assert(!/fonts\.googleapis|fonts\.gstatic|cdn\./i.test(css));
});
