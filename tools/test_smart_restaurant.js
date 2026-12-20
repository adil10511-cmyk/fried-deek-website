/* Deeky smart upgrade tests (2026-12-18): partial names, typing mistakes,
   photo-card confirmation, and adding the items already shown
   ("teenon / sab / pehle 2 / 2 wala").  Run: node tools/test_smart_restaurant.js
   Same one-scope harness as tools/test_cafe.js (menu-data + app + cafe). */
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
const reset=()=>{cart=[];CAFE_CTX.pendingClear=false;CTX.pendingClear=false;
  CTX.fdShown=[];CTX.fdPending=null;CTX.lastItem=null;CTX.lastCat=null;CTX.shown=0};
let r;

console.log("\\n== exact names still add directly (no new questions) ==");
for(const [m,want] of [["zinger add karo","zinger-burger|0x1"],
  ["crown large add karo","crown-crust|1x1"],
  ["pizza add karo","chicken-tikka|0x1"],              /* exact generic default kept */
  ["fries add karo","regular-fries|0x1"],
  ["chapli add karo","chapli-extreme|0x1"],
  ["3 zinger add karo","zinger-burger|0x3"],            /* quantity, not shown-items */
  ["combo 1 add karo","combo-1|0x1"],
  ["half litre bottle add karo","bottle-500ml|0x1"],
  ["crispy zinger add karo","zinger-burger|0x1"],       /* adjective is not a 2nd item */
  ["crown crust piza add karo","crown-crust|0x1"],      /* named exact, typo category ignored */
  ["Crown Crust pizza, fries aur cold drink bottle cart karo",
   "bottle-300ml|0x1,crown-crust|0x1,regular-fries|0x1"]]){
  reset(); answerRich(m); t(m+" = "+want, ids()===want, ids())}

console.log("\\n== partial names: photo card first, never silent ==");
reset(); r=answerRich("zing");
t("bare 'zing' shows Zinger card, cart empty", cards(r)==="zinger-burger"&&cart.length===0&&/photo/.test(r.text), r.text);
r=answerRich("haan");
t("...'haan' adds it", ids()==="zinger-burger|0x1", ids());
reset(); r=answerRich("zing add karo");
t("'zing add karo' asks, adds nothing yet", cart.length===0&&/Yeh wala/.test(r.text), r.text);
answerRich("yeh wala"); t("...'yeh wala' confirms", ids()==="zinger-burger|0x1", ids());
reset(); answerRich("chap add karo"); r=answerRich("add karo");
t("'chap' then bare 'add karo'", ids()==="chapli-extreme|0x1", ids());
reset(); r=answerRich("alfre add karo");
t("'alfre' = Alfredo card", cards(r)==="alfredo-pasta"&&cart.length===0, cards(r));
answerRich("ji haan"); t("...'ji haan' adds", ids()==="alfredo-pasta|0x1", ids());
reset(); r=answerRich("crow large add karo");
t("'crow large' remembers Large on the card", /Large/.test(r.text)&&/2,150/.test(r.text), r.text);
answerRich("pehla wala"); t("...'pehla wala' adds Large Crown", ids()==="crown-crust|1x1"&&cartTotal()===2150, ids());
reset(); r=answerRich("mujhe zing chahiye");
t("'zing chahiye' asks with card", cart.length===0&&cards(r)==="zinger-burger", r.text);
reset(); r=answerRich("zing ki price?");
t("partial price question shows card + price, no add", cart.length===0&&/390/.test(r.text), r.text);
reset(); r=answerRich("inger add karo");
t("substring 'inger' finds Zinger", cards(r)==="zinger-burger"&&cart.length===0, cards(r));
reset(); r=answerRich("grilled add karo");
t("'grilled' alone asks (was a silent guess)", cards(r)==="grilled-wings"&&cart.length===0, cards(r));

