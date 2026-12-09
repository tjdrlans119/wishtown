export type Language='ko'|'en'|'ja'
const device=Intl.DateTimeFormat().resolvedOptions().locale.split('-')[0]
let language:Language=device==='en'||device==='ja'?device:'ko'
export const currentLanguage=()=>language
export const updateLanguage=(value:Language)=>{language=value}
