import test from 'node:test';
import assert from 'node:assert/strict';
import {Api} from '../api.js';
import {readViewerProject,VIEWER_ACCESS_ENDED,rememberProject,savedProject,forgetProject} from '../project-session.js';
import {googleOwnerAuthorization,completeGoogleOwnerLogin,cleanGoogleOwnerCallback} from '../owner-google-login.js';

const backend='https://example.invalid',location=new URL('https://app.example.test/index.html');
function storage(){
 const values=new Map();
 return {setItem:(key,value)=>values.set(key,value),getItem:key=>values.get(key)??null,removeItem:key=>values.delete(key)};
}

test('shared session stores scope and safe project metadata, then restores via authenticated read',async()=>{
 const local=storage(),id='project',row={id,name:'محل',currency:'JOD',subscription_status:'active'};
 rememberProject(local,{...row,share_pin:'0001',owner_phone:'0591234567'},'viewer',backend);
 assert.deepEqual(savedProject(local),{project:row,role:'viewer',backendScope:backend});
 let current=[row];
 const api={async request(path,options){
  const url=new URL(path,backend);
  assert.equal(url.pathname,'/rest/v1/sharikx2_projects');
  assert.equal(url.searchParams.get('id'),'eq.project');
  assert.equal(url.searchParams.get('archived_at'),'is.null');
  assert.deepEqual(options,{cache:'no-store'});
  return current;
 }};
 assert.deepEqual(await readViewerProject(api,id),row);
 for(const unavailable of [[],[{...row,subscription_status:'suspended'}]]){
  current=unavailable;
  await assert.rejects(readViewerProject(api,id),{code:VIEWER_ACCESS_ENDED});
 }
 for(const invalid of [[{...row,id:'other'}],[{...row,currency:undefined}],[row,row]]){
  current=invalid;
  await assert.rejects(readViewerProject(api,id),error=>error.code!==VIEWER_ACCESS_ENDED);
 }
 const offline=Error('offline');
 await assert.rejects(readViewerProject({request:async()=>{throw offline;}},id),error=>error===offline);
 forgetProject(local);
 assert.equal(savedProject(local),null);
});

test('viewer session rejects project writes before dispatch and validates leading-zero share PIN',async()=>{
 const api=new Api({url:backend,publicKey:'public'});
 api.session=async()=>{throw Error('network must not run');};
 api.setDeviceContext({projectId:'project',mode:'viewer'});
 await assert.rejects(api.rpc('set_sharikx2_share_pin_v1',{p_project_id:'project',p_share_pin:'0012'}),{code:'DEVICE_READ_ONLY'});
 api.rpc=(name,body)=>({name,body});
 assert.deepEqual(api.join('0012'),{name:'join_sharikx2_project_v1',body:{p_share_pin:'0012'}});
 assert.throws(()=>api.join('12'));
});

test('Google callback exchanges matching PKCE once and only installs a confirmed owner session',async()=>{
 const local=storage(),identityStorage=storage();
 const start=async()=>{
  const url=new URL(await googleOwnerAuthorization({backend,location,storage:local,now:1000}));
  assert.equal(url.pathname,'/auth/v1/authorize');
  assert.equal(url.searchParams.get('provider'),'google');
  assert.equal(url.searchParams.get('code_challenge_method'),'s256');
  const callback=new URL(url.searchParams.get('redirect_to'));
  callback.searchParams.set('code','one-time-code');
  return {url,callback};
 };
 const api=new Api({url:backend,publicKey:'public'},local);
 let reply={id:'project',role:'owner',status:'restored'},calls=[];
 api.fetch=async(path,options,token)=>{
  const body=JSON.parse(options.body);
  calls.push(path);
  if(path.startsWith('/auth/')){
   const hashed=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(body.code_verifier));
   assert.equal(Buffer.from(hashed).toString('base64url'),authorization.searchParams.get('code_challenge'));
   assert.equal(body.auth_code,'one-time-code');
   return {access_token:'google-token',refresh_token:'refresh-token',expires_in:60};
  }
  assert.equal(path,'/rest/v1/rpc/get_sharikx2_google_owner_project_v1');
  assert.equal(token,'google-token');
  assert.ok(body.p_device_id);
  return reply;
 };
 let {url:authorization,callback}=await start();
 assert.equal(cleanGoogleOwnerCallback(callback).href,location.href);
 reply={...reply,role:'viewer'};
 await assert.rejects(completeGoogleOwnerLogin({api,location:callback,storage:local,identityStorage,now:2000}),/تعذر تأكيد دخول المالك/);
 assert.equal(api.auth,null);
 await assert.rejects(completeGoogleOwnerLogin({api,location:callback,storage:local,identityStorage,now:2000}),/انتهت محاولة/);
 assert.equal(calls.length,2);
 ({url:authorization,callback}=await start());
 reply={...reply,role:'owner'};
 const project=await completeGoogleOwnerLogin({api,location:callback,storage:local,identityStorage,now:2000});
 assert.equal(project.id,'project');
 assert.equal(api.auth.access_token,'google-token');
});
