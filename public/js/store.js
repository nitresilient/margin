// Device-first storage. Swap or extend this module to add cloud sync later (see README roadmap).
const KEY="margin-journal-v1";let mem=[];
export function load(){try{const r=localStorage.getItem(KEY);return r?JSON.parse(r):[]}catch{return mem}}
export function save(a){mem=a;try{localStorage.setItem(KEY,JSON.stringify(a));return true}catch{return false}}
export function exportJSON(a){return new Blob([JSON.stringify({app:"margin",version:1,entries:a},null,1)],{type:"application/json"})}
export function parseBackup(text){const d=JSON.parse(text),a=Array.isArray(d)?d:d.entries;
 if(!Array.isArray(a))throw new Error("bad");
 return a.filter(e=>e&&typeof e.text==="string"&&e.ts).map(e=>({id:e.id||e.ts,ts:+e.ts,text:e.text,mood:+e.mood||3,energy:+e.energy||3,dec:!!e.dec,conf:e.dec?+e.conf||3:null,out:e.out===0||e.out===1?e.out:null}))}
