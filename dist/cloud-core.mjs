// 精品之城 · 云服务接入层
//
// 本文件只负责与云服务通信，不含任何业务界面逻辑。
// 约定：
//  1. 客户端只初始化一次，账号、数据库共用同一个实例。
//  2. 公开配置来自 workbuddy_cloud_service(action=activate) 返回的 publicConfig，
//     是唯一可信来源；这里不存放任何服务端密钥，SDK 也不会把令牌交给页面。
//  3. 读写用户数据前一律先做会话检查，未登录不发起请求。
//  4. 不手写 /.cloud/** 请求，也不引入第二套 CloudBase 客户端。

// 云服务公开配置（可下发到浏览器；服务端标识与密钥不会出现在这里）
export const CLOUD_PUBLIC_CONFIG=Object.freeze({
  endpoint:'https://boutique-city.app.workbuddy.host',
  oauthRelayBaseUrl:'https://www.workbuddy.cn/v2/as/genie-baas/oauth',
  publishableKey:'wbpk_flxhTH6lrbmVsR03rZ4zAX_MoRame0UMt7j68239GGC8bzK8caE605f'
});

// 官方 SDK 的 CDN 形态（IIFE，全局变量 WorkBuddyCloud）
const SDK_SRC='https://cdn.jsdelivr.net/npm/@tencent-ai/workbuddy-cloud-sdk@dev/lib/index.global.js';
const SDK_TIMEOUT=15000;

// 三张用户数据表，均按 owner_id 隔离
const TABLES=Object.freeze({profiles:'user_profiles',favorites:'user_favorites',recent:'user_recent'});

let sdkPromise=null,clientPromise=null;

function loadSdk(){
  if(sdkPromise)return sdkPromise;
  sdkPromise=new Promise((resolve,reject)=>{
    if(globalThis.WorkBuddyCloud){resolve(globalThis.WorkBuddyCloud);return;}
    const el=document.createElement('script');
    el.src=SDK_SRC;el.async=true;el.referrerPolicy='no-referrer';
    const timer=setTimeout(()=>{el.remove();reject(new Error('云服务连接超时'));},SDK_TIMEOUT);
    el.onload=()=>{clearTimeout(timer);globalThis.WorkBuddyCloud?resolve(globalThis.WorkBuddyCloud):reject(new Error('云服务 SDK 加载后未就绪'));};
    el.onerror=()=>{clearTimeout(timer);reject(new Error('云服务 SDK 加载失败，请检查网络'));};
    document.head.appendChild(el);
  });
  sdkPromise.catch(()=>{sdkPromise=null;});
  return sdkPromise;
}

function getClient(){
  if(!clientPromise){
    clientPromise=loadSdk().then(W=>W.createWorkBuddyCloud({
      endpoint:CLOUD_PUBLIC_CONFIG.endpoint,
      oauthRelayBaseUrl:CLOUD_PUBLIC_CONFIG.oauthRelayBaseUrl,
      publishableKey:CLOUD_PUBLIC_CONFIG.publishableKey
    }));
    clientPromise.catch(()=>{clientPromise=null;});
  }
  return clientPromise;
}

// —— 账号 ——

export async function getSession(){
  const c=await getClient();
  const {data,error}=await c.auth.getSession();
  if(error)throw error;
  return data||null;
}

export async function trySession(){
  try{return await getSession();}catch{return null;}
}

// 登录入口：只取授权地址，导航交给调用方在当前标签页执行
export async function startSignIn(){
  const c=await getClient();
  const back=new URL(location.href);
  back.pathname='/';
  for(const key of ['code','state','provider'])back.searchParams.delete(key);
  const {data,error}=await c.auth.signInWithOAuth({provider:'workbuddy',redirectTo:back.toString()});
  if(error)throw new Error(error.message||'登录未完成');
  if(!data||!data.url)throw new Error('登录地址获取失败');
  return data.url;
}

// 回调处理：仅在确实带有 WorkBuddy 回调参数时执行
export async function finishSignIn(){
  const url=new URL(location.href);
  if(!url.searchParams.has('code')&&!url.searchParams.has('error'))return null;
  if(url.searchParams.get('provider')!=='workbuddy')return null;
  const c=await getClient();
  if(typeof c.auth.handleWorkBuddyCallback!=='function')throw new Error('云服务 SDK 不支持账号登录回调');
  const {data,error}=await c.auth.handleWorkBuddyCallback();
  if(error)throw new Error(error.message||'登录未完成');
  if(data){
    for(const key of ['code','state','provider'])url.searchParams.delete(key);
    history.replaceState(null,'',`${url.pathname}${url.search}${url.hash}`);
  }
  return data||null;
}

export async function signOut(){
  const c=await getClient();
  const {error}=await c.auth.signOut();
  if(error)throw error;
}

// —— 数据 ——

async function readRow(table){
  const c=await getClient();
  const {data,error}=await c.database.from(table).select('*').limit(1).maybeSingle();
  if(error)throw error;
  return data||null;
}

// 写入策略：先读自己的那一行，存在则按主键更新，否则插入新行。
// owner_id 交由 DEFAULT auth.uid() 填充，前端不传该字段。
async function writeRow(table,payload){
  const c=await getClient();
  const existing=await readRow(table);
  if(existing){
    const {data,error}=await c.database.from(table).update(payload).eq('id',existing.id).select();
    if(error)throw error;
    const affected=Array.isArray(data)?data:[];
    if(!affected.length)throw new Error('云端没有接受这次修改，该数据可能不属于当前账号');
    return affected[0];
  }
  const {data,error}=await c.database.from(table).insert(payload).select();
  if(error)throw error;
  return Array.isArray(data)&&data.length?data[0]:null;
}

const intList=ids=>[...new Set((Array.isArray(ids)?ids:[]).map(Number).filter(Number.isInteger))];

export async function loadCloudSnapshot(){
  const settled=await Promise.allSettled([readRow(TABLES.favorites),readRow(TABLES.profiles),readRow(TABLES.recent)]);
  const value=settled.map(s=>s.status==='fulfilled'?s.value:null);
  if(settled.every(s=>s.status==='rejected'))throw settled[0].reason;
  return {
    favorites:intList(value[0]?.product_ids),
    profile:value[1]||null,
    recent:intList(value[2]?.product_ids)
  };
}

export async function saveCloudFavorites(ids,ownerName){
  return writeRow(TABLES.favorites,{owner_name:ownerName||null,product_ids:intList(ids)});
}

export async function saveCloudRecent(ids,ownerName){
  return writeRow(TABLES.recent,{owner_name:ownerName||null,product_ids:intList(ids)});
}

export async function saveCloudProfile(pref,ownerName){
  return writeRow(TABLES.profiles,{
    owner_name:ownerName||null,
    nickname:String(pref.nickname||'好物探索家').trim().slice(0,18),
    budget:Number(pref.budget)||100,
    scene:String(pref.scene||''),
    interests:Array.isArray(pref.interests)?pref.interests.map(String):[],
    accent:String(pref.accent||'blue'),
    intensity:String(pref.intensity||'balanced'),
    cosmic_tone:String(pref.cosmicTone||'galaxy'),
    personalized:pref.personalized!==false,
    effects:pref.effects!==false
  });
}
