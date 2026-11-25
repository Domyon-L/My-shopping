import fs from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {boot} from './helpers.mjs';

const cloudSource=fs.readFileSync('dist/cloud-core.mjs','utf8');
const appSource=fs.readFileSync('dist/app.mjs','utf8');
const html=fs.readFileSync('dist/index.html','utf8');

test('云服务公开配置完整且不含服务端密钥',async()=>{
  const {CLOUD_PUBLIC_CONFIG}=await import('../dist/cloud-core.mjs');
  assert.equal(typeof CLOUD_PUBLIC_CONFIG.endpoint,'string');
  assert.ok(CLOUD_PUBLIC_CONFIG.endpoint.startsWith('https://'),'endpoint 必须是 https 地址');
  assert.ok(CLOUD_PUBLIC_CONFIG.publishableKey.length>20,'缺少 publishableKey');
  assert.ok(CLOUD_PUBLIC_CONFIG.oauthRelayBaseUrl.startsWith('https://'),'web 应用必须带 oauthRelayBaseUrl');
  // 公开配置里不得出现服务端密钥字段
  for(const key of ['secretKey','secret_id','secretId','envId','accessKey','apiKey','password'])
    assert.ok(!JSON.stringify(CLOUD_PUBLIC_CONFIG).includes(key),'公开配置不应包含 '+key);
});

