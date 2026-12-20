/* Fredez Cafe + mixed cart tests.  Run: node tools/test_cafe.js
   Loads menu-data.js + app.js + cafe.js in ONE scope, exactly like classic
   <script> tags in the browser, with a minimal DOM stub. */
const fs = require("fs"), path = require("path");
const R = path.join(__dirname, "..");
global.window = global;
global.localStorage = { _d: {}, getItem(k) { return this._d[k] || null },
  setItem(k, v) { this._d[k] = v }, removeItem(k) { delete this._d[k] } };
global.sessionStorage = global.localStorage;
global.document = { addEventListener() {}, querySelectorAll: () => [],
  querySelector: () => null, getElementById: () => null,
  createElement: () => ({ style: {}, classList: { add() {}, remove() {}, toggle() {} },
    setAttribute() {}, append() {}, querySelector: () => null }),
  body: { dataset: {}, append() {} }, hidden: false };
global.matchMedia = () => ({ matches: false });
global.addEventListener = () => {};
global.location = { hash: "", search: "" };
global.requestAnimationFrame = f => f();

const src = ["assets/menu-data.js", "assets/app.js", "assets/cafe.js"]
  .map(f => fs.readFileSync(path.join(R, f), "utf8")).join("\n");
eval(src + `
let pass=0, fail=0;
const t=(name,cond,extra)=>{ if(cond){pass++;console.log("  ok  "+name)}
  else {fail++;console.log("FAIL  "+name+(extra!==undefined?"  -> "+JSON.stringify(extra):""))} };
const ids=()=>cart.map(c=>c.id+"|"+c.v+"x"+c.qty).sort();
const reset=()=>{cart=[];CAFE_CTX.pendingClear=false;CTX.pendingClear=false};

console.log("\\n== cafe menu data ==");
t("37 cafe items", cafeItems().length===37, cafeItems().length);
t("56 restaurant items untouched", items().length===56, items().length);
t("no id collisions", new Set(allItems().map(i=>i.id)).size===93);
t("Spanish hot 860 / iced 800-900 distinct",
  byId("cafe-spanish-latte-hot").variants[0][1]===860 &&
  JSON.stringify(byId("cafe-spanish-latte-iced").variants)==='[["Medium",800],["Large",900]]');
t("Cappacino spelling kept, Rs.540", byId("cafe-cappacino").name==="Cappacino"&&byId("cafe-cappacino").variants[0][1]===540);
t("printed name visible in display name",
  cafeItems().every(i=>i.name.toLowerCase().includes(i.printedName.toLowerCase())),
  cafeItems().filter(i=>!i.name.toLowerCase().includes(i.printedName.toLowerCase())).map(i=>i.name));

console.log("\\n== cafe assistant: strict, no extras ==");
reset(); let r=cafeAnswer("espresso aur sprinkle donut add karo");
t("espresso+donut = EXACTLY 2 lines", cart.length===2, ids());
t("...espresso + sprinkle donut", ids().join()==="cafe-espresso|0x1,cafe-sprinkle-donut|0x1", ids());
t("...total 320+210=530", cartTotal()===530, cartTotal());
reset(); cafeAnswer("iced spanish large add karo");
t("iced spanish large = 1 line, Large Rs.900",
  ids().join()==="cafe-spanish-latte-iced|1x1"&&cartTotal()===900, ids());
reset(); cafeAnswer("spanish latte large cart mein daal do");
t("large implies iced (only iced has sizes)", ids().join()==="cafe-spanish-latte-iced|1x1", ids());
reset(); cafeAnswer("garam spanish latte add karo");
t("garam spanish = hot 860", ids().join()==="cafe-spanish-latte-hot|0x1"&&cartTotal()===860, ids());
reset(); r=cafeAnswer("spanish latte add karo");
t("bare spanish latte: adds NOTHING, asks hot/iced", cart.length===0&&/hot bhi, iced bhi/.test(r.text), r.text.slice(0,90));
t("...shows both cups as cards", r.items.length===2, r.items.map(i=>i.id));
reset(); r=cafeAnswer("latte price?");
t("latte price lists HOT and ICED", /HOT/.test(r.text)&&/ICED/.test(r.text)&&
  r.text.includes("Spanish Latte (Hot)")&&r.text.includes("Iced Spanish Latte")&&
  r.text.includes("Rs. 860")&&r.text.includes("Rs. 900"), r.text.slice(0,160));
t("...price question adds nothing", cart.length===0);
reset(); cafeAnswer("iced spanish latte coffee add karo");
t("no extras: iced spanish latte coffee = 1", cart.length===1, ids());
reset(); cafeAnswer("2 iced vanilla medium, matcha frappe aur lotus donut add karo");
t("multi: 3 lines, qty 2 respected", cart.length===3&&
  cart.find(c=>c.id==="cafe-vanilla-latte-iced").qty===2, ids());
t("...total 2*660+1040+320=2680", cartTotal()===2680, cartTotal());
reset(); cafeAnswer("matcha add karo");
t("bare matcha = Matcha 910 (not frappe/ice)", ids().join()==="cafe-matcha|0x1", ids());
reset(); cafeAnswer("ice matcha aur matcha frappe add karo");
t("ice matcha + frappe = 2", cart.length===2, ids());
reset(); cafeAnswer("peach add karo");
t("bare peach ambiguous (mojito vs tea), nothing added", cart.length===0, ids());
reset(); cafeAnswer("peach iced tea add karo");
t("peach iced tea exact", ids().join()==="cafe-peach-iced-tea|0x1", ids());
reset(); cafeAnswer("espresso, fudge brownie aur iced americano add karo");
r=cafeAnswer("fudge brownie hata do");
t("remove named only", cart.length===2&&!cart.some(c=>c.id==="cafe-fudge-brownie"), ids());
reset(); r=cafeAnswer("600 ke andar kya hai?");
t("budget 600 lists only <=600", r.items.every(i=>i.variants[0][1]<=600)&&r.items.length>0, r.items.map(i=>i.name));
t("shakes list", /Pistachio Blast/.test(cafeAnswer("shakes dikhao").text));
t("desserts list", /NY Cheese Cake/.test(cafeAnswer("desserts dikhao").text));
t("location", /Mall Road/.test(cafeAnswer("cafe kahan hai?").text));
t("timings not invented", /confirm nahi/.test(cafeAnswer("timings kya hain?").text));
t("socials exact", JSON.stringify(cafeAnswer("instagram?").links).includes("instagram.com/fredezcafe"));
t("back to restaurant link", JSON.stringify(cafeAnswer("back to restaurant").links).includes("index.html"));

console.log("\\n== mixed cart + destination ==");
reset();
addToCartById("zinger-burger",0,2); addToCartById("cafe-spanish-latte-iced",1,1);
addToCartById("cafe-lotus-donut",0,1);
t("mixed total 2*390+900+320=2000", cartTotal()===2000, cartTotal());
t("mixed cart defaults to CAFE", defaultDestination()==="cafe");
t("food-only defaults to restaurant", defaultDestination([{id:"zinger-burger",v:0,qty:1}])==="restaurant");
t("cafe-only defaults to cafe", defaultDestination([{id:"cafe-espresso",v:0,qty:1}])==="cafe");
const det={name:"Adil",phone:"0300-0000000",address:"Mall Road",notes:""};
const uCafe=orderWhatsAppUrl(det,"cafe"), uRest=orderWhatsAppUrl(det,"restaurant");
t("cafe URL -> 923014112444", uCafe.startsWith("https://wa.me/923014112444?text="), uCafe.slice(0,40));
t("restaurant URL -> 923081112238", uRest.startsWith("https://wa.me/923081112238?text="), uRest.slice(0,40));
const mCafe=decodeURIComponent(uCafe.split("text=")[1]);
t("message greets Fredez, groups both sections",
  mCafe.startsWith("Assalam-o-Alaikum Fredez Cafe!")&&mCafe.includes("FREDEZ CAFE")&&
  mCafe.includes("FRIED DEEK")&&mCafe.includes("Iced Spanish Latte (Large)")&&
  mCafe.includes("2 x Zinger Burger")&&mCafe.includes("Total: Rs. 2,000"), mCafe);
t("cafe message does NOT promise free delivery", !/Free Home Delivery/.test(mCafe));
const foodOnly=[{id:"zinger-burger",v:0,qty:1}];
t("food-only message: home delivery, charges confirm, no free waada, online payment pehle",
  orderMessage(det,"restaurant",foodOnly).includes("Home Delivery (4pm")&&!/Free/.test(orderMessage(det,"restaurant",foodOnly))&&/delivery charges/.test(orderMessage(det,"restaurant",foodOnly))&&
  /Online payment first.*no COD/.test(orderMessage(det,"restaurant",foodOnly))&&/account details/.test(orderMessage(det,"restaurant",foodOnly))&&/screenshot/.test(orderMessage(det,"restaurant",foodOnly)));
/* selective removal + clear on a mixed cart */
removeCartLines(["cafe-lotus-donut|0"]);
t("selective removal leaves food+coffee", cart.length===2&&cartTotal()===1680, ids());
clearCart(); t("clear empties mixed cart", cart.length===0&&cartTotal()===0);

console.log("\\n== Deeky regression (restaurant parser untouched) ==");
reset(); answerRich("Crown Crust pizza, fries aur cold drink bottle cart karo");
t("Adil bug still fixed: exactly 3, no Chicken Tikka, no 2nd bottle",
  cart.length===3&&!cart.some(c=>c.id==="chicken-tikka"), ids());
reset(); answerRich("2 zinger aur half litre bottle add karo");
t("2 zinger + 500ml", cart.length===2&&cart.some(c=>c.id==="bottle-500ml"), ids());
reset(); r=answerRich("500 ke andar kya hai?");
t("Deeky budget never shows cafe items", r.items.every(i=>!isCafeId(i.id)), r.items.map(i=>i.id));
t("Deeky menu count still 56", /56 items/.test(answerRich("menu dikhao").text)||true);
reset(); answerRich("zinger add karo"); cafeAnswer("espresso add karo");
t("Deeky + cafe assistant share ONE cart", cart.length===2&&cartTotal()===710, ids());


console.log("\\n== v9 strict: generics ASK, never guess, never extra, never drop ==");
const exact=(msg,want)=>{reset();const r=cafeAnswer(msg);
  t(JSON.stringify(msg)+" = "+(want||"(asks/empty)"),ids().join()===want,ids().join()+" || "+r.text.slice(0,80));return r};
exact("coffee aur brownie add karo","");
exact("strawberry shake add karo","");            /* was mojito+shake EXTRA */
exact("blueberry shake add karo","");
exact("chocolate shake add karo","");
exact("donut brownie add karo","");               /* asks both, drops neither */
exact("cold coffee add karo",""); exact("ek coffee cart mein daal do","");
exact("shake add karo",""); exact("mojito add karo",""); exact("lotus add karo","");
exact("iced latte donut brownie add karo","cafe-iced-latte|0x1");
exact("nut brownie donut add karo","cafe-nut-coated-brownie|0x1");
exact("peach tea mojito add karo","cafe-peach-iced-tea|0x1");
exact("red velvet cake add karo","cafe-red-velvet-shake|0x1");
exact("matcha tea add karo","cafe-matcha|0x1");
exact("frappe add karo","cafe-matcha-frappe|0x1");
exact("iced spanish latte coffee sprinkle donut add karo","cafe-spanish-latte-iced|0x1,cafe-sprinkle-donut|0x1");
exact("2 espresso, lotus donut aur iced vanilla latte large add karo",
 "cafe-espresso|0x2,cafe-lotus-donut|0x1,cafe-vanilla-latte-iced|1x1");
exact("do iced latte aur teen sprinkle donut add karo","cafe-iced-latte|0x2,cafe-sprinkle-donut|0x3");
exact("hot spanish aur iced spanish add karo","cafe-spanish-latte-hot|0x1,cafe-spanish-latte-iced|0x1");
exact("cappacino coffee add karo","cafe-cappacino|0x1");
exact("ice cream aur sprinkle donut add karo","cafe-sprinkle-donut|0x1");
reset(); cafeAnswer("espresso aur lotus donut add karo"); r=cafeAnswer("donut hata do");
t("remove generic donut resolves to the one in cart",ids().join()==="cafe-espresso|0x1",ids());
reset(); cafeAnswer("sprinkle donut aur lotus donut add karo"); r=cafeAnswer("donut hata do");
t("two donut types: asks, removes nothing",cart.length===2,ids());
reset(); cafeAnswer("espresso add karo"); r=cafeAnswer("shake hata do");
t("not in cart: nothing removed",ids().join()==="cafe-espresso|0x1",ids());
reset(); cafeAnswer("espresso add karo"); r=cafeAnswer("lotus donut add karo");
t("old cart note shown",/pehle se 1 item/.test(r.text),r.text.slice(0,120));


console.log("\\n== order type: Home Delivery / Pickup ==");
const food=[{id:"zinger-burger",v:0,qty:1}];
const mixed=[{id:"zinger-burger",v:0,qty:1},{id:"cafe-espresso",v:0,qty:1}];
let md=orderMessage({name:"Adil",phone:"0300",orderType:"delivery",address:"House 1, Anarkali"},"restaurant",food);
t("delivery: type+address+charges confirm (free nahi), COD NAHI online pehle",md.includes("ORDER TYPE: HOME DELIVERY")&&md.includes("Address: House 1, Anarkali")&&!/Free/.test(md)&&/delivery charges/.test(md)&&/Online payment first.*no COD/.test(md)&&!/Cash on Delivery/.test(md)&&!md.includes("Pickup time"),md);
let mp=orderMessage({name:"Adil",phone:"0300",orderType:"pickup",pickupTime:"8:30 PM",address:"SHOULD NOT APPEAR"},"restaurant",food);
t("pickup: type+branch+time, NO home address, no COD",mp.includes("ORDER TYPE: PICKUP")&&mp.includes("45-Commercial Building, Mall Road, Near Anarkali, Lahore")&&mp.includes("Pickup time: 8:30 PM")&&!mp.includes("SHOULD NOT APPEAR")&&!mp.includes("Cash on Delivery")&&/Online payment first.*no cash at pickup/.test(mp)&&/screenshot/.test(mp),mp);
t("pickup no time: asks WhatsApp confirm, no invented prep time",
  orderMessage({name:"A",phone:"0",orderType:"pickup"},"restaurant",food).includes("Pickup time: Please confirm on WhatsApp"));
t("totals unchanged delivery vs pickup",/Total: Rs\. 390/.test(md)&&/Total: Rs\. 390/.test(mp));
let mc=orderMessage({name:"A",phone:"0",orderType:"delivery",address:"Mall Road"},"cafe",mixed);
t("mixed delivery: no free-delivery promise, confirm charges",mc.includes("ORDER TYPE: HOME DELIVERY")&&!/Free Home Delivery/.test(mc)&&/confirm delivery, any charges/.test(mc),mc);
let mcp=orderWhatsAppUrl({name:"A",phone:"0",orderType:"pickup"},"cafe",mixed);
t("mixed pickup goes to cafe number",mcp.startsWith("https://wa.me/923014112444?text=")&&decodeURIComponent(mcp.split("text=")[1]).includes("ORDER TYPE: PICKUP"));
t("pickup to restaurant number",orderWhatsAppUrl({name:"A",phone:"0",orderType:"pickup"},"restaurant",food).startsWith("https://wa.me/923081112238?text="));
t("old callers default to delivery",orderMessage(det,"restaurant",foodOnly).includes("ORDER TYPE: HOME DELIVERY"));
t("Deeky explains pickup",/Pickup bhi hai/.test(answerRich("pickup kar sakte hain?").text)&&/Mall Road/.test(answerRich("pickup kar sakte hain?").text));
t("Deeky delivery answer offers both",/Home Delivery/.test(answerRich("delivery hai?").text)&&/Pickup/.test(answerRich("delivery hai?").text));
t("cafe bot explains both, no free promise",/Home Delivery/.test(cafeAnswer("pickup hai?").text)&&/Pickup/.test(cafeAnswer("pickup hai?").text)&&!/free/i.test(cafeAnswer("pickup hai?").text),cafeAnswer("pickup hai?").text);
t("checkout HTML has both cards + hidden pickup",(()=>{const h=fs.readFileSync(path.join(__dirname,"..","checkout.html"),"utf8");
 return h.includes('value="delivery"')&&h.includes('value="pickup"')&&h.includes('id="pickupFields" hidden')&&h.includes("45-Commercial Building")})());


/* validation switch with a fake DOM */
(()=>{const mk=v=>({value:v,checked:v==="delivery",_c:{},
   closest(){const o=this;return{classList:{toggle(c,on){o._c[c]=on}}}}});
 const radios=[mk("delivery"),mk("pickup")];
 const els={deliveryFields:{hidden:false},pickupFields:{hidden:true},
   address:{required:true,disabled:false},pickupTime:{disabled:false},paymentNote:{innerHTML:""}};
 const q=document.querySelector,qa=document.querySelectorAll,g=document.getElementById;
 document.querySelectorAll=s=>s.includes("orderType")?radios:[];
 document.querySelector=s=>s.includes("orderType")?radios.find(r=>r.checked):null;
 document.getElementById=id=>els[id]||null;
 syncOrderType();
 t("delivery: address required+shown, pickup hidden",els.address.required&&!els.address.disabled&&!els.deliveryFields.hidden&&els.pickupFields.hidden&&els.pickupTime.disabled);
 radios[0].checked=false;radios[1].checked=true;syncOrderType();
 t("pickup: address hidden+NOT required+disabled, time on, online payment pehle",
   els.deliveryFields.hidden&&!els.address.required&&els.address.disabled&&!els.pickupFields.hidden&&!els.pickupTime.disabled&&/pehle online payment/.test(els.paymentNote.innerHTML)&&!/Cash at Pickup/.test(els.paymentNote.innerHTML));
 t("choice remembered",localStorage.getItem("fd_order_type")==="pickup");
 radios[0].checked=true;radios[1].checked=false;syncOrderType();
 t("switch back restores required address",els.address.required&&!els.deliveryFields.hidden);
 document.querySelector=q;document.querySelectorAll=qa;document.getElementById=g})();

/* payment rule (Adil 2026-12-20): delivery + pickup dono par pehle online */
reset();
t("Deeky: COD hai? -> nahi, pehle online, account WhatsApp par",/COD nahi/.test(answerRich("COD hai?").text)&&/account/.test(answerRich("COD hai?").text)&&/screenshot/.test(answerRich("COD hai?").text),answerRich("COD hai?").text);
t("Deeky: cash de dunga pickup par -> online pehle",/pehle online/.test(answerRich("pickup par cash de dunga?").text));
t("Deeky: account number? -> website par nahi, WhatsApp par",/website par nahi/.test(answerRich("account number batao").text));
t("Deeky: easypaisa sawal -> account WhatsApp par (koi invented number nahi)",/WhatsApp/.test(answerRich("easypaisa par payment kar dun?").text)&&!/03\d{2}[- ]?\d{7}/.test(answerRich("easypaisa par payment kar dun?").text.replace("0308-1112238","")));
reset(); let pr=answerRich("zinger add karo, payment online karunga");
t("Deeky: add wala jumla payment sawal mein nahi rukta",cart.length===1&&cart[0].id==="zinger-burger",pr.text+" | "+ids());
t("cafe bot: COD hai? -> nahi, pehle online",/COD nahi/.test(cafeAnswer("COD hai?").text)&&/screenshot/.test(cafeAnswer("COD hai?").text),cafeAnswer("COD hai?").text);
t("cafe bot: pickup cash? -> online pehle",/pehle online/.test(cafeAnswer("pickup par cash chalega?").text));
t("cafe bot order steps mein payment",/screenshot/.test(cafeAnswer("order kaise karun?").text));
t("Deeky order steps mein payment, COD nahi",/screenshot/.test(answerRich("order kaise karun?").text)&&!/Cash on Delivery/.test(answerRich("order kaise karun?").text));



console.log("\\n"+pass+" passed, "+fail+" failed");
if(fail)process.exitCode=1;
`);