console.log("\\n== quantity survives confirmation ==");
reset(); r=answerRich("2 zing add karo");
t("'2 zing' card says 2 adad, cart empty", cart.length===0&&/2 adad/.test(r.text), r.text);
answerRich("haan"); t("...'haan' adds exactly 2", ids()==="zinger-burger|0x2"&&cartTotal()===780, ids());
reset(); answerRich("do zing add karo"); answerRich("haan");
t("Roman Urdu 'do zing' = 2", ids()==="zinger-burger|0x2", ids());
reset(); answerRich("zing x2 add karo"); answerRich("haan");
t("'zing x2' = 2", ids()==="zinger-burger|0x2", ids());
reset(); answerRich("teen towr add karo"); answerRich("haan");
t("'teen towr' = 3 Tower", ids()==="tower-burger|0x3", ids());

console.log("\\n== typing mistakes ==");
for(const [m,card] of [["zngr add karo","zinger-burger"],["zingar add karo","zinger-burger"],
  ["towr add karo","tower-burger"],["cown crust add karo","crown-crust"],
  ["chiken tikka add karo","chicken-tikka"],["malie extreme add karo","malai-extreme"],
  ["alfrado add karo","alfredo-pasta"]]){
  reset(); r=answerRich(m);
  t(m+" -> card, no silent add", cards(r)===card&&cart.length===0&&/Shayad/.test(r.text), cards(r)+" || "+r.text.slice(0,70))}
reset(); r=answerRich("cown crust large add karo"); answerRich("haan");
t("typo + size: Large Crown Rs.2,150", ids()==="crown-crust|1x1"&&cartTotal()===2150, ids());
reset(); r=answerRich("piza add karo");
t("'piza' asks which pizza, does NOT default to Chicken Tikka",
  cart.length===0&&r.items.length===4&&/konsa/.test(r.text)&&/1\\. Crown Crust/.test(r.text)&&/2\\. Chicken Tikka/.test(r.text), r.text);
answerRich("2 wala"); t("...'2 wala' adds only Chicken Tikka", ids()==="chicken-tikka|0x1", ids());
reset(); r=answerRich("pijja add karo");
t("Roman Urdu 'pijja' = pizza options", cart.length===0&&r.items.every(i=>i.catId==="pizza"), cards(r));
reset(); r=answerRich("barger add karo");
t("'barger' = burger options", cart.length===0&&r.items.every(i=>i.catId==="burgers"), cards(r));
reset(); r=answerRich("fris add karo");
t("'fris' = fries, never fish", cards(r)==="regular-fries,loaded-fries,mayo-fries"&&cart.length===0, cards(r));
r=answerRich("haan");
t("ambiguous + 'haan' still asks konsa, adds nothing", cart.length===0&&/Konsa/.test(r.text), r.text);
answerRich("1 wala"); t("...then '1 wala' works", ids()==="regular-fries|0x1", ids());
reset(); r=answerRich("sandwitch add karo"); answerRich("dusra");
t("'sandwitch' then 'dusra' = Cocktail", ids()==="cocktail-sandwich|0x1", ids());
reset(); r=answerRich("wngs add karo");
t("'wngs' = 3 wings cards", r.items.length===3&&cart.length===0, cards(r));
reset(); r=answerRich("piza large add karo"); answerRich("1 wala");
t("'piza large' + 1 wala = Large Crown (size remembered)", ids()==="crown-crust|1x1", ids());

console.log("\\n== several matches: numbered cards ==");
reset(); r=answerRich("malai add karo");
t("'malai' = 2 numbered cards", cards(r)==="afghani-malai-tikka,malai-extreme"&&cart.length===0&&/1\\./.test(r.text)&&/2\\./.test(r.text), r.text);
answerRich("dusra"); t("...'dusra' = Malai Extreme only", ids()==="malai-extreme|0x1", ids());
reset(); r=answerRich("tikka add karo");
t("'tikka' asks among tikka items", cart.length===0&&r.items.length>=3, cards(r));
reset(); r=answerRich("kabab add karo");
t("'kabab' = 3 cards", r.items.length===3&&cart.length===0, cards(r));
reset(); r=answerRich("cru");
t("'cru' = crust + crunchy cards", cards(r)==="crown-crust,kabab-crust,crunchy-mac", cards(r));
reset(); r=answerRich("combo add karo");
t("'combo' asks, never guesses", cart.length===0&&r.items.length===4, cards(r));
reset(); r=answerRich("double add karo");
t("'double' = 4 cards", r.items.length===4&&cart.length===0, cards(r));
reset(); r=answerRich("paratha add karo");
t("'paratha' = pratha options", cart.length===0&&r.items.length===4, cards(r));
reset(); r=answerRich("shawarma add karo");
t("'shawarma' guided to wraps, no silent add", cart.length===0&&r.items.length===4, cards(r));
reset(); r=answerRich("chicken add karo");
t("'chicken' asks which chicken", cart.length===0&&r.items.length===4, cards(r));
reset(); r=answerRich("rice add karo");
t("Coming Soon partial: nothing addable", cart.length===0&&/Coming Soon/.test(r.text), r.text);

