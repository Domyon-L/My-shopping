import {brandKey,brandDirectory} from './brand-core.28bae644e3bb.mjs';
import {TYPE_ORDER,BANDS,freshState,filterCatalog,catalogNavigation,parseSearch,money,comparable,isListed} from './catalog-core.34704ae06033.mjs';
import {normalizePreferences,PERSONAL_TYPES,withinBudget,upgradeReason,personalMatch,suggestions} from './personal-core.16ab00f0a0fa.mjs';
import {shopIcon} from './shop-icons.cde7c64069c9.mjs';
import {trySession,startSignIn,finishSignIn,signOut,loadCloudSnapshot,saveCloudFavorites,saveCloudRecent,saveCloudProfile} from './cloud-core.4b78660a5591.mjs';
import {normalizePlanetGoods,filterPlanetGoods,featuredPlanetGoods} from './planet-goods-core.ee7bc0a10ede.mjs';
const {items:catalogItems,meta}=window.CATALOG;
const brandPicks=window.BRAND_PICKS?.picks||[];
const planetGoods=normalizePlanetGoods(window.PLANET_GOODS||{},catalogItems);
let selectedBrand='';
const items=catalogItems.filter(x=>isListed(x));
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeURL=u=>{try{const v=new URL(u);return v.protocol==='https:'?v.href:'';}catch{return '';}};
const storage={get(k,f){try{return JSON.parse(localStorage.getItem(k))??f;}catch{return f;}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch{}}};
let favorites=storage.get('boutique-favorites-v2',[]);favorites=Array.isArray(favorites)?[...new Set(favorites.filter(Number.isInteger).map(id=>meta.aliases?.[id]||catalogItems.find(x=>x.id===id)?.review.aliasOf||id))].filter(id=>(meta.retained_ids||catalogItems.map(x=>x.id)).includes(id)):[];
storage.set('boutique-favorites-v2',favorites);
let compare=storage.get('boutique-compare-v2',[]);compare=Array.isArray(compare)?[...new Set(compare)].filter(id=>Number.isInteger(id)&&items.some(x=>x.id===id&&x.review.status!=='merged')).slice(0,3):[];
let preferences=normalizePreferences(storage.get('domyon-preferences',{}));
storage.set('domyon-preferences',preferences);
let recent=storage.get('domyon-recent',[]);recent=Array.isArray(recent)?[...new Set(recent.filter(Number.isInteger))].filter(id=>items.some(x=>x.id===id)).slice(0,8):[];
const initialState=()=>({...freshState(),valueFirst:true,preferredTypes:preferences.interests,personalized:storage.get('domyon-personalized',true)!==false});
let state=initialState(),results=[],detailId=null,detailOpener=null,toastTimer=null,searchTimer=null,displayedLimit=24,mobileFiltersOpen=false,composing=false,planetTag='全部';
// 云端账号状态：cloudUser 为当前会话，cloudBusy 表示正在与云服务通信
let cloudUser=null,cloudBusy=false,cloudMessage='';
const cloudOwnerName=()=>cloudUser&&cloudUser.user&&cloudUser.user.name?cloudUser.user.name:null;
const cloudOfflineHint='未登录时，偏好与浏览记录保存在此浏览器。登录 WorkBuddy 账号后，收藏、偏好与浏览记录会同步到云端。';
// 页面可能已被关闭（跳转或离开），此时不再操作 DOM
const cloudDom=()=>{try{return typeof document!=='undefined'&&document&&document.body?document:null;}catch{return null;}};
function setCloudMessage(text){cloudMessage=text;renderCloudPanel();}
function renderCloudPanel(){
 const doc=cloudDom();if(!doc)return;
 const status=doc.getElementById('cloudStatus');if(!status)return;
 const signedIn=!!cloudUser;
 let text=cloudMessage||(signedIn?'已登录：'+(cloudOwnerName()||'WorkBuddy 账号')+'，改动会自动同步到云端。':cloudOfflineHint);
 if(cloudBusy)text+='（正在连接云端…）';
 status.textContent=text;
 const signIn=doc.getElementById('cloudSignIn'),signOutBtn=doc.getElementById('cloudSignOut'),syncNow=doc.getElementById('cloudSyncNow');
 if(signIn){signIn.hidden=signedIn;signIn.disabled=cloudBusy;}
 if(signOutBtn){signOutBtn.hidden=!signedIn;signOutBtn.disabled=cloudBusy;}
 if(syncNow){syncNow.hidden=!signedIn;syncNow.disabled=cloudBusy;}
}
async function cloudWrite(kind,payload){
 if(!cloudUser)return false;
 try{
  if(kind==='favorites')await saveCloudFavorites(payload,cloudOwnerName());
  else if(kind==='recent')await saveCloudRecent(payload,cloudOwnerName());
  else await saveCloudProfile(payload,cloudOwnerName());
  return true;
 }catch(e){
  setCloudMessage('云端同步失败：'+(e&&e.message?e.message:'云端未接受写入')+'（本机数据已保留）');
  return false;
 }
}
async function hydrateFromCloud(){
 const snap=await loadCloudSnapshot();
 if(!cloudDom())return;
 if(snap.favorites.length){
  favorites=snap.favorites.filter(id=>items.some(x=>x.id===id));
  storage.set('boutique-favorites-v2',favorites);
 }
 if(snap.profile){
  const p=snap.profile;
  preferences=normalizePreferences({schema_version:21,legacy_interests:preferences.legacy_interests,nickname:p.nickname,budget:p.budget,scene:p.scene,interests:Array.isArray(p.interests)?p.interests:[],accent:p.accent,intensity:p.intensity,cosmicTone:p.cosmic_tone});
  storage.set('domyon-preferences',preferences);
  storage.set('domyon-personalized',p.personalized!==false);
  storage.set('domyon-effects',p.effects!==false);
 }
 if(snap.recent.length){
  recent=snap.recent.filter(id=>items.some(x=>x.id===id)).slice(0,8);
  storage.set('domyon-recent',recent);
 }
 applyPreferences();update({preferredTypes:preferences.interests});fillPersonal();renderPersonalSummary();render();
}
async function ensureCloudSession(){
 if(cloudUser||cloudBusy)return;
 cloudBusy=true;renderCloudPanel();
 const session=await trySession();
 if(!cloudDom()){cloudBusy=false;return;}
 if(session){
  cloudUser=session;
  try{await hydrateFromCloud();if(cloudDom())setCloudMessage('已登录：'+(cloudOwnerName()||'WorkBuddy 账号')+'，云端数据已恢复。');}
  catch(e){setCloudMessage('云端数据读取失败：'+(e&&e.message?e.message:'请稍后重试')+'（仍使用本机数据）');}
 }else{setCloudMessage(cloudOfflineHint);}
 cloudBusy=false;renderCloudPanel();
}
let compact=innerWidth<=600;
const icon=shopIcon;
const scrollCatalog=()=>{$('products').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});};
function filterDisclosure(){const fields=$('filterFields');fields.hidden=compact&&!mobileFiltersOpen;fields.inert=fields.hidden;$('mobileFiltersToggle').setAttribute('aria-expanded',String(compact&&mobileFiltersOpen));}
function renderChannels(){
 const order=TYPE_ORDER;
 const types=order.filter(t=>items.some(x=>x.type===t));
 $('entryChannels').innerHTML=types.slice(0,4).map(t=>`<button data-entry-type="${t}">${t}</button>`).join('');
 $('heroMarketIcons').innerHTML=['数码家电','服饰鞋包','玩具文娱','家居日用'].map(t=>'<span>'+icon(t)+'</span>').join('');
}
function toast(message){$('toast').textContent=message;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2800);}
function openDialog(id){const d=$(id);if(!d.open)d.showModal();}
function closeDialog(id){$(id).close();}
function priceNote(p){return p.kind==='historical'?`历史参考价 · 原记录 ${p.observed_at}`:`参考价 · 核对于 ${p.observed_at}`;}
function statusHTML(x){return x.review.status==='documented'?'<span class="evidence">● 资料已核验<small>'+esc(x.source.region)+'</small></span>':'<span class="evidence pending">◌ 待核验<small>缺少型号或来源证据</small></span>';}
function categories(nav){const focused=document.activeElement?.closest('#categories [data-type]'),keep=focused?focused.dataset.type:null;$('categories').innerHTML=nav.types.map(({value:type,count})=>`<button data-type="${esc(type)}" aria-pressed="${state.type===type}" ${count?'':'disabled'} class="channel"><span class="channel-icon">${icon(type)}</span><b>${type||'全部分类'}</b><small>${count}</small></button>`).join('');$('channelCount').textContent=nav.types.filter(x=>x.value).length;if(keep!==null)[...$('categories').querySelectorAll('[data-type]')].find(b=>b.dataset.type===keep)?.focus({preventScroll:true});}
// Header category menu: the same navigation counts as the rail, always
// visible in the top bar (desktop). It uses data-menu-type (not data-type)
// so it never shadows the rail's buttons for [data-type] lookups.
function renderCategoryMenu(nav){
 const menu=$('categoryMenu');if(!menu)return;
 menu.innerHTML=nav.types.map(({value,count})=>`<button type="button" data-menu-type="${esc(value)}" aria-pressed="${state.type===value}"><span>${esc(value||'全部好物')}</span><small>${count} 件</small></button>`).join('');
}
function closeCategoryMenu(focus=false){const menu=$('categoryMenu'),button=$('categoryMenuButton');if(!menu||menu.hidden)return;menu.hidden=true;button.setAttribute('aria-expanded','false');if(focus)button.focus();}
$('categoryMenuButton').addEventListener('click',e=>{e.stopPropagation();const menu=$('categoryMenu'),open=menu.hidden;menu.hidden=!open;$('categoryMenuButton').setAttribute('aria-expanded',String(open));if(open)menu.querySelector('button')?.focus();});
$('categoryMenu').addEventListener('click',e=>{
 const b=e.target.closest('button[data-menu-type]');
 if(!b)return;
 closeCategoryMenu();
 mobileFiltersOpen=false;
 update({type:b.dataset.menuType,group:'',category:''});
 scrollCatalog();
});
document.addEventListener('click',e=>{const menu=$('categoryMenu');if(menu&&!menu.hidden&&!e.target.closest('.category-menu-wrap'))closeCategoryMenu();});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeCategoryMenu();});
function options(id,values,first,value){const selectedMissing=value&&!values.some(x=>x.value===value);$(id).innerHTML=`<option value="">${first}</option>`+values.map(v=>`<option value="${esc(v.value)}">${esc(v.value)} · ${v.count}</option>`).join('')+(selectedMissing?`<option value="${esc(value)}" disabled>${esc(value)} · 0</option>`:'');$(id).value=value;$(id).disabled=!values.length;}
function taxonomy(nav){options('groupSelect',nav.groups,'全部分组',state.group);options('categorySelect',nav.categories,'全部品类',state.category);}
function chips(){const active=[];if(state.max!==null)active.push(['max',state.max+' 元以内']);if(state.valueMode)active.push(['valueMode',state.valueMode==='hundred'?'100 元以内':'值得加预算 · 100–300 元']);if(state.personalOnly)active.push(['personalOnly','我的兴趣']);for(const [key,label] of [['brand',state.brand?brandDirectory(items,brandPicks).find(b=>b.key===state.brand)?.label||state.brand:''],['q',state.q?`搜索：${state.q}`:''],['type',state.type],['group',state.group],['category',state.category],['budget',BANDS.find(b=>b[0]===state.budget)?.[1]],['scene',state.scene],['priceKind',({'documented':'近期标价','historical':'历史参考','unknown':'尚未核价'})[state.priceKind]],['history',state.history&&(state.budget||parseSearch(state.q).max!==null||state.sort.startsWith('price-'))?'含历史参考价':'']])if(state[key]&&label)active.push([key,label]);if(state.scope!=='all')active.push(['scope',({documented:'有据精选',new:'本次新品',pending:'待核验',favorites:'我的收藏'})[state.scope]]);$('activeChips').innerHTML=active.map(([k,v])=>`<button data-remove="${k}" aria-label="移除${esc(v)}筛选">${esc(v)}<span>×</span></button>`).join('');$('reset').hidden=!active.length;}
function row(x){
 const historical=x.price.kind==='historical';
 const specs=Object.values(x.specs).slice(0,2).join(' · ');
 const why=upgradeReason(x),over=x.price.max>100;
 const note=over?`<div class="purchase-note ${why?'upgrade':''}"><b>${why?'为什么值得加预算':'加预算前，先确认'}</b>${esc(why||'型号和质量资料尚未核验，暂不建议为它加预算。')}</div>`:x.purchase?.value?`<div class="purchase-note"><b>百元实用之选</b>${esc(x.purchase.value)}</div>`:'';
 // Merchant photos only: image_source is a {url,label,checked_at} record on
 // the 20 MUJI items. No photo, no picture tile (never a placeholder).
 const imageURL=safeURL(typeof x.image_source==='string'?x.image_source:x.image_source?.url);
 const picture=imageURL?`<div class="product-picture has-photo"><div class="media-fallback">${icon(x.type)}</div><img src="${esc(imageURL)}" alt="${esc(x.product)}" loading="lazy" decoding="async"></div>`:'';
 return `<article class="product-row product-card ${x.price.min!==x.price.max?'price-range':''}" data-product="${x.id}">${picture}<div class="card-utility"><button data-favorite="${x.id}" aria-label="${favorites.includes(x.id)?'取消收藏':'收藏'}${esc(x.product)}" aria-pressed="${favorites.includes(x.id)}">${favorites.includes(x.id)?'♥':'♡'}</button></div><div class="card-content"><div class="product-brand"><span class="brand-name">${esc(x.brand)}</span>${x.isNew?'<span class="new-badge">本次上新</span>':''}</div><button class="product-title" data-detail="${x.id}">${esc(x.product)}</button><div class="product-sub">${esc(x.type)} / ${esc(x.category)}</div>${specs?`<div class="product-specs">${esc(specs)}</div>`:''}<div class="card-price-line"><div class="product-price"><small class="reference-label">${historical?'历史参考价':'参考价'}</small><strong>${money(x.price)}</strong><small class="price-date">${historical?'原记录':'核对'} ${esc(x.price.observed_at)}</small></div></div>${note}<div class="product-operations"><button data-detail="${x.id}" class="card-detail">查看详情 <span aria-hidden="true">↗</span></button></div><div class="card-bottom"><span>${historical?'当前报价待核对':'价格来源可查'}</span><button data-compare="${x.id}" class="card-compare" aria-label="${compare.includes(x.id)?'移出对比':'加入对比'}${esc(x.product)}" aria-pressed="${compare.includes(x.id)}">${compare.includes(x.id)?'✓ 已对比':'⇄ 对比'}</button></div></div></article>`;
}
function render(){
  results=filterCatalog(items,state,favorites);const totalPages=Math.max(1,Math.ceil(results.length/24));state.page=Math.min(Math.max(1,state.page),totalPages);
  filterDisclosure();const filterCount=['group','category','budget','scene','priceKind'].filter(k=>state[k]).length;$('filterBadge').textContent=filterCount||'';$('filterBadge').hidden=!filterCount;
  $('search').value=state.q;$('clearSearch').hidden=!state.q;$('budgetSelect').value=state.budget;$('sortSelect').value=state.sort;$('sceneSelect').value=state.scene;$('priceKindSelect').value=state.priceKind;$('includeHistory').checked=state.history;
  $('sortSelect').querySelector('[value="recommended"]').textContent=parseSearch(state.q).q?'相关度优先':'百元优先 · 多样发现';
  const nav=catalogNavigation(items,state,favorites);categories(nav);renderCategoryMenu(nav);taxonomy(nav);chips();$('personalizeToggle').checked=state.personalized;
  document.querySelectorAll('[data-scope]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.scope===state.scope)));
  document.querySelectorAll('[data-mobile]').forEach(b=>b.setAttribute('aria-current',(state.scope==='favorites'?b.dataset.mobile==='favorites':b.dataset.mobile==='discover')?'page':'false'));
  $('breadcrumb').textContent=[state.type||'全部分类',state.group,state.category].filter(Boolean).join(' / ');
  $('listTitle').firstChild.textContent=state.q?'搜索结果':state.valueMode==='hundred'?'100 元以内':state.valueMode==='upgrade'?'值得加预算':state.personalOnly?'专属发现':state.scope==='favorites'?'我的收藏':state.scope==='new'?'本次上新':state.scope==='documented'?'有据精选':state.type||'全部好物';$('resultCount').textContent=results.length+' 件';
  $('searchResultSummary').hidden=!state.q;$('searchResultSummary').textContent=state.q?`“${state.q}” · ${results.length} 件匹配商品${state.type||state.brand||state.group||state.category||state.budget||state.scene||state.priceKind||state.scope!=='all'||state.valueMode||state.personalOnly?' · 已应用下方筛选':' · 全部商品'}`:'';
  const page=compact?results.slice(0,displayedLimit):results.slice((state.page-1)*24,state.page*24);$('products').innerHTML=page.length?page.map(row).join(''):`<div class="empty"><div class="eyebrow">重新匹配需求</div><h3>暂时没有符合条件的商品</h3><p>${state.scope==='favorites'&&!favorites.length?'点击商品旁的 ♡，即可加入收藏。':state.budget||parseSearch(state.q).max!==null?'可以调整预算，或在更多筛选中纳入历史参考价。':'试试减少关键词，或放宽分类与场景。'}</p><button data-reset>重置筛选</button></div>`;
  $('pageInfo').textContent=compact?`已显示 ${page.length} / ${results.length} 件`:results.length?`第 ${state.page} / ${totalPages} 页 · 显示 ${(state.page-1)*24+1}–${Math.min(state.page*24,results.length)} 件`:'0 件商品';$('prevPage').disabled=state.page===1;$('nextPage').disabled=state.page>=totalPages;$('pageButtons').hidden=compact;$('loadMore').hidden=!compact||page.length>=results.length;$('mobileBrowseCount').textContent=results.length+' 件好物';
  $('catalogNote').textContent=state.valueMode==='upgrade'?'100–300元的加预算候选，只按公开功能和明确用途给出理由；未进行实物质量测试。':state.valueMode==='hundred'?'按价格区间上限不超过100元筛选；历史参考价沿用原日期，不能视为现价。':state.scope==='documented'||state.scope==='new'?'参考价对应所列规格，价格日期与来源见详情。':(state.budget||parseSearch(state.q).max!==null)?(state.history?'预算区间按中值分档；“以内”按区间上限判断。历史价格已标明日期。':'预算仅使用近期有来源的人民币参考价。'):'历史参考价保留原记录日期，当前报价尚未核对。';
  $('favCount').textContent=favorites.filter(id=>items.some(x=>x.id===id)).length;$('totalStat').textContent=items.length;$('verifiedStat').textContent=items.filter(x=>x.price.kind==='documented').length;$('newStat').textContent=items.filter(x=>x.isNew).length;
  $('auditSummary').textContent=`当前展示 ${items.length} 件商品，其中 ${items.filter(x=>x.price.kind==='historical').length} 件为原目录历史参考价，${items.filter(x=>x.price.kind==='documented').length} 件有近期价格来源；${meta.hidden_count} 件未核价商品暂不展示。原目录记录与收藏均保留。`;
  document.querySelectorAll('.quick-browse [data-value]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.value===state.valueMode)));
  renderPersonalSummary();renderValuePicks();renderBrandTeasers();renderPlanetGoods();
  renderTray();document.dispatchEvent(new CustomEvent('catalog:render'));
}
function update(changes){clearTimeout(searchTimer);displayedLimit=24;Object.assign(state,changes,{page:1});render();}
function reset(){clearTimeout(searchTimer);displayedLimit=24;mobileFiltersOpen=false;state=initialState();render();}
function startSearch(q){state=initialState();mobileFiltersOpen=false;update({q:q.trim()});}
function toggleFavorite(id){favorites=favorites.includes(id)?favorites.filter(x=>x!==id):[...favorites,id];storage.set('boutique-favorites-v2',favorites);render();if($('detailDialog').open)renderDetail();toast(favorites.includes(id)?'已加入收藏':'已取消收藏');cloudWrite('favorites',favorites);}
function toggleCompare(id){if(compare.includes(id))compare=compare.filter(x=>x!==id);else{if(compare.length>=3){toast('最多对比 3 件商品，请先移除一件');return;}compare.push(id);}storage.set('boutique-compare-v2',compare);render();if($('detailDialog').open)renderDetail();}
function renderTray(){const xs=compare.map(id=>items.find(x=>x.id===id));$('compareTray').hidden=!xs.length;$('compareCount').textContent=`${xs.length} / 3`;$('compareNames').innerHTML=xs.map(x=>`<button data-compare="${x.id}" aria-label="从对比中移除${esc(x.product)}">${esc(x.model||x.product)} ×</button>`).join('');$('compareOpen').disabled=xs.length<2;}
function purchaseDetail(x){const why=upgradeReason(x);return `<div class="detail-purchase"><h4>${x.price.max>100?'为什么值得超过 100 元':'百元购买建议'}</h4><p>${esc(x.price.max>100?(why||'具体型号、规格或质量依据不足，暂不作超预算推荐。'):(x.purchase?.value||'历史记录只供预算浏览，购买前先核对实际型号、包装和当前售价。'))}</p><small>购买建议依据公开功能与适用条件；未进行实物质量测试。</small></div>`;}
function renderDetail(){
 const x=items.find(x=>x.id===detailId);if(!x)return;
 const historical=x.price.kind==='historical',hasSpecs=Object.keys(x.specs).length>0;
 const idx=results.findIndex(x=>x.id===detailId);$('prevDetail').disabled=idx<=0;$('nextDetail').disabled=idx<0||idx>=results.length-1;
 const list=xs=>'<ul>'+xs.map(v=>'<li>'+esc(v)+'</li>').join('')+'</ul>';
 const sourceLink=(url,label)=>{const safe=safeURL(url);return safe?`<a class="source-link" target="_blank" href="${esc(safe)}" rel="noopener noreferrer"><span>${esc(label)}<small>${esc(new URL(safe).hostname)}</small></span><span aria-hidden="true">↗</span></a>`:'';};
 const caption=historical?'历史参考价':'参考价格';
 const priceExplanation=historical?'原目录的价格区间，尚未核对当前售价、具体型号及包装。':'对应所列型号与规格，实际售价及库存以销售方为准。';
 const overview=x.overview||(historical?`${x.product}，原目录归于${x.type} / ${x.category}。具体型号与规格资料尚未补全。`:x.variant);
 const priceEvidence=historical?'<p>原记录未保存价格来源网址，当前报价待核对。此区间不能视为指定型号或包装的现价。</p>':sourceLink(x.price.url,x.price.label||'参考价格来源');
 const sources=x.source.urls.map(source=>sourceLink(source.url,source.label)).join('');
 $('detailContent').innerHTML=`<div class="detail-hero"><div class="detail-heading"><div class="product-brand">${esc(x.brand)} · ${esc(x.category)}</div><h2 id="detailTitle">${esc(x.product)}</h2><p class="detail-variant">${esc(historical?'原目录商品 · 具体型号与包装待核对':x.variant)}</p><div class="detail-highlights">${(x.highlights||[]).map(v=>'<span>'+esc(v)+'</span>').join('')}</div></div><aside class="detail-price-panel ${x.price.min!==x.price.max?'price-range':''}"><span>${caption}</span><div class="detail-price">${money(x.price)}</div><small>${historical?'原记录日期':'核对日期'} ${esc(x.price.observed_at)}</small><p>${priceExplanation}</p><button data-favorite="${x.id}" class="primary" aria-pressed="${favorites.includes(x.id)}">${favorites.includes(x.id)?'♥ 已收藏':'♡ 收藏这件好物'}</button></aside></div><nav class="detail-tabs" aria-label="详情章节"><button data-detail-section="detailOverview">商品概览</button><button data-detail-section="detailSpecs">规格信息</button><button data-detail-section="detailUsage">使用与包装</button><button data-detail-section="detailPriceSource">价格依据</button></nav><div class="detail-body"><section id="detailOverview"><h3>商品概览</h3><p>${esc(overview)}</p>${purchaseDetail(x)}<dl class="identity-list"><div><dt>具体型号</dt><dd>${esc(x.model||'原记录未注明')}</dd></div><div><dt>商品品类</dt><dd>${esc(x.type+' / '+x.group+' / '+x.category)}</dd></div>${x.fit.length?`<div><dt>适用场景</dt><dd>${esc(x.fit.join('、'))}</dd></div>`:''}</dl></section><section id="detailSpecs"><h3>${hasSpecs?'完整规格':'规格信息'}</h3>${hasSpecs?`<dl class="spec-list">${Object.entries(x.specs).map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`:'<p>原记录未保存可对应到具体型号的参数、材质与尺寸资料。</p>'}</section><section id="detailUsage"><h3>使用与包装</h3><div class="usage-grid"><div><h4>包装内容</h4>${list(x.package||['原记录未注明包装内容，需核对实际销售版本。'])}</div><div><h4>日常使用</h4>${list(x.care||(historical?['按实际型号的说明书确认使用与保养方式。']:x.limits))}</div></div><div class="detail-limit"><h4>购买前确认</h4>${list(historical?['确认实际型号、包装数量、规格与当前价格。']:x.limits)}</div></section><section id="detailPriceSource"><h3>价格依据</h3><dl class="identity-list"><div><dt>价格口径</dt><dd>${caption} · 人民币</dd></div><div><dt>价格区间</dt><dd>${money(x.price)}</dd></div><div><dt>${historical?'原记录日期':'价格日期'}</dt><dd>${esc(x.price.observed_at)}</dd></div>${!historical?`<div><dt>对应规格</dt><dd>${esc(x.price.variant||x.variant)}</dd></div>`:''}</dl><p>${esc(x.price.note||priceExplanation)}</p>${priceEvidence}<details class="detail-sources"><summary>产品资料与说明书</summary>${sources||'<p>原记录未保存产品资料来源或说明书。</p>'}${x.source.checked_at?'<p>产品资料核对于 '+esc(x.source.checked_at)+'。实物测试：未进行；购买时请确认批次、当地售后与销售包装。</p>':'<p>型号、规格与当前价格尚未核验。</p>'}</details></section><div class="detail-action-bar"><button data-favorite="${x.id}" aria-pressed="${favorites.includes(x.id)}">${favorites.includes(x.id)?'♥ 已收藏':'♡ 收藏'}</button><button data-compare="${x.id}" aria-pressed="${compare.includes(x.id)}">${compare.includes(x.id)?'✓ 已对比':'⇄ 对比'}</button><button data-detail-section="detailPriceSource">价格依据 ↓</button><button data-similar class="primary">看同类好物 ↗</button><span class="muted-copy">历史参考价不是当前报价；购买前核对型号与包装。</span></div></div>`;
}
function showDetail(id,opener){if(!items.some(x=>x.id===id))return;if($('personalDialog').open)$('personalDialog').close();if($('brandDialog').open)$('brandDialog').close();hideSuggestions();recent=[id,...recent.filter(v=>v!==id)].slice(0,8);storage.set('domyon-recent',recent);renderPersonalSummary();cloudWrite('recent',recent);detailId=id;detailOpener=opener;renderDetail();openDialog('detailDialog');$('detailDialog').scrollTop=0;}
function renderCompare(){const xs=compare.map(id=>items.find(x=>x.id===id));if(xs.length<2)return;const fields=[['型号 / 版本',x=>esc(x.model||'待核验')+'<p>'+esc(x.variant)+'</p>'],['价格 / 日期',x=>money(x.price)+'<p>'+esc(priceNote(x.price))+'</p>'],['资料状态',x=>statusHTML(x)],['关键规格',x=>Object.entries(x.specs).map(([k,v])=>'<p>'+esc(k)+'：'+esc(v)+'</p>').join('')||'待核验'],['适用场景',x=>esc(x.fit.join(' / ')||'待核验')],['需要确认',x=>x.limits.map(v=>'<p>'+esc(v)+'</p>').join('')],['原厂来源',x=>x.source.urls.map(s=>'<p><a rel="noopener noreferrer" href="'+esc(safeURL(s.url))+'">'+esc(s.label)+' ↗</a></p>').join('')||'暂无']];
 $('compareContent').innerHTML=`<p class="muted">${comparable(xs)?'同品类对比；仍需核对包装、地区和配件差异。':'所选商品跨品类，规格与价格不能直接用于判断哪件更划算。'} 价格保留各自口径与日期，不把历史区间当作当前成交价。</p><div class="table-wrap"><table class="compare-table"><thead><tr><th scope="col">对比项目</th>${xs.map(x=>'<th scope="col">'+esc(x.product)+'</th>').join('')}</tr></thead><tbody>${fields.map(([label,fn])=>'<tr><th scope="row">'+label+'</th>'+xs.map(x=>'<td>'+fn(x)+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`;openDialog('compareDialog');
}
function theme(){const isLight=document.documentElement.dataset.theme==='light';$('themeLabel').textContent=isLight?'黑夜':'白昼';$('themeToggle').setAttribute('aria-label',isLight?'切换黑夜主题':'切换白昼主题');$('themeToggle').firstElementChild.textContent=isLight?'☾':'☼';$('entryThemeToggle').textContent=isLight?'☾':'☼';$('entryThemeToggle').setAttribute('aria-label',isLight?'切换黑夜主题':'切换白昼主题');document.querySelector('meta[name=theme-color]').content=isLight?'#f9f6f0':'#090f1b';}
document.querySelector('.header .brand').addEventListener('click',e=>{e.preventDefault();reset();window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});$('heroTitle').focus({preventScroll:true});});
$('budgetSelect').insertAdjacentHTML('beforeend',BANDS.map(b=>`<option value="${b[0]}">${b[1]}</option>`).join(''));
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;if(d.planetOpen!==undefined)openPlanetGoods();else if(d.planetTag!==undefined){planetTag=d.planetTag;renderPlanetGoods();}else if(d.planetSearch){planetSearch(d.planetSearch);}else if(d.similar!==undefined)similarFromDetail();else if(d.brandOpen!==undefined)openBrands(d.brandOpen);else if(d.brandChoice)renderBrandProfile(d.brandChoice);else if(d.brandBrowse){$('brandDialog').close();state=initialState();update({brand:d.brandBrowse});scrollCatalog();}else if(d.personalOpen!==undefined)openPersonal();else if(d.suggest){const x=items.find(v=>v.id===Number(d.suggest));if(x){startSearch(x.product);hideSuggestions();scrollCatalog();}}else if(d.value!==undefined){state=initialState();update({valueMode:d.value});scrollCatalog();}else if(d.close)closeDialog(d.close);else if(d.detailSection){$(d.detailSection)?.scrollIntoView({behavior:'smooth',block:'start'});}else if(d.type!==undefined){mobileFiltersOpen=false;update({type:d.type,group:'',category:''});scrollCatalog();}else if(d.openCategories!==undefined){reset();document.dispatchEvent(new CustomEvent('city:categories'));}else if(d.scope)update({scope:d.scope,type:'',group:'',category:''});else if(d.shortcut){state=initialState();mobileFiltersOpen=false;update({scope:d.shortcut});scrollCatalog();}else if(d.detail)showDetail(Number(d.detail),b);else if(d.favorite)toggleFavorite(Number(d.favorite));else if(d.compare)toggleCompare(Number(d.compare));else if(d.reset!==undefined)reset();else if(d.remove){const k=d.remove;update({...{[k]:k==='scope'?'all':k==='history'||k==='personalOnly'?false:k==='max'?null:''},...(k==='type'?{group:'',category:''}:k==='group'?{category:''}:{})});}});
$('searchForm').addEventListener('submit',e=>{e.preventDefault();if(composing)return;startSearch($('search').value);hideSuggestions();$('products').scrollIntoView({behavior:'smooth',block:'start'});});
function queueSearch(){clearTimeout(searchTimer);const q=$('search').value;showSuggestions(q);searchTimer=setTimeout(()=>startSearch(q),160);}
$('search').addEventListener('compositionstart',()=>{composing=true;clearTimeout(searchTimer);hideSuggestions();});
$('search').addEventListener('compositionend',()=>{composing=false;queueSearch();});
$('search').addEventListener('input',e=>{if(composing||e.isComposing)return;queueSearch();});
$('products').addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;const card=e.target.closest('.product-card');if(!card)return;const r=card.getBoundingClientRect();if(r.width&&r.height){card.style.setProperty('--hover-x',((e.clientX-r.left)/r.width*100)+'%');card.style.setProperty('--hover-y',((e.clientY-r.top)/r.height*100)+'%');}});
$('clearSearch').addEventListener('click',()=>{startSearch('');hideSuggestions();$('search').focus();});$('reset').addEventListener('click',reset);
$('mobileFiltersToggle').addEventListener('click',()=>{mobileFiltersOpen=!mobileFiltersOpen;filterDisclosure();});
$('applyMobileFilters').addEventListener('click',()=>{mobileFiltersOpen=false;filterDisclosure();scrollCatalog();$('products').focus({preventScroll:true});});
$('loadMore').addEventListener('click',()=>{displayedLimit+=24;render();});
window.addEventListener('resize',()=>{const next=innerWidth<=600;if(next!==compact){compact=next;mobileFiltersOpen=false;render();}});
$('groupSelect').addEventListener('change',e=>update({group:e.target.value,category:''}));$('categorySelect').addEventListener('change',e=>update({category:e.target.value}));
for(const [id,k] of [['budgetSelect','budget'],['sortSelect','sort'],['sceneSelect','scene'],['priceKindSelect','priceKind']])$(id).addEventListener('change',e=>update({[k]:e.target.value}));$('includeHistory').addEventListener('change',e=>update({history:e.target.checked}));
$('personalizeToggle').addEventListener('change',e=>{storage.set('domyon-personalized',e.target.checked);update({personalized:e.target.checked});cloudWrite('profile',{...preferences,personalized:e.target.checked,effects:storage.get('domyon-effects',true)!==false});});
$('recommendationInfo').addEventListener('click',()=>openDialog('standardsDialog'));
document.addEventListener('city:enter',e=>{state=initialState();mobileFiltersOpen=false;update({scope:e.detail?.scope||'all',q:e.detail?.q||'',type:e.detail?.type||''});});
document.addEventListener('city:discover',()=>{state=initialState();mobileFiltersOpen=false;update({scope:'all'});$('products').scrollIntoView({behavior:'smooth',block:'start'});$('products').focus({preventScroll:true});});
document.addEventListener('city:favorites',()=>$('favoritesShortcut').click());
$('moreFilters').addEventListener('click',()=>openDialog('filterDialog'));$('standardsButton').addEventListener('click',()=>openDialog('standardsDialog'));$('favoritesShortcut').addEventListener('click',()=>{state=initialState();update({scope:'favorites'});});
for(const [id,delta] of [['prevPage',-1],['nextPage',1]])$(id).addEventListener('click',()=>{state.page+=delta;render();$('products').scrollIntoView({behavior:'smooth',block:'start'});});
for(const [id,delta] of [['prevDetail',-1],['nextDetail',1]])$(id).addEventListener('click',()=>{const idx=results.findIndex(x=>x.id===detailId);if(results[idx+delta]){detailId=results[idx+delta].id;renderDetail();$('detailDialog').scrollTop=0;}});
$('detailDialog').addEventListener('close',()=>{if(detailOpener?.isConnected)detailOpener.focus();else (document.querySelector('#products [data-detail=\"'+detailId+'\"]')||$('search')).focus();});
function toggleTheme(){const v=document.documentElement.dataset.theme==='light'?'dark':'light';document.documentElement.dataset.theme=v;try{localStorage.setItem('boutique-theme',v);}catch{}theme();document.dispatchEvent(new CustomEvent('city:theme'));}
$('themeToggle').addEventListener('click',toggleTheme);$('entryThemeToggle').addEventListener('click',toggleTheme);
$('compareOpen').addEventListener('click',renderCompare);$('clearCompare').addEventListener('click',()=>{compare=[];storage.set('boutique-compare-v2',compare);render();});
$('exportButton').addEventListener('click',()=>{const csv=[['商品','品牌','型号','分类','价格口径','参考最低价','参考最高价','价格日期','审核状态','来源','价格依据'].join(','),...results.map(x=>[x.product,x.brand,x.model,x.type,x.price.kind,x.price.min,x.price.max,x.price.observed_at,x.review.status,x.source.urls.map(s=>s.url).join(' '),x.price.url].map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(','))].join('\r\n');const blob=new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}),u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download='精品之城-当前商品.csv';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);toast('已导出当前筛选结果');});
document.addEventListener('keydown',e=>{if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName)){e.preventDefault();$(document.body.classList.contains('shop-active')?'search':'entrySearch').focus();}if(e.key==='Escape'){const ds=[...document.querySelectorAll('dialog[open]')];if(ds.length){e.preventDefault();const top=$('portalDialog').open?$('portalDialog'):ds.at(-1);top.close();}}});
document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}}));
function hideSuggestions(){$('searchSuggestions').hidden=true;$('search').setAttribute('aria-expanded','false');}
function showSuggestions(q){const xs=suggestions(items,q);$('searchSuggestions').innerHTML=xs.map(x=>`<button type="button" data-suggest="${x.id}"><strong>${esc(x.product)}</strong><small>${money(x.price)}</small></button>`).join('');$('searchSuggestions').hidden=!xs.length;$('search').setAttribute('aria-expanded',String(!!xs.length));}
$('search').addEventListener('keydown',e=>{if(e.key==='ArrowDown'&&!$('searchSuggestions').hidden){e.preventDefault();$('searchSuggestions').querySelector('button')?.focus();}if(e.key==='Escape'){hideSuggestions();}});
$('searchSuggestions').addEventListener('keydown',e=>{const buttons=[...$('searchSuggestions').querySelectorAll('button')],i=buttons.indexOf(document.activeElement);if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();buttons[(i+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length]?.focus();}if(e.key==='Escape'){hideSuggestions();$('search').focus();}});
document.addEventListener('pointerdown',e=>{if(!$('searchForm').contains(e.target))hideSuggestions();});
$('searchForm').addEventListener('focusout',e=>{if(!$('searchForm').contains(e.relatedTarget))hideSuggestions();});
// A merchant photo that fails to load falls back to the type icon instead
// of a broken-image tile; the card keeps its layout.
document.addEventListener('error',e=>{
 const img=e.target;
 if(!img||img.tagName!=='IMG')return;
 const picture=img.closest('.product-picture');
 if(!picture)return;
 img.remove();
 picture.classList.remove('has-photo');
},true);
function applyPreferences(){document.documentElement.dataset.accent=preferences.accent;document.documentElement.dataset.intensity=preferences.intensity;document.documentElement.dataset.cosmicTone=preferences.cosmicTone;document.dispatchEvent(new CustomEvent('city:preferences',{detail:preferences}));}
function renderPersonalSummary(){
 $('personalGreeting').textContent=(preferences.nickname||'好物探索家')+'，欢迎回来。';
 const interests=preferences.interests.length?preferences.interests.join(' / '):'随心发现';
 $('personalSummary').textContent=preferences.budget+' 元预算 · '+interests+(preferences.scene?' · '+preferences.scene:'');$('recentCount').textContent=recent.length;
}
function renderValuePicks(){
 // Documented prices expire after 30 days, so the documented-only pool can
 // be empty; fall back to the same 100-yuan channel the homepage button
 // opens, which includes dated historical references (labelled as such).
 // Evidence-tier ranking still puts freshly verified items first.
 const xs=filterCatalog(items,{...initialState(),valueMode:'hundred'},favorites).slice(0,3);
 const section=$('valuePicks').closest('section');if(section)section.hidden=!xs.length;
 $('valuePicks').innerHTML=xs.map(x=>{const historical=x.price.kind==='historical';return `<button class="value-pick" data-detail="${x.id}"><span class="pick-label">${historical?'¥100 以内 · 历史参考价':'¥100 以内 · 公开资料可查'}</span><strong>${esc(x.product)}</strong><p>${esc(x.purchase?.value||Object.values(x.specs).slice(0,2).join(' · '))}</p><span class="pick-price">${money(x.price)} <span aria-hidden="true">↗</span></span><small>${historical?'历史参考价 · 原记录 '+esc(x.price.observed_at):'参考价 '+esc(x.price.observed_at)+' · 库存另核对'}</small></button>`;}).join('');
}
function fillPersonal(){
 $('personalNickname').value=preferences.nickname;$('personalBudget').value=preferences.budget;$('personalScene').value=preferences.scene;$('personalIntensity').value=preferences.intensity;$('personalCosmicTone').value=preferences.cosmicTone;
 $('personalInterests').innerHTML=PERSONAL_TYPES.map(t=>`<label><input type="checkbox" name="interest" value="${t}" ${preferences.interests.includes(t)?'checked':''}>${t}</label>`).join('');
 $('personalForm').querySelectorAll('[name=accent]').forEach(x=>x.checked=x.value===preferences.accent);
 $('personalEffects').checked=storage.get('domyon-effects',true)!==false;$('personalSaved').value='';renderRecent();
}
function renderRecent(){const xs=recent.map(id=>items.find(x=>x.id===id)).filter(Boolean);$('recentProducts').innerHTML=xs.length?xs.map(x=>`<button type="button" data-detail="${x.id}"><span>${esc(x.product)}</span><span>↗</span></button>`).join(''):'<p>还没有浏览记录，先去发现一件喜欢的好物。</p>';$('clearRecent').disabled=!xs.length;}
function openPersonal(){hideSuggestions();fillPersonal();openDialog('personalDialog');ensureCloudSession();}
$('recentShortcut').addEventListener('click',()=>{openPersonal();$('recentProducts').scrollIntoView({block:'nearest'});});
$('personalForm').addEventListener('submit',e=>{e.preventDefault();preferences=normalizePreferences({schema_version:21,legacy_interests:preferences.legacy_interests,nickname:$('personalNickname').value,budget:Number($('personalBudget').value),scene:$('personalScene').value,interests:[...$('personalForm').querySelectorAll('[name=interest]:checked')].map(x=>x.value),accent:$('personalForm').querySelector('[name=accent]:checked')?.value,intensity:$('personalIntensity').value,cosmicTone:$('personalCosmicTone').value});storage.set('domyon-preferences',preferences);storage.set('domyon-effects',$('personalEffects').checked);cloudWrite('profile',{...preferences,personalized:storage.get('domyon-personalized',true)!==false,effects:$('personalEffects').checked});document.dispatchEvent(new CustomEvent('city:effects',{detail:$('personalEffects').checked}));applyPreferences();update({preferredTypes:preferences.interests});$('personalSaved').value='已保存，新的偏好已生效。';toast('我的星球已更新');});
$('resetPersonal').addEventListener('click',()=>{preferences=normalizePreferences();storage.set('domyon-preferences',preferences);cloudWrite('profile',{...preferences,personalized:storage.get('domyon-personalized',true)!==false,effects:storage.get('domyon-effects',true)!==false});applyPreferences();update({preferredTypes:[]});fillPersonal();$('personalSaved').value='已恢复默认偏好。';});
$('clearRecent').addEventListener('click',()=>{recent=[];storage.set('domyon-recent',recent);renderRecent();renderPersonalSummary();cloudWrite('recent',recent);});
$('personalDiscover').addEventListener('click',()=>{state=initialState();const types=preferences.interests.length?preferences.interests:[...new Set(items.filter(x=>favorites.includes(x.id)).map(x=>x.type))];update({scope:'documented',max:preferences.budget,scene:preferences.scene,preferredTypes:types,personalOnly:true});scrollCatalog();});
renderChannels();applyPreferences();theme();render();

