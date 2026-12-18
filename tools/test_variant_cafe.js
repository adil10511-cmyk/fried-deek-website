/* Fredez cart-change tests (v11, Adil: "regular nahi large kar de — cart
   mein jo hai usi ko badal de, jaisa mein kahon waisa kar de").
   Size (only the 5 iced flavoured lattes have Medium/Large), hot<->iced,
   quantity, "isko", merging, ambiguity/typos with numbered cards, and the
   strict rules: a change never silently adds, "nahi chahiye" never adds,
   hot/iced and size are never guessed, restaurant lines are never touched.
   Run: node tools/test_variant_cafe.js
   Same one-scope harness as tools/test_smart_cafe.js. */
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
  CAFE_CTX.cafeAwaiting=null;CAFE_CTX.cafeShownKind=null;CAFE_CTX.cafePending=null;
  CAFE_CTX.cafeLast=null; try{CTX.pendingClear=false}catch(e){}};
let r;
const SP="cafe-spanish-latte-iced";

console.log("\\n== Adil ki asal baat: cart wala item badlo, naya add NAHI ==");
reset(); cafeAnswer("iced spanish medium add karo");
r=cafeAnswer("iced spanish medium nahi large kar do");
t("medium nahi large = SAME line Large, 800 -> 900, 1 line",
  ids()===SP+"|1x1"&&cartTotal()===900&&cart.length===1, ids());
t("...old -> new size+price+total reported, no-add said out loud",
  /Medium Rs\\. 800.*Large Rs\\. 900/.test(r.text)&&/Cart total: Rs\\. 900/.test(r.text)&&
  /naya item add nahi kiya/.test(r.text), r.text);
reset(); cafeAnswer("iced spanish medium add karo"); cafeAnswer("regular nahi large kar de");
t("Adil exact words 'regular nahi large kar de' (line is Medium) = Large 900",
  ids()===SP+"|1x1"&&cartTotal()===900, ids());
reset(); cafeAnswer("iced spanish medium add karo");
cafeAnswer("iced spanish medium nahi chahiye large kar do");
t("'medium nahi chahiye large kar do' is a change, not a negation/removal",
  ids()===SP+"|1x1"&&cartTotal()===900, ids());
reset(); cafeAnswer("2 iced vanilla medium add karo"); r=cafeAnswer("isko large kar do");
t("isko large: quantity preserved, 2x660=1320 -> 2x780=1560",
  ids()==="cafe-vanilla-latte-iced|1x2"&&cartTotal()===1560, ids());
cafeAnswer("large nahi medium karo");
t("large nahi medium karo = back to Medium 1320", ids()==="cafe-vanilla-latte-iced|0x2"&&cartTotal()===1320, ids());
for(const m of ["is ko large kar do","isko large karo","yeh wala large kar do","bara kar do",
  "isko bada kar do","make it large","change it to large","medium ki jagah large kar do",
  "cart mein jo spanish hai usko large kar do","iced spanish large kar do",
  "spanish latte ko large kar do","change the iced spanish to large"]){
  reset(); cafeAnswer("iced spanish medium add karo"); cafeAnswer(m);
  t(JSON.stringify(m)+" = Large 900, 1 line", ids()===SP+"|1x1"&&cart.length===1, ids())}
reset(); addToCartById("cafe-pistachio-latte-iced",0,1); cafeAnswer("isko large kar do");
t("card se add kiya hua akela item bhi 'isko' hai: 760 -> 860",
  ids()==="cafe-pistachio-latte-iced|1x1"&&cartTotal()===860, ids());
reset(); cafeAnswer("espresso aur iced spanish medium add karo"); cafeAnswer("isko large kar do");
t("'isko' = aakhri add kiya hua, espresso waisa hi", ids()==="cafe-espresso|0x1,"+SP+"|1x1"&&cartTotal()===1220, ids());
reset(); cafeAnswer("iced spanish medium add karo"); cafeAnswer("espresso add karo");
r=cafeAnswer("isko large kar do");
t("aakhri item espresso hai to usi ki baat hoti hai, guess nahi hota",
  ids()==="cafe-espresso|0x1,"+SP+"|0x1"&&/Espresso ka Large nahi hota/.test(r.text), r.text.slice(0,90));