console.log("\\n== mixed messages keep both halves ==");
reset(); r=answerRich("fries aur zing add karo");
t("exact fries added, 'zing' asked", ids()==="regular-fries|0x1"&&cards(r)==="zinger-burger", ids()+" || "+r.text.slice(0,90));
answerRich("haan"); t("...confirm adds Zinger too, nothing else",
  ids()==="regular-fries|0x1,zinger-burger|0x1"&&cartTotal()===550, ids());
reset(); r=answerRich("zing aur towr add karo");
t("two mistyped singles shown together", cart.length===0&&cards(r)==="zinger-burger,tower-burger", cards(r));
answerRich("haan"); t("...'haan' adds both exactly", ids()==="tower-burger|0x1,zinger-burger|0x1", ids());
reset(); answerRich("zing aur towr add karo"); answerRich("2 wala");
t("...or '2 wala' adds only Tower", ids()==="tower-burger|0x1", ids());
reset(); answerRich("malai aur towr add karo"); r=answerRich("2 wala");
t("ambiguous first, then queued typo is asked", ids()==="malai-extreme|0x1"&&cards(r)==="tower-burger", ids()+" || "+cards(r));
answerRich("haan"); t("...queue completes", ids()==="malai-extreme|0x1,tower-burger|0x1", ids());
reset(); answerRich("malai aur towr add karo"); answerRich("nahi"); answerRich("haan");
t("declining one still offers the next", ids()==="tower-burger|0x1", ids());
reset(); r=answerRich("zinger aur biryani add karo");
t("exact added, unknown named honestly", ids()==="zinger-burger|0x1"&&/biryani/.test(r.text), r.text);

console.log("\\n== unknown words: guide, no dead end, no add ==");
reset(); r=answerRich("biryani add karo");
t("'biryani': nothing added, examples + cards + chips",
  cart.length===0&&/aadha naam/.test(r.text)&&r.items.length>0&&r.chips.length>0, r.text);
reset(); r=answerRich("xyzq add karo");
t("gibberish: nothing added", cart.length===0&&/nahi mila/.test(r.text), r.text);
reset(); r=answerRich("hello");
t("greeting hints partial names work", /Aadha naam/.test(r.text), r.text);
reset(); r=answerRich("wifi hai?");
t("fallback guides with examples", /teenon add karo/.test(r.text)&&cart.length===0, r.text);

console.log("\\n== recommendations, then add what was shown ==");
reset(); r=answerRich("3 items recommend karo");
t("exactly 3 recommendations, numbered",
  cards(r)==="zinger-burger,crown-crust,bihari-kabab-pratha"&&cart.length===0&&/3\\./.test(r.text), r.text);
r=answerRich("teenon add karo");
t("'teenon add karo' adds exactly those 3",
  ids()==="bihari-kabab-pratha|0x1,crown-crust|0x1,zinger-burger|0x1"&&cartTotal()===2530, ids());
