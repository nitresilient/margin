import test from "node:test";
import assert from "node:assert/strict";
import {analyse,sentiment,patCount} from "../public/js/analysis.js";
import {parseBackup} from "../public/js/store.js";
const day=864e5,now=Date.UTC(2026,5,15,12);
const mk=(i,mood,text,x={})=>({id:i,ts:now-(9-i)*day,text,mood,energy:3,dec:false,conf:null,out:null,...x});

test("needs 3 entries",()=>assert.equal(analyse([mk(1,3,"a"),mk(2,3,"b")],now).ready,false));
test("detects improving mood",()=>{
 const E=[1,2,2,3,4,4,5,5].map((m,i)=>mk(i+2,m,"day "+i));
 const r=analyse(E,now);assert.ok(r.delta>1);assert.match(r.notes[0],/improving/)});
test("sentiment sign",()=>{assert.ok(sentiment("happy proud grateful")>0);assert.ok(sentiment("tired anxious stuck")<0)});
test("pattern detection",()=>{const p=patCount("I always fail. I never win. I should go. I must go.");assert.equal(p.absolute,2);assert.equal(p.oblig,2)});
test("decision calibration",()=>{
 const E=[mk(1,3,"x",{dec:true,conf:5,out:1}),mk(2,3,"x",{dec:true,conf:4,out:1}),mk(3,3,"x",{dec:true,conf:2,out:0}),mk(4,3,"x",{dec:true,conf:1,out:0})];
 const r=analyse(E,now);assert.equal(r.decisions.rate,0.5);assert.equal(r.decisions.calibration.verdict,"reliable")});
test("backup parsing drops junk",()=>{
 const a=parseBackup(JSON.stringify({entries:[{ts:1,text:"ok",mood:4},{bad:true}]}));assert.equal(a.length,1);assert.equal(a[0].mood,4)});