console.log("\\n== sirf 5 iced lattes ke size hain: baaki par saaf jawab, kuch nahi badalta ==");
reset(); cafeAnswer("iced latte add karo"); r=cafeAnswer("iced latte ko large kar do");
t("Iced Latte itself is single size: explains, changes nothing",
  ids()==="cafe-iced-latte|0x1"&&cartTotal()===620&&/sirf Regular Rs\\. 620/.test(r.text), r.text);
reset(); cafeAnswer("espresso add karo"); r=cafeAnswer("espresso ko large kar do");
t("espresso large: no invented size, quantity raasta bhi bataya",
  ids()==="cafe-espresso|0x1"&&/sirf Regular Rs\\. 320/.test(r.text)&&/2 kar do/.test(r.text), r.text);
reset(); cafeAnswer("iced spanish medium add karo"); r=cafeAnswer("iced spanish ko medium kar do");
t("already Medium: says so, changes nothing", ids()===SP+"|0x1"&&/pehle se Medium/.test(r.text), r.text.slice(0,90));
reset(); cafeAnswer("iced spanish large add karo"); r=cafeAnswer("isko regular kar do");
t("Regular nahi hota: real sizes numbered, cart untouched",
  ids()===SP+"|1x1"&&/Regular nahi hota/.test(r.text)&&/1\\. Iced Spanish Latte \\(Medium\\)/.test(r.text), r.text);
cafeAnswer("medium"); t("...phir 'medium' = Medium 800", ids()===SP+"|0x1"&&cartTotal()===800, ids());
reset(); cafeAnswer("iced spanish large add karo"); r=cafeAnswer("chhota kar do");
t("small nahi hota, poochta hai", ids()===SP+"|1x1"&&/Small nahi hota/.test(r.text), r.text.slice(0,90));
cafeAnswer("1 wala"); t("...1 wala = Medium", ids()===SP+"|0x1", ids());
reset(); cafeAnswer("large lotus eclair add karo"); cafeAnswer("large lotus eclair 2 kar do");
t("naam ka Large instruction nahi hai: quantity 2, 780",
  ids()==="cafe-large-lotus-eclair|0x2"&&cartTotal()===780, ids());

console.log("\\n== merging: target pehle se cart mein ho to ek line ==");
reset(); cafeAnswer("iced spanish medium add karo"); cafeAnswer("iced spanish large add karo");
r=cafeAnswer("iced spanish ko large kar do");
t("Medium+Large -> 'large kar do' = 2 x Large ek line, 1800",
  ids()===SP+"|1x2"&&cart.length===1&&cartTotal()===1800&&/ek line mein mila diye: kul 2/.test(r.text), r.text);
reset(); cafeAnswer("2 iced spanish medium add karo"); cafeAnswer("iced spanish large add karo");
cafeAnswer("iced spanish ko medium kar do");
t("ulti taraf bhi merge: 3 x Medium 2400", ids()===SP+"|0x3"&&cartTotal()===2400, ids());
reset(); cafeAnswer("matcha add karo"); cafeAnswer("ice matcha add karo");
cafeAnswer("matcha ko iced kar do");
t("hot/iced swap bhi merge hota hai: 2 x Ice Matcha 1920", ids()==="cafe-ice-matcha|0x2"&&cartTotal()===1920, ids());

console.log("\\n== hot <-> iced: size poochta hai, kabhi guess nahi ==");
reset(); cafeAnswer("garam spanish latte add karo"); r=cafeAnswer("spanish garam nahi iced kar do");
t("hot -> iced: Medium/Large poochta hai, cart abhi hot 860 hi hai",
  ids()==="cafe-spanish-latte-hot|0x1"&&/do size hain/.test(r.text)&&
  /1\\. Iced Spanish Latte \\(Medium\\).*Rs\\. 800/.test(r.text)&&cards(r)===SP, r.text);
r=cafeAnswer("haan"); t("sawal par 'haan' kuch nahi badalta, konsa poochta hai",
  ids()==="cafe-spanish-latte-hot|0x1"&&/konsa/.test(r.text), r.text.slice(0,80));
