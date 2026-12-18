/* Fredez smart bot tests (v10): aadha naam / typo photo-confirm, hot-iced
   never guessed, shown-items adding ("teenon / pehle 2 / 2 wala / sab").
   Run: node tools/test_smart_cafe.js
   Same one-scope harness as tools/test_cafe.js. */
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
const cards=r=>r.items.map(i=>i.id).join(",");
const reset=()=>{cart=[];CAFE_CTX.pendingClear=false;CAFE_CTX.cafeShown=[];
  CAFE_CTX.cafeAwaiting=null;CAFE_CTX.cafeShownKind=null;
  try{CTX.pendingClear=false}catch(e){}};
let r;
const REC3="cafe-lotus-donut|0x1,cafe-matcha-frappe|0x1,cafe-spanish-latte-iced|0x1";

console.log("\\n== exact names still add directly (no extra question) ==");
reset(); cafeAnswer("espresso add karo"); t("espresso direct", ids()==="cafe-espresso|0x1", ids());
reset(); cafeAnswer("cappuccino add karo"); t("correct spelling cappuccino direct", ids()==="cafe-cappacino|0x1", ids());
reset(); cafeAnswer("iced spanish large add karo"); t("iced spanish large direct 900", ids()==="cafe-spanish-latte-iced|1x1"&&cartTotal()===900, ids());
reset(); cafeAnswer("matcha add karo"); t("bare exact matcha still Matcha only", ids()==="cafe-matcha|0x1", ids());
reset(); r=cafeAnswer("spanish latte add karo");
t("bare spanish latte asks hot/iced, adds nothing", cart.length===0&&r.items.length===2, cards(r));
r=cafeAnswer("dusra add karo"); t("...then dusra = iced only", ids()==="cafe-spanish-latte-iced|0x1", ids());

console.log("\\n== partial / typo: photo card first, NEVER silent add ==");
for(const [msg,card] of [["cappu add karo","cafe-cappacino"],["capucino add karo","cafe-cappacino"],
  ["cappucino add karo","cafe-cappacino"],["espre add karo","cafe-espresso"],
  ["espreso add karo","cafe-espresso"],["sprinkle add karo","cafe-sprinkle-donut"],
  ["choco add karo","cafe-chocolate-eclair"],["biscof add karo","cafe-lotus-biscoff-shake"],
  ["lychi add karo","cafe-lychee-iced-tea"],["fuj brownie add karo","cafe-fudge-brownie"],
  ["cheez cake add karo","cafe-ny-cheese-cake"],["kapuchino add karo","cafe-cappacino"],
  ["ek cappu chahiye","cafe-cappacino"],["cappu price?","cafe-cappacino"],["cappu","cafe-cappacino"]]){
  reset(); r=cafeAnswer(msg);
  t(JSON.stringify(msg)+" asks with "+card+" card, cart empty",
    cart.length===0&&cards(r)===card, cards(r)+" || "+r.text.slice(0,70))}
reset(); r=cafeAnswer("cappu add karo");
t("suggestion wording + haan chip", /Shayad aap ka matlab/.test(r.text)&&/Yeh wala/.test(r.text)&&
  r.chips.some(c=>/Haan/.test(c)), r.text.slice(0,90));
r=cafeAnswer("haan"); t("haan adds exactly it", ids()==="cafe-cappacino|0x1"&&cartTotal()===540, ids());
reset(); cafeAnswer("capucino add karo"); cafeAnswer("yeh wala");
t("yeh wala confirms", ids()==="cafe-cappacino|0x1", ids());
reset(); cafeAnswer("cappu add karo"); cafeAnswer("add karo");
t("bare add karo confirms single", ids()==="cafe-cappacino|0x1", ids());
reset(); cafeAnswer("cappu add karo"); cafeAnswer("pehla");
t("pehla confirms single", ids()==="cafe-cappacino|0x1", ids());
reset(); cafeAnswer("cappu"); cafeAnswer("haan");
t("partial without add intent, then haan", ids()==="cafe-cappacino|0x1", ids());
reset(); cafeAnswer("cappu add karo"); r=cafeAnswer("nahi");
t("nahi adds nothing", cart.length===0&&/kuch add nahi/.test(r.text), r.text.slice(0,70));
reset(); cafeAnswer("cappu add karo"); cafeAnswer("nahi chahiye");
t("nahi chahiye adds nothing", cart.length===0, ids());
reset(); cafeAnswer("cappu nahi chahiye"); t("negated partial adds nothing", cart.length===0, ids());
reset(); cafeAnswer("cappu add mat karo"); t("add mat karo adds nothing", cart.length===0, ids());

