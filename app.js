import { ethers } from "https://cdn.jsdelivr.net/npm/ethers@6.13.5/+esm";

const RPC = "https://rpc.dotone.online";
const CHAIN_ID = 505;
const ADMIN = "0x34B7954D90E7c0e95e90fB66FBf3EEE8945d73Cb";
const REVENUE = ADMIN;
const SERVICE_FEE = "0.5";
const $ = id => document.getElementById(id);
const provider = new ethers.JsonRpcProvider(RPC, CHAIN_ID, { staticNetwork: true });
let wallet = null, walletDraft = null, injected = null, currentBlock = 0, blockInterval = 3, adminToken = null;
const toast = msg => { const el=$("toast"); el.textContent=msg; el.classList.add("show"); setTimeout(()=>el.classList.remove("show"),3200); };
const fmt = n => Number(n).toLocaleString("en-US");
const short = s => s ? `${s.slice(0,8)}…${s.slice(-6)}` : "—";
const setText = (id,v) => { if($(id)) $(id).textContent=v; };
const show = (id,on=true) => $(id)?.classList.toggle("hidden",!on);
const rpc = async (method,params=[]) => { const r=await fetch(RPC,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:Date.now(),method,params})}); if(!r.ok) throw new Error(`RPC HTTP ${r.status}`); const j=await r.json(); if(j.error) throw new Error(j.error.message||"RPC error"); return j.result; };
const safe = async fn => { try{return await fn()}catch(e){toast(e?.shortMessage||e?.message||"خطای نامشخص"); throw e;} };
function nav(){document.querySelectorAll(".nav-item").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll(".nav-item").forEach(x=>x.classList.remove("active"));b.classList.add("active");document.querySelectorAll(".page").forEach(p=>p.classList.remove("active"));$("page-"+b.dataset.page).classList.add("active");if(b.dataset.page==="explorer")loadBlocks();}));}
async function refreshNetwork(){
 try{
  const [net,bn,gas]=await Promise.all([provider.getNetwork(),provider.getBlockNumber(),provider.getFeeData()]);
  if(Number(net.chainId)!==CHAIN_ID) throw new Error("Chain ID نامعتبر: "+net.chainId);
  currentBlock=bn;setText("latestBlock",fmt(bn));setText("chainStatus","متصل");$("chainStatus").style.color="var(--green)";
  setText("gasPrice",gas.gasPrice?Number(ethers.formatUnits(gas.gasPrice,"gwei")).toFixed(4)+" Gwei":"—");
  const block=await provider.getBlock(bn);if(block){setText("blockTime",new Date(block.timestamp*1000).toLocaleString("fa-IR"));if(block.parentHash&&block.number>1){const prev=await provider.getBlock(bn-1);if(prev?.timestamp)blockInterval=Math.max(1,block.timestamp-prev.timestamp);}}
  const rows=await Promise.all(Array.from({length:5},(_,i)=>provider.getBlock(Math.max(0,bn-i))));
  $("recentBlocks").innerHTML=rows.filter(Boolean).map(b=>`<div class="block-row"><b>#${fmt(b.number)}</b><span>${b.transactions.length} تراکنش</span><span>${new Date(b.timestamp*1000).toLocaleTimeString("fa-IR")}</span></div>`).join("");
  setText("networkPill","DotOne · متصل");$("networkPill").className="pill ok";
  setText("hunterCurrent",fmt(bn));return bn;
 }catch(e){setText("chainStatus","قطع");$("chainStatus").style.color="var(--red)";setText("networkPill","RPC در دسترس نیست");$("networkPill").className="pill bad";$("recentBlocks").textContent=e.message;throw e;}
}
async function updateWalletBalance(){if(!wallet)return;const bal=await provider.getBalance(wallet.address);const val=Number(ethers.formatEther(bal)).toLocaleString("en-US",{maximumFractionDigits:6});setText("walletBalance",val+" DOTO");setText("homeBalance",val);setText("walletAddress",wallet.address);setText("homeAddress",short(wallet.address));}
function bytesToHex(s){return ethers.hexlify(ethers.toUtf8Bytes(s));}
function hexToBytes(hex){return ethers.getBytes(hex);}
async function deriveKey(password,salt){const enc=new TextEncoder();const material=await crypto.subtle.importKey("raw",enc.encode(password),"PBKDF2",false,["deriveKey"]);return crypto.subtle.deriveKey({name:"PBKDF2",salt,iterations:310000,hash:"SHA-256"},material,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]);}
async function encryptWallet(phrase,password){const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),key=await deriveKey(password,salt);const cipher=await crypto.subtle.encrypt({name:"AES-GCM",iv},key,new TextEncoder().encode(phrase));localStorage.setItem("magic_wallet_v1",JSON.stringify({salt:ethers.hexlify(salt),iv:ethers.hexlify(iv),cipher:ethers.hexlify(new Uint8Array(cipher))}));}
async function decryptWallet(password){const obj=JSON.parse(localStorage.getItem("magic_wallet_v1")||"null");if(!obj)throw new Error("کیف پولی ذخیره نشده است");const key=await deriveKey(password,hexToBytes(obj.salt));const plain=await crypto.subtle.decrypt({name:"AES-GCM",iv:hexToBytes(obj.iv)},key,hexToBytes(obj.cipher));return new TextDecoder().decode(plain);}
function unlockUI(){show("walletLocked",false);show("walletUnlocked",true);setText("walletState","باز");$("walletState").className="pill ok";updateWalletBalance().catch(e=>toast(e.message));}
function lockUI(){wallet=null;show("walletLocked",true);show("walletUnlocked",false);show("unlockBox",!!localStorage.getItem("magic_wallet_v1"));setText("walletState","قفل");$("walletState").className="pill muted";setText("homeBalance","—");setText("homeAddress","کیف پول قفل است");}
function initWallet(){
 $("createWallet").onclick=()=>{walletDraft=ethers.Wallet.createRandom();$("seedPhrase").value=walletDraft.mnemonic.phrase;show("walletSetup");show("phraseLabel");show("seedPhrase");show("restoreBox",false);};
 $("restoreWallet").onclick=()=>{show("restoreBox");show("walletSetup",false);};
 $("saveWallet").onclick=async()=>{const p=$("walletPassword").value;if(p.length<10)return toast("رمز عبور باید حداقل ۱۰ کاراکتر باشد");if(!walletDraft)return;await encryptWallet(walletDraft.mnemonic.phrase,p);wallet=walletDraft;walletDraft=null;unlockUI();toast("کیف پول روی همین دستگاه رمزگذاری شد");};
 $("doRestore").onclick=async()=>{const p=$("restorePassword").value,phrase=$("restorePhrase").value.trim().toLowerCase();if(p.length<10)return toast("رمز عبور حداقل ۱۰ کاراکتر");try{const w=ethers.Wallet.fromPhrase(phrase);await encryptWallet(phrase,p);wallet=w;unlockUI();toast("کیف پول بازیابی شد");}catch(e){toast("عبارت بازیابی نامعتبر است");}};
 $("unlockWallet").onclick=async()=>{try{const phrase=await decryptWallet($("unlockPassword").value);wallet=ethers.Wallet.fromPhrase(phrase);unlockUI();}catch(e){toast("رمز اشتباه است یا داده کیف پول خراب شده");}};
 $("lockWallet").onclick=lockUI;
 $("copyAddress").onclick=()=>navigator.clipboard.writeText(wallet.address).then(()=>toast("آدرس کپی شد"));
 $("estimateSend").onclick=async()=>{if(!wallet)return toast("ابتدا کیف پول را باز کنید");const to=$("sendTo").value.trim(),amount=$("sendAmount").value;if(!ethers.isAddress(to)||!(Number(amount)>0))return toast("آدرس یا مقدار معتبر نیست");const tx={to,value:ethers.parseEther(amount)};const gas=await provider.estimateGas({...tx,from:wallet.address});const fee=(await provider.getFeeData()).gasPrice*gas;setText("sendEstimate",`گس تخمینی: ${gas} · حداکثر کارمزد تقریبی: ${ethers.formatEther(fee)} DOTO`);};
 $("sendDoto").onclick=async()=>{if(!wallet)return toast("کیف پول قفل است");const to=$("sendTo").value.trim(),amount=$("sendAmount").value;if(!ethers.isAddress(to)||!(Number(amount)>0))return toast("اطلاعات تراکنش معتبر نیست");if(!confirm(`ارسال ${amount} DOTO به ${to}؟ کارمزد شبکه جداگانه است.`))return;const signer=wallet.connect(provider);const tx=await signer.sendTransaction({to,value:ethers.parseEther(amount)});setText("sendEstimate","تراکنش ارسال شد: "+tx.hash);const receipt=await tx.wait();setText("sendEstimate",`تأیید شد در بلاک ${receipt.blockNumber}. ${tx.hash}`);await updateWalletBalance();};
 $("connectInjected").onclick=async()=>{if(!window.ethereum)return toast("کیف پول تزریقی پیدا نشد؛ مرورگر داخلی SafePal یا MetaMask را باز کنید");injected=new ethers.BrowserProvider(window.ethereum);await injected.send("eth_requestAccounts",[]);const net=await injected.getNetwork();if(Number(net.chainId)!==CHAIN_ID){try{await window.ethereum.request({method:"wallet_switchEthereumChain",params:[{chainId:"0x1f9"}]});}catch(e){throw new Error("شبکه DotOne را در کیف پول اضافه/انتخاب کنید");}}const signer=await injected.getSigner();const addr=await signer.getAddress();const bal=await injected.getBalance(addr);setText("injectedInfo",`${addr} · ${ethers.formatEther(bal)} DOTO`);};
 if(localStorage.getItem("magic_wallet_v1"))show("unlockBox");
}
function initHunter(){
 document.querySelectorAll("[data-target]").forEach(b=>b.onclick=()=>{$("targetBlock").value=b.dataset.target;});
 $("checkTarget").onclick=async()=>{const target=Number($("targetBlock").value);if(!Number.isSafeInteger(target)||target<1)return toast("شماره بلاک معتبر وارد کنید");const now=await provider.getBlockNumber(),dist=target-now;setText("hunterCurrent",fmt(now));setText("hunterDistance",fmt(Math.max(0,dist)));setText("hunterEta",dist<=0?"رسیده":`حدود ${Math.ceil(dist*blockInterval/60)} دقیقه`);};
 $("findRound").onclick=async()=>{const now=await provider.getBlockNumber();const patterns=["000","0000","00000","111111","222222","555555","666666","777777","888888","999999"];let found=null;for(let n=now+1;n<=now+200000;n++){const s=String(n);if(patterns.some(p=>s.endsWith(p))){found=n;break;}}if(found){$("targetBlock").value=found;$("checkTarget").click();}else toast("در بازه بررسی‌شده بلاک مطابق الگو پیدا نشد");};
}
function initMessage(){
 const update=()=>{const s=$("chainMessage").value;setText("messageLength",new TextEncoder().encode(s).length+" بایت");$("messageHex").value=bytesToHex(s);};$("chainMessage").addEventListener("input",update);$("convertMessage").onclick=update;
 $("sendMessage").onclick=async()=>{if(!injected)return toast("ابتدا کیف پول مرورگر را متصل کنید");const data=bytesToHex($("chainMessage").value);if(data==="0x")return toast("پیام خالی است");const signer=await injected.getSigner();const from=await signer.getAddress();const to=$("selfMessage").checked?from:prompt("آدرس گیرنده را وارد کنید");if(!ethers.isAddress(to))return toast("آدرس گیرنده معتبر نیست");const gas=await injected.estimateGas({from,to,data,value:0});const fee=(await injected.getFeeData()).gasPrice*gas;if(!confirm(`ثبت پیام روی زنجیره؟\nگس: ${gas}\nحداکثر کارمزد: ${ethers.formatEther(fee)} DOTO`))return;const tx=await signer.sendTransaction({to,data,value:0});setText("messageResult","در انتظار تأیید: "+tx.hash);const receipt=await tx.wait();setText("messageResult",`ثبت شد در بلاک ${receipt.blockNumber} · https://dotscan.one/tx/${tx.hash}`);};
}
async function loadBlocks(){try{const n=await provider.getBlockNumber();const bs=await Promise.all(Array.from({length:12},(_,i)=>provider.getBlock(n-i)));$("explorerBlocks").innerHTML=bs.filter(Boolean).map(b=>`<div class="block-row"><b>#${fmt(b.number)}</b><span>${b.transactions.length} tx</span><span>${new Date(b.timestamp*1000).toLocaleString("fa-IR")}</span></div>`).join("");}catch(e){$("explorerBlocks").textContent=e.message;}}
function initExplorer(){
 $("loadBlocks").onclick=loadBlocks;
 $("explorerSearch").onclick=async()=>{const q=$("explorerQuery").value.trim();if(!q)return;const out=$("explorerResult");out.textContent="در حال جست‌وجو…";try{if(/^0x[a-fA-F0-9]{64}$/.test(q)){const tx=await provider.getTransaction(q);if(!tx){out.textContent="تراکنش پیدا نشد";return;}const rec=await provider.getTransactionReceipt(q);out.innerHTML=`<p>Hash: <b dir="ltr">${tx.hash}</b></p><p>From: <span dir="ltr">${tx.from}</span></p><p>To: <span dir="ltr">${tx.to||"—"}</span></p><p>Value: ${ethers.formatEther(tx.value)} DOTO</p><p>Status: ${rec?(rec.status?"موفق":"ناموفق"):"در انتظار"}</p><p>Block: ${rec?.blockNumber??"—"}</p><a target="_blank" rel="noreferrer" href="https://dotscan.one/tx/${tx.hash}">مشاهده در DotScan ↗</a>`;}else if(ethers.isAddress(q)){const bal=await provider.getBalance(q);out.innerHTML=`<p>Address: <b dir="ltr">${q}</b></p><p>موجودی: ${ethers.formatEther(bal)} DOTO</p><a target="_blank" rel="noreferrer" href="https://dotscan.one/address/${q}">مشاهده در DotScan ↗</a>`;}else if(/^\\d+$/.test(q)){const b=await provider.getBlock(Number(q));out.innerHTML=b?`<p>Block: ${b.number}</p><p>Hash: <b dir="ltr">${b.hash}</b></p><p>Timestamp: ${new Date(b.timestamp*1000).toLocaleString("fa-IR")}</p><p>Transactions: ${b.transactions.length}</p>`:"بلاک پیدا نشد";}else out.textContent="فرمت جست‌وجو معتبر نیست";}catch(e){out.textContent=e.message;}};
}
function initAlerts(){$("enableNotifications").onclick=async()=>{if(!("Notification"in window))return toast("مرورگر اعلان را پشتیبانی نمی‌کند");const p=await Notification.requestPermission();setText("alertStatus",p==="granted"?"اعلان مرورگر فعال شد.":"اجازه اعلان داده نشد.");if(p==="granted")new Notification("MAGIC SUPER WALLET",{body:"اعلان‌های این نشست فعال شدند."});};}
function addChat(text,who){const d=document.createElement("div");d.className="chat-bubble "+who;d.textContent=text;$("chatLog").append(d);$("chatLog").scrollTop=$("chatLog").scrollHeight;}
async function initAI(){$("askAI").onclick=async()=>{const q=$("aiQuestion").value.trim();if(!q)return;addChat(q,"user");$("aiQuestion").value="";try{const r=await fetch("/.netlify/functions/assistant",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({question:q,latestBlock:currentBlock})});const j=await r.json();addChat(j.answer||j.error||"پاسخی دریافت نشد","bot");}catch(e){addChat("دستیار سرور در دسترس نیست. اطلاعات شبکه را از داشبورد بررسی کنید.","bot");}};}
async function api(path,body){const r=await fetch(path,{method:"POST",headers:{"content-type":"application/json",...(adminToken?{"authorization":"Bearer "+adminToken}:{})},body:JSON.stringify(body||{})});const j=await r.json();if(!r.ok)throw new Error(j.error||"درخواست ناموفق");return j;}
function initAdmin(){
 $("adminLogin").onclick=async()=>{if(!window.ethereum)return toast("برای ورود مدیر، کیف پول مرورگر لازم است");try{const p=new ethers.BrowserProvider(window.ethereum),s=await p.getSigner(),address=await s.getAddress();if(address.toLowerCase()!==ADMIN.toLowerCase())throw new Error("این آدرس، کیف پول مدیر نیست");const challenge=await api("/.netlify/functions/admin-auth",{action:"nonce",address});const signature=await s.signMessage(challenge.message);const verified=await api("/.netlify/functions/admin-auth",{action:"verify",address,nonce:challenge.nonce,signature});adminToken=verified.token;show("adminData");show("adminAuth",false);show("adminNav");const stats=await api("/.netlify/functions/admin-stats",{});setText("adminUsers",stats.users);setText("adminOrders",stats.orders);setText("adminRevenue",stats.revenueDoto+" DOTO");setText("adminStatus","احراز هویت سرور موفق بود.");}catch(e){setText("adminStatus",e.message);}};
 $("adminLogout").onclick=()=>{adminToken=null;show("adminData",false);show("adminAuth");show("adminNav",false);};
}
function init(){nav();initWallet();initHunter();initMessage();initExplorer();initAlerts();initAI();initAdmin();refreshNetwork().catch(()=>{});setInterval(()=>refreshNetwork().catch(()=>{}),12000);setInterval(()=>{if(wallet)updateWalletBalance().catch(()=>{});},30000);$("refreshNetwork").onclick=()=>refreshNetwork().catch(()=>{});}
init();
