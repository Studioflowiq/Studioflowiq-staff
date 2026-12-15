'use strict';

const targets={
 management:{bundle:'com.vayhaven.management',version:'1.0.3',reviewedBuild:10,profile:'management-testflight'},
 guest:{bundle:'com.vayhaven.guest',version:'1.0.1',reviewedBuild:6,profile:'guest-testflight'},
};

function validateReviewUpload(values){
 const variant=values.EXPO_PUBLIC_APP_VARIANT,target=targets[variant];
 if(!target)throw Error('This release workflow is only for Management or Guest.');
 const expected={VAY_REVIEW_APP_IDENTIFIER:target.bundle,VAY_REVIEW_APP_VERSION:target.version,VAY_REVIEW_PROFILE:target.profile,VAY_REVIEW_PLATFORM:'ios',VAY_REVIEW_DISTRIBUTION:'store',VAY_REVIEW_SIMULATOR:'false'};
 for(const [key,value] of Object.entries(expected))if(String(values[key])!==value)throw Error('Refusing upload: '+key+' does not match this app’s store build.');
 if(!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(String(values.VAY_REVIEW_BUILD_ID||'')))throw Error('Refusing upload: the build job did not return a valid build ID.');
 const build=String(values.VAY_REVIEW_BUILD_NUMBER||'');
 if(!/^\d+$/.test(build)||Number(build)<=target.reviewedBuild)throw Error('Refusing upload: the build number must be newer than the reviewed build.');
 return {variant,bundle:target.bundle,version:target.version,build,buildId:values.VAY_REVIEW_BUILD_ID};
}

module.exports={validateReviewUpload};
if(require.main===module){
 const result=validateReviewUpload(process.env);
 console.log('Verified '+result.bundle+' '+result.version+' ('+result.build+') from build '+result.buildId+'.');
}
