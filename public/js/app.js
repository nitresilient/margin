import {analyse,PAT} from "./analysis.js";
import {load,save,exportJSON,parseBackup} from "./store.js";
import {CONFIG} from "./config.js";
const $=i=>document.getElementById(i);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const fmtD=ts=>new Date(ts).toLocaleDateString(undefined,{weekday:"short",day:"numeric",month:"short",year:"numeric"});
let entries=load();

function tab(n){["write","insights","entries"].forEach(t=>$(t).classList.toggle("hide",t!==n));
 document.querySelectorAll("nav button").forEach(b=>b.setAttribute("aria-selected",b.dataset.tab===n));
 if(n==="insights")renderInsights();if(n==="entries")renderEntries()}
document.querySelectorAll("nav button").forEach(b=>b.onclick=()=>tab(b.dataset.tab));
[["mood","mv"],["energy","ev"],["conf","cv"]].forEach(([i,o])=>$(i).oninput=function(){$(o).textContent=this.value});
$("isdec").onchange=function(){$("confbox").classList.toggle("hide",!this.checked)};
const say=t=>{$("msg").textContent=t;setTimeout(()=>$("msg").textContent="",3000)};
$("save").onclick=()=>{const t=$("text").value.trim();if(!t)return say("Write a few words first.");
 const dec=$("isdec").checked,ts=Date.now();
 entries.push({id:ts,ts,text:t,mood:+$("mood").value,energy:+$("energy").value,dec,conf:dec?+$("conf").value:null,out:null});
 say(save(entries)?"Entry saved.":"Couldn’t save to this browser. Export a backup now.");
 $("text").value="";$("isdec").checked=false;$("confbox").classList.add("hide")};

function chart(vals,labels){const W=Math.max(520,vals.length*22),H=170,P=26,col="var(--acc)";
 const x=i=>vals.length>1?P+i*(W-2*P)/(vals.length-1):W/2,y=v=>H-P-(v-1)*(H-2*P)/4;
 let s=`<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Mood over time, scale 1 to 5">`;
 for(let g=1;g<=5;g++)s+=`<line x1="${P}" x2="${W-P}" y1="${y(g)}" y2="${y(g)}" stroke="var(--line)"/><text x="4" y="${y(g)+4}" font-size="11" fill="var(--mute)">${g}</text>`;
 s+=`<path d="${vals.map((v,i)=>(i?"L":"M")+x(i)+" "+y(v)).join(" ")}" fill="none" stroke="var(--line)" stroke-width="2"/>`;
 const ma=vals.map((_,i)=>{const w=vals.slice(Math.max(0,i-4),i+1);return w.reduce((a,b)=>a+b,0)/w.length});
 s+=`<path d="${ma.map((v,i)=>(i?"L":"M")+x(i)+" "+y(v)).join(" ")}" fill="none" stroke="${col}" stroke-width="3"/>`;
 vals.forEach((v,i)=>s+=`<circle cx="${x(i)}" cy="${y(v)}" r="3" fill="${col}"><title>${esc(labels[i])}: ${v}</title></circle>`);
 return s+"</svg>"}