t("...reply names items and total", /Zinger Burger/.test(r.text)&&/2,530/.test(r.text), r.text);
reset(); answerRich("teen items recommend karo"); answerRich("yeh 3 items add kar do");
t("Roman Urdu count + 'yeh 3 items'", cart.length===3&&cartTotal()===2530, ids());
reset(); answerRich("recommend karo"); answerRich("sab add karo");
t("default 4 recommendations, 'sab' adds 4", cart.length===4&&cartTotal()===5430, ids());
reset(); answerRich("recommend karo"); answerRich("recommended wale add karo");
t("'recommended wale' = the cards on screen, all 4", cart.length===4, ids());
reset(); answerRich("recommend karo"); answerRich("pehle 2 add karo");
t("'pehle 2' = first two only", ids()==="crown-crust|0x1,zinger-burger|0x1", ids());
reset(); answerRich("recommend karo"); answerRich("in mein se 2 add karo");
t("'in mein se 2' = first two", ids()==="crown-crust|0x1,zinger-burger|0x1", ids());
reset(); answerRich("recommend karo"); answerRich("dono add karo");
t("'dono' = 2", cart.length===2, ids());
reset(); answerRich("4 items recommend karo"); answerRich("chaaron add karo");
t("'chaaron' = 4", cart.length===4, ids());
reset(); answerRich("recommend karo"); answerRich("2 wala add karo");
t("'2 wala' = second only (Crown)", ids()==="crown-crust|0x1", ids());
reset(); answerRich("recommend karo"); answerRich("dusra add karo");
t("'dusra add karo' = second only", ids()==="crown-crust|0x1", ids());
reset(); answerRich("recommend karo"); answerRich("pehla wala");
t("bare 'pehla wala' adds first", ids()==="zinger-burger|0x1", ids());
reset(); answerRich("recommend karo"); answerRich("akhri wala add karo");
t("'akhri wala' = last shown", ids()==="family-meal|0x1", ids());
reset(); answerRich("recommend karo"); answerRich("pehla aur teesra add karo");
t("two ordinals in one message", ids()==="bihari-kabab-pratha|0x1,zinger-burger|0x1", ids());
reset(); answerRich("recommend karo"); answerRich("1 aur 3 wala add karo");
t("'1 aur 3 wala'", ids()==="bihari-kabab-pratha|0x1,zinger-burger|0x1", ids());
reset(); answerRich("recommend karo"); answerRich("2 wala large add karo");
t("size stated with ordinal", ids()==="crown-crust|1x1"&&cartTotal()===2150, ids());
reset(); answerRich("recommend karo"); r=answerRich("dusre ki price?");
t("ordinal price question does not add", cart.length===0&&/Crown Crust/.test(r.text), r.text);
answerRich("haan"); t("...then 'haan' adds that one", ids()==="crown-crust|0x1", ids());
reset(); answerRich("recommend karo"); r=answerRich("haan");
t("bare 'haan' after a list asks konsa", cart.length===0&&/konsa/.test(r.text), r.text);

console.log("\\n== shown list comes from every kind of reply ==");
reset(); answerRich("500 ke andar kya hai?"); answerRich("2 wala add karo");
t("budget cards: 2 wala", ids()==="feast-fillet|0x1", ids());
reset(); answerRich("burger menu dikhao"); answerRich("dusra add karo");
t("category cards: dusra", ids()==="chapli-extreme|0x1", ids());
reset(); answerRich("burger menu dikhao"); answerRich("aur dikhao"); answerRich("1 wala add karo");
t("'aur dikhao' replaces the shown list", ids()==="the-fiery-double|0x1", ids());
reset(); answerRich("spicy kuch dikhao"); answerRich("dono add karo");
t("mood cards: dono", ids()==="hot-wings|0x1,the-fiery-double|0x1", ids());
reset(); answerRich("aaj ki offers?"); answerRich("sab add karo");
t("offer cards: sab", cart.length===3, ids());
reset(); answerRich("zinger vs tower"); answerRich("dono add karo");
t("compare cards: dono", ids()==="tower-burger|0x1,zinger-burger|0x1", ids());
reset(); answerRich("sab se sasta?"); answerRich("pehla wala add karo");
t("cheapest cards: pehla", cart.length===1&&cart[0].id==="regular-fries", ids());
reset(); answerRich("recommend karo"); answerRich("zinger add karo"); answerRich("2 wala add karo");
t("a cart reply does not overwrite the shown list",
  ids()==="crown-crust|0x1,zinger-burger|0x1", ids());

console.log("\\n== recommend and add in one message ==");
reset(); r=answerRich("3 items recommend karo aur add kar do");
t("recommend+add: exactly 3, cards + total",
  cart.length===3&&cartTotal()===2530&&r.items.length===3&&/2,530/.test(r.text), ids());
reset(); answerRich("do items recommend karke add kar do");
t("Roman Urdu 'do items ... add'", cart.length===2, ids());
reset(); answerRich("500 ke andar 2 items recommend karke add karo");
t("budget recommend+add stays in budget",
  cart.length===2&&cart.every(c=>byId(c.id).variants[0][1]<=500), ids());