cafeAnswer("large"); t("...'large' = Iced Large 900", ids()===SP+"|1x1"&&cartTotal()===900, ids());
reset(); cafeAnswer("garam vanilla latte add karo"); cafeAnswer("vanilla ko thanda kar do");
cafeAnswer("2 wala"); t("2 wala = Iced Vanilla Large 780", ids()==="cafe-vanilla-latte-iced|1x1"&&cartTotal()===780, ids());
reset(); cafeAnswer("garam spanish latte add karo"); cafeAnswer("spanish ko iced large kar do");
t("size saath bola to sawal nahi: seedha Iced Large 900", ids()===SP+"|1x1", ids());
reset(); cafeAnswer("2 iced spanish large add karo"); r=cafeAnswer("iced spanish nahi garam kar do");
t("iced -> hot unambiguous (Regular only), qty 2 preserved, 1720",
  ids()==="cafe-spanish-latte-hot|0x2"&&cartTotal()===1720, ids());
reset(); cafeAnswer("iced spanish medium add karo"); r=cafeAnswer("spanish ko iced kar do");
t("pehle se iced hai: kehta hai, badalta nahi", ids()===SP+"|0x1"&&/pehle se iced/.test(r.text), r.text.slice(0,90));
cafeAnswer("spanish ko iced large kar do");
t("...'iced large' phir bhi size badal deta hai", ids()===SP+"|1x1", ids());
reset(); cafeAnswer("matcha add karo"); cafeAnswer("matcha ko iced kar do");
t("Matcha 910 -> Ice Matcha 960 (dono Regular, sawal nahi)", ids()==="cafe-ice-matcha|0x1"&&cartTotal()===960, ids());
reset(); cafeAnswer("americano add karo"); cafeAnswer("americano ko iced kar do");
t("Americano 360 -> Iced Americano 440", ids()==="cafe-iced-americano|0x1"&&cartTotal()===440, ids());
cafeAnswer("isko garam kar do"); t("...aur wapas garam 360", ids()==="cafe-americano|0x1", ids());
reset(); cafeAnswer("cafe latte add karo"); cafeAnswer("cafe latte ko thanda kar do");
t("Cafe Latte 490 -> Iced Latte 620", ids()==="cafe-iced-latte|0x1"&&cartTotal()===620, ids());
reset(); cafeAnswer("cappacino add karo"); r=cafeAnswer("cappacino thanda kar do");
t("cappacino ka iced version nahi: saaf jawab, kuch nahi badla",
  ids()==="cafe-cappacino|0x1"&&/iced version cafe menu mein nahi/.test(r.text), r.text.slice(0,100));
reset(); cafeAnswer("garam spanish latte add karo"); r=cafeAnswer("spanish ko large kar do");
t("hot cart mein, Large sirf iced mein: swap OFFER karta hai, khud nahi karta",
  ids()==="cafe-spanish-latte-hot|0x1"&&/sirf Iced Spanish Latte mein hota hai/.test(r.text), r.text);
cafeAnswer("haan"); t("...haan = Iced Large 900", ids()===SP+"|1x1", ids());

console.log("\\n== quantity: set, ek aur, ek kam ==");
reset(); cafeAnswer("cappacino add karo"); r=cafeAnswer("cappacino 2 kar do");
t("cappacino 2 kar do = SET 2, 1080", ids()==="cafe-cappacino|0x2"&&cartTotal()===1080&&
  /quantity 1 → 2/.test(r.text), r.text);