console.log("\\n== multiple matches: numbered cards, hot/iced never guessed ==");
reset(); r=cafeAnswer("spanis latte add karo");
t("spanis latte = hot+iced cards, numbered, empty",
  cart.length===0&&cards(r)==="cafe-spanish-latte-hot,cafe-spanish-latte-iced"&&
  /1\\. Spanish Latte \\(Hot\\)/.test(r.text)&&/2\\. Iced Spanish/.test(r.text)&&/hot ya iced/.test(r.text), r.text);
r=cafeAnswer("haan"); t("haan on a choice adds NOTHING, asks konsa", cart.length===0&&/konsa/.test(r.text), r.text.slice(0,80));
cafeAnswer("2 wala add karo"); t("2 wala = iced spanish medium 800", ids()==="cafe-spanish-latte-iced|0x1"&&cartTotal()===800, ids());
reset(); cafeAnswer("spanis latte"); cafeAnswer("1 wala");
t("1 wala = hot spanish 860", ids()==="cafe-spanish-latte-hot|0x1"&&cartTotal()===860, ids());
reset(); cafeAnswer("spanis latte add karo"); cafeAnswer("dono add karo");
t("dono = hot AND iced, because user said so", cart.length===2&&cartTotal()===1660, ids());
reset(); r=cafeAnswer("hazel");
t("hazel = hazelnut hot+iced", cart.length===0&&cards(r)==="cafe-hazelnut-latte-hot,cafe-hazelnut-latte-iced", cards(r));
cafeAnswer("dusra"); t("dusra bare = iced hazelnut", ids()==="cafe-hazelnut-latte-iced|0x1", ids());
reset(); r=cafeAnswer("hazel nut latte");
t("hazel nut latte = hot+iced only", cards(r)==="cafe-hazelnut-latte-hot,cafe-hazelnut-latte-iced", cards(r));
reset(); r=cafeAnswer("vanila latte"); t("vanila typo hot+iced", r.items.length===2&&cart.length===0, cards(r));
reset(); r=cafeAnswer("spanich latte"); t("spanich typo hot+iced", r.items.length===2&&cart.length===0, cards(r));
reset(); r=cafeAnswer("match");
t("match = ice matcha, matcha, frappe", cards(r)==="cafe-ice-matcha,cafe-matcha,cafe-matcha-frappe"&&cart.length===0, cards(r));
reset(); r=cafeAnswer("machta add karo"); t("machta typo = 3 matcha options", r.items.length===3&&cart.length===0, cards(r));
reset(); r=cafeAnswer("lotu");
t("lotu = shake, donut, eclair", cards(r)==="cafe-lotus-biscoff-shake,cafe-lotus-donut,cafe-large-lotus-eclair", cards(r));
reset(); r=cafeAnswer("pista");
t("pista = hot, iced, blast", r.items.length===3&&cart.length===0, cards(r));
reset(); r=cafeAnswer("pista latte");
t("pista latte narrows to hot+iced", cards(r)==="cafe-pistachio-latte-hot,cafe-pistachio-latte-iced", cards(r));
reset(); r=cafeAnswer("donu add karo"); t("donu asks both donuts", r.items.length===2&&cart.length===0, cards(r));
cafeAnswer("pehla"); t("pehla donut = sprinkle", ids()==="cafe-sprinkle-donut|0x1", ids());
reset(); r=cafeAnswer("mojit add karo"); t("mojit = 4 mojitos", r.items.length===4&&cart.length===0, cards(r));
reset(); r=cafeAnswer("browni"); t("browni = both brownies", r.items.length===2&&cart.length===0, cards(r));
reset(); r=cafeAnswer("kofi add karo"); t("kofi (Roman Urdu) asks coffee options", r.items.length===4&&cart.length===0, cards(r));
reset(); r=cafeAnswer("strawberry shake add karo");
t("strawberry shake: no guess, mojito card + note, empty",
  cart.length===0&&cards(r)==="cafe-strawberry-mojito"&&/nahi hai/.test(r.text), r.text.slice(0,100));

