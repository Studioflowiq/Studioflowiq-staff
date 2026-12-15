import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import config from '../app.config.js';
import {validateReviewUpload} from '../scripts/check-review-upload.cjs';
import {validateReviewCredentials} from '../scripts/check-review-credentials.cjs';
import {spawnSync} from 'node:child_process';

const app=JSON.parse(readFileSync(new URL('../app.json',import.meta.url),'utf8')).expo;
const eas=JSON.parse(readFileSync(new URL('../eas.json',import.meta.url),'utf8'));
const expected={
 management:{version:'1.0.3',asc:'6823149422',project:'a37f4684-12e6-4eb2-857b-d91a04e1a5e6',nextBuild:'11'},
 guest:{version:'1.0.1',asc:'6823152178',project:'8be41244-d0e4-4cd6-87ab-3d609388596d',nextBuild:'8'},
};
test('review candidates retain each existing app identity, marketing version and remote build increment',()=>{
 const previous=process.env.EXPO_PUBLIC_APP_VARIANT;
 try{
  assert.equal(eas.cli.appVersionSource,'remote');
  for(const [variant,target] of Object.entries(expected)){
   process.env.EXPO_PUBLIC_APP_VARIANT=variant;
   const value=config({config:app}),profile=variant+'-testflight';
   assert.equal(value.ios.bundleIdentifier,'com.vayhaven.'+variant);
   assert.equal(value.extra.eas.projectId,target.project);
   assert.equal(value.version,target.version);
   assert.equal(eas.build[profile].env.EXPO_PUBLIC_APP_VARIANT,variant);
   assert.equal(eas.build[profile].autoIncrement,true);
   assert.equal(eas.build[profile].distribution,'store');
   assert.notEqual(eas.build[profile].ios?.simulator,true);
   assert.equal(eas.submit[profile].ios.ascAppId,target.asc);
   assert.equal(eas.submit[profile].ios.bundleIdentifier,value.ios.bundleIdentifier);
   assert.equal(value.plugins.find(item=>Array.isArray(item)&&item[0]==='expo-build-properties')?.[1].ios.enableSceneSupport,true);
  }
 }finally{if(previous===undefined)delete process.env.EXPO_PUBLIC_APP_VARIANT;else process.env.EXPO_PUBLIC_APP_VARIANT=previous;}
});

test('upload guard rejects another app, version, simulator, stale build, or unrelated profile',()=>{
 for(const [variant,target] of Object.entries(expected)){
  const metadata={build_id:'11111111-2222-4333-8444-555555555555',app_identifier:'com.vayhaven.'+variant,app_version:target.version,app_build_version:target.nextBuild,platform:'ios',distribution:'store',profile:variant+'-testflight',simulator:false};
  const values={EXPO_PUBLIC_APP_VARIANT:variant,VAY_REVIEW_BUILD_METADATA:JSON.stringify(metadata),VAY_REVIEW_EXPECTED_BUILD_ID:metadata.build_id,VAY_REVIEW_EXPECTED_BUILD_NUMBER:metadata.app_build_version};
  assert.equal(validateReviewUpload(values).version,target.version);
  assert.throws(()=>validateReviewUpload({...values,EXPO_PUBLIC_APP_VARIANT:'vendor'}));
  for(const patch of [{app_identifier:'com.vayhaven.vendor'},{app_version:'99.0.0'},{app_build_version:'6'},{app_build_version:'undefined'},{platform:'android'},{distribution:'internal'},{profile:'vendor-testflight'},{simulator:true},{simulator:'true'},{simulator:''},{simulator:'null'},{simulator:'undefined'},{simulator:0},{build_id:''}])assert.throws(()=>validateReviewUpload({...values,VAY_REVIEW_BUILD_METADATA:JSON.stringify({...metadata,...patch})}));
  for(const raw of ['', 'null', '[]', 'false', '{}', 'invalid'])assert.throws(()=>validateReviewUpload({...values,VAY_REVIEW_BUILD_METADATA:raw}));
 }
});

test('nullable simulator output preserves the filtered App Store build and exact identity checks',()=>{
 const metadata={build_id:'4d4d1198-1335-4c75-b124-813324eeb06f',app_identifier:'com.vayhaven.management',app_version:'1.0.3',app_build_version:'11',platform:'ios',distribution:'store',profile:'management-testflight',simulator:false};
 const values={EXPO_PUBLIC_APP_VARIANT:'management',VAY_REVIEW_EXPECTED_BUILD_ID:metadata.build_id,VAY_REVIEW_EXPECTED_BUILD_NUMBER:'11'};
 for(const simulator of [false,'false',null,undefined]){
  const env={...values,VAY_REVIEW_BUILD_METADATA:JSON.stringify({...metadata,simulator})};
  assert.ok(Object.values(env).every(value=>typeof value==='string'&&value.length>0));
  assert.equal(validateReviewUpload(env).buildId,metadata.build_id);
  assert.throws(()=>validateReviewUpload({...env,VAY_REVIEW_EXPECTED_BUILD_ID:'11111111-2222-4333-8444-555555555555'}));
  assert.throws(()=>validateReviewUpload({...env,VAY_REVIEW_EXPECTED_BUILD_NUMBER:'12'}));
  assert.throws(()=>validateReviewUpload({...env,VAY_REVIEW_EXPECTED_BUILD_ID:undefined}));
  assert.throws(()=>validateReviewUpload({...env,VAY_REVIEW_EXPECTED_BUILD_NUMBER:undefined}));
  for(const patch of [{distribution:null},{distribution:'internal'},{platform:null},{profile:null},{app_identifier:'com.vayhaven.guest'},{app_version:'1.0.1'}])assert.throws(()=>validateReviewUpload({...env,VAY_REVIEW_BUILD_METADATA:JSON.stringify({...metadata,simulator,...patch})}));
 }
});

test('authenticated checks reject masked credentials before login without exposing values',()=>{
 const values={MAESTRO_REVIEW_EMAIL:'review@example.invalid',MAESTRO_REVIEW_PASSWORD:'test-only-private-value'};
 assert.equal(validateReviewCredentials(values),true);
 for(const key of Object.keys(values))for(const value of ['', ' ', '<redacted>', '[REDACTED]', 'masked', 'hidden', '********', '••••••']){
  assert.throws(()=>validateReviewCredentials({...values,[key]:value}),/Authenticated review checks blocked/);
 }
 const result=spawnSync(process.execPath,[new URL('../scripts/check-review-credentials.cjs',import.meta.url).pathname],{env:{...process.env,...values,MAESTRO_REVIEW_EMAIL:'<redacted>'},encoding:'utf8'});
 assert.equal(result.status,1);
 assert.match(result.stderr,/Authenticated review checks blocked/);
 assert.ok(!result.stdout.includes(values.MAESTRO_REVIEW_PASSWORD)&&!result.stderr.includes(values.MAESTRO_REVIEW_PASSWORD));
 assert.ok(!result.stdout.includes('<redacted>')&&!result.stderr.includes('<redacted>'));
});
