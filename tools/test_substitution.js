/* Substitution tests (Adil screenshot, 2026-12-20):
   "oky yeh teeno add kar do bas zinger ki jagah patty add krna"
   used to add 2x Zinger, call 'oky'/'jagah' unknown and fuzzy 'krna'
   into Korean Wings.  Run: node tools/test_substitution.js */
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
const LIST3=()=>{CTX.fdShown=[{id:"zinger-burger",qty:1,local:""},
  {id:"crown-crust",qty:1,local:""},{id:"bihari-kabab-pratha",qty:1,local:""}]};

console.log("\\n== Adil exact screenshot ==");
reset(); LIST3();
r=answerRich("oky yeh teeno add kar do bas zinger ki jagah patty add krna");
t("teeno, Zinger out, Patty in, nothing else",
  ids()==="bihari-kabab-pratha|0x1,crown-crust|0x1,patty-burger|0x1", ids()+" || "+r.text);
t("no unknown oky/jagah, no Korean Wings fuzzy",
  !/oky|menu mein nahi mila|Korean/.test(r.text), r.text);
t("reply says the substitution plainly", /Zinger Burger ki jagah Patty Burger/.test(r.text), r.text);
reset(); answerRich("3 items recommend karo");
r=answerRich("oky yeh teeno add kar do bas zinger ki jagah patty add krna");
t("same after a real recommendation",
  ids()==="bihari-kabab-pratha|0x1,crown-crust|0x1,patty-burger|0x1", ids()+" || "+r.text);

console.log("\\n== list substitutions, all phrasings ==");
for(const m of ["teenon add karo bas zinger hata kar patty",
  "sab add kar do, zinger nahi patty",
  "teeno add karo zinger ke badle patty burger",
  "zinger ki jagah patty, teeno add karo",
  "oky sab add krna bas zinger ki jagah patty"]){
  reset(); LIST3(); r=answerRich(m);
  t(m, ids()==="bihari-kabab-pratha|0x1,crown-crust|0x1,patty-burger|0x1", ids()+" || "+r.text)}
reset(); LIST3(); cart=[{id:"zinger-burger",v:0,qty:1}];
answerRich("teeno add kar do bas zinger ki jagah patty");
t("existing cart Zinger untouched (list only)",
  ids()==="bihari-kabab-pratha|0x1,crown-crust|0x1,patty-burger|0x1,zinger-burger|0x1", ids());
reset(); LIST3(); answerRich("pehle 2 add karo bas zinger ki jagah patty");
t("pehle 2 with substitution", ids()==="crown-crust|0x1,patty-burger|0x1", ids());
reset(); LIST3(); answerRich("teeno add karo bas crown crust ki jagah large tower");
t("named Y once only", ids()==="bihari-kabab-pratha|0x1,tower-burger|0x1,zinger-burger|0x1", ids());
reset(); LIST3(); r=answerRich("teeno add karo bas zinger ki jagah crown crust");
t("Y already in list is NOT doubled", ids()==="bihari-kabab-pratha|0x1,crown-crust|0x1", ids()+" || "+r.text);
reset(); LIST3(); answerRich("teeno add karo bas zinger ki jagah 2 patty");
t("stated Y quantity kept", ids()==="bihari-kabab-pratha|0x1,crown-crust|0x1,patty-burger|0x2", ids());

console.log("\\n== unclear = add NOTHING and ask ==");
reset(); LIST3(); r=answerRich("teeno add karo bas zinger ki jagah pizza");
t("generic pizza asks, adds nothing", cart.length===0&&/kuch add nahi/.test(r.text), ids()+" || "+r.text);
t("...shown list survives the question", CTX.fdShown.length===3, CTX.fdShown);
reset(); LIST3(); r=answerRich("teeno add karo bas tower ki jagah patty");
t("X not in shown list: nothing added", cart.length===0&&/kuch add nahi/.test(r.text), r.text);
reset(); LIST3(); r=answerRich("teeno add karo bas zinger ki jagah biryani");
t("unknown Y: nothing added", cart.length===0, ids()+" || "+r.text);
reset(); LIST3(); r=answerRich("teeno add karo bas zinger ki jagah stuff chicken");
t("Coming Soon Y: nothing added", cart.length===0&&/Coming Soon/.test(r.text), r.text);
reset(); r=answerRich("teeno add karo bas zinger ki jagah patty");
t("no shown list: nothing invented", cart.length===0, ids()+" || "+r.text);

