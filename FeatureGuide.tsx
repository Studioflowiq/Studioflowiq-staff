import React from 'react';
import {Pressable,ScrollView,StyleSheet,Text,View} from 'react-native';
import {featureGuide} from './lib/feature-guides.mjs';
export default function FeatureGuide({id,label,visible,close}:{id:string;label:string;visible:boolean;close:()=>void}){
 // A second native Modal can be presented before the feature drawer has finished
 // dismissing on iPad. Keep this help in the app's view tree and remove it fully
 // when closed, so no UIKit presentation layer can remain above the account form.
 if(!visible)return null;
 const g=featureGuide(id,label);
 return <View testID="av8-feature-guide" style={s.overlay} accessibilityViewIsModal onAccessibilityEscape={close}>
  <View style={s.shade}><View style={s.card}><View style={s.heading}><Text style={s.kicker}>QUICK START</Text><Pressable accessibilityRole="button" accessibilityLabel="Close feature guide" onPress={close} style={s.close}><Text style={s.x}>×</Text></Pressable></View><ScrollView keyboardShouldPersistTaps="handled"><Text accessibilityRole="header" style={s.title}>{g.title}</Text><Text style={s.body}>{g.description}</Text>{g.steps.map((step,i)=><View key={step} style={s.row}><Text style={s.number}>{i+1}</Text><Text style={[s.body,{flex:1,marginTop:0}]}>{step}</Text></View>)}<Text style={s.note}>Reopen this guide anytime with the ? button in the header.</Text></ScrollView><Pressable accessibilityRole="button" onPress={close} style={s.button}><Text style={s.buttonText}>Continue</Text></Pressable></View></View>
 </View>
}
const s=StyleSheet.create({overlay:{position:'absolute',top:0,left:0,right:0,bottom:0,zIndex:1000,elevation:1000},shade:{flex:1,justifyContent:'center',padding:22,backgroundColor:'#061626b8'},card:{maxHeight:'85%',backgroundColor:'#102535',borderRadius:20,padding:22},heading:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},kicker:{fontSize:10,letterSpacing:1.5,fontWeight:'700',color:'#79cfff'},close:{minWidth:44,minHeight:44,alignItems:'center',justifyContent:'center'},x:{fontSize:28,color:'#c5e6ff'},title:{fontSize:25,fontWeight:'700',color:'#edf6ff',marginBottom:10},body:{fontSize:15,lineHeight:23,color:'#bdd0de',marginTop:8},row:{flexDirection:'row',gap:12,marginTop:18},number:{width:25,height:25,borderRadius:13,textAlign:'center',lineHeight:25,backgroundColor:'#163d56',color:'#9edfff',fontWeight:'700'},note:{fontSize:12,color:'#adc1cf',lineHeight:18,marginTop:22},button:{minHeight:48,justifyContent:'center',alignItems:'center',padding:12,borderRadius:10,backgroundColor:'#153f5b',marginTop:18},buttonText:{color:'white',fontSize:15,fontWeight:'600'}});

