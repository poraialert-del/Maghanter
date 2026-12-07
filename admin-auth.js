import { ethers } from "ethers";
import { json, bodyOf, store, readJson, writeJson, adminAddress, checkOrigin, cors } from "./_shared.js";

export default async (event) => {
 if(event.httpMethod==="OPTIONS")return {statusCode:204,headers:cors(event)};
 if(event.httpMethod!=="POST")return json(405,{error:"Method not allowed"});
 if(!checkOrigin(event))return json(403,{error:"Origin rejected"});
 const b=bodyOf(event),address=String(b.address||"");
 try{
  if(!ethers.isAddress(address)||ethers.getAddress(address)!==adminAddress())return json(403,{error:"Not administrator"});
  const s=store("magic-admin-nonces");
  if(b.action==="nonce"){
   const nonce=ethers.hexlify(ethers.randomBytes(24));
   const message=`MAGIC SUPER WALLET ADMIN LOGIN\nAddress: ${adminAddress()}\nNonce: ${nonce}\nExpires: ${new Date(Date.now()+5*60e3).toISOString()}`;
   await writeJson(s,address.toLowerCase(),{nonce,message,exp:Date.now()+5*60e3});
   return json(200,{nonce,message},cors(event));
  }
  if(b.action==="verify"){
   const record=await readJson(s,address.toLowerCase(),null);
   if(!record||record.exp<Date.now()||record.nonce!==b.nonce)return json(401,{error:"Nonce invalid or expired"});
   const recovered=ethers.verifyMessage(record.message,String(b.signature||""));
   if(recovered.toLowerCase()!==address.toLowerCase())return json(401,{error:"Signature invalid"});
   await s.delete(address.toLowerCase());
   const token=ethers.hexlify(ethers.randomBytes(32));
   await writeJson(store("magic-admin-sessions"),token,{address:adminAddress(),exp:Date.now()+30*60e3});
   return json(200,{token,expiresIn:1800},cors(event));
  }
  return json(400,{error:"Unknown action"});
 }catch(e){return json(400,{error:e.message},cors(event));}
};
