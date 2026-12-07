import { json, bodyOf, checkOrigin, cors } from "./_shared.js";
export default async event=>{
 if(event.httpMethod==="OPTIONS")return {statusCode:204,headers:cors(event)};
 if(event.httpMethod!=="POST")return json(405,{error:"Method not allowed"});
 if(!checkOrigin(event))return json(403,{error:"Origin rejected"});
 const {question,latestBlock}=bodyOf(event);
 if(typeof question!=="string"||question.length>2000)return json(400,{error:"Question invalid"});
 const key=process.env.AI_API_KEY;
 if(!key)return json(200,{answer:`راهنمای MAGIC: ${question}\n\nارتفاع آخرین بلاک مشاهده‌شده در رابط کاربری: ${Number.isFinite(latestBlock)?latestBlock:"نامشخص"}. برای داده قطعی، داشبورد را تازه‌سازی کنید. من بدون داده معتبر، قیمت یا وضعیت تراکنش را حدس نمی‌زنم.`});
 try{
  const r=await fetch(process.env.AI_API_URL||"https://api.openai.com/v1/chat/completions",{method:"POST",headers:{"authorization":`Bearer ${key}`,"content-type":"application/json"},body:JSON.stringify({model:process.env.AI_MODEL||"gpt-4o-mini",messages:[{role:"system",content:"You are MAGIC assistant for DotOne chain ID 505. Distinguish live verified data from estimates. Never invent blockchain facts or guarantee future transaction inclusion. Respond in Persian unless user writes otherwise."},{role:"user",content:question}]})});
  const j=await r.json();if(!r.ok)throw new Error(j.error?.message||"AI provider error");
  return json(200,{answer:j.choices?.[0]?.message?.content||"پاسخ خالی بود"});
 }catch(e){return json(502,{error:"AI service error: "+e.message});}
};
