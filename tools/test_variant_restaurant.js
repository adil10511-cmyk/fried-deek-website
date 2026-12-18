/* Deeky cart-badalna tests (2026-12-18): "agar mein usko kahon ke regular
   nahi large kar de toh woh cart mein jo regular hai usko large mein kar de,
   ya jaisa mein usko kahon waisa kar de" (Adil).
   Variants (pizza/fries/pasta/patty/pcs), bottles (separate item ids, so the
   line is swapped), quantities, ambiguity, typo confirmation, merging, and
   the strict rules: a change never adds by itself, "nahi chahiye" never
   adds, explicit adds / removals / prices / recommendations still work.
   Run: node tools/test_variant_restaurant.js
   Same one-scope harness as tools/test_smart_restaurant.js. */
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
  CTX.fdShown=[];CTX.fdPending=null;CTX.fdChangePending=null;
  CTX.lastItem=null;CTX.lastCat=null;CTX.shown=0};
const put=(id,v,qty)=>addToCartById(id,v||0,qty||1);
let r;

console.log("\\n== Adil ka asal scenario, start se end tak ==");
reset(); answerRich("Crown Crust pizza, fries aur cold drink bottle cart karo");
t("order: Crown Regular + fries Regular + 300ml", cartTotal()===1750+160+90, ids());
r=answerRich("fries regular nahi large kar de");
t("'regular nahi large kar de' = wahi fries Large, extra item NAHI",
  ids()==="bottle-300ml|0x1,crown-crust|0x1,regular-fries|1x1"&&cartTotal()===2090, ids());