cafeAnswer("cappacino teen kar do"); t("teen = 3", ids()==="cafe-cappacino|0x3", ids());
cafeAnswer("cappacino do kar do"); t("'do kar do' ka pehla do quantity 2 hai, verb nahi", ids()==="cafe-cappacino|0x2", ids());
cafeAnswer("cappacino ki quantity 5 kar do"); t("quantity 5", ids()==="cafe-cappacino|0x5", ids());
cafeAnswer("2 kam kar do"); t("2 kam = 3", ids()==="cafe-cappacino|0x3", ids());
cafeAnswer("ek kam kar do"); t("ek kam = 2", ids()==="cafe-cappacino|0x2", ids());
cafeAnswer("cappacino kam kar do"); t("baghair number kam = -1", ids()==="cafe-cappacino|0x1", ids());
cafeAnswer("ek aur cappacino"); t("ek aur = 2", ids()==="cafe-cappacino|0x2", ids());
cafeAnswer("do aur cappacino"); t("do aur = +2 = 4", ids()==="cafe-cappacino|0x4", ids());
cafeAnswer("cappacino x3 kar do"); t("x3 = 3", ids()==="cafe-cappacino|0x3", ids());
cafeAnswer("kul 2 kar do"); t("kul 2 = 2", ids()==="cafe-cappacino|0x2", ids());
cafeAnswer("one more"); t("one more = 3", ids()==="cafe-cappacino|0x3", ids());
cafeAnswer("make it 2"); t("make it 2", ids()==="cafe-cappacino|0x2", ids());
r=cafeAnswer("cappacino 99 kar do");
t("99: max 50, kuch nahi badla", ids()==="cafe-cappacino|0x2"&&/50/.test(r.text), r.text.slice(0,90));
r=cafeAnswer("9 kam kar do");
t("jitne hain us se zyada kam nahi", ids()==="cafe-cappacino|0x2"&&/sirf 2/.test(r.text), r.text.slice(0,90));
cafeAnswer("cappacino 0 kar do"); t("0 kar do = line hata di", cart.length===0, ids());
reset(); cafeAnswer("lotus donut add karo"); cafeAnswer("ek aur donut");
t("ek aur donut (ek hi donut cart mein) = 2, 640", ids()==="cafe-lotus-donut|0x2"&&cartTotal()===640, ids());
cafeAnswer("2 aur lotus donut add karo"); t("2 aur ... add karo = +2, +1 nahi", ids()==="cafe-lotus-donut|0x4", ids());
reset(); cafeAnswer("espresso add karo"); cafeAnswer("ek kam kar do");
t("1 par ek kam = line gayi", cart.length===0, ids());
reset(); cafeAnswer("iced spanish medium add karo"); cafeAnswer("iced spanish ko large 2 kar do");
t("size + quantity ek saath: 2 x Large 1800", ids()===SP+"|1x2"&&cartTotal()===1800, ids());
reset(); cafeAnswer("iced toffee medium add karo"); cafeAnswer("iced toffee ko large aur 2 kar do");
t("'large aur 2 kar do' = Large x2 (690x2), +2 nahi", ids()==="cafe-toffee-latte-iced|1x2"&&cartTotal()===1380, ids());
reset(); cafeAnswer("iced spanish medium add karo"); cafeAnswer("iced spanish large add karo");
cafeAnswer("medium wale ko 2 kar do");
t("size line ka naam bhi hai: Medium x2, Large waisa hi",
  ids()===SP+"|0x2,"+SP+"|1x1"&&cartTotal()===2500, ids());

console.log("\\n== ambiguous: numbered cards, phir '2 wala' ==");
reset(); cafeAnswer("sprinkle donut aur lotus donut add karo"); r=cafeAnswer("donut ek aur kar do");
t("do donut: poochta hai, kuch nahi badla", cartTotal()===530&&/konsi wali/.test(r.text)&&
  cards(r)==="cafe-sprinkle-donut,cafe-lotus-donut", r.text);
r=cafeAnswer("haan"); t("haan par bhi guess nahi", cartTotal()===530&&/konsa/.test(r.text), r.text.slice(0,70));
r=cafeAnswer("9 wala"); t("9 wala: 2 options batata hai", cartTotal()===530&&/2 options/.test(r.text), r.text.slice(0,70));
cafeAnswer("2 wala"); t("2 wala = Lotus Donut x2, total 850",
  ids()==="cafe-lotus-donut|0x2,cafe-sprinkle-donut|0x1"&&cartTotal()===850, ids());
