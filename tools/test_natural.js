/* Natural customer language QA (Adil, 2026-12-20): "customer aam insaan
   hai, usne apne tareeqay se likhna hai". Real Roman Urdu phrases, both
   bots. Saaf order foran, uljha ho to sawal, ghalat kabhi chupke se nahi.
   Run: node tools/test_natural.js */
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
const ids=()=>cart.map(c=>c.id+"|"+c.v+"x"+c.qty).sort().join(",");
const reset=()=>{cart=[];CAFE_CTX.pendingClear=false;CTX.pendingClear=false;
  CTX.fdShown=[];CTX.fdPending=null;CTX.fdChangePending=null;CTX.lastItem=null;CTX.lastCat=null;
  CAFE_CTX.cafeShown=[];CAFE_CTX.cafeAwaiting=null;CAFE_CTX.cafeShownKind=null;CAFE_CTX.cafePending=null};
let r;

console.log("== informal verbs / spellings / bhai yaar please emoji ==");
for(const [m,want] of [
 ["bhai 2 zinger aur ek fries krdo","regular-fries|0x1,zinger-burger|0x2"],
 ["yaar zinger chahyai","zinger-burger|0x1"],
 ["hn zinger add krdo","zinger-burger|0x1"],
 ["salam bhai zinger add karo","zinger-burger|0x1"],
 ["hello! 2 zinger chahiye","zinger-burger|0x2"],
 ["2 zinger, 1 large fries aur half litre bottle bhej do","bottle-500ml|0x1,regular-fries|1x1,zinger-burger|0x2"],
 ["zinger add karo 😋😋","zinger-burger|0x1"],
 ["ZINGER ADD KARO!!!","zinger-burger|0x1"],
 ["zinger... add... karo","zinger-burger|0x1"],
 ["chalo zinger hi krdo","zinger-burger|0x1"],
 ["acha theek hai zinger add kar do","zinger-burger|0x1"],
 ["nahi bhai zinger hi add karo","zinger-burger|0x1"],
 ["500ml bottle 2 add karo","bottle-500ml|0x2"],
 ["fries 2 add karo","regular-fries|0x2"],
 ["combo 1 aur combo 2 add karo","combo-1|0x1,combo-2|0x1"],
 ["sirf zinger add karo aur kuch nahi","zinger-burger|0x1"]]){
 reset(); r=answerRich(m); t(m, ids()===want, ids()+" || "+r.text)}

console.log("== sawal order nahi hai ==");
reset(); r=answerRich("zinger kitne ka hai?");
t("price exact, cart khaali", cart.length===0&&/Zinger Burger/.test(r.text)&&/390/.test(r.text)&&r.items.length===1, r.text);
reset(); r=answerRich("bhai zinger ka price batao add nahi krna");
t("'add nahi krna' par bhi price jawab, add nahi", cart.length===0&&/390/.test(r.text), r.text);
reset(); r=answerRich("1000 ke andar 2 bandon ke liye");
t("'bandon' timing nahi, budget hai", cart.length===0&&/1,000 ke andar/.test(r.text), r.text);
reset(); r=answerRich("500 tak kuch hai bhai?");
t("budget cards", cart.length===0&&r.items.length>0, r.text);
reset(); cart=[{id:"zinger-burger",v:0,qty:2}]; r=answerRich("bhai total kitna hua?");
t("total sawal", /780/.test(r.text)&&cart.length===1, r.text);
reset(); r=answerRich("order kaise karon bhai"); t("order kaise", /4 steps/.test(r.text), r.text);

console.log("== negation / exclusion / ordinal nahi ==");
reset(); answerRich("zinger add karo lekin fries nahi");
t("lekin fries nahi = sirf zinger", ids()==="zinger-burger|0x1", ids());
reset(); answerRich("3 items recommend karo"); answerRich("teeno add karo lekin zinger nahi");
t("teeno lekin zinger nahi", ids()==="bihari-kabab-pratha|0x1,crown-crust|0x1", ids());
reset(); answerRich("3 items recommend karo"); answerRich("pehla nahi dusra add karo");
t("pehla nahi dusra = sirf dusra", ids()==="crown-crust|0x1", ids());
reset(); answerRich("zinger nahi chahiye bhai"); t("nahi chahiye", cart.length===0, ids());
reset(); cart=[{id:"zinger-burger",v:0,qty:1}]; r=answerRich("nahi yaar rehne do");
t("rehne do dostana jawab, cart wohi", ids()==="zinger-burger|0x1"&&/rehne diya/.test(r.text), r.text);
reset(); answerRich("3 items recommend karo"); r=answerRich("woh wala add karo");
t("'woh wala' 3 cards par guess nahi, poochta hai", cart.length===0&&/Konsa wala/.test(r.text), ids()+" || "+r.text);