t("...reply old -> new size, price aur total batata hai",
  /Regular Fries \\(Regular/.test(r.text)&&/Large/.test(r.text)&&/250/.test(r.text)&&/2,090/.test(r.text), r.text);
answerRich("bottle 1 litre kar do");
t("...phir 'bottle 1 litre kar do'", cartTotal()===2160&&/bottle-1-litre/.test(ids()), ids());
r=answerRich("pizza ko bhi large kar do");
t("...phir 'pizza ko bhi large' = Crown Large, total Rs.2,560",
  ids()==="bottle-1-litre|0x1,crown-crust|1x1,regular-fries|1x1"&&cartTotal()===2560, ids()+" || "+r.text);

console.log("\\n== variant / size badalna ==");
reset(); put("regular-fries",0,3); r=answerRich("fries regular nahi large kar do");
t("quantity wahi rehti hai (x3 Large = Rs.750)", ids()==="regular-fries|1x3"&&cartTotal()===750&&/Quantity wahi 3/.test(r.text), ids()+" || "+r.text);
reset(); put("crown-crust",1); answerRich("large nahi regular karo");
t("'large nahi regular karo' ulta bhi chalta hai", ids()==="crown-crust|0x1"&&cartTotal()===1750, ids());
reset(); put("crown-crust",0); answerRich("crown crust ko large kar do");
t("'crown crust ko large kar do' Rs.2,150", ids()==="crown-crust|1x1"&&cartTotal()===2150, ids());
reset(); put("regular-fries",0); answerRich("regular fries ko large kar do");
t("naam mein Regular ho to bhi target Large", ids()==="regular-fries|1x1", ids());
reset(); put("regular-fries",1); answerRich("large fries ko regular kar do");
t("'large fries ko regular'", ids()==="regular-fries|0x1"&&cartTotal()===160, ids());
reset(); put("regular-fries",0); answerRich("fries ko bara kar do");
t("Roman Urdu 'bara' = Large", ids()==="regular-fries|1x1", ids());
reset(); put("chicken-tikka",0); answerRich("chicken tikka small nahi large kar do");
t("Small -> Large pizza Rs.1,600", ids()==="chicken-tikka|2x1"&&cartTotal()===1600, ids());
reset(); put("chicken-tikka",0); answerRich("chicken tikka ko regular kar do");
t("Small -> Regular Rs.1,150", ids()==="chicken-tikka|1x1"&&cartTotal()===1150, ids());
reset(); put("chicken-tikka",2); answerRich("chicken tikka chhota kar do");
t("'chhota' = Small", ids()==="chicken-tikka|0x1"&&cartTotal()===650, ids());
reset(); put("alfredo-pasta",0); answerRich("alfredo large kar do");
t("pasta Large Rs.1,250", ids()==="alfredo-pasta|1x1"&&cartTotal()===1250, ids());
reset(); put("hot-wings",0); answerRich("hot wings 4 pcs kar do");
t("Hot Wings 2-Pcs. -> 4-Pcs. Rs.580 (quantity 4 NAHI)", ids()==="hot-wings|1x1"&&cartTotal()===580, ids());
reset(); put("nuggets",0); answerRich("nuggets 10 pcs kar do");
t("Nuggets 5 -> 10-Pcs. Rs.480", ids()==="nuggets|1x1"&&cartTotal()===480, ids());
reset(); put("grilled-wings",0); answerRich("grilled wings mayo kar do");
t("Grilled Wings with Mayo Rs.380", ids()==="grilled-wings|1x1"&&cartTotal()===380, ids());
reset(); put("double-trouble-beef",0); answerRich("double trouble double patty kar do");
t("Single -> Double Patty Rs.1,180", ids()==="double-trouble-beef|1x1"&&cartTotal()===1180, ids());
reset(); put("double-trouble-beef",1); answerRich("double trouble single kar do");
t("Double -> Single Patty", ids()==="double-trouble-beef|0x1", ids());
reset(); put("regular-fries",0); answerRich("make the fries large");
t("English: make the fries large", ids()==="regular-fries|1x1", ids());
reset(); put("regular-fries",0); answerRich("change fries to large");
t("English: change fries to large", ids()==="regular-fries|1x1", ids());
reset(); put("regular-fries",0); answerRich("fries upgrade kar do");
t("'upgrade' = agla size", ids()==="regular-fries|1x1", ids());
reset(); put("regular-fries",1); answerRich("fries downgrade kar do");
t("'downgrade' = pichla size", ids()==="regular-fries|0x1", ids());
reset(); put("regular-fries",0); put("zinger-burger",0);
answerRich("cart mein jo fries hai usko large kar do");
t("'cart mein jo fries hai usko large'", ids()==="regular-fries|1x1,zinger-burger|0x1", ids());
reset(); put("regular-fries",0); answerRich("regular nahi large");
t("bare 'regular nahi large' (koi verb nahi)", ids()==="regular-fries|1x1", ids());
reset(); put("regular-fries",0); answerRich("fries regular nahi chahiye, large kar do");
t("'regular nahi chahiye, large kar do' negation nahi, swap hai", ids()==="regular-fries|1x1", ids());
reset(); put("regular-fries",0); answerRich("regular hata kar large kar do");
t("'regular hata kar large' removal nahi hai", ids()==="regular-fries|1x1", ids());
reset(); put("regular-fries",0); answerRich("regular ki jagah large kar do");
t("'regular ki jagah large'", ids()==="regular-fries|1x1", ids());
reset(); put("regular-fries",0); answerRich("fries large 2 kar do");
t("size + quantity ek saath (Large x2 = Rs.500)", ids()==="regular-fries|1x2"&&cartTotal()===500, ids());
reset(); put("regular-fries",0); put("crown-crust",0);
answerRich("fries aur crown crust large kar do");
t("do items ek message mein, dono Large", ids()==="crown-crust|1x1,regular-fries|1x1"&&cartTotal()===2400, ids());
reset(); put("regular-fries",0); put("zinger-burger",0);
r=answerRich("fries aur zinger large kar do");
t("ek mumkin nahi to KUCH nahi badla (all or none)",
  ids()==="regular-fries|0x1,zinger-burger|0x1"&&/KUCH nahi badla/.test(r.text), ids()+" || "+r.text);
reset(); put("regular-fries",0); r=answerRich("fries ka size badal do");
t("size na bataya to sizes dikha kar poochta hai",
  ids()==="regular-fries|0x1"&&/Regular/.test(r.text)&&/Large/.test(r.text)&&r.chips.length>0, r.text);
answerRich("Regular Fries Large kar do");
t("...phir chip wali baat chalti hai", ids()==="regular-fries|1x1", ids());

console.log("\\n== bottles: alag item ids, line swap hoti hai ==");
reset(); put("bottle-300ml",0,2); r=answerRich("bottle 1 litre kar do");
t("300ml x2 -> 1 Litre x2 (Rs.320), quantity wahi",
  ids()==="bottle-1-litre|0x2"&&cartTotal()===320&&/Bottle 1 Litre/.test(r.text), ids()+" || "+r.text);
reset(); put("bottle-300ml",0); answerRich("bottle half litre kar do");
t("half litre = 500ml Rs.120", ids()==="bottle-500ml|0x1"&&cartTotal()===120, ids());
reset(); put("bottle-300ml",0); answerRich("cold drink derh litre kar do");
t("derh litre = 1.5 Litre Rs.220", ids()==="bottle-1-5-litre|0x1"&&cartTotal()===220, ids());
reset(); put("bottle-300ml",0); answerRich("bottle 1.5 litre kar do");
t("'1.5 litre' likha hua bhi", ids()==="bottle-1-5-litre|0x1", ids());
reset(); put("bottle-1-litre",0); answerRich("bottle 300ml kar do");
t("bari se chhoti bottle", ids()==="bottle-300ml|0x1"&&cartTotal()===90, ids());
reset(); put("bottle-300ml",0); answerRich("bottle 300ml nahi 1 litre kar do");
t("'300ml nahi 1 litre' ek hi line", ids()==="bottle-1-litre|0x1", ids());
reset(); put("bottle-300ml",0); answerRich("drink ko 500ml kar do");
t("'drink ko 500ml'", ids()==="bottle-500ml|0x1", ids());
reset(); put("bottle-300ml",0); answerRich("bottle upgrade kar do");
t("bottle upgrade = agli bottle", ids()==="bottle-500ml|0x1", ids());
reset(); put("bottle-300ml",0); r=answerRich("bottle large kar do");
t("'bottle large' par guess nahi: sizes bata kar poochta hai",
  ids()==="bottle-300ml|0x1"&&/500ml/.test(r.text)&&/1 Litre/.test(r.text), r.text);
answerRich("bottle 1 litre kar do");
t("...phir size batane par kar deta hai", ids()==="bottle-1-litre|0x1", ids());
reset(); put("bottle-300ml",0); put("bottle-500ml",0);
r=answerRich("bottle 1 litre kar do");
t("do bottles: numbered lines, kuch nahi badla",
  cart.length===2&&/1\\./.test(r.text)&&/2\\./.test(r.text), r.text);
answerRich("2 wala");
t("...'2 wala' sirf 500ml ko 1 Litre karta hai", ids()==="bottle-1-litre|0x1,bottle-300ml|0x1", ids());
reset(); put("bottle-300ml",0,2); put("bottle-1-litre",0,1);
r=answerRich("bottle 1 litre kar do");
t("1 Litre pehle se hai to MERGE (x3, ek line)",
  ids()==="bottle-1-litre|0x3"&&cartTotal()===480&&/mila kar/.test(r.text), ids()+" || "+r.text);

console.log("\\n== context: isko / bare / dikhaya hua card ==");
reset(); put("crown-crust",0); put("regular-fries",0); CTX.lastItem=byId("regular-fries");
answerRich("is ko large kar do");
t("'is ko large' = aakhri item (fries), Crown waisa hi",
  ids()==="crown-crust|0x1,regular-fries|1x1", ids());
reset(); put("crown-crust",0); answerRich("isko large karo");
t("'isko large karo' ek hi item", ids()==="crown-crust|1x1", ids());
reset(); put("zinger-burger",0); put("regular-fries",0);
answerRich("large kar do");
t("bare 'large kar do': sirf fries Large ho sakta hai, wahi hua",
  ids()==="regular-fries|1x1,zinger-burger|0x1", ids());
reset(); put("crown-crust",0); put("regular-fries",0);
r=answerRich("large kar do");
t("bare 'large kar do', do mumkin: poochta hai, kuch nahi badla",
  ids()==="crown-crust|0x1,regular-fries|0x1"&&/Kis ko/.test(r.text), r.text);
answerRich("2 wala");
t("...'2 wala' = fries Large", ids()==="crown-crust|0x1,regular-fries|1x1", ids());
reset(); put("crown-crust",0); put("regular-fries",0);
answerRich("large kar do"); answerRich("pehla");
t("...'pehla' = Crown Large", ids()==="crown-crust|1x1,regular-fries|0x1", ids());
reset(); put("crown-crust",0); put("regular-fries",0);
answerRich("large kar do"); r=answerRich("haan");
t("ambiguous + 'haan' phir bhi konsi poochta hai",
  ids()==="crown-crust|0x1,regular-fries|0x1"&&/Konsi/.test(r.text), r.text);
reset(); put("crown-crust",0); put("regular-fries",0);
answerRich("large kar do"); r=answerRich("9 wala");
t("list se bahar number: kuch nahi badla", ids()==="crown-crust|0x1,regular-fries|0x1"&&/nahi badla/.test(r.text), r.text);
answerRich("1 wala");
t("...sawal abhi bhi zinda hai, '1 wala' chalta hai", ids()==="crown-crust|1x1,regular-fries|0x1", ids());
reset(); put("crown-crust",0); put("regular-fries",0);
answerRich("large kar do"); answerRich("nahi, rehne do"); answerRich("haan");
t("'nahi' ke baad purana sawal zinda nahi hota", ids()==="crown-crust|0x1,regular-fries|0x1", ids());
reset(); put("crown-crust",0); answerRich("recommend karo");
answerRich("2 wala large kar do");
t("dikhaya hua card: '2 wala large kar do' = cart wali Crown Large",
  ids()==="crown-crust|1x1", ids());
reset(); answerRich("recommend karo"); r=answerRich("2 wala large kar do");
t("card cart mein nahi: add ki offer, khud add NAHI",
  cart.length===0&&/Crown Crust/.test(r.text)&&/Large/.test(r.text), r.text);
answerRich("haan");
t("...'haan' par Large Crown add Rs.2,150", ids()==="crown-crust|1x1"&&cartTotal()===2150, ids());

console.log("\\n== ambiguous, merging, sizes jo hain hi nahi ==");
reset(); put("crown-crust",0); put("chicken-tikka",0);
r=answerRich("pizza ko large kar do");
t("do pizzas: numbered cart lines + cards, kuch nahi badla",
  ids()==="chicken-tikka|0x1,crown-crust|0x1"&&/1\\. 1 x Crown Crust/.test(r.text)&&r.items.length===2, r.text);
answerRich("dusra");
t("...'dusra' = Chicken Tikka Large sirf", ids()==="chicken-tikka|2x1,crown-crust|0x1", ids());
reset(); put("crown-crust",0); put("chicken-tikka",0);
answerRich("pizza ko large kar do"); answerRich("crown crust");
t("sawal ka jawab naam se bhi chalta hai", ids()==="chicken-tikka|0x1,crown-crust|1x1", ids());
reset(); put("regular-fries",0); put("loaded-fries",0);
r=answerRich("fries ko large kar do");
t("Regular + Loaded fries: poochta hai", cart.length===2&&/Loaded Fries/.test(r.text)&&/kuch nahi badla/.test(r.text), r.text);
answerRich("1 wala");
t("...'1 wala' = Regular Fries Large", ids()==="loaded-fries|0x1,regular-fries|1x1", ids());
reset(); put("chicken-tikka",0); put("chicken-tikka",1);
r=answerRich("chicken tikka ko large kar do");
t("ek item, do sizes: konsi wali?", cart.length===2&&/Small/.test(r.text)&&/Regular/.test(r.text), r.text);
reset(); put("chicken-tikka",0); put("chicken-tikka",1);
answerRich("chicken tikka regular nahi large kar do");
t("purana size bataya to wahi line badli, Small waisa hi",
  ids()==="chicken-tikka|0x1,chicken-tikka|2x1", ids());
reset(); put("crown-crust",0,2); put("crown-crust",1,1);
r=answerRich("crown crust ko large kar do");
t("MERGE: Regular x2 + Large x1 = Large x3 ek line (Rs.6,450)",
  ids()==="crown-crust|1x3"&&cartTotal()===6450&&/mila kar/.test(r.text), ids()+" || "+r.text);
reset(); put("zinger-burger",0); r=answerRich("zinger large kar do");
t("Large Zinger hai hi nahi: sach batata hai, kuch nahi badla",
  ids()==="zinger-burger|0x1"&&/nahi hota/.test(r.text)&&/390/.test(r.text)&&/Tower/.test(r.text), r.text);
reset(); put("crown-crust",0); r=answerRich("crown crust small kar do");
t("Crown ka Small nahi: asal sizes batata hai",
  ids()==="crown-crust|0x1"&&/Regular Rs\\. 1,750/.test(r.text)&&/Large Rs\\. 2,150/.test(r.text), r.text);
reset(); put("regular-fries",0); r=answerRich("fries medium kar do");
t("Medium is menu mein hai hi nahi", ids()==="regular-fries|0x1"&&/Medium hai hi nahi/.test(r.text), r.text);
reset(); put("loaded-fries",0); r=answerRich("loaded fries large kar do");
t("Loaded Fries sirf Regular", ids()==="loaded-fries|0x1"&&/nahi hota/.test(r.text), r.text);
reset(); put("pizza-paratha",0); answerRich("pizza paratha large kar do");
t("Pizza Paratha ka Large nahi banaya", ids()==="pizza-paratha|0x1", ids());
reset(); put("regular-fries",1,2); r=answerRich("fries large kar do");
t("pehle se Large: waisa hi, bata deta hai",
  ids()==="regular-fries|1x2"&&/pehle se Large/.test(r.text)&&/500/.test(r.text), r.text);
reset(); put("bottle-1-litre",0); r=answerRich("bottle 1 litre kar do");
t("pehle se 1 Litre", ids()==="bottle-1-litre|0x1"&&/pehle se/.test(r.text), r.text);
reset(); put("zinger-burger",0); r=answerRich("zinger ka size badal do");
t("ek size walay item ka size badalna", ids()==="zinger-burger|0x1"&&/ek hi size/.test(r.text), r.text);

console.log("\\n== cart mein nahi hai: offer, khud add kabhi nahi ==");
reset(); r=answerRich("crown crust ko large kar do");
t("khaali cart + change: photo card + sawal, add NAHI",
  cart.length===0&&cards(r)==="crown-crust"&&/cart mein nahi/.test(r.text), r.text);
answerRich("haan");
t("...'haan' par Large Crown Rs.2,150", ids()==="crown-crust|1x1"&&cartTotal()===2150, ids());
reset(); answerRich("crown crust ko large kar do"); answerRich("nahi");
t("...'nahi' par cart khaali hi", cart.length===0, ids());
reset(); put("zinger-burger",0); r=answerRich("pizza ko large kar do");
t("pizza cart mein nahi: naam le kar offer (Chicken Tikka Large)",
  ids()==="zinger-burger|0x1"&&/Chicken Tikka/.test(r.text)&&/1,600/.test(r.text), r.text);
reset(); put("regular-fries",0); r=answerRich("biryani large kar do");
t("menu mein hi nahi: cart waisi hi", ids()==="regular-fries|0x1"&&/nahi mila/.test(r.text), r.text);
reset(); r=answerRich("large kar do");
t("khaali cart, bare change: guess nahi karta", cart.length===0&&/khaali/.test(r.text), r.text);
reset(); put("cafe-espresso",0); r=answerRich("espresso large kar do");
t("cafe item Deeky nahi badalta, Fredez ka batata hai",
  ids()==="cafe-espresso|0x1"&&/Fredez Cafe/.test(r.text), r.text);
reset(); put("cafe-espresso",0); r=answerRich("isko large kar do");
t("sirf cafe cart: cafe line mehfooz", ids()==="cafe-espresso|0x1"&&/Fredez/.test(r.text), r.text);
reset(); put("cafe-espresso",0); put("regular-fries",0);
r=answerRich("fries large kar do");
t("mixed cart: fries Large, cafe line waisi hi, free delivery ka waada nahi",
  ids()==="cafe-espresso|0x1,regular-fries|1x1"&&cartTotal()===570&&!/Free Home Delivery/.test(r.text), ids()+" || "+r.text);

console.log("\\n== quantity badalna ==");
reset(); put("zinger-burger",0); r=answerRich("zinger 2 kar do");
t("'zinger 2 kar do' = kul 2 (Rs.780), 2 aur NAHI",
  ids()==="zinger-burger|0x2"&&cartTotal()===780&&/1 se 2 adad/.test(r.text), ids()+" || "+r.text);
reset(); put("zinger-burger",0,2); answerRich("zinger 3 kar do");
t("'zinger 3 kar do' x2 se x3", ids()==="zinger-burger|0x3", ids());
reset(); put("zinger-burger",0); answerRich("zinger teen kar do");
t("Roman Urdu 'teen kar do'", ids()==="zinger-burger|0x3", ids());
reset(); put("zinger-burger",0); answerRich("zinger do kar do");
t("'zinger do kar do' = 2", ids()==="zinger-burger|0x2", ids());
reset(); put("zinger-burger",0); answerRich("2 zinger kar do");
t("'2 zinger kar do'", ids()==="zinger-burger|0x2", ids());
reset(); put("zinger-burger",0); answerRich("quantity 3 kar do");
t("bare 'quantity 3 kar do' ek hi item", ids()==="zinger-burger|0x3", ids());
reset(); put("zinger-burger",0); answerRich("zinger 3 adad kar do");
t("'3 adad'", ids()==="zinger-burger|0x3", ids());
reset(); put("zinger-burger",0); answerRich("ek aur zinger");
t("'ek aur zinger' = +1", ids()==="zinger-burger|0x2", ids());
reset(); put("zinger-burger",0); answerRich("do aur zinger kar do");
t("'do aur' = +2", ids()==="zinger-burger|0x3", ids());
reset(); put("zinger-burger",0); answerRich("zinger ek aur");
t("'zinger ek aur'", ids()==="zinger-burger|0x2", ids());
reset(); put("regular-fries",1); answerRich("ek aur");
t("bare 'ek aur' = wahi line +1", ids()==="regular-fries|1x2", ids());
reset(); put("regular-fries",0,3); answerRich("fries kam kar do");
t("'fries kam kar do' = -1", ids()==="regular-fries|0x2", ids());
reset(); put("zinger-burger",0,3); answerRich("ek kam kar do");
t("bare 'ek kam kar do'", ids()==="zinger-burger|0x2", ids());
reset(); put("zinger-burger",0,5); answerRich("zinger 2 kam kar do");
t("'2 kam' = -2", ids()==="zinger-burger|0x3", ids());
reset(); put("regular-fries",0); put("zinger-burger",0);
r=answerRich("fries kam kar do");
t("kam karte 0 ho jaye to line hat jati hai, bata kar",
  ids()==="zinger-burger|0x1"&&/hata diya/.test(r.text), ids()+" || "+r.text);
reset(); put("zinger-burger",0,3); answerRich("zinger 0 kar do");
t("'zinger 0 kar do'", cart.length===0, ids());
reset(); put("zinger-burger",0); r=answerRich("zinger 100 kar do");
t("50 se zyada: 50, aur bata kar", ids()==="zinger-burger|0x50"&&/50/.test(r.text), ids());
reset(); put("zinger-burger",0,2); r=answerRich("zinger 2 kar do");
t("pehle se 2 hain", ids()==="zinger-burger|0x2"&&/pehle se 2/.test(r.text), r.text);
reset(); put("regular-fries",1); answerRich("ek aur large fries");
t("'ek aur large fries' Large line +1", ids()==="regular-fries|1x2", ids());
reset(); put("regular-fries",0); r=answerRich("ek aur large fries");
t("Large line hai hi nahi: convert bhi nahi, add bhi nahi, poochta hai",
  ids()==="regular-fries|0x1"&&/alag se nahi hai/.test(r.text), r.text);
answerRich("haan");
t("...'haan' par Large alag se add, Regular waisa hi",
  ids()==="regular-fries|0x1,regular-fries|1x1", ids());
reset(); put("regular-fries",0); put("regular-fries",1,2);
answerRich("large fries kam kar do");
t("'large fries kam' sirf Large line", ids()==="regular-fries|0x1,regular-fries|1x1", ids());
reset(); put("crown-crust",0); put("crown-crust",1);
r=answerRich("crown crust 2 kar do");
t("do sizes + quantity: konsi wali?", cart.length===2&&/kuch nahi badla/.test(r.text), r.text);
answerRich("2 wala");
t("...'2 wala' = Large x2", ids()==="crown-crust|0x1,crown-crust|1x2", ids());
reset(); put("crown-crust",0); put("crown-crust",1);
answerRich("crown crust large 2 kar do");
t("'crown large 2 kar do' = Large line 2, Regular waisa hi",
  ids()==="crown-crust|0x1,crown-crust|1x2", ids());
reset(); r=answerRich("fries kam kar do");
t("cart mein nahi to kam bhi nahi, add bhi nahi", cart.length===0&&/kam kya karun/.test(r.text), r.text);
reset(); r=answerRich("ek aur zinger");
t("'ek aur' lekin cart khaali: offer sirf", cart.length===0&&/Zinger/.test(r.text), r.text);
answerRich("haan"); t("...'haan' par 1 Zinger", ids()==="zinger-burger|0x1", ids());
reset(); put("bottle-300ml",0); answerRich("bottle 2 kar do");
t("bottle ki quantity", ids()==="bottle-300ml|0x2", ids());
reset(); put("combo-1",0); answerRich("combo 1 2 kar do");
t("'combo 1' naam hai, '2' quantity", ids()==="combo-1|0x2", ids());
reset(); put("hot-wings",0); answerRich("hot wings 2 kar do");
t("'hot wings 2 kar do' = quantity 2, size waisa hi", ids()==="hot-wings|0x2", ids());
reset(); put("nuggets",0); answerRich("nuggets 10 pcs 2 kar do");
t("'10 pcs 2 kar do' = 10-Pcs. x2", ids()==="nuggets|1x2"&&cartTotal()===960, ids());
reset(); put("zinger-burger",0); put("regular-fries",0);
r=answerRich("ek kam kar do");
t("bare 'ek kam', do lines: poochta hai", cart.length===2&&/Kis ko/.test(r.text), r.text);

console.log("\\n== aadha naam / spelling ghalat: photo card pehle ==");
reset(); put("regular-fries",0); r=answerRich("fris ko large kar do");
t("'fris ko large': card + sawal, abhi kuch nahi badla",
  ids()==="regular-fries|0x1"&&cards(r)==="regular-fries"&&/Shayad/.test(r.text), r.text);
answerRich("haan");
t("...'haan' par Large", ids()==="regular-fries|1x1", ids());
reset(); put("crown-crust",0); r=answerRich("cown ko large kar do");
t("'cown ko large' confirm karta hai", ids()==="crown-crust|0x1"&&/Crown Crust/.test(r.text), r.text);
answerRich("haan, kar do");
t("...'haan, kar do' chip", ids()==="crown-crust|1x1", ids());
reset(); put("crown-crust",0); answerRich("cown crust large kar do"); answerRich("nahi");
t("typo + 'nahi': kuch nahi badla", ids()==="crown-crust|0x1", ids());
reset(); put("zinger-burger",0); r=answerRich("zing 2 kar do");
t("aadha naam + quantity bhi confirm hota hai", ids()==="zinger-burger|0x1"&&/Zinger/.test(r.text), r.text);
answerRich("haan"); t("...'haan' par x2", ids()==="zinger-burger|0x2", ids());
reset(); put("afghani-malai-tikka",0); put("malai-extreme",0);
r=answerRich("malai ko large kar do");
t("'malai' do items: numbered lines", cart.length===2&&/1\\./.test(r.text)&&/2\\./.test(r.text), r.text);
answerRich("2 wala");
t("...'2 wala' = Malai Extreme Large sirf",
  ids()==="afghani-malai-tikka|0x1,malai-extreme|2x1", ids());
reset(); put("regular-fries",0); put("loaded-fries",0);
r=answerRich("fris ko large kar do");
t("'fris' + do fries: guess nahi", cart.length===2&&/kuch nahi badla/.test(r.text), r.text);
reset(); put("crown-crust",0); r=answerRich("piza ko large kar do");
t("'piza' cart wali Crown par confirm karta hai",
  ids()==="crown-crust|0x1"&&/Crown Crust/.test(r.text), r.text);
answerRich("haan"); t("...'haan' par Crown Large", ids()==="crown-crust|1x1", ids());
reset(); r=answerRich("cown ko large kar do");
t("typo + cart khaali: offer, add nahi", cart.length===0&&/Crown Crust/.test(r.text), r.text);
answerRich("haan"); t("...'haan' par Large Crown", ids()==="crown-crust|1x1", ids());

console.log("\\n== strict: add / remove / price / recommend / clear waisa hi ==");
reset(); put("regular-fries",0); answerRich("large fries add karo");
t("'large fries ADD karo' ab bhi add hai, change nahi",
  ids()==="regular-fries|0x1,regular-fries|1x1", ids());
reset(); put("regular-fries",0); answerRich("regular nahi large add karo");
t("lekin 'regular nahi large add karo' swap hai, extra nahi",
  ids()==="regular-fries|1x1", ids());
reset(); put("zinger-burger",0); answerRich("zinger nahi chahiye");
t("'nahi chahiye' na add, na change", ids()==="zinger-burger|0x1", ids());
reset(); put("regular-fries",0); answerRich("fries large mat karo");
t("'large mat karo' kuch nahi badalta", ids()==="regular-fries|0x1", ids());
reset(); put("regular-fries",0); answerRich("fries hata do");
t("removal waisa hi", cart.length===0, ids());
reset(); put("crown-crust",0); put("crown-crust",1);
answerRich("crown crust large hata do");
t("'crown large hata do' sirf Large hata, change nahi", ids()==="crown-crust|0x1", ids());
reset(); put("zinger-burger",0,3); answerRich("ek zinger hata do");
t("'ek zinger hata do' removal hi hai", ids()==="zinger-burger|0x2", ids());
reset(); put("regular-fries",0); r=answerRich("large ki price?");
t("price ka sawal cart nahi badalta", ids()==="regular-fries|0x1", ids()+" || "+r.text.slice(0,80));
reset(); put("crown-crust",0); answerRich("crown large karne se price kitni hogi?");
t("'large karne se kitni hogi' bhi sawal hai, order nahi", ids()==="crown-crust|0x1", ids());
reset(); answerRich("3 items recommend karo"); answerRich("teenon add karo");
t("recommend + 'teenon add karo' waisa hi", cart.length===3&&cartTotal()===2530, ids());
reset(); answerRich("recommend karo"); answerRich("2 wala large add karo");
t("'2 wala large ADD karo' card add hi hai", ids()==="crown-crust|1x1", ids());
reset(); put("crown-crust",0); put("regular-fries",0);
answerRich("large kar do"); answerRich("menu dikhao"); answerRich("2 wala");
t("naya sawal purana change-sawal khatam kar deta hai",
  !/regular-fries\\|1/.test(ids()), ids());
reset(); put("regular-fries",0); answerRich("cart clear karo");
r=answerRich("fries large kar do");
t("clear ke sawal par change kehna clear NAHI karta",
  ids()==="regular-fries|1x1", ids()+" || "+r.text.slice(0,80));
reset(); put("regular-fries",0); answerRich("cart clear karo"); answerRich("haan");
t("clear confirmation waisa hi", cart.length===0, ids());
reset(); put("zinger-burger",0); answerRich("kam spicy kar do");
t("'kam spicy' quantity kam nahi hai", ids()==="zinger-burger|0x1", ids());
reset(); put("regular-fries",0); answerRich("fries large chahiye");
t("'fries large chahiye' pehle jaisa add hai",
  ids()==="regular-fries|0x1,regular-fries|1x1", ids());
reset(); answerRich("2 zinger add karo");
t("'2 zinger add karo' x2", ids()==="zinger-burger|0x2", ids());
reset(); put("zinger-burger",0); answerRich("ek aur zinger add karo");
t("'ek aur zinger add karo' bhi +1", ids()==="zinger-burger|0x2", ids());
reset(); r=answerRich("sab se sasta?");
t("'sab se sasta' change nahi", cart.length===0&&r.items.length>0, r.text.slice(0,60));
reset(); put("regular-fries",0); r=answerRich("cart dikhao");
t("cart summary waisa hi", /Regular Fries/.test(r.text)&&ids()==="regular-fries|0x1", r.text);
reset(); put("regular-fries",0); r=answerRich("500 ke andar kya hai?");
t("budget cart nahi badalta", ids()==="regular-fries|0x1"&&r.items.length>0, ids());
reset(); put("regular-fries",1); r=answerRich("fries large kar do price bhi batao");
t("change + price: karta hai aur price batata hai", /250/.test(r.text), r.text);

console.log("\\n== aur natural phrasings ==");
reset(); put("zinger-burger",0,4); answerRich("zinger ghata do");
t("'ghata do' = -1, poori line remove NAHI", ids()==="zinger-burger|0x3", ids());
reset(); put("crown-crust",0); put("regular-fries",0); CTX.lastItem=byId("regular-fries");
answerRich("dono large kar do");
t("'dono large kar do' last item ke bawajood dono", ids()==="crown-crust|1x1,regular-fries|1x1"&&cartTotal()===2400, ids());
reset(); put("crown-crust",0); put("regular-fries",0); put("zinger-burger",0);
answerRich("sab large kar do");
t("'sab large': jo ho sakta hai woh, Zinger waisa hi",
  ids()==="crown-crust|1x1,regular-fries|1x1,zinger-burger|0x1", ids());
reset(); put("regular-fries",0); answerRich("fries laarge kar do");
t("size ki spelling ghalat ('laarge')", ids()==="regular-fries|1x1", ids());
reset(); put("zinger-burger",0); answerRich("make it 3");
t("English 'make it 3'", ids()==="zinger-burger|0x3", ids());
reset(); put("bottle-300ml",0); answerRich("ek litre wali kar do");
t("'ek litre wali kar do' bottle ka naam liye baghair", ids()==="bottle-1-litre|0x1", ids());
reset(); put("regular-fries",0); answerRich("nahi, large kar do");
t("'nahi, large kar do' correction hai", ids()==="regular-fries|1x1", ids());
reset(); put("regular-fries",0); put("bottle-300ml",0);
r=answerRich("fries large aur bottle 1 litre kar do");
t("do alag sizes ek message mein: kuch nahi badla, ek ek karke kehta hai",
  ids()==="bottle-300ml|0x1,regular-fries|0x1"&&/ek ek karke/.test(r.text), r.text);

console.log("\\n"+pass+" passed, "+fail+" failed");
if(fail)process.exitCode=1;
`);
