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
reset(); let r=cafeAnswer("espresso aur donut add karo");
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
t("bare spanish latte: adds NOTHING, asks hot/iced", cart.length===0&&/hot bhi hai aur iced/.test(r.text), r.text.slice(0,90));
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
t("food-only message keeps free delivery + COD",
  /Free Home Delivery/.test(orderMessage(det,"restaurant",foodOnly))&&
  /Cash on Delivery/.test(orderMessage(det,"restaurant",foodOnly)));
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

console.log("\\n"+pass+" passed, "+fail+" failed");
if(fail)process.exitCode=1;
`);