console.log("\\n== quantity / size / temperature survive the confirmation ==");
reset(); cafeAnswer("2 espre add karo"); cafeAnswer("haan");
t("2 espre + haan = 2 espresso 640", ids()==="cafe-espresso|0x2"&&cartTotal()===640, ids());
reset(); cafeAnswer("do cappu add karo"); cafeAnswer("haan");
t("do cappu (do=2) = 2", ids()==="cafe-cappacino|0x2", ids());
reset(); cafeAnswer("cappu x2 add karo"); cafeAnswer("haan");
t("cappu x2 = 2", ids()==="cafe-cappacino|0x2", ids());
reset(); r=cafeAnswer("iced spanis large add karo");
t("iced spanis large: one card, Large marked", cards(r)==="cafe-spanish-latte-iced"&&/Large/.test(r.text)&&cart.length===0, r.text);
cafeAnswer("haan"); t("...haan = Large iced 900", ids()==="cafe-spanish-latte-iced|1x1"&&cartTotal()===900, ids());
reset(); cafeAnswer("large spanis add karo"); cafeAnswer("haan");
t("large implies iced even when misspelt", ids()==="cafe-spanish-latte-iced|1x1", ids());
reset(); cafeAnswer("garam spanis add karo"); cafeAnswer("haan");
t("garam spanis = hot only", ids()==="cafe-spanish-latte-hot|0x1", ids());
reset(); r=cafeAnswer("thanda hazel add karo");
t("thanda hazel = iced only", cards(r)==="cafe-hazelnut-latte-iced", cards(r));
reset(); cafeAnswer("2 donut add karo"); cafeAnswer("pehla");
t("generic qty kept: 2 donut, pehla = 2 sprinkle", ids()==="cafe-sprinkle-donut|0x2", ids());
reset(); cafeAnswer("3 items recommend karo"); cafeAnswer("pehla wala large add karo");
t("size stated later: pehla large = 900", ids()==="cafe-spanish-latte-iced|1x1"&&cartTotal()===900, ids());

console.log("\\n== mixed exact + typo, unknown ==");
reset(); r=cafeAnswer("espresso aur cappu add karo");
t("exact added, typo only suggested", ids()==="cafe-espresso|0x1"&&cards(r)==="cafe-cappacino", ids()+" "+cards(r));
cafeAnswer("haan"); t("...haan adds the typo one too", ids()==="cafe-cappacino|0x1,cafe-espresso|0x1"&&cartTotal()===860, ids());
reset(); cafeAnswer("espresso aur cappu add karo"); cafeAnswer("nahi");
t("...nahi keeps only exact", ids()==="cafe-espresso|0x1", ids());
reset(); cafeAnswer("cappu aur espre add karo"); t("two typos: nothing yet", cart.length===0, ids());
cafeAnswer("haan"); t("two single suggestions + haan = both", cart.length===2&&cartTotal()===860, ids());
reset(); cafeAnswer("oreo nutela add karo");
t("same item never doubled", ids()==="cafe-oreo-nutella-shake|0x1", ids());
reset(); r=cafeAnswer("xyzqq add karo");
t("unknown: nothing added, aadha-naam guide", cart.length===0&&/aadha naam/.test(r.text), r.text.slice(0,100));
reset(); cafeAnswer("doodh patti add karo"); t("doodh patti not on menu: nothing", cart.length===0, ids());
reset(); r=cafeAnswer("assalam o alaikum");
t("greeting teaches aadha naam + teenon", /aadha/.test(r.text)&&/teenon/.test(r.text), r.text);

console.log("\\n== recommendations + adding what was shown ==");
reset(); r=cafeAnswer("3 items recommend karo");
t("3 numbered suggestions, no fake popularity claim, empty cart",
  cart.length===0&&r.items.length===3&&/1\\./.test(r.text)&&/3\\./.test(r.text)&&
  /Meri suggestion/.test(r.text)&&!/popular|best seller|sab se zyada/i.test(r.text), r.text);
t("...teenon chip offered", r.chips.some(c=>/Teenon add karo/.test(c)), r.chips);
r=cafeAnswer("teenon add karo");
t("teenon = exactly those 3, 2160", ids()===REC3&&cartTotal()===2160, ids());
t("...names + total reported, no free-delivery promise",
  /Iced Spanish Latte/.test(r.text)&&/Lotus Donut/.test(r.text)&&/2,160/.test(r.text)&&!/free/i.test(r.text), r.text);
