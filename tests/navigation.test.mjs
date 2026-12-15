import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import ts from 'typescript';

const exports={};
runInNewContext(ts.transpileModule(readFileSync(new URL('../navigation.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports,URL});
const {navigationTarget,allowPaymentFrame,trustedScanMessage}=exports;

test('software plan promotions cannot open in the native webview',()=>{
  for(const path of ['/pricing','/pricing/','/pricing?plan=club','/%70ricing','//pricing','/pricing#compare'])assert.equal(navigationTarget('https://volleza.com'+path),'blocked',path);
});

test('physical club payments and existing software agreement status remain reachable',()=>{
  for(const path of ['/member','/member?cardCheckout=invoice-1','/workspace','/software-billing','/api/invoice-payment','/api/recurring-memberships','/club-rates','/login','/account'])assert.equal(navigationTarget('https://volleza.com'+path),'internal',path);
  for(const url of ['https://square.link/u/invoice','https://sandbox.square.link/u/invoice','https://checkout.square.site/invoice'])assert.equal(navigationTarget(url),'external',url);
  assert.equal(allowPaymentFrame('https://web.squarecdn.com/card',false),true);
  assert.equal(allowPaymentFrame('https://web.squarecdn.com/card',true),false);
});

test('origin, credential and scan bridge restrictions remain intact',()=>{
  for(const url of ['https://volleza.com.evil.invalid/member','https://square.link.evil.invalid/pay','https://user:password@volleza.com/member','http://volleza.com/member','javascript:alert(1)','https://square.link:444/u/id'])assert.equal(navigationTarget(url),'blocked',url);
  assert.equal(trustedScanMessage('https://volleza.com/member','{"action":"scan"}'),true);
  assert.equal(trustedScanMessage('https://other.invalid','{"action":"scan"}'),false);
});