reset(); cafeAnswer("sprinkle donut aur lotus donut add karo"); cafeAnswer("donut ek aur");
cafeAnswer("lotus donut"); t("sawal ka jawab naam se bhi chalta hai", cartTotal()===850, ids());
reset(); cafeAnswer("sprinkle donut aur lotus donut add karo"); cafeAnswer("donut ek aur");
cafeAnswer("nahi"); t("nahi = kuch nahi badla", cartTotal()===530, ids());
reset(); cafeAnswer("iced spanish medium add karo"); cafeAnswer("iced spanish large add karo");
r=cafeAnswer("iced spanish 2 kar do");
t("dono size cart mein, quantity kis ki? poochta hai", cartTotal()===1700&&/konsi wali/.test(r.text), r.text);
cafeAnswer("dusra"); t("dusra = Large x2, 2600", ids()===SP+"|0x1,"+SP+"|1x2"&&cartTotal()===2600, ids());
reset(); cafeAnswer("cafe latte aur iced spanish medium add karo"); r=cafeAnswer("latte ko large kar do");
t("generic latte, do lines: poochta hai", cartTotal()===1290&&/konsi wali/.test(r.text), r.text.slice(0,100));
cafeAnswer("2 wala"); t("2 wala = Spanish Large, 1390", cartTotal()===1390, ids());
reset(); cafeAnswer("iced spanish medium aur espresso add karo"); CAFE_CTX.cafeLast=null;
r=cafeAnswer("isko large kar do");
t("context na ho to 'isko' par cart ki lines numbered", cartTotal()===1120&&/Konsa wala/.test(r.text), r.text);
cafeAnswer("1 wala"); t("1 wala badal gaya", cartTotal()===1220, ids());
reset(); cafeAnswer("lotus biscoff aur oreo add karo"); r=cafeAnswer("shake ek aur");
t("do shakes: poochta hai", /konsi wali/.test(r.text)&&cart.length===2, r.text.slice(0,100));

console.log("\\n== cart mein nahi: kabhi silent add nahi ==");
reset(); r=cafeAnswer("cappacino 2 kar do");
t("khaali cart, 2 kar do: card + sawal, cart khaali",
  cart.length===0&&/cart mein hai hi nahi/.test(r.text)&&cards(r)==="cafe-cappacino"&&/Rs\\. 1,080/.test(r.text), r.text);
cafeAnswer("haan"); t("haan = 2 x Cappacino 1080", ids()==="cafe-cappacino|0x2", ids());
reset(); cafeAnswer("cappacino 2 kar do"); cafeAnswer("nahi");
t("nahi = khaali hi rahi", cart.length===0, ids());
reset(); cafeAnswer("espresso add karo"); r=cafeAnswer("cappacino ko large kar do");
t("cart mein nahi + Large bhi nahi hota: dono baatein saaf, kuch add nahi",
  ids()==="cafe-espresso|0x1"&&/hai hi nahi/.test(r.text)&&/Large bhi nahi hota/.test(r.text), r.text);
reset(); r=cafeAnswer("iced spanish ko large kar do");
t("size ke saath offer: Large 900 ka card", cart.length===0&&/Large/.test(r.text)&&/Rs\\. 900/.test(r.text), r.text);
cafeAnswer("haan"); t("haan = Large hi add hua", ids()===SP+"|1x1", ids());
reset(); r=cafeAnswer("donut ek aur kar do");
t("generic, cart khaali: dono donut numbered, koi guess nahi", cart.length===0&&r.items.length===2, r.text);
cafeAnswer("2 wala"); t("2 wala = Lotus Donut", ids()==="cafe-lotus-donut|0x1", ids());
reset(); r=cafeAnswer("cappacino ek kam kar do");
t("jo hai hi nahi woh kam bhi nahi hota, offer bhi nahi", cart.length===0&&/kam karne ko kuch nahi/.test(r.text), r.text.slice(0,110));
reset(); r=cafeAnswer("isko large kar do");
t("khaali cart par isko: dostana jawab", cart.length===0&&/Cart khaali hai/.test(r.text), r.text.slice(0,90));
reset(); cafeAnswer("espresso add karo"); r=cafeAnswer("zinger ko large kar do");
t("restaurant item cafe bot nahi chhedta", ids()==="cafe-espresso|0x1"&&/cafe menu mein nahi mila/.test(r.text), r.text.slice(0,90));

console.log("\\n== aadha naam / typo: pehle tasdeeq, phir change ==");
reset(); cafeAnswer("iced spanish medium add karo"); r=cafeAnswer("spanis ko large kar do");
t("spanis: 'shayad ye hai?' + card, cart abhi Medium",
  ids()===SP+"|0x1"&&/Shayad aap ka matlab/.test(r.text)&&cards(r)===SP, r.text);