for(const phrase of ["yeh 3 items add kar do","sab add karo","recommended wale add karo",
  "yeh wale add karo","3 items add karo","teen items add karo","in mein se 3 add karo",
  "pehle 3 add karo","upar wale add karo"]){
  reset(); cafeAnswer("3 items recommend karo"); cafeAnswer(phrase);
  t(JSON.stringify(phrase)+" = the 3 shown", ids()===REC3, ids())}
reset(); cafeAnswer("3 items recommend karo"); cafeAnswer("pehle 2 add karo");
t("pehle 2 = first two only", ids()==="cafe-lotus-donut|0x1,cafe-spanish-latte-iced|0x1"&&cartTotal()===1120, ids());
reset(); cafeAnswer("3 items recommend karo"); cafeAnswer("2 wala add karo");
t("2 wala = second ONLY (not first two)", ids()==="cafe-lotus-donut|0x1", ids());
reset(); cafeAnswer("3 items recommend karo"); cafeAnswer("in mein se 2 add karo");
t("in mein se 2 = first two", cart.length===2&&cartTotal()===1120, ids());
reset(); cafeAnswer("3 items recommend karo"); cafeAnswer("in mein se dusra add karo");
t("in mein se dusra = second only", ids()==="cafe-lotus-donut|0x1", ids());
reset(); cafeAnswer("3 items recommend karo"); cafeAnswer("aakhri wala add karo");
t("aakhri = last shown", ids()==="cafe-matcha-frappe|0x1", ids());
reset(); cafeAnswer("3 items recommend karo"); cafeAnswer("yeh 2 items add karo");
t("yeh 2 of 3 = first two", cart.length===2&&cartTotal()===1120, ids());
reset(); cafeAnswer("4 items recommend karo"); cafeAnswer("chaaron add karo");
t("chaaron = 4", cart.length===4&&cartTotal()===2650, ids());
reset(); cafeAnswer("paanch items recommend karo"); cafeAnswer("paanchon add karo");
t("paanchon = 5", cart.length===5, ids());
reset(); cafeAnswer("2 items recommend karo"); cafeAnswer("dono add karo");
t("dono = 2", cart.length===2&&cartTotal()===1120, ids());
reset(); cafeAnswer("recommend karo"); cafeAnswer("haan add kar do");
t("haan add kar do after recommendation = all suggested", ids()===REC3, ids());
reset(); r=cafeAnswer("3 items recommend karo aur add kar do");
t("one message recommend+add = 3, 2160", ids()===REC3&&cartTotal()===2160, ids());
reset(); cafeAnswer("teen items suggest karo aur cart mein daal do");
t("Roman Urdu recommend+add", ids()===REC3, ids());
reset(); cafeAnswer("3 shakes recommend karo aur add kar do");
t("category recommend+add: 3 shakes only", cart.length===3&&cart.every(c=>byId(c.id).catId==="shakes"), ids());
reset(); r=cafeAnswer("600 ke andar 3 items recommend karo");
t("budget recommendation all <=600", r.items.length===3&&r.items.every(i=>i.variants[0][1]<=600), cards(r));
reset(); r=cafeAnswer("12 items recommend karo aur add kar do");
t("too many to recommend: adds NOTHING, says how many", cart.length===0&&/8 tak/.test(r.text), r.text.slice(0,90));

console.log("\\n== N > shown, no list yet, lists/budget/generics remember order ==");
reset(); cafeAnswer("3 items recommend karo"); r=cafeAnswer("5 items add karo");
t("5 of 3 shown: nothing added, says 3 dikhaye thay", cart.length===0&&/3 items dikhaye thay/.test(r.text), r.text.slice(0,90));
cafeAnswer("teenon add karo"); t("...list still usable after that", ids()===REC3, ids());
reset(); cafeAnswer("3 items recommend karo"); cafeAnswer("9 wala add karo");
t("9 wala of 3: nothing", cart.length===0, ids());
reset(); cafeAnswer("2 items recommend karo"); cafeAnswer("teenon add karo");
t("teenon of 2: nothing", cart.length===0, ids());
for(const phrase of ["sab add karo","teenon add karo","2 wala add karo","recommended wale add karo","number 2 add karo"]){
  reset(); r=cafeAnswer(phrase);
  t("no list yet, "+JSON.stringify(phrase)+" = friendly offer, empty",
    cart.length===0&&/Pehle main kuch dikha dun/.test(r.text), r.text.slice(0,70))}
