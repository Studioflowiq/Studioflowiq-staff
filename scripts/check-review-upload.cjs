'use strict';

const targets={
 management:{bundle:'com.vayhaven.management',version:'1.0.3',reviewedBuild:10,profile:'management-testflight'},
 guest:{bundle:'com.vayhaven.guest',version:'1.0.1',reviewedBuild:6,profile:'guest-testflight'},
};

function validateReviewUpload(values){
 const variant=values.EXPO_PUBLIC_APP_VARIANT,target=targets[variant];
 if(!target)throw Error('This release workflow is only for Management or Guest.');
 let metadata;
 try{metadata=JSON.parse(values.VAY_REVIEW_BUILD_METADATA);}catch{throw Error('Refusing upload: build metadata must be valid JSON.');}
 if(!metadata||typeof metadata!=='object'||Array.isArray(metadata))throw Error('Refusing upload: build metadata must be an object.');
 const expected={app_identifier:target.bundle,app_version:target.version,profile:target.profile,platform:'ios',distribution:'store'};
 for(const [key,value] of Object.entries(expected))if(String(metadata[key])!==value)throw Error('Refusing upload: '+key+' does not match this app’s store build.');
 // Build/get-build outputs can contain a boolean even though the docs describe
 // strings. Serialize the complete output object into env, then check explicitly.
 if(metadata.simulator!==false&&metadata.simulator!=='false')throw Error('Refusing upload: the build must explicitly be a non-simulator build.');
 const uuid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
 if(!uuid.test(String(metadata.build_id||'')))throw Error('Refusing upload: the build job did not return a valid build ID.');
 const build=String(metadata.app_build_version||'');
 if(!/^\d+$/.test(build)||Number(build)<=target.reviewedBuild)throw Error('Refusing upload: the build number must be newer than the reviewed build.');
 const expectedId=values.VAY_REVIEW_EXPECTED_BUILD_ID,expectedBuild=values.VAY_REVIEW_EXPECTED_BUILD_NUMBER;
 if(expectedId!==undefined||expectedBuild!==undefined){
  if(!uuid.test(String(expectedId||''))||String(expectedId).toLowerCase()!==metadata.build_id.toLowerCase())throw Error('Refusing upload: retrieved build ID does not match the explicitly selected build.');
  if(!/^\d+$/.test(String(expectedBuild||''))||String(expectedBuild)!==build)throw Error('Refusing upload: retrieved build number does not match the explicitly selected build.');
 }
 return {variant,bundle:target.bundle,version:target.version,build,buildId:metadata.build_id};
}

module.exports={validateReviewUpload};
if(require.main===module){
 const result=validateReviewUpload(process.env);
 console.log('Verified '+result.bundle+' '+result.version+' ('+result.build+') from build '+result.buildId+'.');
}
