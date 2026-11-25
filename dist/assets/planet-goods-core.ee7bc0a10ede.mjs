// 星球好物：只读配置的核心规则。数据全部来自 catalog/planet-goods.json，
// 这里只做清洗与筛选，不内置任何商品文案、图片或价格。
const text=(v,fallback='')=>typeof v==='string'&&v.trim()?v.trim():fallback;
const httpsURL=v=>{try{const u=new URL(String(v));return u.protocol==='https:'&&!u.username&&!u.password?u.href:'';}catch{return '';}};

export function normalizePlanetGoods(config,items=[]){
  const byId=new Map(items.filter(x=>Number.isInteger(x?.id)).map(x=>[x.id,x]));
  const src=config&&typeof config==='object'?config:{};
  const rawCollections=Array.isArray(src.collections)?src.collections:[];
  const rawMeta=src.meta&&typeof src.meta==='object'?src.meta:{};
  const featuredLimit=Math.min(12,Math.max(1,Number.isInteger(rawMeta.featuredLimit)?rawMeta.featuredLimit:4));
  const platformRules=src.platformRules&&typeof src.platformRules==='object'?src.platformRules:{};
  const validPlatforms=values=>Array.isArray(values)?[...new Set(values.filter(v=>typeof v==='string'&&v.trim()).map(v=>v.trim()))].slice(0,3):[];
  const meta={
    sourcePolicy:text(src.sourcePolicy),
    eyebrow:text(rawMeta.eyebrow),
    title:text(rawMeta.title,'星球好物'),
    subtitle:text(rawMeta.subtitle),
    description:text(rawMeta.description),
    note:text(rawMeta.note),
    entryLabel:text(rawMeta.entryLabel,'星球好物'),
    entryIcon:text(rawMeta.entryIcon,'✦'),
    featuredLimit
  };
  const collections=[],entries=[],invalidProductIds=[];
  const seenCollections=new Set(),seenEntries=new Set();
  for(const raw of rawCollections){
    if(!raw||typeof raw!=='object')continue;
    const id=text(raw.id),title=text(raw.title);
    if(!id||!title||seenCollections.has(id))continue;
    seenCollections.add(id);
    const platformCategory=text(raw.platformCategory,'default');
    const rule=validPlatforms(platformRules[platformCategory]??platformRules.default);
    const collection={id,title,platformCategory,subtitle:text(raw.subtitle),description:text(raw.description),image:httpsURL(raw.image),imageAlt:text(raw.imageAlt,title),actionURL:httpsURL(raw.actionUrl),actionLabel:text(raw.actionLabel),items:[]};
    for(const entry of Array.isArray(raw.items)?raw.items:[]){
      if(!entry||typeof entry!=='object')continue;
      const eid=text(entry.id),label=text(entry.label);
      if(!eid||!label||seenEntries.has(eid))continue;
      seenEntries.add(eid);
      const requested=entry.productId;
      let product=null;
      if(Number.isInteger(requested)){
        product=byId.get(requested)||null;
        if(!product)invalidProductIds.push(requested);
      }
      const match=['exact','similar','unbound'].includes(entry.match)?entry.match:'unbound';
      const tags=[...new Set([title,...(Array.isArray(entry.tags)?entry.tags:[]).filter(v=>typeof v==='string'&&v.trim()).map(v=>v.trim())])];
      const normalized={
        id:eid,label,note:text(entry.note),collectionId:id,collectionTitle:title,
        product,productId:product?product.id:null,match,tags,
        badge:text(entry.badge,match==='exact'?'目录同名记录':match==='similar'?'目录相近记录':'待关联商品'),
        recommended:entry.recommended===true,
        image:httpsURL(entry.image),imageAlt:text(entry.imageAlt,label),
        actionURL:httpsURL(entry.actionUrl),actionLabel:text(entry.actionLabel),
        platforms:validPlatforms(entry.platforms).length?validPlatforms(entry.platforms):rule,
        sourceURL:httpsURL(entry.sourceUrl),sourceLabel:text(entry.sourceLabel),
        sourceCheckedAt:text(entry.sourceCheckedAt),sourceNote:text(entry.sourceNote),
        searchQuery:text(entry.searchQuery,label)
      };
      collection.items.push(normalized);entries.push(normalized);
    }
    collection.count=collection.items.length;
    collection.boundCount=collection.items.filter(x=>x.product).length;
    if(collection.items.length)collections.push(collection);
  }
  const tags=['全部',...new Set([...(Array.isArray(rawMeta.filters)?rawMeta.filters:[]).filter(v=>typeof v==='string'&&v.trim()).map(v=>v.trim()),...entries.flatMap(x=>x.tags)])];
  return {schema_version:rawMeta.schema_version??src.schema_version??1,meta,platformRules,collections,entries,tags,invalidProductIds,valid:collections.length>0};
}

export function filterPlanetGoods(data,tag=''){
  const list=data?.entries||[];
  return !tag||tag==='全部'?list:list.filter(x=>x.tags.includes(tag));
}

export function featuredPlanetGoods(data,limit){
  const list=data?.entries||[],cap=Math.min(Math.max(1,Number.isInteger(limit)?limit:data?.meta?.featuredLimit||4),12);
  const seen=new Set(),out=[];
  for(const entry of [...list.filter(x=>x.recommended),...list])if(!seen.has(entry.id)){seen.add(entry.id);out.push(entry);if(out.length>=cap)break;}
  return out;
}

export function planetCount(data){
  return {collections:data?.collections?.length||0,entries:data?.entries?.length||0,bound:(data?.entries||[]).filter(x=>x.product).length};
}
