import {create} from 'zustand'
import AsyncStorage from '@react-native-async-storage/async-storage'
import ko from '../locales/ko.json'
import en from '../locales/en.json'
import ja from '../locales/ja.json'
import {currentLanguage,updateLanguage,type Language} from './language'
const catalogs:Record<Language,typeof ko>={ko,en,ja}
export const useLanguage=create<{language:Language}>(()=>({language:currentLanguage()}))
useLanguage.subscribe(state=>updateLanguage(state.language))
let chosen=false
void AsyncStorage.getItem('wishlock.language').then(value=>{
  if(!chosen && (value==='en'||value==='ja'||value==='ko')) useLanguage.setState({language:value})
}).catch(()=>undefined)
export function setLanguage(language:Language) {
  chosen=true
  useLanguage.setState({language})
  void AsyncStorage.setItem('wishlock.language',language)
}
export const format=(key:keyof typeof ko, values:Record<string,string|number>)=>t(key).replace(/\{(\w+)\}/g,(token,k:string)=>String(values[k]??token))
const bySource=new Map(Object.entries(ko).map(([key,value])=>[value,key as keyof typeof ko]))
export const translateLabel=(label:string)=>{ const key=bySource.get(label);return key?t(key):label }
export const t=(key:keyof typeof ko)=>catalogs[useLanguage.getState().language][key]