cafeAnswer("haan"); t("haan = Large 900", ids()===SP+"|1x1", ids());
reset(); cafeAnswer("cappacino add karo"); r=cafeAnswer("cappu 2 kar do");
t("cappu 2: tasdeeq pehle", ids()==="cafe-cappacino|0x1"&&/Shayad/.test(r.text), r.text.slice(0,90));
cafeAnswer("haan"); t("haan = x2", ids()==="cafe-cappacino|0x2", ids());
reset(); cafeAnswer("iced hazelnut medium add karo"); cafeAnswer("hazel ko large kar do");
t("hazel bhi silent nahi", ids()==="cafe-hazelnut-latte-iced|0x1", ids());
cafeAnswer("haan"); t("haan = Hazelnut Large 780", cartTotal()===780, ids());
reset(); cafeAnswer("lotus donut add karo"); cafeAnswer("lotu donut ek aur"); cafeAnswer("haan");
t("lotu donut ek aur + haan = x2", ids()==="cafe-lotus-donut|0x2", ids());
reset(); cafeAnswer("hot spanish aur iced spanish add karo"); r=cafeAnswer("spanis 2 kar do");
t("typo + hot/iced dono cart mein: numbered, koi guess nahi",
  cartTotal()===1660&&/konsi wali/.test(r.text), r.text);
cafeAnswer("2 wala"); t("2 wala = iced x2, 2460", cartTotal()===2460, ids());
reset(); r=cafeAnswer("spanis ko large kar do");
t("typo + cart khaali: shayad wala card, add nahi", cart.length===0&&/Shayad/.test(r.text), r.text.slice(0,100));
reset(); cafeAnswer("iced spanish medium add karo"); cafeAnswer("spanis ko large kar do");
cafeAnswer("cart dikhao"); cafeAnswer("haan");
t("beech mein naya sawal aa jaye to purana sawal khatam, 'haan' kuch nahi karta",
  ids()===SP+"|0x1", ids());

console.log("\\n== sab / dono / do naam ==");
reset(); cafeAnswer("iced spanish medium aur iced vanilla medium add karo");
cafeAnswer("sab large kar do");
t("sab large = dono Large, 900+780=1680", cartTotal()===1680&&cart.every(c=>c.v===1), ids());
reset(); cafeAnswer("iced spanish medium aur iced vanilla medium add karo");
cafeAnswer("dono large kar do"); t("dono large = 1680", cartTotal()===1680, ids());
r=cafeAnswer("teenon medium kar do");
t("teenon lekin lines 2: kuch nahi badla", cartTotal()===1680&&/2 lines hain, 3 nahi/.test(r.text), r.text.slice(0,100));
reset(); cafeAnswer("iced spanish medium aur cappacino add karo"); r=cafeAnswer("sab large kar do");
t("ek ka Large nahi to KUCH bhi nahi badalta (aadha kaam nahi)",
  ids()==="cafe-cappacino|0x1,"+SP+"|0x1"&&/Cappacino ka Large nahi hota/.test(r.text), r.text.slice(0,100));
reset(); cafeAnswer("iced spanish medium aur iced vanilla medium add karo");
cafeAnswer("iced spanish aur iced vanilla ko large kar do");
t("do naam, ek instruction = dono Large", cartTotal()===1680, ids());
reset(); cafeAnswer("iced spanish medium add karo");
r=cafeAnswer("iced spanish aur iced vanilla ko large kar do");
t("ek cart mein nahi to doosra bhi nahi badla", ids()===SP+"|0x1"&&/kuch bhi nahi badla/.test(r.text), r.text.slice(0,110));

console.log("\\n== shared cart: restaurant lines mehfooz ==");
reset(); addToCartById("zinger-burger",0,2); cafeAnswer("iced spanish medium add karo");
cafeAnswer("isko large kar do");
t("zinger x2 waisa hi, coffee Large: 780+900=1680",
  ids()===SP+"|1x1,zinger-burger|0x2"&&cartTotal()===1680, ids());
cafeAnswer("sab medium kar do");
t("'sab' mein bhi sirf cafe lines", ids()===SP+"|0x1,zinger-burger|0x2"&&cartTotal()===1580, ids());
reset(); addToCartById("zinger-burger",0,1); r=cafeAnswer("isko large kar do");
t("sirf restaurant item: cafe bot haath nahi lagata",
  ids()==="zinger-burger|0x1"&&/restaurant ka hai/.test(r.text), r.text.slice(0,120));