console.log("== bare order: confirm, phir bilkul wohi ==");
reset(); r=answerRich("bas ek zinger");
t("bas ek zinger confirm maangta hai", cart.length===0&&/confirm/.test(r.text), r.text);
answerRich("haan"); t("...haan par zinger", ids()==="zinger-burger|0x1", ids());
reset(); answerRich("zinger, fries, bottle"); answerRich("haan");
t("comma list haan par teeno", ids()==="bottle-300ml|0x1,regular-fries|0x1,zinger-burger|0x1", ids());
reset(); r=answerRich("ek zinger ek patty");
t("ek zinger ek patty dono cards", cart.length===0&&r.items.length===2, r.text);
answerRich("haan"); t("...haan par dono", ids()==="patty-burger|0x1,zinger-burger|0x1", ids());
reset(); r=answerRich("oky bhai ek zinger please 🙏");
t("please wala bare order", cart.length===0&&/Zinger Burger/.test(r.text), r.text);
reset(); r=answerRich("kuch spicy sa add karo");
t("spicy mood: khud nahi chunta, 3 options", cart.length===0&&r.items.length===3, r.text);

console.log("== same phir se / qty / size apni zuban mein ==");
reset(); answerRich("zinger add karo"); answerRich("same phir se");
t("same phir se +1", ids()==="zinger-burger|0x2", ids());
reset(); answerRich("zinger add karo"); answerRich("wohi phir se add karo");
t("wohi phir se", ids()==="zinger-burger|0x2", ids());
reset(); cart=[{id:"regular-fries",v:0,qty:1}]; answerRich("fries large krdo bhai");
t("fries large krdo", ids()==="regular-fries|1x1", ids());
reset(); cart=[{id:"regular-fries",v:0,qty:1}]; answerRich("lekin fries large honi chahiye");
t("large honi chahiye = change, dusri fries nahi", ids()==="regular-fries|1x1", ids());
reset(); answerRich("3 items recommend karo"); answerRich("hn teeno hi krdo");
t("hn teeno hi krdo (hi greeting nahi)", cart.length===3, ids());
reset(); answerRich("3 items recommend karo"); answerRich("sab krdo bhai");
t("sab krdo bhai", cart.length===3, ids());
reset(); r=answerRich("crwn crust large add karo");
t("typo photo card, silent nahi", cart.length===0&&/Crown Crust/.test(r.text), r.text);
reset(); r=answerRich("hi");
t("akela hi ab bhi greeting", /Deeky/.test(r.text), r.text);

console.log("== cafe aam zuban ==");
for(const [m,want] of [
 ["espresso chahyai bhai","cafe-espresso|0x1"],
 ["yaar ek cappuccino krdo","cafe-cappacino|0x1"],
 ["salam bhai espresso add karo","cafe-espresso|0x1"]]){
 reset(); r=cafeAnswer(m); t(m, ids()===want, ids()+" || "+r.text)}
reset(); r=cafeAnswer("2 espresso aur ek lotus donut");
t("cafe bare list confirm", cart.length===0&&/confirm/.test(r.text), r.text);
cafeAnswer("haan"); t("...haan par bilkul wohi", ids()==="cafe-espresso|0x2,cafe-lotus-donut|0x1", ids());
reset(); r=cafeAnswer("oky iced spanish large please ☕");
t("cafe please large confirm 900", cart.length===0&&/900/.test(r.text), r.text);
reset(); cafeAnswer("espresso add karo"); cafeAnswer("wohi phir se");
t("cafe wohi phir se", ids()==="cafe-espresso|0x2", ids());
reset(); cafeAnswer("espresso add karo lekin lotus donut nahi");
t("cafe lekin donut nahi", ids()==="cafe-espresso|0x1", ids());
reset(); r=cafeAnswer("coffee chahiye");
t("coffee generic poochta hai", cart.length===0&&r.items.length>1, r.text);
reset(); cafeAnswer("3 items recommend karo"); cafeAnswer("pehla nahi dusra add karo");
t("cafe pehla nahi dusra", ids()==="cafe-lotus-donut|0x1", ids());
reset(); r=cafeAnswer("600 tak kuch hai?");
t("cafe budget", cart.length===0&&/600/.test(r.text), r.text);
reset(); r=cafeAnswer("cappu krdo");
t("cafe typo card silent nahi", cart.length===0&&/Cappacino/.test(r.text), r.text);