test('客户端只用官方 SDK 初始化一次，并带上 endpoint 与 publishableKey',()=>{
  const calls=cloudSource.match(/createWorkBuddyCloud\(/g)||[];
  assert.equal(calls.length,1,'createWorkBuddyCloud 必须只出现一次');
  const init=cloudSource.slice(cloudSource.indexOf('createWorkBuddyCloud('),cloudSource.indexOf('createWorkBuddyCloud(')+400);
  assert.ok(init.includes('endpoint:CLOUD_PUBLIC_CONFIG.endpoint'),'endpoint 必须来自 publicConfig');
  assert.ok(init.includes('publishableKey:CLOUD_PUBLIC_CONFIG.publishableKey'),'publishableKey 必须来自 publicConfig');
  assert.ok(init.includes('oauthRelayBaseUrl:CLOUD_PUBLIC_CONFIG.oauthRelayBaseUrl'),'web 应用必须传 oauthRelayBaseUrl');
  // 不得手写 /.cloud/** 请求，也不得引入第二套 CloudBase 客户端
  assert.ok(!/fetch\(['"`]\/?\.cloud\//.test(cloudSource),'不得手写 /.cloud/** 请求');
  assert.ok(!cloudSource.includes('@cloudbase/js-sdk'),'不得引入 @cloudbase/js-sdk');
  assert.ok(!cloudSource.includes('createMiniProgramWorkBuddyCloud'),'web 应用不应使用小程序工厂');
});

test('不得出现匿名登录、伪造会话或由前端指定 owner_id',()=>{
  for(const source of [cloudSource,appSource]){
    assert.ok(!source.includes('signInAnonymously'),'不得使用匿名登录');
    assert.ok(!/owner_id\s*[:=]/.test(source),'前端不得发送 owner_id，应交由 DEFAULT auth.uid() 填充');
  }
});

test('登录流程使用 WorkBuddy 账号授权并正确处理回调',()=>{
  assert.ok(cloudSource.includes("provider:'workbuddy'"),'登录方式应为 WorkBuddy 账号');
  assert.ok(cloudSource.includes('handleWorkBuddyCallback'),'必须处理 WorkBuddy 回调');
  assert.ok(!cloudSource.includes('handleWechatWebCallback'),'未提供微信登录，不应调用微信回调');
  assert.ok(!cloudSource.includes('handleOAuthCallback'),'不得调用已退役的 Google 回调');
  // 回调后清理 code/state/provider
  assert.ok(cloudSource.includes("for(const key of ['code','state','provider'])"),'回调后必须清理授权参数');
});

test('三张用户数据表与应用读写一致',()=>{
  for(const table of ['user_profiles','user_favorites','user_recent'])
    assert.ok(cloudSource.includes("'"+table+"'"),'缺少数据表 '+table);
  assert.ok(cloudSource.includes('product_ids:intList(ids)'),'收藏与浏览记录应写入 product_ids');
  assert.ok(cloudSource.includes('interests:Array.isArray(pref.interests)'),'偏好应写入 interests');
});

test('我的星球面板提供云端同步入口',()=>{
  for(const id of ['cloudStatus','cloudSignIn','cloudSignOut','cloudSyncNow'])
    assert.ok(html.includes('id="'+id+'"'),'页面缺少云端同步元素 '+id);
  assert.ok(appSource.includes('ensureCloudSession'),'打开我的星球时应恢复云端会话');
  assert.ok(appSource.includes("cloudWrite('favorites'"),'收藏改动应同步到云端');
  assert.ok(appSource.includes("cloudWrite('recent'"),'浏览记录应同步到云端');
  assert.ok(appSource.includes("cloudWrite('profile'"),'偏好应同步到云端');
});

test('未登录时云端面板给出明确说明，且不影响本地使用',()=>{
  const b=boot();
  try{
    b.click('.personal-header');
    assert.ok(b.$('#personalDialog').open,'我的星球应打开');
    const status=b.$('#cloudStatus').textContent;
    assert.ok(status.includes('保存在此浏览器'),'未登录时应说明数据保存在本机，实际为：'+status);
    assert.ok(!b.$('#cloudSignIn').hidden,'应显示登录按钮');
    assert.ok(b.$('#cloudSignOut').hidden,'未登录时不应显示退出按钮');
    assert.deepEqual(b.errors,[],'打开我的星球不应产生运行时错误');
  }finally{b.dom.window.close();}
});

test('登录后收藏与偏好会从云端恢复，本地改动也会写回云端',async()=>{
  // 先取一个真实存在的商品编号，再用一个假的云服务模块驱动应用的恢复与写回路径
  const probe=boot();
  let goodId=0;
  try{goodId=probe.w.CATALOG.items.find(x=>Number.isInteger(x.id)).id;}finally{probe.dom.window.close();}
  const writes=[];
  const fake={
    trySession:async()=>({user:{name:'云端小星'}}),
    startSignIn:async()=>'https://example.test/login',
    finishSignIn:async()=>null,
    signOut:async()=>{},
    loadCloudSnapshot:async()=>({
      favorites:[goodId],
      recent:[goodId],
      profile:{nickname:'云端小星',budget:200,scene:'办公',interests:['数码家电'],accent:'coral',intensity:'quiet',cosmic_tone:'crimson',personalized:true,effects:false}
    }),
    saveCloudFavorites:async ids=>{writes.push(['favorites',ids]);},
    saveCloudRecent:async ids=>{writes.push(['recent',ids]);},
    saveCloudProfile:async pref=>{writes.push(['profile',pref]);}
  };
  const b=boot({'domyon-preferences':JSON.stringify({nickname:'本机小星',budget:50})},{cloud:fake});
  try{
    b.click('.personal-header');
    for(let i=0;i<6;i++)await new Promise(r=>setImmediate(r));
    assert.ok(b.$('#personalDialog').open,'我的星球应打开');
    // 云端数据覆盖本机数据
    assert.equal(b.$('#personalNickname').value,'云端小星','昵称应来自云端');
    assert.equal(b.$('#personalBudget').value,'200','预算应来自云端');
    assert.equal(b.$('#personalCosmicTone').value,'crimson','宇宙氛围应来自云端');
    assert.ok(b.$('#cloudStatus').textContent.includes('已登录'),'面板应显示已登录，实际为：'+b.$('#cloudStatus').textContent);
    assert.ok(b.$('#cloudSignIn').hidden,'已登录时应隐藏登录按钮');
    assert.ok(!b.$('#cloudSignOut').hidden,'已登录时应显示退出按钮');
    // 本机收藏被云端收藏覆盖
    const favs=JSON.parse(b.w.localStorage.getItem('boutique-favorites-v2'));
    assert.ok(favs.includes(goodId),'云端收藏应写回本机，实际为：'+JSON.stringify(favs));
    // 取消收藏会写回云端
    b.click('#products [data-favorite]');
    for(let i=0;i<4;i++)await new Promise(r=>setImmediate(r));
    const favWrite=writes.find(w=>w[0]==='favorites');
    assert.ok(favWrite,'取消收藏应写回云端');
    assert.ok(Array.isArray(favWrite[1]),'写回的收藏应为编号数组');
    assert.deepEqual(b.errors,[],'云端恢复路径不应产生运行时错误');
  }finally{b.dom.window.close();}
});