console.log("\\n== regression: add / recommend / remove / clear / price waisay hi ==");
reset(); cafeAnswer("iced spanish large add karo");
t("exact add ab bhi add hai", ids()===SP+"|1x1"&&cartTotal()===900, ids());
cafeAnswer("iced spanish large add karo");
t("dobara add karo = x2 (change nahi samjha gaya)", ids()===SP+"|1x2", ids());
reset(); cafeAnswer("2 espresso aur lotus donut add karo");
t("'2 espresso aur ...' +2 nahi hai", ids()==="cafe-espresso|0x2,cafe-lotus-donut|0x1", ids());
reset(); cafeAnswer("espresso aur ek donut add karo");
t("espresso + generic donut sawal, koi extra nahi", ids()==="cafe-espresso|0x1", ids());
reset(); cafeAnswer("do iced latte aur teen sprinkle donut add karo");
t("multi quantity add waisa hi", ids()==="cafe-iced-latte|0x2,cafe-sprinkle-donut|0x3", ids());
reset(); cafeAnswer("3 items recommend karo"); cafeAnswer("teenon add karo");
t("recommend + teenon = 2160", cart.length===3&&cartTotal()===2160, ids());
cafeAnswer("iced spanish ko large kar do");
t("...phir usi recommendation wali coffee Large: 2260", cartTotal()===2260, ids());
reset(); cafeAnswer("cappu x2 add karo"); cafeAnswer("haan");
t("typo add x2 ab bhi suggestion se", ids()==="cafe-cappacino|0x2", ids());
reset(); r=cafeAnswer("spanish latte add karo");
t("bare spanish latte ab bhi hot/iced poochta hai", cart.length===0&&r.items.length===2, cards(r));
reset(); cafeAnswer("600 ke andar kya hai?"); cafeAnswer("2 wala add karo");
t("budget list ka 2 wala quantity nahi hai", cart.length===1&&cart[0].qty===1, ids());
reset(); cafeAnswer("iced spanish medium add karo"); r=cafeAnswer("iced spanish large ki price batao");
t("price ka sawal cart nahi badalta", ids()===SP+"|0x1"&&/Rs\\. 900/.test(r.text), r.text.slice(0,90));
r=cafeAnswer("iced spanish large");
t("sirf naam+size bhi change nahi hai", ids()===SP+"|0x1", ids());
cafeAnswer("price kam kar do"); t("'price kam kar do' quantity kam nahi karta", ids()===SP+"|0x1", ids());
r=cafeAnswer("sab se kam price kya hai?");
t("kam price = budget list hi hai", /budget-friendly/.test(r.text)&&ids()===SP+"|0x1", r.text.slice(0,60));
reset(); cafeAnswer("espresso add karo"); cafeAnswer("iced spanish nahi chahiye");
t("nahi chahiye kabhi add nahi karta", ids()==="cafe-espresso|0x1", ids());
cafeAnswer("espresso large mat karo"); t("mat karo = kuch nahi", ids()==="cafe-espresso|0x1", ids());
cafeAnswer("ek aur espresso nahi chahiye"); t("ek aur + nahi chahiye = kuch nahi", ids()==="cafe-espresso|0x1", ids());
reset(); cafeAnswer("cappacino add karo"); cafeAnswer("cappacino hata do");
t("removal waisa hi", cart.length===0, ids());
reset(); cafeAnswer("iced spanish medium add karo"); cafeAnswer("spanis ko large kar do");
cafeAnswer("cart clear karo"); cafeAnswer("haan");
t("pendingClear change ke sawal se jeet-ta hai: haan clear karta hai", cart.length===0, ids());
reset(); r=cafeAnswer("ek aur item recommend karo");
t("'ek aur item recommend' recommendation hi hai", cart.length===0&&/suggestion/.test(r.text), r.text.slice(0,70));
reset(); cafeAnswer("cappacino add karo"); r=cafeAnswer("quantity change kar do");
t("baghair tafseel change: misaalein deta hai, badalta nahi",
  ids()==="cafe-cappacino|0x1"&&/kya badlun/.test(r.text), r.text.slice(0,90));
r=cafeAnswer("cart dikhao");
t("cart summary change ki misaal bhi deta hai, free delivery ka waada nahi",
  /isko large kar do/.test(r.text)&&!/free/i.test(r.text), r.text.slice(0,160));
reset(); r=cafeAnswer("pickup hai?");
t("cafe ab bhi free delivery promise nahi karta", !/free/i.test(r.text), r.text.slice(0,80));

console.log("\\n"+pass+" passed, "+fail+" failed");
if(fail)process.exitCode=1;
`);