console.log("== cheese slice alag se (Adil: zinger mein cheese nahi hota) ==");
reset(); r=answerRich("zinger mein cheese slice add karo");
t("zinger+slice alag price", ids()==="cheese-slice|0x1,zinger-burger|0x1"&&cartTotal()===440&&/shamil nahi/.test(r.text)&&/note mein/.test(r.text), ids()+" || "+r.text);
reset(); answerRich("zinger mein cheese add karo");
t("sirf cheese bhi slice hai", ids()==="cheese-slice|0x1,zinger-burger|0x1", ids());
reset(); answerRich("zinger mein extra cheese chahiye");
t("extra cheese", ids()==="cheese-slice|0x1,zinger-burger|0x1", ids());
reset(); answerRich("2 zinger mein cheese slice add karo");
t("2 burger = 2 slice, saaf likha", ids()==="cheese-slice|0x2,zinger-burger|0x2"&&cartTotal()===880, ids());
reset(); answerRich("2 zinger aur 1 cheese slice add karo");
t("ek slice manga to ek hi", ids()==="cheese-slice|0x1,zinger-burger|0x2", ids());
reset(); answerRich("patty burger mein cheese slice daal do");
t("patty+slice 360", ids()==="cheese-slice|0x1,patty-burger|0x1"&&cartTotal()===360, ids());
reset(); r=answerRich("zinger cheese ke baghair add karo");
t("baghair = cheese nahi, suggestion bhi nahi", ids()==="zinger-burger|0x1"&&!/Yeh wala/.test(r.text), ids()+" || "+r.text);
reset(); cart=[{id:"zinger-burger",v:0,qty:1}]; answerRich("zinger mein cheese slice add karo");
t("cart walay zinger par sirf slice, naya burger nahi", ids()==="cheese-slice|0x1,zinger-burger|0x1", ids());
reset(); cart=[{id:"zinger-burger",v:0,qty:1}]; answerRich("isko cheese slice add kar do");
t("isko = cart wala burger", ids()==="cheese-slice|0x1,zinger-burger|0x1", ids());
reset(); r=answerRich("zinger mein cheese hota hai?");
t("sawal: nahi hota, cart khaali", cart.length===0&&/shamil nahi/.test(r.text)&&/50/.test(r.text), r.text);
reset(); r=answerRich("the fiery double mein cheese slice add karo");
t("fiery mein pehle se hai, ye extra", /pehle se hai/.test(r.text)&&cart.some(c=>c.id==="cheese-slice"), ids()+" || "+r.text);
reset(); r=answerRich("burger mein cheese slice add karo");
t("konsa burger? guess nahi", cart.length===0&&/Kis burger/.test(r.text), r.text);
reset(); answerRich("zinger add karo lekin fries nahi");
t("exclusion ab bhi theek", ids()==="zinger-burger|0x1", ids());
t("sheet note zinger", /shamil nahi/.test(fdSheetNote(byId("zinger-burger"))));
t("sheet note fiery extra", /ek cheese slice hai/.test(fdSheetNote(byId("the-fiery-double"))));
t("sheet note pizza par nahi", fdSheetNote(byId("crown-crust"))==="");
console.log("== cheese kahan shamil hai (Adil ne khud check kiya) ==");
reset(); r=answerRich("tower mein cheese hota hai?");
t("tower mein cheese nahi", cart.length===0&&/Tower Burger mein cheese slice shamil nahi/.test(r.text), r.text);
reset(); r=answerRich("chapli mein cheese hota hai?");
t("chapli mein cheese shamil", cart.length===0&&/Chapli Extreme mein cheese shamil hai/.test(r.text), r.text);
reset(); r=answerRich("double trouble mein cheese hai?");
t("double trouble mein cheese shamil", cart.length===0&&/Double Trouble Beef mein cheese shamil hai/.test(r.text), r.text);
reset(); r=answerRich("tower mein cheese slice add karo");
t("tower+slice alag", ids()==="cheese-slice|0x1,tower-burger|0x1"&&/shamil nahi/.test(r.text), ids()+" || "+r.text);
reset(); r=answerRich("chapli extreme mein cheese slice add karo");
t("chapli slice extra hai", cart.some(c=>c.id==="cheese-slice")&&/pehle se hai, ye slice extra/.test(r.text), ids()+" || "+r.text);
reset(); r=answerRich("double chapli mein cheese slice add karo");
t("double chapli slice extra", cart.some(c=>c.id==="double-chapli")&&cart.some(c=>c.id==="cheese-slice")&&/extra/.test(r.text), ids()+" || "+r.text);
t("sheet tower shamil nahi", /shamil nahi/.test(fdSheetNote(byId("tower-burger"))));
t("sheet chapli shamil", /cheese shamil hai/.test(fdSheetNote(byId("chapli-extreme"))));
t("sheet double chapli shamil", /cheese shamil hai/.test(fdSheetNote(byId("double-chapli"))));
t("sheet double trouble shamil", /cheese shamil hai/.test(fdSheetNote(byId("double-trouble-beef"))));

console.log(""+pass+" passed, "+fail+" failed");
if(fail)process.exitCode=1;
`);