function renderBrandTeasers(){
 const groups=brandDirectory(items,brandPicks).filter(b=>b.picks.length).slice(0,4);
 const section=$('brandPicks').closest('section');if(section)section.hidden=!groups.length;
 $('brandPicks').innerHTML=groups.map(b=>{const p=b.picks[0],x=items.find(x=>x.id===p.product_id);return `<button class="brand-pick" data-brand-open="${esc(b.key)}"><span class="brand-pick-top">${esc(b.label)}<span aria-hidden="true">↗</span></span><small>${esc(p.category)} · ${x.price.max<=100?'百元优先':'有条件升级'}</small><strong>${esc(x.product)}</strong><p>${esc(p.reason)}</p><span class="brand-pick-price">${money(x.price)}<small>参考价 ${esc(x.price.observed_at)}</small></span></button>`;}).join('');
}
// 星球好物：所有展示内容来自配置，代码只负责筛选、跳转与可访问呈现。
function planetTagButtons(){
 return planetGoods.tags.map(tag=>`<button type="button" data-planet-tag="${esc(tag)}" aria-pressed="${planetTag===tag}">${esc(tag)}</button>`).join('');
}
function planetCard(e){
 const product=e.product;
 const image=e.image?`<img class="planet-card-image" src="${esc(e.image)}" alt="${esc(e.imageAlt)}" width="480" height="360" loading="lazy" decoding="async">`:'<div class="planet-card-orb" aria-hidden="true"></div>';
 const price=product?`<div class="planet-card-price"><strong>${money(product.price)}</strong><small>${product.price.kind==='historical'?'历史参考价 · 原记录':'参考价 · 核对'} ${esc(product.price.observed_at)}</small></div>`:'';
 const action=e.actionURL?`<a href="${esc(e.actionURL)}" target="_blank" rel="noopener noreferrer">${esc(e.actionLabel||'查看来源')} ↗</a>`:'';
 const source=e.sourceURL?`<a class="planet-source" href="${esc(e.sourceURL)}" target="_blank" rel="noopener noreferrer">${esc(e.sourceLabel||'核对来源')} · ${esc(e.sourceCheckedAt)} ↗</a>`:'';
 const evidence=e.platforms.length?`<div class="planet-evidence"><span class="planet-platforms">推荐平台 · ${e.platforms.map(esc).join(' / ')}</span>${source}</div>`:'';
 const sourceNote=e.sourceNote?`<p class="planet-source-note">${esc(e.sourceNote)}</p>`:'';
 const go=product?`data-detail="${product.id}"`:`data-planet-search="${esc(e.searchQuery)}"`;
 return `<article class="planet-card" data-planet-entry="${esc(e.id)}" data-bound="${product?'true':'false'}">${image}<div class="planet-card-top"><span class="planet-badge">${esc(e.badge)}</span><span class="planet-card-collection">${esc(e.collectionTitle)}</span></div><button class="planet-card-title" ${go}>${esc(e.label)}</button><p class="planet-card-note">${esc(e.note)}</p>${price}${evidence}${sourceNote}<div class="planet-card-actions"><button class="primary" ${go}>${product?'看商品详情 ↗':'按名称找一找 ↗'}</button>${action}</div></article>`;
}
function renderPlanetGoods(){
 if(!$('planetGoods')||!planetGoods.valid)return;
 $('planetEyebrow').textContent=planetGoods.meta.eyebrow||'PLANET PICKS';
 $('planetSpotlightTitle').textContent=planetGoods.meta.title;
 $('planetDescription').textContent=planetGoods.meta.subtitle||planetGoods.meta.description;
 $('planetNote').textContent=[planetGoods.meta.note,planetGoods.meta.sourcePolicy].filter(Boolean).join(' ');
 $('planetTags').innerHTML=planetTagButtons();
 const limit=planetGoods.meta.featuredLimit;
 const home=planetTag==='全部'?featuredPlanetGoods(planetGoods,limit):filterPlanetGoods(planetGoods,planetTag).slice(0,limit);
 $('planetGoods').innerHTML=home.length?home.map(planetCard).join(''):`<div class="planet-empty">这个标签下暂时没有清单条目。<button data-planet-open>打开完整清单 ↗</button></div>`;
 $('planetDialogTags').innerHTML=planetTagButtons();
 const shown=filterPlanetGoods(planetGoods,planetTag);
 $('planetDialogContent').innerHTML=shown.length?planetGoods.collections.map(c=>{
  const xs=shown.filter(x=>x.collectionId===c.id);if(!xs.length)return '';
  return `<section class="planet-collection" data-planet-collection="${esc(c.id)}"><h3>${esc(c.title)}</h3><p>${esc(c.description||c.subtitle)}</p><div class="planet-grid">${xs.map(planetCard).join('')}</div></section>`;
 }).join(''):'<p class="planet-empty">这个标签下暂时没有清单条目。</p>';
}
function openPlanetGoods(){hideSuggestions();renderPlanetGoods();openDialog('planetDialog');}
function planetSearch(query){if($('planetDialog').open)closeDialog('planetDialog');startSearch(query);scrollCatalog();}
function similarFromDetail(){const x=items.find(v=>v.id===detailId);if(!x)return;if($('detailDialog').open)closeDialog('detailDialog');state=initialState();mobileFiltersOpen=false;update({type:x.type,group:x.group,category:x.category});scrollCatalog();}
function updateBackToTop(){const y=window.scrollY||document.documentElement.scrollTop||0;$('backToTop').hidden=y<520;}
$('backToTop').addEventListener('click',()=>{window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});});
window.addEventListener('scroll',updateBackToTop,{passive:true});updateBackToTop();
function openBrands(key=''){
 hideSuggestions();$('brandSearch').value='';selectedBrand=key||brandDirectory(items,brandPicks)[0]?.key||'';renderBrandDirectory();renderBrandProfile(selectedBrand);openDialog('brandDialog');
}
function renderBrandDirectory(){
 const groups=brandDirectory(items,brandPicks,$('brandSearch').value);
 $('brandDirectory').innerHTML=groups.length?groups.map(b=>`<button data-brand-choice="${esc(b.key)}" aria-pressed="${b.key===selectedBrand}"><b>${esc(b.label)}</b><small>${b.picks.length?'有用途首选':b.documented?'同类比较待补充':'资料待核验'} · ${b.count} 件</small></button>`).join(''):'<p class="muted">没有匹配的品牌，试试中文名或英文名。</p>';
}
function renderBrandProfile(key){
 selectedBrand=key;const group=brandDirectory(items,brandPicks).find(b=>b.key===key);
 renderBrandDirectory();if(!group){$('brandProfile').innerHTML='';return;}
 const picks=group.picks.map(p=>{const x=items.find(v=>v.id===p.product_id),alternatives=p.alternatives.map(a=>({record:items.find(v=>v.id===a.product_id),...a}));return `<article class="brand-profile-card"><span class="eyebrow">${esc(p.category)} / 用途首选</span><h3>${esc(x.product)}</h3><p class="brand-scope">${esc(p.scope)}</p><div class="brand-selected-price">${money(x.price)} <small>参考价 · ${esc(x.price.observed_at)}</small></div><h4>为什么先选它</h4><p>${esc(p.reason)}</p><div class="brand-criteria">${p.criteria.map(c=>'<span>'+esc(c)+'</span>').join('')}</div><div class="brand-alternatives"><h4>换一种需求，怎么选</h4>${alternatives.map(a=>`<div><button data-detail="${a.record.id}">${esc(a.record.product)} ↗</button><strong>${money(a.record.price)}</strong><p>${esc(a.tradeoff)}</p><small>参考价 ${esc(a.record.price.observed_at)}</small></div>`).join('')}</div><details class="brand-evidence"><summary>比较范围与原厂依据</summary><ul>${p.limitations.map(l=>'<li>'+esc(l)+'</li>').join('')}</ul>${[x,...alternatives.map(a=>a.record)].map(v=>`<p>${esc(v.product)} · ${esc(v.source.checked_at)}${v.source.urls.map(src=>{const u=safeURL(src.url);return u?` <a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(src.label||'官方产品资料')} ↗</a>`:'';}).join('')}</p>`).join('')}</details><button data-detail="${x.id}" class="primary">查看首选详情 ↗</button></article>`;}).join('');
 $('brandProfile').innerHTML=`<div class="brand-profile-head"><h3>${esc(group.label)}</h3><button data-brand-browse="${esc(group.key)}">逛这个品牌的 ${group.count} 件商品 ↗</button></div>${picks||`<div class="brand-empty"><span aria-hidden="true">✧</span><h4>先补全依据，再给你首选。</h4><p>${group.documented?'已有可查资料，但还缺少适合做同类比较的完整候选。':'当前收录主要是历史参考记录，型号、规格和现价仍待核对。'} 暂时无法判断哪件最适合你。</p></div>`}`;
}
$('brandSearch').addEventListener('input',renderBrandDirectory);

