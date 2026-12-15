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
  const values={EXPO_PUBLIC_APP_VARIANT:variant,VAY_REVIEW_BUILD_ID:'11111111-2222-4333-8444-555555555555',VAY_REVIEW_APP_IDENTIFIER:'com.vayhaven.'+variant,VAY_REVIEW_APP_VERSION:target.version,VAY_REVIEW_BUILD_NUMBER:target.nextBuild,VAY_REVIEW_PLATFORM:'ios',VAY_REVIEW_DISTRIBUTION:'store',VAY_REVIEW_PROFILE:variant+'-testflight',VAY_REVIEW_SIMULATOR:'false'};
  assert.equal(validateReviewUpload(values).version,target.version);
  for(const patch of [{EXPO_PUBLIC_APP_VARIANT:'vendor'},{VAY_REVIEW_APP_IDENTIFIER:'com.vayhaven.vendor'},{VAY_REVIEW_APP_VERSION:'99.0.0'},{VAY_REVIEW_BUILD_NUMBER:'6'},{VAY_REVIEW_BUILD_NUMBER:'undefined'},{VAY_REVIEW_PLATFORM:'android'},{VAY_REVIEW_DISTRIBUTION:'internal'},{VAY_REVIEW_PROFILE:'vendor-testflight'},{VAY_REVIEW_SIMULATOR:'true'},{VAY_REVIEW_BUILD_ID:''}])assert.throws(()=>validateReviewUpload({...values,...patch}));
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
