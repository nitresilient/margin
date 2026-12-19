// Optional AI add-on (Vercel serverless function). Disabled unless ANTHROPIC_API_KEY is set.
const SYSTEM=`You are a thoughtful reflection partner inside a private journaling app. You will receive a person's recent journal entries with mood and energy ratings (1-5) and optional decision records.
Write a short reflection (under 250 words, plain text, no headings) that: (1) names 2-3 patterns you notice, (2) points out one thing that is improving or working, (3) notes how they tend to make decisions if the data shows it, and (4) ends with one gentle question for them to consider.
Rules: be warm, specific and honest. Quote their own words sparingly. Never diagnose or label a mental health condition. Treat patterns as observations, not facts about who they are. If entries suggest the person may be in crisis or at risk of harming themselves, respond with care, say you're concerned, and encourage them to reach out to someone they trust or a local crisis service.`;

export default async function handler(req,res){
 if(req.method!=="POST")return res.status(405).json({error:"Method not allowed"});
 const key=process.env.ANTHROPIC_API_KEY;
 if(!key)return res.status(503).json({error:"AI insights are not enabled on this deployment."});
 const code=process.env.ACCESS_CODE;
 if(code&&req.headers["x-access-code"]!==code)return res.status(401).json({error:"Access code required."});
 const entries=req.body&&req.body.entries;
 if(!Array.isArray(entries)||!entries.length)return res.status(400).json({error:"No entries provided."});
 const body=entries.slice(-15).map(e=>{
  const d=new Date(+e.ts).toISOString().slice(0,10);
  const dec=e.dec?` | decision, confidence ${+e.conf||"?"}/5, outcome ${e.out===1?"worked":e.out===0?"did not work":"unknown"}`:"";
  return `[${d}] mood ${+e.mood||"?"}/5, energy ${+e.energy||"?"}/5${dec}\n${String(e.text||"").slice(0,1500)}`}).join("\n\n");
 try{
  const r=await fetch("https://api.anthropic.com/v1/messages",{method:"POST",
   headers:{"content-type":"application/json","x-api-key":key,"anthropic-version":"2023-06-01"},
   body:JSON.stringify({model:process.env.ANTHROPIC_MODEL||"claude-sonnet-5-5",max_tokens:700,system:SYSTEM,messages:[{role:"user",content:body}]})});
  const d=await r.json();
  if(!r.ok)return res.status(502).json({error:"The AI service returned an error."});
  const text=(d.content||[]).filter(b=>b.type==="text").map(b=>b.text).join("\n").trim();
  return res.status(200).json({text:text||"No reflection was generated."});
 }catch{return res.status(502).json({error:"Couldn’t reach the AI service."})}
}
