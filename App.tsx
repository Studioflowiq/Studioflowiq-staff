import React,{useEffect,useRef,useState} from 'react';
import {ActivityIndicator,Alert,AppState,BackHandler,Image,KeyboardAvoidingView,Linking,Platform,Pressable,ScrollView,StyleSheet,Text,TextInput,View} from 'react-native';
import {SafeAreaProvider,SafeAreaView} from 'react-native-safe-area-context';
import {StatusBar} from 'expo-status-bar';
import {WebView} from 'react-native-webview';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import * as Haptics from 'expo-haptics';
import {ORIGIN,activationURL,navigationKind,userLink,allowPaymentFrame,operationalNotificationURL,accountURL} from './lib/links.mjs';
import {WEB_BRIDGE,downloadPayload} from './lib/web-bridge.mjs';
import {File,Paths} from 'expo-file-system';
import * as Sharing from 'expo-sharing';
const VARIANT = process.env.EXPO_PUBLIC_APP_VARIANT || 'management';
const MANAGEMENT_APP = VARIANT === 'management';
const VENDOR_APP = VARIANT === 'vendor';
const APP_PATH = VENDOR_APP?'/?app=vendor&portal=vendor':MANAGEMENT_APP?'/?app=manager':'/?app=guest';
const APP_COLOR = VENDOR_APP?'#c45b16':MANAGEMENT_APP?'#07348f':'#157e82';
const APP_ICON = VENDOR_APP?require('./assets/icon-vendor.png'):MANAGEMENT_APP?require('./assets/icon-management.png'):require('./assets/icon-guest.png');
type Screen='home'|'portal'|'reminders'|'support';
type Reminder={id:string;title:string;when:string};
Notifications.setNotificationHandler({handleNotification:async()=>({shouldShowBanner:true,shouldShowList:true,shouldPlaySound:true,shouldSetBadge:false})});
export default function App(){return <SafeAreaProvider><MobileApp/></SafeAreaProvider>}
function MobileApp(){
 const [screen,setScreen]=useState<Screen>('home'),[role,setRole]=useState<'guest'|'management'|'vendor'>(VENDOR_APP?'vendor':MANAGEMENT_APP?'management':'guest'),[url,setUrl]=useState(ORIGIN+APP_PATH),[link,setLink]=useState(''),[error,setError]=useState(false),[canBack,setCanBack]=useState(false),[reminders,setReminders]=useState<Reminder[]>([]),[busy,setBusy]=useState(false),[label,setLabel]=useState(VENDOR_APP?'Time to check my assigned jobs':MANAGEMENT_APP?'Time to check today’s arrivals':'Time to check out');
 const [portalOpened,setPortalOpened]=useState(false),[portalLoading,setPortalLoading]=useState(true),[portalAttempt,setPortalAttempt]=useState(0);
 const web=useRef<WebView>(null),webReady=useRef(false),sharing=useRef(false),color=APP_COLOR;
 function retryPortal(){
  webReady.current=false;
  setCanBack(false);
  setError(false);
  setPortalLoading(true);
  setPortalAttempt(attempt=>attempt+1);
 }
 useEffect(()=>{
  if(!portalOpened||!portalLoading||error)return;
  const timeout=setTimeout(()=>setError(true),15000);
  return()=>clearTimeout(timeout);
 },[portalOpened,portalLoading,error,portalAttempt,url]);
 function refreshPortal(){Alert.alert('Refresh workspace?','Save any message or unfinished changes first.',[{text:'Keep working',style:'cancel'},{text:'Refresh',onPress:()=>{setPortalLoading(true);setError(false);web.current?.reload()}}])}
 async function handleMessage(raw:string,source:string){
  try{if(new URL(source).origin!==ORIGIN||raw.length>14000000)return;const message=JSON.parse(raw);
   if(!MANAGEMENT_APP&&!VENDOR_APP&&message.type==='guest-phone-alerts'&&['register','remove'].includes(message.action)){
    try {
     if(message.action==='register'){
      if(Platform.OS==='android')await Notifications.setNotificationChannelAsync('guest-announcements',{name:'Guest announcements',importance:Notifications.AndroidImportance.DEFAULT});
      const current=await Notifications.getPermissionsAsync();
      const permission=current.granted?current:await Notifications.requestPermissionsAsync();
      if(!permission.granted)throw Error('Allow notifications in your phone settings first.');
     }
     const {data:token}=await Notifications.getExpoPushTokenAsync({projectId:process.env.EAS_PROJECT_ID_GUEST||'8be41244-d0e4-4cd6-87ab-3d609388596d'});
     const payload=JSON.stringify(JSON.stringify({action:message.action,token}));
     web.current?.injectJavaScript(`(async()=>{let detail;try{const response=await fetch('/api/phone-announcements',{method:'POST',headers:{'Content-Type':'application/json'},body:${payload}});const data=await response.json();if(!response.ok)throw Error(data.error);detail=${JSON.stringify(message.action==='register'?'Phone alerts enabled.':'Phone alerts turned off.')};}catch(error){detail=error.message||'Unable to update phone alerts.';}window.dispatchEvent(new CustomEvent('vayhaven-phone-alert-status',{detail}));})();true;`);
    } catch(error) {
     const detail=JSON.stringify(error instanceof Error?error.message:'Unable to update phone alerts.');
     web.current?.injectJavaScript(`window.dispatchEvent(new CustomEvent('vayhaven-phone-alert-status',{detail:${detail}}));true;`);
    }
    return;
   }
   if(message.type==='notification-connect'){
    if(typeof message.requestId!=='string'||message.requestId.length>100)return;
    let token='',error='';let timeout:ReturnType<typeof setTimeout>|undefined;try{
     if(Platform.OS==='android')await Notifications.setNotificationChannelAsync('operations',{name:'Operational updates',importance:Notifications.AndroidImportance.HIGH});
     let permission=await Notifications.getPermissionsAsync();if(!permission.granted&&message.ask===true)permission=await Notifications.requestPermissionsAsync();
     if(permission.granted){const projectId=Constants.expoConfig?.extra?.eas?.projectId||Constants.easConfig?.projectId;if(!projectId)throw Error('App push configuration is unavailable.');const result=await Promise.race([Notifications.getExpoPushTokenAsync({projectId}),new Promise<never>((_,reject)=>{timeout=setTimeout(()=>reject(Error('Push token request timed out')),10000);})]);token=result.data;}
     else error='Phone permission needed · allow notifications in device settings.';
    }catch{error='The phone could not register for notifications. Check your connection and try again.';}finally{if(timeout)clearTimeout(timeout);}
    web.current?.injectJavaScript('window.dispatchEvent(new CustomEvent("vayhaven:push-result",{detail:'+JSON.stringify({requestId:message.requestId,token,error})+'}));true;');return;
   }
   if(message.type==='open-link'){const target=userLink(message.url);if(target)await Linking.openURL(target);return}
   if(message.type==='download-error'){Alert.alert('Download unavailable',String(message.message||'Please try again.').slice(0,200));return}
   const payload=downloadPayload(message);if(!payload||sharing.current){if(!payload&&message.type==='download')Alert.alert('Download unavailable','Use your browser for this file type or files over 10 MB.');return}
   sharing.current=true;let file:File|undefined;try{if(!await Sharing.isAvailableAsync())throw Error('File sharing is unavailable on this device.');file=new File(Paths.cache,'vayhaven-'+Date.now()+'-'+payload.name);file.create();file.write(payload.base64,{encoding:'base64'});await Sharing.shareAsync(file.uri,{mimeType:payload.mime,dialogTitle:'Save or share '+payload.name});}finally{if(file?.exists)file.delete();sharing.current=false}
  }catch{Alert.alert('Unable to open','Please try again or open VayHaven in your browser.')}
 }
 useEffect(()=>{const sub=AppState.addEventListener('change',state=>{if(state==='active'){web.current?.injectJavaScript("window.dispatchEvent(new Event('focus'));document.dispatchEvent(new Event('visibilitychange'));true;");void refreshReminders().catch(()=>{})}});return()=>sub.remove()},[]);
 function go(next:Screen){void Haptics.selectionAsync().catch(()=>{});if(next==='portal')setPortalOpened(true);setScreen(next)}
 function openPortal(nextRole:typeof role,path?:string){setRole(nextRole);if(path&&path===url&&webReady.current)web.current?.injectJavaScript('window.location.assign('+JSON.stringify(path)+');true;');setUrl(path||ORIGIN+APP_PATH);if(error)retryPortal();go('portal')}
 async function refreshReminders(){const rows=await Notifications.getAllScheduledNotificationsAsync();setReminders(rows.map(r=>({id:r.identifier,title:r.content.title||'Stay reminder',when:String(r.content.data?.when||'Scheduled')})))}
 useEffect(()=>{
  void refreshReminders().catch(()=>{});
  function openAlert(response:Notifications.NotificationResponse){
   const data=response.notification.request.content.data||{};
   if(!MANAGEMENT_APP&&!VENDOR_APP&&data.screen==='announcement'&&typeof data.notificationId==='string'&&/^[a-f0-9-]{36}$/i.test(data.notificationId)){
    const target=ORIGIN+APP_PATH+'&announcement='+encodeURIComponent(data.notificationId);
    setUrl(target);
    web.current?.injectJavaScript('if(location.href!=='+JSON.stringify(target)+')location.assign('+JSON.stringify(target)+');true;');
   }
   const target=operationalNotificationURL(data,VARIANT);
   if(target){
    if(webReady.current&&web.current){const notificationId=new URL(target).searchParams.get('notification')||'';web.current.injectJavaScript('if(window.__vayhavenNotificationReady){window.dispatchEvent(new CustomEvent("vayhaven:notification-open",{detail:{notificationId:'+JSON.stringify(notificationId)+'}}));}else{location.assign('+JSON.stringify(target)+');}true;');}
    else setUrl(target);
   }
   go('portal');
   void Notifications.clearLastNotificationResponseAsync().catch(()=>{});
  }
  const response=Notifications.addNotificationResponseReceivedListener(openAlert);
  void Notifications.getLastNotificationResponseAsync().then(last=>{if(last)openAlert(last);}).catch(()=>{});
  return()=>response.remove();
 },[]);
 useEffect(()=>{const sub=BackHandler.addEventListener('hardwareBackPress',()=>{if(screen==='portal'&&canBack){web.current?.goBack();return true}if(screen!=='home'){go('home');return true}return false});return()=>sub.remove()},[screen,canBack]);
 async function addReminder(minutes:number){if(busy)return;setBusy(true);try{if(Platform.OS==='android')await Notifications.setNotificationChannelAsync('stay-reminders',{name:'Stay reminders',importance:Notifications.AndroidImportance.DEFAULT});const existing=await Notifications.getPermissionsAsync();const permission=existing.granted?existing:await Notifications.requestPermissionsAsync();if(!permission.granted){Alert.alert('Notifications are off','Enable notifications in your phone settings to receive reminders.');return}const when=new Date(Date.now()+minutes*60000).toLocaleString();await Notifications.scheduleNotificationAsync({content:{title:'VayHaven',body:label.trim()||'Time to check out',data:{when}},trigger:{type:Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,seconds:minutes*60,repeats:false,channelId:'stay-reminders'}});await refreshReminders();Alert.alert('Reminder added',`We’ll remind you in ${minutes} minutes.`)}catch{Alert.alert('Could not add reminder','Please try again.')}finally{setBusy(false)}}
 function openLink(){const parsed=activationURL(link,VARIANT);if(!parsed){Alert.alert('Check your invitation','Paste the private VayHaven invitation or recovery link your property manager sent you.');return}setLink('');openPortal(role,parsed)}
 return <SafeAreaView style={s.app} edges={['top','bottom']}><KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}><StatusBar style="dark"/>{screen!=='portal'&&<View style={s.header}><Image source={APP_ICON} style={s.logo}/><View style={{flex:1}}><Text style={s.brand}>VayHaven</Text><Text style={[s.caption,{color}]}>{VENDOR_APP?'VENDOR · JOBS & SERVICES':MANAGEMENT_APP?'MANAGEMENT':'GUEST · YOUR STAY'}</Text></View></View>}
 <View style={{flex:1,display:screen==='portal'?'flex':'none'}}>{portalOpened&&<WebView key={portalAttempt} ref={web} source={{uri:url}} originWhitelist={[ORIGIN,'https://*']} applicationNameForUserAgent={'VayHaven/'+(Constants.expoConfig?.version||'1.0.3')+' '+VARIANT} injectedJavaScript={WEB_BRIDGE} injectedJavaScriptForMainFrameOnly onMessage={e=>void handleMessage(e.nativeEvent.data,e.nativeEvent.url)} onFileDownload={e=>{if(navigationKind(e.nativeEvent.downloadUrl)==='internal')web.current?.injectJavaScript('window.dispatchEvent(new CustomEvent("vayhaven:download",{detail:{url:'+JSON.stringify(e.nativeEvent.downloadUrl)+'}}));true;')}} sharedCookiesEnabled thirdPartyCookiesEnabled={false} javaScriptEnabled domStorageEnabled allowsBackForwardNavigationGestures setSupportMultipleWindows={false} mixedContentMode="never" onNavigationStateChange={state=>setCanBack(state.canGoBack)} onLoadStart={()=>{webReady.current=false;setPortalLoading(true)}} onLoad={()=>{webReady.current=true;setPortalLoading(false)}} onContentProcessDidTerminate={()=>setError(true)} onRenderProcessGone={()=>setError(true)} onError={()=>setError(true)} onHttpError={e=>{if(e.nativeEvent.statusCode>=500)setError(true)}} onShouldStartLoadWithRequest={request=>{if(allowPaymentFrame(request.url,request.isTopFrame))return true;if(!request.isTopFrame&&request.url.startsWith('blob:'+ORIGIN+'/'))return true;const kind=navigationKind(request.url);if(kind==='internal')return true;if(kind==='external')void Linking.openURL(request.url).catch(()=>Alert.alert('Unable to open','Please try again.'));return false}}/>}{portalLoading&&!error&&<View style={s.loading} pointerEvents="none"><ActivityIndicator color={color}/><Text>Opening VayHaven…</Text></View>}{error&&<View style={s.error}><Text style={s.title}>Let’s reconnect.</Text><Text style={s.body}>The portal did not finish loading. Try reconnecting, or open the portal in Safari.</Text><Pressable style={[s.button,{backgroundColor:color}]} onPress={retryPortal}><Text style={s.buttonText}>Try again</Text></Pressable><Pressable accessibilityRole="link" onPress={()=>void Linking.openURL(url).catch(()=>Alert.alert('Unable to open','Please try again.'))}><Text style={s.body}>Open in browser</Text></Pressable></View>}</View>{screen!=='portal'&&<ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
 {screen==='home'&&<><Text style={[s.eyebrow,{color}]}>EVERY STAY. EVERYTHING CONNECTED.</Text><Text style={s.hero}>{VENDOR_APP?'Your jobs.\nYour workspace.':MANAGEMENT_APP?'Every property.\nOne workspace.':"Your stay.\nMade simple."}</Text><Text style={s.body}>{VENDOR_APP?'View assigned jobs, accept work, share progress photos, submit invoices and message your property manager.':MANAGEMENT_APP?'Manage reservations, calendars, rates, reports and operations. Open Portals for separate guest, owner and vendor inboxes using your assigned account.':'View your stays, arrival details, payments and documents. Message your property manager and send service requests from your guest portal.'}</Text><Pressable accessibilityRole="button" style={[s.card,{borderColor:color}]} onPress={()=>openPortal(role)}><Text style={[s.title,{color}]}>{VENDOR_APP?'Open vendor portal →':MANAGEMENT_APP?'Open management →':'Open my stay →'}</Text><Text style={s.body}>{VENDOR_APP?'For invited vendors and service teams.':MANAGEMENT_APP?'For property managers and operations teams.':'Sign in with the guest account your property manager invited.'}</Text></Pressable><View style={s.card}><Text style={s.title}>Have a private invitation?</Text><Text style={s.body}>Paste the access link from your property manager to activate your account.</Text><TextInput accessibilityLabel="Private VayHaven invitation link" value={link} onChangeText={setLink} placeholder="https://vayhaven.com/…" autoCapitalize="none" autoCorrect={false} secureTextEntry style={s.input}/><Pressable accessibilityRole="button" style={[s.button,{backgroundColor:color}]} onPress={openLink}><Text style={s.buttonText}>Open invitation</Text></Pressable></View><Text style={s.note}>Access is invitation-only. Your account determines what you can access.</Text></>}
 {screen==='reminders'&&<><Text style={s.hero}>{VENDOR_APP?'Keep every job\non track.':MANAGEMENT_APP?'Keep your day\non track.':'Enjoy the stay.\nRemember the details.'}</Text><Text style={s.body}>Set a personal reminder on this phone. These are personal reminders, separate from reservation updates.</Text><TextInput accessibilityLabel="Reminder message" value={label} onChangeText={setLabel} maxLength={120} style={s.input}/><View style={s.row}>{[15,30,60].map(minutes=><Pressable key={minutes} accessibilityRole="button" disabled={busy} style={[s.button,{backgroundColor:color,flex:1,opacity:busy?.5:1}]} onPress={()=>void addReminder(minutes)}><Text style={s.buttonText}>{minutes} min</Text></Pressable>)}</View><Text style={[s.title,{marginTop:28}]}>Upcoming reminders</Text>{reminders.length===0?<Text style={s.body}>No reminders scheduled on this phone.</Text>:reminders.map(r=><View key={r.id} style={s.card}><Text style={s.title}>{r.title}</Text><Text style={s.body}>{r.when}</Text><Pressable accessibilityRole="button" onPress={async()=>{try{await Notifications.cancelScheduledNotificationAsync(r.id);await refreshReminders()}catch{Alert.alert('Could not remove reminder','Please try again.')}}}><Text style={{color,marginTop:14}}>Remove reminder</Text></Pressable></View>)}</>}
 {screen==='support'&&<><Text style={s.hero}>Help for{'\n'}{VENDOR_APP?'your jobs.':MANAGEMENT_APP?'your workspace.':'your stay.'}</Text><Text style={s.body}>For job details, invoices, reservation questions or account access, contact the property manager listed in your portal.</Text><View style={s.card}><Text style={s.title}>Access managed by your property manager.</Text><Text style={s.body}>Your property manager provides invitations and manages your access. Send messages and requests through your portal.</Text></View><View style={s.card}><Text style={s.title}>My account</Text><Text style={s.body}>Open your personal account settings to change your password or permanently delete your account. Sign in first if needed.</Text><Pressable accessibilityRole="button" style={[s.button,{backgroundColor:color}]} onPress={()=>openPortal(role,accountURL(VARIANT)||undefined)}><Text style={s.buttonText}>Open account settings</Text></Pressable></View><Text style={s.note}>VayHaven · Version {Constants.expoConfig?.version||'1.0.3'}</Text></>}
 </ScrollView>}
 <View style={s.nav}>{(['home','portal','reminders','support'] as Screen[]).map(item=><Pressable key={item} accessibilityRole="button" accessibilityState={{selected:screen===item}} accessibilityLabel={item==='portal'&&screen==='portal'?'Refresh '+(VENDOR_APP?'my jobs':MANAGEMENT_APP?'workspace':'my stay'):item==='portal'?(VENDOR_APP?'Open my jobs':MANAGEMENT_APP?'Open workspace':'Open my stay'):item} onPress={()=>{if(item==='portal'&&screen==='portal'){refreshPortal()}else go(item)}} style={s.navItem}><Text style={{color:screen===item?color:'#627277',fontWeight:screen===item?'700':'400',fontSize:12}}>{item==='portal'?(VENDOR_APP?'My jobs':MANAGEMENT_APP?'Workspace':'My stay'):item[0].toUpperCase()+item.slice(1)}</Text></Pressable>)}</View></KeyboardAvoidingView></SafeAreaView>
}
const s=StyleSheet.create({app:{flex:1,backgroundColor:'#f6f9f7'},header:{flexDirection:'row',alignItems:'center',gap:12,padding:18,borderBottomWidth:1,borderColor:'#dfe8e4'},logo:{width:45,height:45,borderRadius:12},brand:{fontSize:20,fontWeight:'700',color:'#26343b'},caption:{fontSize:9,letterSpacing:1.2,marginTop:3},content:{padding:24,paddingBottom:40},eyebrow:{fontSize:11,letterSpacing:2,color:'#157e82',marginVertical:16},hero:{fontSize:38,lineHeight:43,fontWeight:'700',letterSpacing:-1.2,color:'#26343b',marginBottom:16},body:{fontSize:15,lineHeight:24,color:'#52676c',marginTop:9},card:{backgroundColor:'#fff',borderRadius:20,borderWidth:1,borderColor:'#dae5e2',padding:22,marginTop:20},title:{fontSize:19,fontWeight:'600',color:'#26343b'},button:{borderRadius:12,padding:16,alignItems:'center',marginTop:16},buttonText:{color:'#fff',fontSize:14,fontWeight:'600'},input:{backgroundColor:'#fff',borderWidth:1,borderColor:'#b8cdc7',borderRadius:10,padding:14,marginTop:16,fontSize:14,color:'#26343b'},row:{flexDirection:'row',gap:10},nav:{flexDirection:'row',borderTopWidth:1,borderColor:'#dfe8e4',backgroundColor:'#fff'},navItem:{flex:1,paddingVertical:20,alignItems:'center'},note:{fontSize:12,lineHeight:20,color:'#627277',marginTop:22},smallButton:{padding:10},loading:{position:'absolute',inset:0,alignItems:'center',justifyContent:'center',gap:15,backgroundColor:'#f6f9f7'},error:{position:'absolute',inset:0,justifyContent:'center',padding:30,backgroundColor:'#f6f9f7'}});
