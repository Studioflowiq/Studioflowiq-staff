import test from 'node:test';
import assert from 'node:assert/strict';
import {createAppHarness} from './app-harness.mjs';

test('external checkout retains its own safe area and every exit returns to AV8',()=>{
 const app=createAppHarness();
 app.press('Buy / Rent Aircraft');
 function openCheckout(){
  app.content().props.onShouldStartLoadWithRequest({url:'https://fiit-lyfe.myshopify.com/checkouts/test',isTopFrame:true});
  app.render();
  return app.nodes.find(n=>n.type==='Modal'&&n.props.visible===true&&n.props.testID!=='av8-features-modal');
 }
 let modal=openCheckout();
 assert.ok(modal,'the external source is presented');
 assert.equal(modal.children[0].type,'SafeAreaProvider');
 const safe=modal.children[0].children[0];
 assert.equal(safe.type,'SafeAreaView');
 assert.deepEqual(Array.from(safe.props.edges),['top','bottom','left','right']);
 app.press('Back to AV8 FLY');
 assert(!app.nodes.some(n=>n.type==='Modal'&&n.props.visible));
 modal=openCheckout();modal.props.onRequestClose();app.render();
 assert(!app.nodes.some(n=>n.type==='Modal'&&n.props.visible));
 openCheckout();app.press('Close source');
 assert(!app.nodes.some(n=>n.type==='Modal'&&n.props.visible));
});
