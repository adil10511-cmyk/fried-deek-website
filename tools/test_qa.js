/* QA regression tests (2026-12-18). Run: node tools/test_qa.js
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
const reset=()=>{cart=[];CAFE_CTX.pendingClear=false;CTX.pendingClear=false;destTouched=false};
let r;

console.log("\\n== corrupt cart ==");
t("non-array -> empty", sanitiseCart("junk").length===0 && sanitiseCart(null).length===0 && sanitiseCart({}).length===0);
cart=sanitiseCart([{id:"zinger-burger",v:0,qty:2},{id:"zinger-burger",v:0,qty:3},
 {id:"nope",v:0,qty:1},{id:"zinger-burger",v:9,qty:1},{id:"stuff-chicken",v:0,qty:1},
 {id:"crown-crust",v:0,qty:-5},{id:"crown-crust",v:0,qty:"abc"},null,"x",
 {id:"crown-crust",v:1,qty:999},{id:"cafe-espresso",v:0,qty:2.7},{id:"zinger-burger",v:"0",qty:0}]);
t("dups merged, bad dropped, qty int 1-50", ids()==="cafe-espresso|0x2,crown-crust|1x50,zinger-burger|0x5", ids());
t("badge count correct", cart.reduce((a,c)=>a+c.qty,0)===57 && cartTotal()>0);

console.log("\\n== removal never over-deletes ==");
reset(); addToCartById("crown-crust",0); addToCartById("chicken-tikka",0);
r=answerRich("pizza hata do");
t("generic pizza, 2 types: asks, removes nothing", cart.length===2 && /konsi hataun/.test(r.text), r.text.slice(0,120));
reset(); addToCartById("loaded-fries",0); addToCartById("regular-fries",0);
answerRich("fries hata do"); t("generic fries, 2 types: nothing removed", cart.length===2, ids());
reset(); addToCartById("bottle-300ml",0); addToCartById("bottle-500ml",0);
answerRich("bottle hata do"); t("generic bottle, 2 types: nothing removed", cart.length===2, ids());
reset(); addToCartById("crown-crust",0); addToCartById("zinger-burger",0);
answerRich("pizza hata do"); t("generic pizza, 1 type: that one removed", ids()==="zinger-burger|0x1", ids());
reset(); addToCartById("crown-crust",0); addToCartById("crown-crust",1);
answerRich("crown crust large hata do"); t("crown large only", ids()==="crown-crust|0x1", ids());
reset(); addToCartById("zinger-burger",0,3);
answerRich("ek zinger hata do"); t("ek zinger from x3 leaves 2", ids()==="zinger-burger|0x2", ids());
reset(); addToCartById("zinger-burger",0,3);
answerRich("zinger hata do"); t("no qty stated: whole line", cart.length===0, ids());
reset(); addToCartById("cafe-espresso",0,3);
cafeAnswer("ek espresso hata do"); t("cafe: ek espresso leaves 2", ids()==="cafe-espresso|0x2", ids());
reset(); addToCartById("cafe-spanish-latte-iced",0); addToCartById("cafe-spanish-latte-iced",1);
cafeAnswer("iced spanish large hata do"); t("cafe: large only", ids()==="cafe-spanish-latte-iced|0x1", ids());

console.log("\\n== negation / greeting / address / pendingClear ==");
for(const m of ["zinger nahi chahiye","zinger add mat karo","dont add zinger","don't add zinger","mujhe zinger nahi chahiye"]){
 reset(); answerRich(m); t("Deeky negation: "+m, cart.length===0, ids())}
for(const m of ["espresso nahi chahiye","espresso add mat karo","dont add espresso"]){
 reset(); cafeAnswer(m); t("Cafe negation: "+m, cart.length===0, ids())}
reset(); answerRich("hi zinger add karo"); t("greeting+order adds", ids()==="zinger-burger|0x1", ids());
reset(); cafeAnswer("hi espresso add karo"); t("cafe greeting+order adds", ids()==="cafe-espresso|0x1", ids());
reset(); r=answerRich("address kya hai?");
t("address gives location, adds nothing", /Mall Road/.test(r.text) && cart.length===0, r.text.slice(0,90));
reset(); addToCartById("zinger-burger",0); CTX.pendingClear=true;
answerRich("look"); t("'look' does not clear (word boundary)", cart.length===1, ids());
reset(); addToCartById("zinger-burger",0); CTX.pendingClear=true;
r=answerRich("menu dikhao");
t("non-yes/no request answered, cart kept", cart.length===1 && /items|Burgers|menu/i.test(r.text), r.text.slice(0,90));
reset(); addToCartById("zinger-burger",0); CTX.pendingClear=true;
answerRich("ok"); t("'ok' still clears", cart.length===0);
reset(); addToCartById("cafe-espresso",0); CAFE_CTX.pendingClear=true;
cafeAnswer("look"); t("cafe 'look' does not clear", cart.length===1, ids());

console.log("\\n== size leakage / budget comma ==");
reset(); answerRich("crown crust large fries add karo");
t("crown large, fries NOT large", ids()==="crown-crust|1x1,regular-fries|0x1", ids());
reset(); answerRich("small chicken tikka large fries add karo");
t("small tikka, large fries", ids()==="chicken-tikka|0x1,regular-fries|1x1", ids());
reset(); answerRich("zinger large fries add karo");
t("zinger has no size, so fries large", ids()==="regular-fries|1x1,zinger-burger|0x1", ids());
reset(); answerRich("large fries aur crown crust add karo");
t("large fries, crown regular", ids()==="crown-crust|0x1,regular-fries|1x1", ids());
reset(); cafeAnswer("iced spanish large sprinkle donut add karo");
t("cafe large stays with the latte", ids()==="cafe-spanish-latte-iced|1x1,cafe-sprinkle-donut|0x1", ids());
reset(); r=answerRich("1,000 ke andar kya hai?");
t("budget 1,000 parsed", /1,000/.test(r.text) && r.items.length>0 && r.items.every(i=>i.variants[0][1]<=1000), r.text.slice(0,90));
reset(); r=cafeAnswer("1,000 ke andar kya hai?");
t("cafe budget 1,000 parsed", /1,000/.test(r.text) && r.items.length>0, r.text.slice(0,90));

console.log("\\n== mixed cart honesty ==");
reset(); addToCartById("cafe-espresso",0); addToCartById("zinger-burger",0);
r=answerRich("cart dikhao");
t("mixed cart summary: no free-delivery promise", !/Free Home Delivery/.test(r.text) && /confirm/.test(r.text), r.text);
reset(); addToCartById("cafe-espresso",0); r=answerRich("zinger add karo");
t("add with cafe in cart: no free promise", !/Free Home Delivery/.test(r.text), r.text);
reset(); r=answerRich("zinger add karo");
t("food-only: home delivery timing, free ka waada nahi", /Home Delivery 4pm/.test(r.text)&&!/Free/.test(r.text), r.text.slice(0,160));
const mixed=[{id:"cafe-espresso",v:0,qty:1}];
t("cafe pickup payment = Cash at Pickup (confirm)",
  /Cash at Pickup \\(please confirm\\)/.test(orderMessage({name:"Adil",phone:"0308-1112238",orderType:"pickup"},"cafe",mixed)));
t("cafe delivery payment = Cash on Delivery (confirm)",
  /Cash on Delivery \\(please confirm\\)/.test(orderMessage({name:"Adil",phone:"0308-1112238",orderType:"delivery",address:"House 1, Mall Road"},"cafe",mixed)));

console.log("\\n== checkout validation ==");
const lines=[{id:"zinger-burger",v:0,qty:1}];
const good={name:"  Adil  ",phone:"0308-1112238",orderType:"delivery",address:"House 1, Anarkali",notes:"  kam spicy "};
t("valid order, trimmed", validateOrder(good,lines).ok && validateOrder(good,lines).details.name==="Adil"
  && validateOrder(good,lines).details.notes==="kam spicy");
t("+92 phone", validateOrder({...good,phone:"+92 308 1112238"},lines).ok);
t("landline allowed", validateOrder({...good,phone:"042-37244411"},lines).ok);
t("abc phone rejected", !validateOrder({...good,phone:"abc"},lines).ok);
t("short phone rejected", !validateOrder({...good,phone:"0300"},lines).ok);
t("1-letter name rejected", validateOrder({...good,name:" A "},lines).field==="name");
t("short delivery address rejected", validateOrder({...good,address:"Lahore"},lines).field==="address");
t("pickup needs no address", validateOrder({...good,orderType:"pickup",address:""},lines).ok);
t("empty cart blocked", !validateOrder(good,[]).ok);
t("notes capped 300", validateOrder({...good,notes:"x".repeat(500)},lines).details.notes.length===300);

console.log("\\n== destination note matches selected ==");
(()=>{const mk=v=>({value:v,checked:v==="restaurant",
   closest:()=>({classList:{toggle(){}}})});
 const radios=[mk("restaurant"),mk("cafe")];
 const els={destNote:{textContent:""},orderBtn:{textContent:""}};
 const q=document.querySelector,qa=document.querySelectorAll,g=document.getElementById;
 document.querySelectorAll=s=>s.includes("dest")?radios:[];
 document.querySelector=s=>s.includes("dest")?radios.find(x=>x.checked):null;
 document.getElementById=id=>els[id]||null;
 reset(); cart=[{id:"cafe-espresso",v:0,qty:1}]; destTouched=true; syncDestination();
 t("cafe cart + restaurant chosen: note says so", /aapne Fried Deek/.test(els.destNote.textContent), els.destNote.textContent);
 cart=[{id:"zinger-burger",v:0,qty:1}]; radios[0].checked=false; radios[1].checked=true; syncDestination();
 t("food cart + cafe chosen: note says so", /aapne Fredez Cafe/.test(els.destNote.textContent), els.destNote.textContent);
 document.querySelector=q;document.querySelectorAll=qa;document.getElementById=g; reset()})();

console.log("\\n== search + static pages ==");
t("accents/spaces", normalizeSearch("  \\u00c9clair  ")==="eclair");
t("cappuccino synonym", normalizeSearch("Cappuccino")==="cappacino");
t("cheesecake synonym", normalizeSearch("cheesecake")==="cheese cake");
const read=f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8");
const h404=read("404.html");
t("404 root-absolute links/assets", h404.includes('href="/menu.html"') && h404.includes('src="/assets/app.js"')
  && !/href="(menu|index|assets|favicon)/.test(h404) && !/src="assets/.test(h404));
t("404+checkout noindex", /noindex/.test(h404) && /noindex/.test(read("checkout.html")));
t("sitemap has no checkout", !read("sitemap.xml").includes("checkout"));
t("no Rs. 000 on menu", !read("menu.html").includes("Rs. 000") && read("menu.html").includes("Coming Soon"));
t("noscript loader hide, both sites", read("index.html").includes("<noscript>") && read("cafe.html").includes("<noscript>"));
t("search no-results box, both menus", read("menu.html").includes('id="searchEmpty"') && read("cafe.html").includes('id="searchEmpty"'));
t("illustrative line, maps, mobile tel", read("index.html").includes("Khane ki tasveerein numaishi hain")
  && read("contact.html").includes("google.com/maps") && read("contact.html").includes("tel:+923081112238")
  && read("checkout.html").includes("google.com/maps") && read("cafe.html").includes("google.com/maps"));
t("chat foot joke gone", !read("index.html").includes("latka hai"));
t("notes maxlength + form error", read("checkout.html").includes('id="notes" name="notes" rows="2" maxlength="300"')
  && read("checkout.html").includes('id="formError"'));
const vc=JSON.parse(read("vercel.json"));
t("vercel redirects /menu /cafe", vc.redirects.some(x=>x.source==="/menu"&&x.destination==="/menu.html")
  && vc.redirects.some(x=>x.source==="/cafe"));
t("private files ignored", ["PRICE-PACKAGES.md","OWNER-SCRIPT.md","PENDING-ORDER-PANEL.md","preview/","images/*-src/"]
  .every(x=>read(".gitignore").includes(x)&&read(".vercelignore").includes(x)));
t("CSS: mobile cats clear header + loader failsafe",
  read("assets/style.css").includes("var(--header-h,120px)") && read("assets/cafe.css").includes("var(--header-h,125px)") && read("assets/app.js").includes("syncHeaderHeight")
  && read("assets/style.css").includes("loaderFailsafe") && read("assets/cafe.css").includes("loaderFailsafe"));

console.log("\\n"+pass+" passed, "+fail+" failed");
if(fail)process.exitCode=1;
`);
