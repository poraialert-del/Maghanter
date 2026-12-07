import { getStore } from "@netlify/blobs";
import { ethers } from "ethers";

export const json = (statusCode, body, headers={}) => ({
  statusCode,
  headers: {"content-type":"application/json; charset=utf-8","cache-control":"no-store",...headers},
  body: JSON.stringify(body)
});
export const bodyOf = e => { try{return JSON.parse(e.body||"{}")}catch{return {}} };
export function checkOrigin(event){
  const allowed=(process.env.ALLOWED_ORIGINS||"").split(",").map(x=>x.trim()).filter(Boolean);
  const origin=event.headers?.origin;
  if(allowed.length && origin && !allowed.includes(origin)) return false;
  return true;
}
export function store(name){return getStore({name,consistency:"strong"});}
export function adminAddress(){return ethers.getAddress(process.env.ADMIN_WALLET||"0x34B7954D90E7c0e95e90fB66FBf3EEE8945d73Cb");}
export async function readJson(s,key,def){const v=await s.get(key,{type:"json"});return v??def;}
export async function writeJson(s,key,val){await s.setJSON(key,val);}
export function bearer(event){const h=event.headers?.authorization||"";return h.startsWith("Bearer ")?h.slice(7):"";}
export async function requireAdmin(event){
 const token=bearer(event);if(!token)return null;
 const s=store("magic-admin-sessions");const session=await readJson(s,token,null);
 if(!session||session.exp<Date.now())return null;
 return session.address.toLowerCase()===adminAddress().toLowerCase()?session:null;
}
export function cors(event){return {"access-control-allow-origin":event.headers?.origin||"*","access-control-allow-headers":"content-type,authorization","access-control-allow-methods":"POST,OPTIONS","vary":"Origin"};}