function renderInsights(){const el=$("insights"),r=analyse(entries);
 if(!r.ready){el.innerHTML='<div class="card"><h2>Not enough to read yet</h2><p class="muted">Write at least 3 entries and patterns will start to appear.</p></div>';return}
 const up=r.delta>=0;
 let h=`<div class="stats"><div class="stat"><b>${r.n}</b><span>entries</span></div><div class="stat"><b>${r.avgMood.toFixed(1)}</b><span>average mood (of 5)</span></div><div class="stat"><b>${r.streak}</b><span>day streak</span></div><div class="stat"><b class="${up?"up":"down"}">${up?"+":""}${r.delta.toFixed(1)}</b><span>mood, later half vs earlier half</span></div></div>`;
 h+=`<div class="card"><h2>Mood trend</h2><div class="chartbox">${chart(r.moods.slice(-40),r.labels.slice(-40).map(fmtD))}</div><p class="muted" style="margin:6px 0 0;font-size:14px">Dots are single entries; the bold line is a 5-entry moving average.</p></div>`;
 h+=`<div class="card"><h2>What the data says</h2>${r.notes.map(t=>`<div class="insight">${esc(t)}</div>`).join("")}</div>`;
 h+=`<div class="card"><h2>Thinking patterns</h2>${r.patterns.length?r.patterns.map(p=>`<div class="insight"><b>${p.label}</b> <span class="muted">· ${p.count} times, about ${p.per1000.toFixed(1)} per 1,000 words</span><br>${esc(p.tip)}</div>`).join(""):'<p class="muted">No strong recurring patterns yet. More entries will sharpen this.</p>'}</div>`;
 h+=`<div class="card"><h2>Recurring themes</h2>${r.themes.length?`<div class="tags">${r.themes.map(t=>`<span class="tag" title="Average mood when you mention this: ${t.mood.toFixed(1)}">${esc(t.word)} · ${t.count}</span>`).join("")}</div><p class="muted" style="font-size:14px;margin-bottom:0">Hover a theme to see your average mood on entries that mention it.</p>`:'<p class="muted">Themes appear once the same topics show up in two or more entries.</p>'}</div>`;
 const d=r.decisions;h+='<div class="card"><h2>Decision-making</h2>';
 if(!d.logged)h+='<p class="muted">Tick “This entry is about a decision” when you write. Later, mark how it turned out in Entries, and Margin will show how well your confidence predicts results.</p>';
 else{h+=`<p style="margin-top:0">${d.logged} decisions logged, ${d.recorded} with outcomes recorded.</p>`;
  if(d.rate!==undefined){h+=`<div class="insight">Hit rate: <b>${Math.round(d.rate*100)}%</b> of decisions worked out.<div class="bar"><i style="width:${d.rate*100}%"></i></div>`;
   if(d.calibration){const c=d.calibration;h+=`Confident calls (4–5) worked ${Math.round(c.hr*100)}% of the time; less certain ones (1–3) worked ${Math.round(c.lr*100)}%. ${{reliable:"Your confidence is a reliable signal. Trust it.",unreliable:"Your gut confidence isn’t predicting results. Slow down on calls that feel obvious.",unclear:"Your confidence isn’t strongly predicting outcomes yet."}[c.verdict]}`}
   h+="</div>"}else h+='<p class="muted">Record outcomes for at least 3 decisions to see your hit rate.</p>'}
 h+="</div>";
 if(CONFIG.aiEnabled)h+='<div class="card"><h2>Reflect with AI</h2><p class="muted" style="margin-top:0">Sends your 15 most recent entries to an AI service to write a short reflection. Nothing is stored on the server.</p><button class="btn" id="ai">Write my reflection</button><div id="aiout" class="ai" role="status" style="margin-top:12px"></div></div>';
 el.innerHTML=h;if(CONFIG.aiEnabled)$("ai").onclick=askAI}

async function askAI(){const out=$("aiout");
 if(!confirm("Send your 15 most recent entries to the AI service to generate a reflection?"))return;
 out.textContent="Reading your entries…";
 try{let code=sessionStorage.getItem("margin-code")||"";
  for(let tries=0;tries<2;tries++){
   const r=await fetch("/api/insights",{method:"POST",headers:{"content-type":"application/json","x-access-code":code},body:JSON.stringify({entries:entries.slice(-15)})});
   if(r.status===401){code=prompt("Enter the access code for AI insights:")||"";sessionStorage.setItem("margin-code",code);continue}
   const d=await r.json();out.textContent=r.ok?d.text:(d.error||"Something went wrong.");return}
  out.textContent="Access code required."}
 catch{out.textContent="Couldn’t reach the AI service. Check your connection."}}

