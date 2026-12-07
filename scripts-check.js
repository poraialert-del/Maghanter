import fs from "node:fs";
const required=["index.html","src/app.js","src/styles.css","netlify/functions/admin-auth.js","netlify/functions/admin-stats.js"];
const missing=required.filter(p=>!fs.existsSync(p));
if(missing.length){console.error("Missing files:",missing);process.exit(1);}
console.log("MAGIC SUPER WALLET project files present. This is a structural check, not an end-to-end blockchain security audit.");
