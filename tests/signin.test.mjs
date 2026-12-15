import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {invitation} from '../native/domain.mjs';

const app=readFileSync('App.tsx','utf8');
const start=app.indexOf('function SignIn('),end=app.indexOf('function ProfileEditor(',start);
const code=ts.transpileModule(app.slice(start,end),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.React}}).outputText;
const tick=()=>new Promise(resolve=>setImmediate(resolve));

function createSignIn({member=true,respond=async()=>({token:'test-session'}),savedEmail=null}={}){
 const state=[],effects=[],calls=[],saved=[],connected=[],alerts=[];
 let cursor=0,tree;
 const React={createElement:(type,props,...children)=>({type,props:{...props,children}}),Fragment:'Fragment'};
 const useState=initial=>{const i=cursor++;if(!(i in state))state[i]=typeof initial==='function'?initial():initial;return[state[i],value=>{state[i]=typeof value==='function'?value(state[i]):value}]};
 const useRef=initial=>{const i=cursor++;return state[i]??(state[i]={current:initial})};
 const useEffect=(effect,deps)=>{const i=cursor++,before=state[i];if(!before||deps.some((value,n)=>value!==before[n])){state[i]=deps;effects.push(effect)}};
 const request=async(...args)=>{calls.push(args);return respond(...args)};
 const SecureStore={WHEN_UNLOCKED_THIS_DEVICE_ONLY:'device-only',getItemAsync:async()=>savedEmail,setItemAsync:async(...args)=>{saved.push(args)}};
 const Linking={getInitialURL:async()=>null,addEventListener:()=>({remove(){}}),openURL:async()=>{}};
 const names=['React','useState','useRef','useEffect','MEMBER','variant','ORIGIN','emailStorageKey','initialInvitationHandled','request','SecureStore','Linking','Keyboard','Platform','Alert','invitation','useTheme','layout','KeyboardAvoidingView','ScrollView','Badge','Title','Copy','Card','Field','Button'];
 const values=[React,useState,useRef,useEffect,member,member?'member':'staff','https://studioflowiq.com','test.email',false,request,SecureStore,Linking,{dismiss(){}},{OS:'ios'},{alert:(...args)=>alerts.push(args)},invitation,()=>({danger:'red'}),{page:{},heading:{}},'KeyboardAvoidingView','ScrollView','Badge','Title','Copy','Card','Field','Button'];
 const SignIn=new Function(...names,code+'\nreturn SignIn;')(...values);
 function nodes(node){if(arguments.length===0)node=tree;if(Array.isArray(node))return node.flatMap(nodes);if(!node||typeof node!=='object')return[];return[node,...nodes(node.props.children)]}
 function render(){cursor=0;tree=SignIn({onConnect:async value=>connected.push(value),error:''});while(effects.length)effects.shift()();return tree}
 function field(label){return nodes().find(node=>node.type==='Field'&&node.props.label===label)}
 function button(title){return nodes().find(node=>node.type==='Button'&&node.props.title===title)}
 function change(label,value){const node=field(label);assert.ok(node,'missing field '+label);node.props.onChangeText(value);render()}
 async function press(title){const node=button(title);assert.ok(node,'missing button '+title);assert.notEqual(node.props.disabled,true,'disabled button '+title);node.props.onPress();render();await tick();render()}
 function text(node){if(arguments.length===0)node=tree;if(Array.isArray(node))return node.map(text).join(' ');if(!node||typeof node==='boolean')return'';if(typeof node==='object')return text(node.props.children);return String(node)}
 render();
 return {render,nodes,field,button,change,press,text,calls,saved,connected,alerts};
}

async function enterCredentials(ui,email='member@example.invalid',password='MemberTestPassword123'){
 ui.change('Member email',email);await ui.press('Continue');ui.change('Password',password);
}

test('activated members can sign in with email and password without an invitation',async()=>{
 const ui=createSignIn();
 assert.ok(ui.field('Member email'));
 assert.equal(ui.field('Private studio access link'),undefined);
 assert.equal(ui.button('Continue').props.disabled,true);
 await enterCredentials(ui,' member@example.invalid ');
 await ui.press('Sign in');
 assert.deepEqual(ui.calls,[['/api/member-login','',{action:'login',email:'member@example.invalid',password:'MemberTestPassword123'},'member']]);
 assert.deepEqual(ui.connected,['test-session']);
 assert.equal(ui.saved[0][1],'member@example.invalid');
});