reset(); r=answerRich("3 pizza recommend karo");
t("category recommendations", r.items.length===3&&r.items.every(i=>i.catId==="pizza")&&cart.length===0, cards(r));
answerRich("teenon add karo"); t("...then teenon", cart.length===3&&cart.every(c=>byId(c.id).catId==="pizza"), ids());
reset(); r=answerRich("spicy 2 items recommend karo aur add karo");
t("mood recommend+add", cart.length===2, ids());

console.log("\\n== safety: too many, nothing shown, negation, clear ==");
reset(); answerRich("3 items recommend karo"); r=answerRich("5 items add karo");
t("asked 5, shown 3: adds NOTHING, clarifies",
  cart.length===0&&/3 items dikhaye/.test(r.text)&&r.chips.includes("Sab add karo"), r.text);
answerRich("sab add karo"); t("...then 'sab' still works", cart.length===3, ids());
reset(); answerRich("recommend karo"); r=answerRich("9 wala add karo");
t("ordinal beyond the list: nothing added", cart.length===0&&/kuch add nahi/.test(r.text), r.text);
reset(); r=answerRich("sab add karo");
t("nothing shown yet: offers recommendations, adds nothing",
  cart.length===0&&r.items.length===3, r.text);
answerRich("teenon add karo"); t("...and then teenon works", cart.length===3, ids());
reset(); r=answerRich("teenon add karo");
t("'teenon' cold: no guessing", cart.length===0, ids());
reset(); answerRich("zing add karo"); r=answerRich("nahi");
t("'nahi' after a card adds nothing", cart.length===0&&/kuch add nahi/.test(r.text), r.text);
answerRich("haan"); t("...and a later 'haan' does not resurrect it", cart.length===0, ids());
reset(); answerRich("zing nahi chahiye");
t("negated partial never adds", cart.length===0, ids());
reset(); answerRich("recommend karo"); answerRich("sab nahi chahiye");
t("negated 'sab' never adds", cart.length===0, ids());
reset(); answerRich("zinger add karo"); answerRich("cart clear karo"); answerRich("haan");
t("pendingClear beats suggestion confirmation", cart.length===0, ids());
reset(); answerRich("zinger add karo"); answerRich("cart clear karo");
r=answerRich("fries add kar do");
t("explicit add is not a 'yes' to clear-cart", cart.length===2, ids());
reset(); answerRich("fries add karo"); answerRich("fries hata do");
t("removal still exact", cart.length===0, ids());
reset(); answerRich("recommend karo"); answerRich("2 wala hata do");
t("'2 wala hata do' never adds it", cart.length===0, ids());
reset(); CTX.fdShown=[{id:"zinger-burger",qty:1,local:""},{id:"stuff-chicken",qty:1,local:""}];
r=answerRich("dono add karo");
t("Coming Soon in shown list is skipped with a note",
  ids()==="zinger-burger|0x1"&&/Coming Soon/.test(r.text), ids()+" || "+r.text);
reset(); answerRich("zing add karo"); answerRich("menu dikhao"); r=answerRich("haan");
t("stale suggestion dropped after a new request", cart.length===0, ids());
reset(); r=answerRich("haan");
t("bare 'haan' with no context adds nothing", cart.length===0, ids());
reset(); answerRich("recommend karo"); answerRich("3 zinger add karo");
t("named quantity still beats shown-items", ids()==="zinger-burger|0x3", ids());
reset(); answerRich("recommend karo"); answerRich("sab fries add karo");
t("'sab fries' is about fries, not the whole list", ids()==="regular-fries|0x1", ids());
reset(); r=answerRich("cart mein kya hai?");
t("'cart mein kya hai?' is a question, not an add", cart.length===0&&/khaali/.test(r.text), r.text);
reset(); r=answerRich("order kaise karun?");
t("checkout question intact", /4 steps/.test(r.text), r.text);
reset(); r=answerRich("sab se sasta?");
t("'sab se sasta' is not 'sab add'", cart.length===0&&r.items.length>0, cards(r));

console.log("\\n"+pass+" passed, "+fail+" failed");
if(fail)process.exitCode=1;
`);