reset(); cafeAnswer("shakes dikhao"); cafeAnswer("2 wala add karo");
t("shakes list 2 wala = Lotus Biscoff", ids()==="cafe-lotus-biscoff-shake|0x1", ids());
reset(); cafeAnswer("shakes dikhao"); cafeAnswer("number 2 add karo");
t("number 2 is an item, not the phone number", ids()==="cafe-lotus-biscoff-shake|0x1", ids());
reset(); cafeAnswer("shakes dikhao"); cafeAnswer("2nd wala add karo");
t("2nd wala", ids()==="cafe-lotus-biscoff-shake|0x1", ids());
reset(); cafeAnswer("shakes dikhao"); cafeAnswer("pehle do add karo");
t("pehle do = first two shakes", cart.length===2&&cartTotal()===1440, ids());
reset(); r=cafeAnswer("shakes dikhao"); r=cafeAnswer("add karo");
t("bare add karo on a list asks, adds nothing", cart.length===0&&/konsa/.test(r.text), r.text.slice(0,70));
reset(); cafeAnswer("600 ke andar kya hai?"); cafeAnswer("pehle 2 add karo");
t("budget list pehle 2", cart.length===2&&cartTotal()===1150, ids());
reset(); cafeAnswer("600 ke andar kya hai?"); cafeAnswer("sab add karo");
t("budget sab = the 6 shown, no extras", cart.length===6, ids());
reset(); cafeAnswer("desserts dikhao"); cafeAnswer("teesra add karo");
t("desserts teesra = fudge brownie", ids()==="cafe-fudge-brownie|0x1", ids());
reset(); cafeAnswer("donut add karo"); cafeAnswer("dono add karo");
t("generic donut then dono", cart.length===2&&cartTotal()===530, ids());
reset(); cafeAnswer("shake add karo"); cafeAnswer("sab add karo");
t("generic shake then sab = 5 shakes", cart.length===5&&cartTotal()===3480, ids());
reset(); cafeAnswer("coffee add karo"); cafeAnswer("3 wala");
t("generic coffee 3 wala = cappacino", ids()==="cafe-cappacino|0x1", ids());
reset(); cafeAnswer("iced lattes?"); t("iced lattes still the full iced list", CAFE_CTX.cafeShown.length===7, CAFE_CTX.cafeShown.length);
cafeAnswer("pehla wala add karo"); t("...and its pehla adds", ids()==="cafe-iced-americano|0x1", ids());

console.log("\\n== safety precedence ==");
reset(); cafeAnswer("espresso add karo"); cafeAnswer("cappu add karo");
cafeAnswer("cart clear karo"); cafeAnswer("haan");
t("pendingClear beats suggestion: haan clears, cappu NOT added", cart.length===0, ids());
reset(); cafeAnswer("espresso add karo"); CAFE_CTX.pendingClear=true; cafeAnswer("look");
t("look still does not clear", cart.length===1, ids());
reset(); cafeAnswer("sprinkle donut aur lotus donut add karo");
r=cafeAnswer("donut hata do"); t("two donuts: removal asks, removes nothing", cart.length===2, ids());
cafeAnswer("2 wala hata do"); t("2 wala hata do removes that one only", ids()==="cafe-sprinkle-donut|0x1", ids());
reset(); cafeAnswer("espresso add karo"); cafeAnswer("cappu hata do");
t("typo removal never adds the suggestion", ids()==="cafe-espresso|0x1", ids());
reset(); r=cafeAnswer("pickup hai?");
t("cafe still never promises free delivery", !/free/i.test(r.text)&&/confirm/.test(r.text), r.text.slice(0,90));
reset(); cafeAnswer("3 items recommend karo"); cafeAnswer("teenon nahi chahiye");
t("teenon nahi chahiye adds nothing", cart.length===0, ids());

console.log("\\n"+pass+" passed, "+fail+" failed");
if(fail)process.exitCode=1;
`);
