/* Timings/Google + purana banner size (Adil 2026-12-20) */
const fs=require("fs"),path=require("path");const R=path.join(__dirname,"..");
global.window=global;
global.localStorage={_d:{},getItem(k){return this._d[k]||null},setItem(k,v){this._d[k]=v},removeItem(k){delete this._d[k]}};
global.sessionStorage=global.localStorage;
global.document={addEventListener(){},querySelectorAll:()=>[],querySelector:()=>null,getElementById:()=>null,
 createElement:()=>({style:{},classList:{add(){},remove(){},toggle(){}},setAttribute(){},append(){},querySelector:()=>null}),
 body:{dataset:{},append(){}},hidden:false};
global.matchMedia=()=>({matches:false});global.addEventListener=()=>{};
global.location={hash:"",search:""};global.requestAnimationFrame=f=>f();
global.__f={};["index.html","cafe.html","reviews.html","contact.html","checkout.html","assets/style.css"].forEach(f=>global.__f[f]=fs.readFileSync(path.join(R,f),"utf8"));
const src=["assets/menu-data.js","assets/app.js","assets/cafe.js"].map(f=>fs.readFileSync(path.join(R,f),"utf8")).join("\n");
eval(src+`
let pass=0,fail=0;const t=(n,c,x)=>{if(c){pass++;console.log("  ok  "+n)}else{fail++;console.log("FAIL  "+n+(x!==undefined?" -> "+JSON.stringify(x):""))}};
const F=global.__f;
t("12pm restaurant khula, delivery nahi",fdStatusFor(720).restaurant&&!fdStatusFor(720).delivery,fdStatusFor(720));
t("8pm dono khule",fdStatusFor(1200).restaurant&&fdStatusFor(1200).delivery);
t("12:30am dono khule",fdStatusFor(30).restaurant&&fdStatusFor(30).delivery);
t("1am band",!fdStatusFor(60).restaurant);
t("9am band, 11am khulega",/opens at 11am/.test(fdStatusFor(540).text));
t("11am khul gaya",fdStatusFor(660).restaurant);t("4pm delivery shuru",fdStatusFor(960).delivery);
t("PKT minutes",fdPktMinutes(new Date("2026-12-20T15:00:00Z"))===1200,fdPktMinutes(new Date("2026-12-20T15:00:00Z")));
let a=answerRich("timings kya hain?").text;t("bot timings sahi",a.includes("11am")&&a.includes("4pm")&&a.includes("1am"),a);
a=answerRich("delivery kis time tak hoti hai?").text;t("bot delivery timing",a.includes("4pm"),a);
a=answerRich("google reviews kitne hain?").text;t("bot reviews 4.0/248, fake nahi",a.includes("4.0")&&a.includes("248"),a);
a=answerRich("directions bhejo, rasta kya hai?").text;t("bot directions maps",a.includes("google.com/maps/dir"),a);
a=answerRich("delivery free hai?").text;t("bot delivery jawab + timing, free waada nahi, charges confirm",a.includes("4pm")&&!/free hai|Free Home/i.test(a)&&/charges/.test(a),a);
cart=[];a=answerRich("2 zinger add karo").text;t("order ab bhi exact, roka nahi",cart.length===1&&cart[0].qty===2,cart);
t("home short timing + Google reviews ek line, baaki marked blocks gaye",F["index.html"].includes('data-open-status="short"')&&F["index.html"].includes('class="googleRow homeReviews"')&&F["index.html"].includes("<b>4.0</b>")&&!F["index.html"].includes('id="orderToggleNote"'));
t("short status teeno halat",fdStatusFor(1200).short==="Open \u00b7 11am\u20131am \u00b7 Delivery 4pm\u20131am"&&/Delivery from 4pm$/.test(fdStatusFor(720).short)&&/^Closed/.test(fdStatusFor(540).short),fdStatusFor(720));
t("checkout par address+timings+payment saaf",F["checkout.html"].includes("45-Commercial Building, Mall Road")&&F["checkout.html"].includes("4pm")&&F["checkout.html"].includes("COD nahi"));
t("reviews footer/reviews page mein wohi",F["index.html"].includes("248 Google reviews")&&F["reviews.html"].includes("248"));
t("schema openingHours 11-01",F["index.html"].includes('"opens": "11:00"')||F["index.html"].includes('"opens":"11:00"')||F["index.html"].includes("11:00"));
t("reviews asal link, fake text nahi",F["reviews.html"].includes("248")&&F["reviews.html"].includes("google.com/maps")&&!/five-star|Best burger in Lahore/i.test(F["reviews.html"]));
t("contact timings+directions",F["contact.html"].includes("11am")&&F["contact.html"].includes("maps/dir"));
t("checkout status, order button wohi",F["checkout.html"].includes("data-open-status")&&F["checkout.html"].includes("Send order on WhatsApp"));
t("cafe par restaurant timings NAHI",!F["cafe.html"].includes("data-open-status")&&!F["cafe.html"].includes("Home Delivery <b>4pm"));
t("slider MEG same size laptop: poori chaudai, 36.5vw ratio",F["assets/style.css"].includes("height:clamp(400px,36.5vw,720px)")&&F["assets/style.css"].includes(".top5 .wrap{max-width:none;padding:0 16px}"));
t("slider mobile compact 206",F["assets/style.css"].includes(".top5Frame .top5Slide{height:206px}"));
t("cards wohi 2/row mobile",F["assets/style.css"].includes("grid-template-columns:repeat(2,1fr);gap:12px"));
console.log("\\n"+pass+" passed, "+fail+" failed");if(fail)process.exit(1);
`);