console.log("\\n== bare substitution ==");
reset(); answerRich("zinger nahi patty add karo");
t("'zinger nahi patty add karo' = Patty only", ids()==="patty-burger|0x1", ids());
reset(); answerRich("zinger ki jagah patty add krna");
t("'zinger ki jagah patty add krna' = Patty only", ids()==="patty-burger|0x1", ids());
reset(); cart=[{id:"zinger-burger",v:0,qty:2}]; answerRich("zinger ki jagah patty kar do");
t("cart swap keeps quantity", ids()==="patty-burger|0x2", ids());
reset(); cart=[{id:"zinger-burger",v:0,qty:1}]; answerRich("zinger hata kar patty add karo");
t("hata kar swaps the cart line", ids()==="patty-burger|0x1", ids());

console.log("\\n== stopwords / verb 'do' / old behaviour intact ==");
reset(); r=answerRich("oky zinger add krna");
t("oky/krna are not items", ids()==="zinger-burger|0x1"&&!/nahi mila|Korean/.test(r.text), ids()+" || "+r.text);
reset(); answerRich("add kar do zinger");
t("'kar do' ka do quantity 2 nahi", ids()==="zinger-burger|0x1", ids());
reset(); answerRich("do zinger add karo");
t("'do zinger' still 2", ids()==="zinger-burger|0x2", ids());
reset(); cart=[{id:"regular-fries",v:0,qty:1}]; answerRich("regular ki jagah large kar do");
t("size swap still the change handler", ids()==="regular-fries|1x1", ids());
reset(); cart=[{id:"regular-fries",v:0,qty:1}]; answerRich("fries regular nahi large kar do");
t("'regular nahi large' still size change", ids()==="regular-fries|1x1", ids());
reset(); cart=[{id:"double-trouble-beef",v:0,qty:1}]; answerRich("double trouble double patty kar do");
t("double patty variant untouched", ids()==="double-trouble-beef|1x1", ids());
reset(); answerRich("zinger nahi chahiye");
t("plain negation still adds nothing", cart.length===0, ids());
reset(); LIST3(); answerRich("teenon add karo");
t("plain teenon untouched", ids()==="bihari-kabab-pratha|0x1,crown-crust|0x1,zinger-burger|0x1", ids());

console.log("\\n== cafe: same rule ==");
const CLIST=()=>{CAFE_CTX.cafeShown=[{id:"cafe-espresso",v:0,qty:1},
  {id:"cafe-lotus-donut",v:0,qty:1},{id:"cafe-matcha-frappe",v:0,qty:1}];
  CAFE_CTX.cafeShownKind="recommend"};
reset(); CLIST();
r=cafeAnswer("oky yeh teeno add kar do bas espresso ki jagah cappacino add krna");
t("cafe teeno, Espresso out, Cappacino in",
  ids()==="cafe-cappacino|0x1,cafe-lotus-donut|0x1,cafe-matcha-frappe|0x1", ids()+" || "+r.text);
t("cafe: no oky/jagah/krna nonsense", !/oky|nahi mila/.test(r.text), r.text);
reset(); CLIST(); cafeAnswer("sab add karo bas espresso hata kar cappacino");
t("cafe hata kar", ids()==="cafe-cappacino|0x1,cafe-lotus-donut|0x1,cafe-matcha-frappe|0x1", ids());
reset(); CLIST(); r=cafeAnswer("teeno add karo bas espresso ki jagah spanish latte");
t("cafe ambiguous hot/iced: nothing added", cart.length===0&&/kuch add nahi/.test(r.text), ids()+" || "+r.text);
reset(); cafeAnswer("espresso nahi cappacino add karo");
t("cafe bare nahi", ids()==="cafe-cappacino|0x1", ids());
reset(); cart=[{id:"cafe-espresso",v:0,qty:2}]; cafeAnswer("espresso ki jagah cappacino kar do");
t("cafe cart swap keeps qty", ids()==="cafe-cappacino|0x2", ids());
reset(); CLIST(); cafeAnswer("teenon add karo");
t("cafe plain teenon untouched", ids()==="cafe-espresso|0x1,cafe-lotus-donut|0x1,cafe-matcha-frappe|0x1", ids());

console.log("\\n"+pass+" passed, "+fail+" failed");
if(fail)process.exitCode=1;
`);
