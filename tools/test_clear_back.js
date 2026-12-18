/* Cafe cart clear (foran + undo) aur mobile back overlay fix */
const fs=require("fs"),path=require("path");const R=path.join(__dirname,"..");
global.window=global;global.localStorage={_d:{},getItem(k){return this._d[k]||null},setItem(k,v){this._d[k]=v},removeItem(k){delete this._d[k]}};
global.sessionStorage=global.localStorage;
const handlers={};
global.document={addEventListener(){},querySelectorAll:()=>[],querySelector:()=>null,getElementById:()=>null,createElement:()=>({style:{},classList:{add(){},remove(){},toggle(){}},setAttribute(){},append(){},querySelector:()=>null}),body:{dataset:{},append(){}},hidden:false};
global.matchMedia=()=>({matches:false});global.addEventListener=(t,f)=>{handlers[t]=f};global.location={hash:"",search:""};global.requestAnimationFrame=f=>f();
eval(["assets/menu-data.js","assets/app.js","assets/cafe.js"].map(f=>fs.readFileSync(path.join(R,f),"utf8")).join("\n")+`
let pass=0,fail=0;const t=(n,c,e)=>{c?pass++:fail++;console.log((c?"  ok  ":"FAIL  ")+n+(c?"":" -> "+JSON.stringify(e)))};
const reset=()=>{cart=[];CAFE_CTX.pendingClear=false;CAFE_CTX.cafeCleared=null;CAFE_CTX.cafeShown=[];CAFE_CTX.cafeAwaiting=null;CAFE_CTX.cafePending=null;addToCartById("cafe-espresso",0);addToCartById("zinger-burger",0)};
for(const p of ["cart clear karo","cart ko clear karo","sab clear karo","cart khaali karo","sab items hata do","cart delete karo","clear kar do","poora cart clear karo","Cart clear karo"]){
 reset();const r=cafeAnswer(p);t(JSON.stringify(p)+" foran clear, badge/storage 0",cart.length===0&&localStorage.getItem("fd_cart")==="[]"&&/clear ho gayi/.test(r.text),r.text.slice(0,70))}
reset();cafeAnswer("cart clear karo");const u=cafeAnswer("wapas lao");
t("undo wapas lao",cart.length===2&&/wapas aa gayi/.test(u.text),u.text);
reset();cafeAnswer("cart clear mat karo");t("clear mat karo = kuch nahi",cart.length===2,cart.length);
reset();cafeAnswer("chat clear karo");t("chat clear cart nahi chhedta",cart.length===2,cart.length);
reset();cafeAnswer("sara cart dikhao");t("sara cart dikhao clear nahi",cart.length===2,cart.length);
reset();cafeAnswer("3 items recommend karo");cafeAnswer("sab add karo");t("sab add ab bhi add hai, clear nahi",cart.length>2,cart.length);
reset();cafeAnswer("cart se espresso hata do");t("ek item hatana waisa hi",cart.length===1,cart.map(c=>c.id));
const app=fs.readFileSync(path.join(__dirname,"..","assets/app.js"),"utf8");
t("pagehide overlay saaf",/addEventListener\\("pagehide",fdClearOverlays\\)/.test(app));
t("pageshow persisted overlay saaf",/pageshow.*persisted.*fdClearOverlays/.test(app));
t("veil remove + loader done",/cafeVeil.*remove\\(\\)/.test(app)&&/loader.*classList.add\\("done"\\)/.test(app));
t("handlers registered",typeof handlers.pagehide==="function"&&typeof handlers.pageshow==="function",Object.keys(handlers));
console.log("\\n"+pass+" passed, "+fail+" failed");process.exit(fail?1:0);
`);
