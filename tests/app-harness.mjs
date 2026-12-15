import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import {navigationKind,ORIGIN} from '../lib/planning.mjs';
import {featureGuide} from '../lib/feature-guides.mjs';
import {toolAccessProbe} from '../lib/tool-access-probe.mjs';

export function loadComponent(path,modules,extra=''){
 const code=ts.transpileModule(fs.readFileSync(new URL('../'+path,import.meta.url),'utf8')+extra,{compilerOptions:{jsx:ts.JsxEmit.React,module:ts.ModuleKind.CommonJS,esModuleInterop:true,target:ts.ScriptTarget.ES2022}}).outputText;
 const context={exports:{},require:name=>Object.hasOwn(modules,name)?modules[name]:{},URL,Map,Set,console,setTimeout,clearTimeout};
 vm.runInNewContext(code,context);
 return context.exports;
}

export function nodesIn(tree){
 const nodes=[];
 function walk(node){if(!node||typeof node!=='object')return;nodes.push(node);node.children?.forEach(walk)}
 walk(tree);return nodes;
}

export function textIn(node){
 if(typeof node==='string'||typeof node==='number')return String(node);
 return node?.children?.map(textIn).join('')||'';
}

export function createAppHarness({platform='ios'}={}){
 let stateIndex=0,refIndex=0,nodes=[];
 const states=[],refs=[],handles=new WeakMap();
 const react={
  createElement:(type,props,...children)=>({type,props:props||{},children:children.flat(Infinity)}),
  useState(initial){const i=stateIndex++;if(!(i in states))states[i]=typeof initial==='function'?initial():initial;return[states[i],value=>{states[i]=typeof value==='function'?value(states[i]):value}]},
  useRef(initial){const i=refIndex++;return refs[i]??(refs[i]={current:initial})},
  useEffect(){},
 };
 const rn=new Proxy({
  StyleSheet:{create:styles=>styles,hairlineWidth:1,absoluteFillObject:{position:'absolute',top:0,left:0,right:0,bottom:0}},
  Platform:{OS:platform},Keyboard:{dismiss(){}},
 },{get:(target,key)=>target[key]||key});
 const modules={
  react,'react-native':rn,
  'react-native-safe-area-context':{SafeAreaView:'SafeAreaView',SafeAreaProvider:'SafeAreaProvider'},
  'react-native-webview':{WebView:'WebView'},'expo-status-bar':{StatusBar:'StatusBar'},
  '@expo/vector-icons':{Ionicons:'Ionicons'},'expo-haptics':{selectionAsync:async()=>{}},
  '@react-native-async-storage/async-storage':{getItem:async()=>null,setItem:async()=>{}},
  './FlightWorkspace':{default:'FlightWorkspace',__esModule:true,useFlightPlan:()=>({plan:{},result:null})},
  './AppleMembership':'AppleMembership','./FeatureGuide':'FeatureGuide',
  './modules/av8-receiver':null,
  './lib/planning.mjs':{navigationKind,ORIGIN},
  './lib/app-presentation':{appPresentation:''},'./lib/planning-presentation':{planningPresentation:()=>''},
  './lib/tool-access-probe.mjs':{toolAccessProbe},
  './lib/pressure-bridge.mjs':{pressureWebBridge:''},
  './lib/feature-guides.mjs':{featureGuide},
 };
 modules['./lib/api-error']=loadComponent('lib/api-error.ts',{});
 const {FlightApp}=loadComponent('App.tsx',modules,'\nexport {FlightApp};');
 const Guide=loadComponent('FeatureGuide.tsx',modules).default;
 function render(){
  stateIndex=refIndex=0;nodes=nodesIn(FlightApp());
  for(const node of nodes.filter(n=>n.type==='WebView'&&n.props.ref)){
   let handle=handles.get(node.props.ref);
   if(!handle){handle={reloads:0,scripts:[],reload(){this.reloads++},injectJavaScript(script){this.scripts.push(script)},goBack(){}};handles.set(node.props.ref,handle)}
   node.props.ref.current=handle;
  }
  return nodes;
 }
 function button(label){return nodes.find(n=>n.type==='Pressable'&&(n.props.accessibilityLabel===label||textIn(n)===label||n.children.some(c=>c?.type==='Text'&&textIn(c)===label)))}
 function press(label){const control=button(label);if(!control)throw Error('Missing control: '+label);control.props.onPress();render();return control}
 function message(data,url=ORIGIN+'/app-bridge.html'){bridge().props.onMessage({nativeEvent:{url,data:JSON.stringify(data)}});render()}
 const byID=id=>nodes.find(n=>n.props.testID===id);
 const bridge=()=>nodes.find(n=>n.type==='WebView'&&n.props.source?.uri===ORIGIN+'/app-bridge.html');
 render();
 return {render,press,button,byID,bridge,message,Guide,modules,get nodes(){return nodes},guide:()=>nodes.find(n=>n.type==='FeatureGuide'),membership:()=>nodes.find(n=>n.type==='AppleMembership'),content:()=>byID('av8-content-webview'),drawer:()=>byID('av8-features-modal')};
}
