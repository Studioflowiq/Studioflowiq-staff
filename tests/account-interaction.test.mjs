import test from 'node:test';
import assert from 'node:assert/strict';
import {createAppHarness,nodesIn,textIn} from './app-harness.mjs';

test('iPad account navigation waits for drawer dismissal instead of overlapping native presentations',()=>{
 const app=createAppHarness();
 app.press('All features');
 assert.equal(app.drawer().props.visible,true);
 app.press('Account & sign in');
 assert.equal(app.drawer().props.visible,false);
 assert.equal(app.content(),undefined,'the account screen is not opened during drawer dismissal');
 assert.equal(app.guide().props.visible,false);
 app.drawer().props.onDismiss();app.render();
 assert.equal(app.content().props.source.uri,'https://av8fly.com/app-entry');
 app.drawer().props.onDismiss();app.render();
 assert.equal(app.content().props.source.uri,'https://av8fly.com/app-entry','a duplicate dismissal does not navigate again');
});

test('native membership opens only after the iOS drawer is dismissed; Android navigation stays immediate',()=>{
 const ios=createAppHarness();ios.press('All features');ios.press('Membership & billing');
 assert.equal(ios.membership().props.visible,false);
 ios.drawer().props.onDismiss();ios.render();
 assert.equal(ios.membership().props.visible,true);
 assert.equal(ios.guide().props.visible,false,'guidance does not present over native billing');
 const android=createAppHarness({platform:'android'});android.press('All features');android.press('Account & sign in');
 assert.equal(android.content().props.source.uri,'https://av8fly.com/app-entry');
});

test('closing quick-start help immediately removes its touch-blocking layer without a native modal',()=>{
 const app=createAppHarness();let visible=true;
 const props={id:'login',label:'Account & sign in',get visible(){return visible},close(){visible=false}};
 const tree=app.Guide(props),nodes=nodesIn(tree);
 assert.equal(nodes.some(n=>n.type==='Modal'),false,'help must not create another UIKit presentation');
 assert.equal(tree.props.accessibilityViewIsModal,true);
 const close=nodes.find(n=>n.type==='Pressable'&&textIn(n)==='Continue');
 assert.ok(close);close.props.onPress();
 assert.equal(app.Guide(props),null,'there is no remaining invisible overlay after dismissal');
 visible=true;app.Guide(props).props.onAccessibilityEscape();
 assert.equal(app.Guide(props),null);
});

test('account navigation and feature navigation clear an already-open help overlay',()=>{
 const app=createAppHarness();app.press('Feature guide');
 assert.equal(app.guide().props.visible,true);
 app.message({type:'av8-navigate',id:'login'});
 assert.equal(app.content().props.source.uri,'https://av8fly.com/app-entry');
 assert.equal(app.guide().props.visible,false);
 app.press('Feature guide');app.press('All features');
 assert.equal(app.guide().props.visible,false);
});

test('visible sign-in and native API bridge share the persistent iOS cookie store',()=>{
 const app=createAppHarness();app.message({type:'av8-navigate',id:'login'});
 for(const web of [app.content(),app.bridge()]){
  assert.equal(web.props.sharedCookiesEnabled,true);
  assert.equal(web.props.cacheEnabled,true,'cacheEnabled=false isolates WKWebView cookies on iOS');
  assert.notEqual(web.props.incognito,true);
 }
});

test('signing in from billing returns to membership and consumes that return destination once',()=>{
 const app=createAppHarness();app.message({type:'av8-navigate',id:'access'});
 assert.equal(app.membership().props.visible,true);
 app.membership().props.signIn();app.render();
 assert.equal(app.content().props.source.uri,'https://av8fly.com/app-entry');
 app.message({type:'av8-signed-in'});
 assert.equal(app.membership().props.visible,true);
 app.message({type:'av8-navigate',id:'login'});
 app.message({type:'av8-signed-in'});
 assert.equal(app.membership().props.visible,false,'later ordinary sign-in returns to the flight workspace');
 assert.ok(app.nodes.find(n=>n.type==='FlightWorkspace'));
});

test('a terminated account WebView reloads instead of leaving an inert page snapshot',()=>{
 const app=createAppHarness();app.message({type:'av8-navigate',id:'login'});
 const page=app.content(),handle=page.props.ref.current;
 page.props.onContentProcessDidTerminate();app.render();
 assert.equal(handle.reloads,1);
 assert.equal(app.content().props.source.uri,'https://av8fly.com/app-entry');
});

test('a terminated API bridge rejects pending work promptly and reconnects',async()=>{
 const app=createAppHarness();app.message({type:'av8-bridge-ready'});
 const workspace=app.nodes.find(n=>n.type==='FlightWorkspace');
 const request=workspace.props.request('/api/apple-billing/status');
 const rejection=assert.rejects(request,/connection restarted/);
 const bridge=app.bridge(),handle=bridge.props.ref.current;
 bridge.props.onContentProcessDidTerminate();
 await rejection;assert.equal(handle.reloads,1);
});