test('failed member authentication stays on the credentials screen and can be retried',async()=>{
 let attempt=0;const ui=createSignIn({respond:async()=>{if(!attempt++)throw Error('Email or password is incorrect.');return{token:'retry-session'}}});
 await enterCredentials(ui);await ui.press('Sign in');
 assert.equal(ui.connected.length,0);assert.match(ui.text(),/Email or password is incorrect/);
 assert.ok(ui.field('Password'));assert.equal(ui.button('Sign in').props.disabled,false);
 await ui.press('Sign in');assert.deepEqual(ui.connected,['retry-session']);
});

test('multi-studio choice is sent only for the selected member email',async()=>{
 const ui=createSignIn({respond:async(_path,_token,body)=>body.studioId?{token:'chosen-session'}:{studios:[{id:'studio-a',name:'Studio A'}]}});
 await enterCredentials(ui);await ui.press('Sign in');await ui.press('Studio A');await ui.press('Sign in');
 assert.equal(ui.calls[1][2].studioId,'studio-a');
 await ui.press('Change email');ui.change('Member email','other@example.invalid');await ui.press('Continue');ui.change('Password','OtherTestPassword123');
 await ui.press('Sign in');assert.equal(ui.calls[2][2].studioId,undefined);
});

test('member setup inspects a valid invitation and requires matching passwords',async()=>{
 const invite='a'.repeat(64),ui=createSignIn({respond:async(_path,_token,body)=>body.action==='inspect'?{email:'member@example.invalid',canSetup:true}:{token:'setup-session'}});
 await ui.press('First visit? Set up with your invitation');
 ui.change('Private studio access link','https://studioflowiq.com/member#access='+invite);
 await ui.press('Set up my account');
 assert.deepEqual(ui.calls[0],['/api/member-login',invite,{action:'inspect'},'member']);
 assert.equal(ui.field('Member email').props.value,'member@example.invalid');
 await ui.press('Continue');ui.change('New password (12–128 characters)','NewMemberPassword123');
 ui.change('Confirm password','DifferentPassword123');
 assert.equal(ui.button('Create / reset member login').props.disabled,true);
 ui.change('Confirm password','NewMemberPassword123');await ui.press('Create / reset member login');
 assert.equal(ui.calls[1][1],invite);assert.equal(ui.calls[1][2].action,'setup');
 assert.deepEqual(ui.connected,['setup-session']);
});

test('an invalid invitation cannot be used as an authenticated session',async()=>{
 const ui=createSignIn();await ui.press('First visit? Set up with your invitation');
 ui.change('Private studio access link','https://attacker.example/member#access='+'a'.repeat(64));
 await ui.press('Set up my account');
 assert.equal(ui.calls.length,0);assert.equal(ui.connected.length,0);
 assert.match(ui.text(),/Paste the complete private link/);
});

test('staff email sign-in retains the authenticator and recovery-code field',async()=>{
 const ui=createSignIn({member:false});ui.change('Studio email','staff@example.invalid');await ui.press('Continue');
 ui.change('Password','StaffTestPassword123');ui.change('Authenticator or recovery code (if enabled)','123456');await ui.press('Sign in');
 assert.deepEqual(ui.calls,[['/api/mobile/session','',{action:'login',email:'staff@example.invalid',password:'StaffTestPassword123',mfaCode:'123456'},'staff']]);
});

test('saved email cannot replace email typed before secure storage finishes',async()=>{
 const ui=createSignIn({savedEmail:'saved@example.invalid'});ui.change('Member email','typed@example.invalid');await tick();ui.render();
 assert.equal(ui.field('Member email').props.value,'typed@example.invalid');
});

test('keyboard submission cannot start a second request while sign-in is pending',async()=>{
 let finish;const ui=createSignIn({respond:()=>new Promise(resolve=>{finish=resolve})});await enterCredentials(ui);
 ui.field('Password').props.onSubmitEditing();ui.render();
 assert.equal(ui.button('Sign in').props.disabled,true);
 ui.field('Password').props.onSubmitEditing();
 assert.equal(ui.calls.length,1);
 finish({token:'single-session'});await tick();ui.render();assert.deepEqual(ui.connected,['single-session']);
});