// —— 云端账号 ——
const cloudSignInBtn=$('cloudSignIn'),cloudSignOutBtn=$('cloudSignOut'),cloudSyncBtn=$('cloudSyncNow');
if(cloudSignInBtn)cloudSignInBtn.addEventListener('click',async()=>{
 cloudBusy=true;setCloudMessage('正在跳转到登录页…');
 try{
  const url=await startSignIn();
  location.assign(url);
 }catch(e){
  cloudBusy=false;
  setCloudMessage('登录未完成：'+(e&&e.message?e.message:'请稍后重试'));
 }
});
if(cloudSignOutBtn)cloudSignOutBtn.addEventListener('click',async()=>{
 cloudBusy=true;renderCloudPanel();
 try{await signOut();cloudUser=null;setCloudMessage('已退出登录。数据仍保留在云端，下次登录即可恢复。');}
 catch(e){setCloudMessage('退出失败：'+(e&&e.message?e.message:'请稍后重试'));}
 cloudBusy=false;renderCloudPanel();
});
if(cloudSyncBtn)cloudSyncBtn.addEventListener('click',async()=>{
 cloudBusy=true;renderCloudPanel();
 const done=[];
 done.push(await cloudWrite('favorites',favorites));
 done.push(await cloudWrite('recent',recent));
 done.push(await cloudWrite('profile',{...preferences,personalized:storage.get('domyon-personalized',true)!==false,effects:storage.get('domyon-effects',true)!==false}));
 cloudBusy=false;
 if(done.every(Boolean))setCloudMessage('收藏、偏好与浏览记录已同步到云端。');
 renderCloudPanel();
});
// 启动时只在确实带回授权回调的情况下加载云服务，避免普通访问多一次网络请求
async function cloudBootstrap(){
 renderCloudPanel();
 const url=new URL(location.href);
 if(!url.searchParams.has('code')&&!url.searchParams.has('error'))return;
 try{
  const session=await finishSignIn();
  if(session){
   cloudUser=session;
   try{await hydrateFromCloud();setCloudMessage('已登录：'+(cloudOwnerName()||'WorkBuddy 账号')+'，云端数据已恢复。');}
   catch(e){setCloudMessage('云端数据读取失败：'+(e&&e.message?e.message:'请稍后重试')+'（仍使用本机数据）');}
  }
 }catch(e){setCloudMessage('登录未完成：'+(e&&e.message?e.message:'请重新登录'));}
 renderCloudPanel();
}
cloudBootstrap();
