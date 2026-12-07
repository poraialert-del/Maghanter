import { json, requireAdmin, store, readJson, cors } from "./_shared.js";
export default async event=>{
 if(event.httpMethod==="OPTIONS")return {statusCode:204,headers:cors(event)};
 if(event.httpMethod!=="POST")return json(405,{error:"Method not allowed"});
 const admin=await requireAdmin(event);if(!admin)return json(401,{error:"Admin authentication required"});
 const s=store("magic-ledger");
 const users=await readJson(s,"users",{count:0}),orders=await readJson(s,"orders",{count:0,revenueDoto:"0"});
 return json(200,{users:users.count||0,orders:orders.count||0,revenueDoto:orders.revenueDoto||"0"});
};