function renderEntries(){const el=$("entries"),E=[...entries].sort((a,b)=>b.ts-a.ts);
 if(!E.length){el.innerHTML='<div class="card"><h2>No entries yet</h2><p class="muted">Your saved entries will appear here.</p></div>';return}
 el.innerHTML='<div class="card">'+E.map(e=>`<div class="entry"><div class="meta"><span>${fmtD(e.ts)}</span><span>Mood ${e.mood}/5</span><span>Energy ${e.energy}/5</span>${e.dec?`<span>Decision, confidence ${e.conf}/5</span>`:""}</div><p>${esc(e.text)}</p>${e.dec?(e.out===null?`<span class="muted" style="font-size:14px">How did it turn out? </span><button class="btn ghost sm" data-o="1" data-id="${e.id}">It worked</button> <button class="btn ghost sm" data-o="0" data-id="${e.id}">It didn’t</button> `:`<span class="muted" style="font-size:14px">Outcome: ${e.out?"worked":"didn’t work"}</span> `):""}<button class="btn ghost sm" data-del="${e.id}">Delete</button></div>`).join("")+"</div>";
 el.querySelectorAll("[data-o]").forEach(b=>b.onclick=()=>{entries.forEach(e=>{if(e.id==b.dataset.id)e.out=+b.dataset.o});save(entries);renderEntries()});
 el.querySelectorAll("[data-del]").forEach(b=>b.onclick=()=>{if(b.dataset.arm){entries=entries.filter(e=>e.id!=b.dataset.del);save(entries);renderEntries()}else{b.dataset.arm=1;b.textContent="Confirm delete"}})}

$("exp").onclick=()=>{const a=document.createElement("a");a.href=URL.createObjectURL(exportJSON(entries));a.download="margin-backup.json";a.click()};
$("imp").onclick=()=>$("file").click();
$("file").onchange=function(){const f=this.files[0];if(!f)return;const r=new FileReader();
 r.onload=()=>{try{const a=parseBackup(r.result);if(!confirm(`Replace your journal with ${a.length} entries from this backup?`))return;entries=a;save(entries);say("Backup imported.")}catch{say("That file isn’t a valid Margin backup.")}};r.readAsText(f)};
$("demo").onclick=()=>{if(entries.length&&!confirm("This replaces your current entries with sample data. Continue?"))return;
 const txt=["Slept badly and felt tired all day. I should have gone to bed earlier. Work was stressful and I kept avoiding the report.","Finished the report and felt proud. Learned that starting early makes everything calmer. Went for a walk, felt great.","Always the same argument with family. Why does this keep happening again? Feeling stuck and worried.","Tried a new routine with exercise before work. Progress feels real. Happy and energised.","Procrastinated again and ended up anxious. I never finish anything on time. Tired.","Talked it through with a friend, relief. Realized I was overthinking the project. Decided to take the new role.","Good day. Work project went well, grateful for the team. Calm evening."];
 const now=Date.now();entries=[];
 for(let i=29;i>=0;i--){const t=txt[(i*3)%7],m=Math.max(1,Math.min(5,Math.round(2.4+(29-i)*.045+(/proud|great|happy|relief|grateful/.test(t)?1:0)-(/tired|anxious|stuck|stress/.test(t)?.9:0)))),dec=i%6===0;
  entries.push({id:now-i*864e5,ts:now-i*864e5,text:t,mood:m,energy:Math.max(1,Math.min(5,m+(i%3)-1)),dec,conf:dec?(i%4)+2:null,out:dec?(i%4<2?0:1):null})}
 save(entries);say("Sample data loaded. Open Insights.")};
$("theme").onclick=()=>{const r=document.documentElement,dark=r.dataset.theme?r.dataset.theme==="dark":matchMedia("(prefers-color-scheme:dark)").matches;r.dataset.theme=dark?"light":"dark"};
if("serviceWorker" in navigator)addEventListener("load",()=>navigator.serviceWorker.register("/sw.js").catch(()=>{}));
