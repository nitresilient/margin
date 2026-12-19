// Pure functions: no DOM, no storage. Tested in /test.
export const POS="good great happy glad grateful proud calm excited love loved enjoy enjoyed fun peaceful relaxed hopeful confident better progress productive thankful energised energized motivated joy smile win won amazing wonderful relief lucky content".split(" ");
export const NEG="bad sad angry anxious anxiety worried worry stress stressed tired exhausted upset lonely afraid fear hate hated awful terrible frustrated annoyed guilty overwhelmed stuck failed failure hurt cry crying bored dread nervous regret ashamed drained lost".split(" ");
export const PAT={
 absolute:{label:"All-or-nothing language",words:"always never everyone nobody nothing everything completely totally entire impossible forever",tip:"Words like “always” and “never” often hide exceptions. Try swapping one for “sometimes” and see if the sentence still holds."},
 oblig:{label:"Pressure and obligation",words:"should must ought supposed need have-to",tip:"Many “shoulds” can signal outside pressure. Which of them do you actually want?"},
 rumin:{label:"Rumination",words:"why overthink overthinking again stuck replay keep-thinking cant-stop what-if",tip:"Looping thoughts respond better to one concrete next step than to more analysis."},
 avoid:{label:"Avoidance",words:"avoid avoided procrastinate procrastinated later postpone postponed skip skipped delay delayed ignore ignored",tip:"Name the one thing you’re putting off. Naming it usually shrinks it."},
 growth:{label:"Growth and learning",words:"learned learnt realized realised tried improved progress started finished practiced grew understand figured",tip:"This is a strength. Keep noting what you tried and what you learned."}
};
const STOP=new Set("the a an and or but if then so to of in on at for with from by is am are was were be been being it its this that these those i me my mine we our you your he she they them his her their as not no do did does done have has had will would could should can may might just really very also too more most much some any all about into out up down over again than there here what when where which who how why because while after before still even like get got going go went thing things day today yesterday time one two im ive dont didnt cant wont thats feel felt think thought want wanted need needed know make made take took say said see saw come came back lot bit".split(" "));
export const toks=t=>t.toLowerCase().replace(/[’']/g,"").replace(/[^a-z\s-]/g," ").split(/\s+/).filter(Boolean);
export const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;
export const dayKey=ts=>{const d=new Date(ts);return d.getFullYear()+"-"+d.getMonth()+"-"+d.getDate()};
export function sentiment(t){const w=toks(t);let s=0;for(const x of w){if(POS.includes(x))s++;if(NEG.includes(x))s--}return w.length?s/Math.sqrt(w.length):0}
export function patCount(t){const low=" "+t.toLowerCase().replace(/[’']/g,"")+" ",o={};
 for(const k in PAT){let c=0;for(const w of PAT[k].words.split(" ")){const m=low.match(new RegExp("\\b"+w.replace(/-/g," ")+"\\b","g"));if(m)c+=m.length}o[k]=c}return o}
const DOW=["Sundays","Mondays","Tuesdays","Wednesdays","Thursdays","Fridays","Saturdays"];

export function analyse(entries,now=Date.now()){
 const E=[...entries].sort((a,b)=>a.ts-b.ts),n=E.length;
 if(n<3)return{n,ready:false};
 const moods=E.map(e=>e.mood),half=Math.floor(n/2);
 const first=avg(moods.slice(0,half)),second=avg(moods.slice(half)),delta=second-first;
 const days=new Set(E.map(e=>dayKey(e.ts)));let streak=0;const d=new Date(now);d.setHours(0,0,0,0);
 if(!days.has(dayKey(d)))d.setDate(d.getDate()-1);
 while(days.has(dayKey(d))){streak++;d.setDate(d.getDate()-1)}
 const notes=[];
 notes.push(delta>0.3?`Your mood is improving: later entries average ${second.toFixed(1)} versus ${first.toFixed(1)} earlier.`:delta<-0.3?`Your mood has dipped lately, from ${first.toFixed(1)} to ${second.toFixed(1)}. Look at what changed around that shift.`:`Your mood has been steady, around ${avg(moods).toFixed(1)} out of 5.`);
 const dow=[[],[],[],[],[],[],[]];E.forEach(e=>dow[new Date(e.ts).getDay()].push(e.mood));
 let best=-1,worst=-1,bv=0,wv=9;dow.forEach((a,i)=>{if(a.length>=2){const m=avg(a);if(m>bv){bv=m;best=i}if(m<wv){wv=m;worst=i}}});
 if(best>-1&&best!==worst)notes.push(`You tend to feel best on ${DOW[best]} (${bv.toFixed(1)}) and lowest on ${DOW[worst]} (${wv.toFixed(1)}).`);
 const hi=E.filter(e=>e.energy>=4),lo=E.filter(e=>e.energy<=2);
 if(hi.length>=2&&lo.length>=2)notes.push(`Mood is ${(avg(hi.map(e=>e.mood))-avg(lo.map(e=>e.mood))).toFixed(1)} points higher on high-energy days than on low-energy ones.`);
 const sw=E.map(e=>sentiment(e.text)),mm=avg(moods),sm=avg(sw);let a=0,b=0,c=0;
 E.forEach((e,i)=>{a+=(e.mood-mm)*(sw[i]-sm);b+=(e.mood-mm)**2;c+=(sw[i]-sm)**2});
 const corr=b&&c?a/Math.sqrt(b*c):0;
 if(n>=6&&corr<0.2)notes.push("Your written tone and your mood ratings don’t always match. Look at entries where the two disagree; that gap is worth a look.");
 const tot={};for(const k in PAT)tot[k]=0;
 E.forEach(e=>{const p=patCount(e.text);for(const k in p)tot[k]+=p[k]});
 const words=Math.max(1,E.reduce((s,e)=>s+toks(e.text).length,0));
 const patterns=Object.keys(PAT).filter(k=>tot[k]>=2).sort((x,y)=>tot[y]-tot[x]).slice(0,4).map(k=>({key:k,label:PAT[k].label,tip:PAT[k].tip,count:tot[k],per1000:tot[k]/words*1000}));
 const freq={};E.forEach(e=>{const seen=new Set();for(const w of toks(e.text))if(w.length>3&&!STOP.has(w)&&!seen.has(w)){seen.add(w);freq[w]=(freq[w]||0)+1}});
 const themes=Object.keys(freq).filter(w=>freq[w]>=2).sort((x,y)=>freq[y]-freq[x]).slice(0,14).map(w=>({word:w,count:freq[w],mood:avg(E.filter(e=>toks(e.text).includes(w)).map(e=>e.mood))}));
 const D=E.filter(e=>e.dec),R=D.filter(e=>e.out!==null);let decisions={logged:D.length,recorded:R.length};
 if(R.length>=3){
  const rate=R.filter(e=>e.out===1).length/R.length,hc=R.filter(e=>e.conf>=4),lc=R.filter(e=>e.conf<=3);
  decisions.rate=rate;
  if(hc.length&&lc.length){const hr=hc.filter(e=>e.out===1).length/hc.length,lr=lc.filter(e=>e.out===1).length/lc.length;
   decisions.calibration={hr,lr,verdict:hr>lr+.1?"reliable":hr<lr-.1?"unreliable":"unclear"}}}
 return{n,ready:true,moods:E.map(e=>e.mood),labels:E.map(e=>e.ts),avgMood:avg(moods),streak,delta,notes,patterns,themes,decisions};
}
