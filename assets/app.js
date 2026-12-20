const WA="923081112238";            /* Fried Deek restaurant WhatsApp */
const WA_CAFE="923014112444";       /* Fredez Cafe cell / WhatsApp */
/* items() stays RESTAURANT-ONLY on purpose: Deeky's strict parser, budget and
   recommendations must never see cafe items (regression-safe). The cart looks
   items up through byId()/allItems(), so one cart can hold food + cafe. */
const items=()=> (window.MENU||[]).flatMap(c=>c.items.map(i=>({...i,cat:c.name,catId:c.id,site:"restaurant"})));
const cafeItems=()=> (window.CAFE_MENU||[]).flatMap(c=>c.items.map(i=>({...i,cat:c.name,catId:c.id,site:"cafe"})));
const allItems=()=>[...items(),...cafeItems()];
const byId=id=>allItems().find(i=>i.id===id);
const isCafeId=id=>String(id||"").startsWith("cafe-");
const rs=n=>"Rs. "+Number(n).toLocaleString("en-PK");
/* corrupt / old / hand-edited fd_cart must never crash the site: keep only
   real, orderable items, valid variants, integer qty 1-50, duplicates merged */
function sanitiseCart(raw){
 if(!Array.isArray(raw))return[];
 const out=[];
 for(const c of raw){
  if(!c||typeof c!=="object")continue;
  const it=byId(c.id); if(!it||it.comingSoon)continue;
  const v=Number(c.v);
  if(!Number.isInteger(v)||!it.variants[v]||!it.variants[v][1])continue;
  let qty=Math.floor(Number(c.qty));
  if(!Number.isFinite(qty)||qty<1)continue; qty=Math.min(50,qty);
  const f=out.find(x=>x.id===it.id&&x.v===v);
  f?f.qty=Math.min(50,f.qty+qty):out.push({id:it.id,v,qty})}
 return out}
let cart=[]; try{cart=sanitiseCart(JSON.parse(localStorage.getItem("fd_cart")||"[]"))}catch(e){cart=[]}
try{localStorage.setItem("fd_cart",JSON.stringify(cart))}catch(e){}
const save=()=>{localStorage.setItem("fd_cart",JSON.stringify(cart));renderCount()};
function renderCount(){const n=cart.reduce((a,c)=>a+c.qty,0);document.querySelectorAll("[data-cart-count]").forEach(e=>e.textContent=n); if(typeof renderCartBar==="function")renderCartBar()}
/* Dusre page/tab par cart clear ho aur customer back aaye (bfcache) to is
   page ki purani cart atki reh jati thi -- localStorage se taza cart lo,
   pill/badge/checkout sab foran sync. */
function reloadCart(){try{cart=sanitiseCart(JSON.parse(localStorage.getItem("fd_cart")||"[]"))}catch(e){}
 renderCount(); if(typeof renderCart==="function")renderCart()}
function toast(t){let e=document.querySelector(".toast");if(!e){e=document.createElement("div");e.className="toast";document.body.append(e)}e.className="toast";e.textContent=t;e.classList.add("show");clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove("show"),1800)}
/* selective removal (Adil: main khud select karun kya remove ho, kya nahi) */
const cartKey=c=>c.id+"|"+c.v;
let cartSelected=new Set();
function toastUndo(t,snapshot){let e=document.querySelector(".toast");
 if(!e){e=document.createElement("div");document.body.append(e)}
 e.className="toast hasUndo show"; e.textContent="";
 const span=document.createElement("span"); span.textContent=t;
 const b=document.createElement("button"); b.type="button"; b.textContent="Undo";
 b.onclick=()=>{cart=snapshot; cartSelected.clear(); save(); renderCart();
  e.classList.remove("show"); toast("Wapas aa gaya")};
 e.append(span,b); clearTimeout(e._t);
 e._t=setTimeout(()=>e.classList.remove("show"),5200)}
function removeCartLines(keys){
 const before=cart.map(c=>({...c}));
 const removed=cart.filter(c=>keys.includes(cartKey(c)));
 if(!removed.length)return removed;
 cart=cart.filter(c=>!keys.includes(cartKey(c)));
 keys.forEach(k=>cartSelected.delete(k)); save(); renderCart();
 const n=removed.reduce((a,c)=>a+c.qty,0);
 toastUndo(n+" item"+(n>1?"s":"")+" removed",before);
 return removed}
document.addEventListener("click",e=>{
 const b=e.target.closest("[data-add]"); if(b){const card=b.closest(".card"),sel=card&&card.querySelector(".sizeSel");
  const id=b.dataset.add,v=sel?+sel.value:+(b.dataset.variant||0);const it=byId(id);
  if(!it||it.comingSoon||!it.variants[v][1])return;
  const found=cart.find(c=>c.id===id&&c.v===v); found?found.qty=Math.min(50,found.qty+1):cart.push({id,v,qty:1}); save();
  toast(it.name+" ("+it.variants[v][0]+") added to cart"); flyToCart(card); if(window.__deekyCelebrate)setTimeout(window.__deekyCelebrate,650); return;}
 const q=e.target.closest("[data-qty]"); if(q){const i=+q.dataset.index; if(!cart[i])return; cart[i].qty=Math.min(50,cart[i].qty+ +q.dataset.qty); if(cart[i].qty<1)cart.splice(i,1); save(); renderCart();}
 const rm=e.target.closest("[data-remove]"); if(rm){removeCartLines([rm.dataset.remove]); return;}
 if(e.target.closest("[data-remove-selected]")){removeCartLines([...cartSelected]); return;}
 if(e.target.closest("[data-sel-none]")){cartSelected.clear(); renderCart(); return;}
 if(e.target.closest(".menuBtn"))document.querySelector("nav").classList.toggle("open");
});
function cartTotal(){return cart.reduce((a,c)=>{const i=byId(c.id);return i?a+i.variants[c.v][1]*c.qty:a},0)}
function renderCart(){const box=document.getElementById("cartItems");if(!box)return;
 cart=cart.filter(c=>byId(c.id)&&byId(c.id).variants[c.v]);
 cartSelected=new Set([...cartSelected].filter(k=>cart.some(c=>cartKey(c)===k)));
 if(!cart.length){box.innerHTML=`<div class="notice">Your cart is empty. <a href="menu.html"><b>Fried Deek menu \u2192</b></a> &nbsp; <a href="cafe.html"><b>Fredez Cafe \u2192</b></a></div>`}
 else{
  const n=cartSelected.size;
  const bar=`<div class="selBar"><label class="selAll"><input type="checkbox" data-sel-all ${n===cart.length?"checked":""}> Select all</label>`+
   (n?`<span class="selActions"><button type="button" data-sel-none>None</button>`+
      `<button type="button" class="removeSel" data-remove-selected>Remove selected (${n})</button></span>`
     :`<small>Tick items to remove only those</small>`)+`</div>`;
  box.innerHTML=bar+cart.map((c,i)=>{const it=byId(c.id),v=it.variants[c.v],k=cartKey(c);
   return `<div class="cartItem${cartSelected.has(k)?" picked":""}">
    <input type="checkbox" class="cartCheck" data-sel="${k}" ${cartSelected.has(k)?"checked":""} aria-label="Select ${it.name} to remove">
    <div class="cartInfo"><b>${it.name}</b>${it.site==="cafe"?' <span class="siteBadge cafe">Fredez Cafe</span>':' <span class="siteBadge">Fried Deek</span>'}<br><small>${v[0]} \u00b7 ${rs(v[1])}</small></div>
    <div class="qty"><button aria-label="Decrease" data-qty="-1" data-index="${i}">\u2212</button><b>${c.qty}</b><button aria-label="Increase" data-qty="1" data-index="${i}">+</button></div>
    <b class="cartLine">${rs(v[1]*c.qty)}</b>
    <button type="button" class="cartRemove" data-remove="${k}" aria-label="Remove ${it.name} from cart" title="Remove">\u2715</button></div>`}).join("")}
 const t=document.getElementById("cartTotal"); if(t)t.textContent=rs(cartTotal());
 if(typeof syncDestination==="function")syncDestination();
}
document.addEventListener("change",e=>{
 const c=e.target.closest("[data-sel]");
 if(c){c.checked?cartSelected.add(c.dataset.sel):cartSelected.delete(c.dataset.sel); renderCart(); return}
 if(e.target.closest("[data-sel-all]")){
  cartSelected=e.target.checked?new Set(cart.map(cartKey)):new Set(); renderCart()}});

/* ---- ⋮ three-dots cart menu (header on every page + checkout order box) ----
   Clear cart always asks first, so a tap can never wipe the order by accident. */
function cartDotsMenu(extra){
 const wrap=document.createElement("span"); wrap.className="cartMenuWrap";
 wrap.innerHTML='<button type="button" class="cartDots" aria-label="Cart options" '+
  'aria-haspopup="menu" aria-expanded="false">&#8942;</button><span class="cartMenu" role="menu" hidden></span>';
 const btn=wrap.querySelector(".cartDots"),menu=wrap.querySelector(".cartMenu");
 function close(){menu.hidden=true;btn.setAttribute("aria-expanded","false")}
 function show(confirming){
  const n=cart.reduce((a,c)=>a+c.qty,0);
  menu.innerHTML="";
  const add=(label,fn,cls)=>{const b=document.createElement("button");b.type="button";
   b.setAttribute("role","menuitem");b.textContent=label;if(cls)b.className=cls;
   b.onclick=e=>{e.stopPropagation();fn()};menu.append(b);return b};
  if(confirming){
   const head=document.createElement("span");head.className="cartMenuHead";
   head.textContent="Sab "+n+" items hata dun?";menu.append(head);
   add("Haan, clear karo",()=>{clearCart();close();toast("Cart clear ho gayi");bounceCart()},"danger");
   add("Nahi, rehne do",close);
  }else{
   const clear=add(n?"Clear cart ("+n+" items)":"Cart khaali hai",()=>{if(cart.length)show(true)},"danger");
   clear.disabled=!n;
   extra.forEach(([label,href])=>add(label,()=>{close();location.href=href}))}
  menu.hidden=false;btn.setAttribute("aria-expanded","true")}
 btn.onclick=e=>{e.stopPropagation();
  document.querySelectorAll(".cartMenu").forEach(m=>{if(m!==menu)m.hidden=true});
  menu.hidden?show(false):close()};
 document.addEventListener("click",e=>{if(!wrap.contains(e.target))close()});
 document.addEventListener("keydown",e=>{if(e.key==="Escape")close()});
 return wrap}
function initCartMenus(){
 const link=document.getElementById("cartLink");
 const onCafe=typeof document!=="undefined"&&document.body&&document.body.dataset&&document.body.dataset.site==="cafe";
 if(link&&link.parentNode)link.after(cartDotsMenu(onCafe
  ?[["Checkout (cafe)","checkout.html?dest=cafe"],["Cafe menu","cafe.html#cafe-menu"],["Back to Restaurant","index.html"]]
  :[["Checkout","checkout.html"],["Menu dekhein","menu.html"],["Fredez Cafe","cafe.html"]]));
 const box=document.getElementById("cartItems");
 if(box){const bar=document.createElement("div");bar.className="cartBar";
  bar.innerHTML="<b>Your items</b>";
  bar.append(cartDotsMenu([["Continue shopping","menu.html"],["Fredez Cafe","cafe.html"],["Meals & Combos","deals.html"]]));
  box.before(bar)}}
/* ---- menu search + category tabs (smooth filter) ---- */
let activeFilter="all";
/* accents, extra spaces, word order and common spellings all match:
   "eclair" finds Éclair, "cappuccino" finds the printed Cappacino */
function normalizeSearch(x){return String(x||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"")
 .toLowerCase().replace(/\bcappuccino\b/g,"cappacino").replace(/\bcheesecake\b/g,"cheese cake")
 .replace(/\bdoughnuts?\b/g,"donut").replace(/\bparatha\b/g,"pratha")
 .replace(/\bkebab\b/g,"kabab").replace(/\bzingar\b/g,"zinger")
 .replace(/\s+/g," ").trim()}
function applyFilter(){const tokens=normalizeSearch(document.getElementById("menuSearch")?.value||"")
   .split(" ").filter(Boolean);
 let visible=0;
 document.querySelectorAll("[data-cat-section]").forEach(sec=>{
  const showCat=activeFilter==="all"||sec.dataset.catSection===activeFilter; let any=false;
  sec.querySelectorAll("[data-search]").forEach(c=>{
   if(c._searchText===undefined)c._searchText=normalizeSearch(c.dataset.search);
   const ok=showCat&&tokens.every(w=>c._searchText.includes(w));
   c.style.display=ok?"":"none"; if(ok){any=true;visible++;c.classList.add("in")}});
  sec.classList.toggle("sectionOut",!any); if(any){sec.classList.remove("popIn");void sec.offsetWidth;sec.classList.add("popIn")}});
 const empty=document.getElementById("searchEmpty");
 if(empty)empty.hidden=visible>0}
const search=document.getElementById("menuSearch");
if(search)search.addEventListener("input",applyFilter);
document.getElementById("searchClear")?.addEventListener("click",()=>{
 if(search)search.value=""; activeFilter="all";
 document.querySelectorAll("[data-filter]").forEach(x=>x.classList.toggle("active",x.dataset.filter==="all"));
 applyFilter()});
document.querySelectorAll("[data-filter]").forEach(t=>t.addEventListener("click",()=>{
 document.querySelectorAll("[data-filter]").forEach(x=>x.classList.remove("active"));
 t.classList.add("active"); activeFilter=t.dataset.filter; applyFilter();}));
/* size selector updates the shown price */
document.addEventListener("change",e=>{const sel=e.target.closest(".sizeSel"); if(!sel)return;
 const card=sel.closest(".card"),it=byId(card.querySelector("[data-add]").dataset.add);
 const el=card.querySelector("[data-price]"); if(el&&it)el.textContent=rs(it.variants[+sel.value][1]);});
/* ---- checkout destination: cafe OR restaurant WhatsApp (customer chooses) ----
   Default is sensible, never hidden: checkout.html?dest=cafe (every cafe order
   button) wins; otherwise a cart containing cafe items defaults to the cafe,
   a food-only cart to the restaurant. Touching a radio stops auto-switching. */
const DESTINATIONS={
 cafe:{key:"cafe",wa:WA_CAFE,name:"Fredez Cafe",display:"0301-4112444"},
 restaurant:{key:"restaurant",wa:WA,name:"Fried Deek",display:"0308-1112238"}};
function defaultDestination(lines){
 lines=lines||cart;
 return lines.some(c=>isCafeId(c.id))?"cafe":"restaurant"}
function urlDestination(){
 try{const d=new URLSearchParams(location.search).get("dest");
  return DESTINATIONS[d]?d:null}catch(e){return null}}
let destTouched=false;
function chosenDestination(){
 const r=typeof document!=="undefined"&&document.querySelector('input[name="dest"]:checked');
 return (r&&DESTINATIONS[r.value])?r.value:(urlDestination()||defaultDestination())}
function syncDestination(){
 if(typeof document==="undefined")return;
 const radios=[...document.querySelectorAll('input[name="dest"]')];
 if(!radios.length)return;
 if(!destTouched){const want=urlDestination()||defaultDestination();
  radios.forEach(r=>r.checked=r.value===want)}
 const hasCafe=cart.some(c=>isCafeId(c.id)),hasFood=cart.some(c=>!isCafeId(c.id));
 const d=DESTINATIONS[chosenDestination()];
 radios.forEach(r=>r.closest(".destOpt")?.classList.toggle("picked",r.checked));
 const note=document.getElementById("destNote");
 if(note)note.textContent=!cart.length
  ? "Order kahan bhejna hai, aap khud chunein."
  : hasCafe&&hasFood
   ? "Mixed cart hai (cafe + restaurant) \u2014 pura order ek hi WhatsApp par jayega: "+d.name+" "+d.display+". Badalna ho to upar doosra option chunein."
   : hasCafe ? (d.key==="cafe"
      ? "Cafe items hain, is liye Fredez Cafe ("+d.display+") chuna hua hai."
      : "Cafe items hain, lekin aapne "+d.name+" ("+d.display+") chuna hai — pura order wahin jayega.")
   : (d.key==="restaurant"
      ? "Restaurant items hain, is liye Fried Deek ("+d.display+") chuna hua hai."
      : "Restaurant items hain, lekin aapne "+d.name+" ("+d.display+") chuna hai — pura order wahin jayega.");
 const btn=document.getElementById("orderBtn");
 if(btn)btn.textContent="Order on WhatsApp \u2192 "+d.name+" "+d.display}
document.addEventListener("change",e=>{
 if(e.target&&e.target.name==="dest"){destTouched=true;syncDestination()}});
/* ---- order type: Home Delivery OR Pickup (customer chooses) ----
   Delivery needs an address; pickup hides it (not required), shows the
   branch address and an optional pickup time. No delivery charge is
   invented and totals never change. Choice is remembered on this phone. */
const PICKUP_ADDRESS="45-Commercial Building, Mall Road, Near Anarkali, Lahore";
function chosenOrderType(){
 const r=typeof document!=="undefined"&&document.querySelector('input[name="orderType"]:checked');
 return r&&r.value==="pickup"?"pickup":"delivery"}
function syncOrderType(){
 if(typeof document==="undefined")return;
 const radios=[...document.querySelectorAll('input[name="orderType"]')];
 if(!radios.length)return;
 const type=chosenOrderType(),pickup=type==="pickup";
 radios.forEach(r=>r.closest(".orderTypeOpt")?.classList.toggle("picked",r.checked));
 const d=document.getElementById("deliveryFields"),p=document.getElementById("pickupFields");
 if(d)d.hidden=pickup; if(p)p.hidden=!pickup;
 const address=document.getElementById("address");
 if(address){address.required=!pickup; address.disabled=pickup}
 const time=document.getElementById("pickupTime");
 if(time)time.disabled=!pickup;
 const pay=document.getElementById("paymentNote");
 if(pay)pay.innerHTML=pickup
  ? "<b>Payment:</b> Pickup par bhi pehle online payment hai. Order WhatsApp par bhejein \u2014 hum account bhejenge, payment aur screenshot ke baad order confirm hoga."
  : "<b>Payment:</b> COD nahi hai. Order WhatsApp par bhejein \u2014 hum charges aur account bhejenge, online payment aur screenshot ke baad order confirm hoga.";
 try{localStorage.setItem("fd_order_type",type)}catch(e){}}
function initOrderType(){
 if(typeof document==="undefined")return;
 const radios=[...document.querySelectorAll('input[name="orderType"]')];
 if(!radios.length)return;
 let saved=null; try{saved=localStorage.getItem("fd_order_type")}catch(e){}
 if(saved==="pickup"||saved==="delivery")radios.forEach(r=>r.checked=r.value===saved);
 syncOrderType()}
document.addEventListener("change",e=>{
 if(e.target&&e.target.name==="orderType")syncOrderType()});
function orderMessage(details,destKey,lines){
 details=details||{}; lines=lines||cart;
 const d=DESTINATIONS[destKey]||DESTINATIONS[defaultDestination(lines)];
 const line=c=>{const i=byId(c.id),v=i.variants[c.v];
  return "\u2022 "+c.qty+" x "+i.name+" ("+v[0]+") \u2014 "+rs(v[1]*c.qty)};
 const cafe=lines.filter(c=>isCafeId(c.id)),food=lines.filter(c=>!isCafeId(c.id));
 const total=lines.reduce((a,c)=>{const i=byId(c.id);return i?a+i.variants[c.v][1]*c.qty:a},0);
 const body=(cafe.length&&food.length)
  ? ["\u2014 FREDEZ CAFE \u2014",...cafe.map(line),"","\u2014 FRIED DEEK \u2014",...food.map(line)]
  : lines.map(line);
 /* delivery charges confirm NAHI hain (Adil owner se pooch kar batayega,
    2026-12-20) -- free delivery ka koi waada nahi, charges WhatsApp par */
 const pickup=details.orderType==="pickup";
 const fulfilment=pickup
  ? "Pickup from: "+PICKUP_ADDRESS+"\nPlease confirm when my order will be ready."
  : cafe.length
   ? "Please confirm delivery, any charges and timings."
   : "Delivery: Home Delivery (4pm \u2013 1am) \u2014 please confirm my area and delivery charges";
 /* Adil 2026-12-20: delivery AUR pickup dono par pehle online payment,
    COD/cash nahi. Account website par nahi -- restaurant/cafe WhatsApp
    par bhejege, screenshot ke baad hi order confirm hoga. */
 const payment=pickup
  ? "Payment: Online payment first (no cash at pickup) \u2014 please send your account details. I will pay online and share the screenshot, then please confirm my order."
  : "Payment: Online payment first (no COD) \u2014 please confirm the delivery charges and send your account details. I will pay online and share the screenshot, then please confirm my order.";
 return ["Assalam-o-Alaikum "+d.name+"! I want to place an order"+
   (cafe.length&&food.length?" (Fredez Cafe + Fried Deek)":"")+":",
  "ORDER TYPE: "+(pickup?"PICKUP":"HOME DELIVERY"),"",
  ...body,"","Total: "+rs(total),fulfilment,payment,"",
  "Name: "+(details.name||""),"Phone: "+(details.phone||""),
  pickup
   ? "Pickup time: "+(details.pickupTime||"Please confirm on WhatsApp")
   : "Address: "+(details.address||""),
  (!pickup&&details.area)?"Area: "+details.area+" (delivery please confirm on WhatsApp)":"",
  details.notes?"Notes: "+details.notes:""].filter(Boolean).join("\n")}
function orderWhatsAppUrl(details,destKey,lines){
 const d=DESTINATIONS[destKey]||DESTINATIONS[defaultDestination(lines)];
 return "https://wa.me/"+d.wa+"?text="+encodeURIComponent(orderMessage(details,d.key,lines))}
/* tolerant Pakistani phone: 03xx-xxxxxxx, +92 3xx xxxxxxx, or a landline
   like 042-37244411. Letters and short numbers are rejected. */
function validPakistaniPhone(raw){
 const p=String(raw||"").replace(/[\s\-()]/g,"");
 return /^(\+92|92|0)?(3\d{9}|[2-9]\d{8,9})$/.test(p)}
function validateOrder(d,lines){
 d=d||{}; lines=lines||cart;
 const clean={name:String(d.name||"").trim().slice(0,60),
  phone:String(d.phone||"").trim(),address:String(d.address||"").trim().slice(0,300),
  pickupTime:String(d.pickupTime||"").trim().slice(0,60),
  notes:String(d.notes||"").trim().slice(0,300),area:String(d.area||"").trim().slice(0,80),
  orderType:d.orderType==="pickup"?"pickup":"delivery"};
 const bad=(field,message)=>({ok:false,field,message,details:clean});
 if(!lines.length)return bad(null,"Cart khaali hai — pehle menu se kuch add karein.");
 if(clean.name.length<2)return bad("name","Apna naam likhein (kam se kam 2 letters).");
 if(!validPakistaniPhone(clean.phone))
  return bad("phone","Phone number theek likhein, masalan 0308-1112238 ya +92 308 1112238.");
 if(clean.orderType==="delivery"&&clean.address.length<8)
  return bad("address","Delivery ka pura address likhein — house, street, area.");
 return {ok:true,details:clean}}
const form=document.getElementById("orderForm");
if(form)form.addEventListener("submit",e=>{e.preventDefault();
 const btn=document.getElementById("orderBtn"),err=document.getElementById("formError");
 if(btn&&btn.disabled)return;                 /* double-tap cannot send twice */
 const f=new FormData(form),type=chosenOrderType();
 const check=validateOrder({name:f.get("name"),phone:f.get("phone"),orderType:type,
  address:type==="delivery"?f.get("address"):"",
  pickupTime:type==="pickup"?f.get("pickupTime"):"",notes:f.get("notes"),area:type==="delivery"?savedArea():""});
 if(!check.ok){
  if(err){err.textContent=check.message;err.hidden=false}
  toast(check.message);
  if(check.field)document.getElementById(check.field)?.focus();
  return}
 if(err)err.hidden=true;
 if(btn)btn.disabled=true;
 const url=orderWhatsAppUrl(check.details,chosenDestination());
 const ok=document.getElementById("success"); if(ok)ok.classList.add("show");
 setTimeout(()=>{window.open(url,"_blank");
  setTimeout(()=>{ok&&ok.classList.remove("show"); if(btn)btn.disabled=false},1600)},650);});

/* ---- Deeky Pro: professional menu-trained assistant (no external AI API) ----
   Intents in English + Roman Urdu, fuzzy spelling, budget, compare, mood
   recommendations, cart actions, and short-term conversation context. */
const FIX={zingar:"zinger",zngr:"zinger",piza:"pizza",pizz:"pizza",burgar:"burger",burgr:"burger",
 paratha:"pratha",parata:"pratha",prata:"pratha",chiken:"chicken",chickn:"chicken",frise:"fries",
 frys:"fries",wngs:"wings",kabab:"kabab",kebab:"kabab",malie:"malai",cown:"crown",crwon:"crown",
 sandwitch:"sandwich",psta:"pasta",alfraido:"alfredo",nugget:"nuggets",comboo:"combo",sastta:"sasta",
 mehnga:"mehenga",prce:"price",qeemat:"price",qemat:"price",daam:"price",delevry:"delivery",
 krdo:"kardo",krna:"karna",krne:"karne",kr:"kar",chahyai:"chahiye",chahiya:"chahiye",chaiya:"chahiye",
 oky:"okay",oki:"okay",hn:"haan",thik:"theek",achha:"acha",accha:"acha",bhaiya:"bhai",plz:"please"};
const norm=s=>String(s).toLowerCase().replace(/(\d),(?=\d)/g,"$1").replace(/[^a-z0-9 ]/g," ").split(/\s+/)
 .map(w=>FIX[w]||w).join(" ").replace(/\s+/g," ").trim();
function lev(a,b){const m=a.length,n=b.length;if(Math.abs(m-n)>2)return 9;
 let p=[...Array(n+1).keys()];
 for(let i=1;i<=m;i++){const c=[i];
  for(let j=1;j<=n;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c}
 return p[n]}
/* ---- shared bot safety (Deeky + Fredez) ---- */
function isNegated(q){return /\b(nahi|nahin|na)\s+(chahiye|chaiye|chahye|karo|karna|daalo|dalo|add)\b/.test(q)
 ||/\b(add|daal|dal|cart|order|shamil|clear)\s+(mat|nahi|nahin|na)\b/.test(q)
 ||/\bmat\s+(karo|karna|daalo|dalo|dal|add|bhejo)\b/.test(q)
 ||/\b(dont|don t|do not|never|no)\s+(add|order|put|clear)\b/.test(q)
 ||/\bnahi chahiye\b/.test(q)}
/* word boundaries matter: "look" is not "ok". Neither yes nor no -> null,
   and the caller then answers the new request instead of swallowing it. */
function pendingClearDecision(q){
 if(/\b(nahi|nahin|no|rehne|cancel|mat)\b/.test(q))return "no";
 if(/\b(haan|han|yes|clear|sure|ok|okay)\b/.test(q)||/\bkar do\b/.test(q))return "yes";
 return null}
const SIZE_WORDS=new Set("small regular large medium bara bari big chhota chota chhoti mayo double single".split(" "));
function canUseSize(it,word){
 if(!it)return true;                          /* ambiguous cafe mention */
 const w={bara:"large",bari:"large",big:"large",chhota:"small",chota:"small",chhoti:"small"}[word]||word;
 return it.variants.some(v=>norm(v[0]).split(" ").includes(w))}
/* A size word BETWEEN two items belongs to one of them, never both:
   "crown crust large fries" = large Crown, regular fries;
   "small chicken tikka large fries" = tikka already sized, so large fries. */
function localTexts(seg,hits){
 const texts=hits.map(()=>"");
 if(!hits.length)return texts;
 texts[0]+=seg.slice(0,hits[0].start);
 texts[hits.length-1]+=" "+seg.slice(hits[hits.length-1].end);
 for(let i=0;i<hits.length-1;i++){
  const zone=seg.slice(hits[i].end,hits[i+1].start);
  const prev=byId(hits[i].id),next=byId(hits[i+1].id);
  const prevSized=texts[i].trim().split(/\s+/).some(w=>SIZE_WORDS.has(w)&&canUseSize(prev,w));
  let sizeSeen=0;
  for(const w of zone.trim().split(/\s+/).filter(Boolean)){
   if(!SIZE_WORDS.has(w)){texts[i]+=" "+w;texts[i+1]+=" "+w;continue}
   sizeSeen++;
   if(sizeSeen===1&&!prevSized&&canUseSize(prev,w))texts[i]+=" "+w;
   else if(canUseSize(next,w))texts[i+1]+=" "+w;
   else texts[i]+=" "+w}}
 return texts.map(t=>t.replace(/\s+/g," ").trim())}
function pickVariant(it,local){
 let v=0,specified=false;
 it.variants.forEach((va,idx)=>{
  const label=norm(va[0]);
  if(label&&(" "+local+" ").includes(" "+label+" ")){v=idx;specified=true}
  else if(/large/.test(label)&&/\b(large|bara|bari|big)\b/.test(local)){v=idx;specified=true}
  else if(/small/.test(label)&&/\b(small|chhota|chota|chhoti)\b/.test(local)){v=idx;specified=true}
  else if(/with mayo/.test(label)&&/\bmayo\b/.test(local)){v=idx;specified=true}
  else if(/double patty/.test(label)&&/\bdouble\b/.test(local)){v=idx;specified=true}});
 return {v,specified}}
/* remove exactly what was asked: a stated quantity deducts that many,
   no quantity removes the whole line */
function removeLinesQty(lines,qty,qtySpecified){
 let left=qtySpecified?qty:Infinity; const removed=[];
 for(const c of [...lines]){
  if(left<=0)break;
  const take=Math.min(c.qty,left),i=byId(c.id);
  removed.push(take+" x "+i.name+" ("+i.variants[c.v][0]+")");
  c.qty-=take; left-=take}
 cart=cart.filter(c=>c.qty>0);
 return removed}
const STOP=new Set(["burger","pizza","meal","wrap","drink","fries","wings","bottle","pasta","sandwich","the","and","with","chicken"]);
function findItems(q,all){
 const words=q.split(" ").filter(Boolean);
 const scored=all.map(i=>{
  const name=norm(i.name); let score=0;
  if(q.includes(name))score+=100;
  if(name.includes(q)&&q.length>3)score+=40;
  for(const w of name.split(" ")){
   if(w.length<3)continue;
   const weight=STOP.has(w)?2:18;
   if(words.includes(w))score+=weight;
   else if(w.length>3&&words.some(x=>x.length>3&&lev(x,w)<=1))score+=weight*.8;
  }
  /* number tokens matter: Combo-1 vs Combo-2, 300ml vs 500ml */
  for(const n of (i.id.match(/\d+/g)||[]))if(words.includes(n))score+=14;
  return{i,score}}).filter(x=>x.score>=16).sort((a,b)=>b.score-a.score);
 if(!scored.length)return[];
 const top=scored[0].score;
 return scored.filter(x=>x.score>=Math.max(16,top*.55)).map(x=>x.i)}
function fmt(i){return i.name+" — "+i.variants.map(v=>!v[1]?"Coming Soon":v[0]+" "+rs(v[1])).join(", ")}
const CTX={lastItem:null,lastCat:null,shown:0,fdShown:[],fdPending:null};
/* every reply that shows photo cards remembers them in order, so "teenon
   add karo / 2 wala" can refer to them. "Done!" cart replies do not
   overwrite the list the customer is still looking at. */
const R=(text,items2=[],chips=null)=>{const its=(items2||[]).filter(Boolean).slice(0,4);
 if(its.length&&!/^Done!/.test(text)){
  CTX.fdShown=its.map(i=>({id:i.id,qty:1,local:""})); CTX.fdPending=null}
 return{text,items:its,chips}};
const CHIPS={
 home:["Aaj ki offers?","Menu dikhao","500 ke andar kya hai?","Recommend karo"],
 food:["Cart dikhao","Aur dikhao","Sab se sasta?","Order kaise karun?"],
 cart:["Checkout","Cart clear karo","Menu dikhao","Recommend karo"]};
const CATS=[["pizza","pizza"],["burger","burgers"],["pasta","pasta"],["sandwich","sandwiches"],
 ["wing","chicken"],["fries","fries"],["wrap","wraps"],["pratha","wraps"],["doner","wraps"],
 ["drink","drinks"],["bottle","drinks"],["cola","drinks"],["combo","meals"],["side","sides"],
 ["nuggets","chicken"],["chicken","chicken"]];
function addToCartById(id,v=0,qty=1){const it=byId(id);
 if(!it||it.comingSoon||!it.variants[v]||!it.variants[v][1])return null;
 qty=Math.max(1,Math.min(50,Math.round(qty)||1));
 const f=cart.find(c=>c.id===id&&c.v===v); f?f.qty=Math.min(50,f.qty+qty):cart.push({id,v,qty});
 save(); renderCart(); bounceCart(); if(window.__deekyCelebrate)window.__deekyCelebrate(); return it}
const deliveryLine=()=>cart.some(c=>isCafeId(c.id))
 ? "Cafe items hain — delivery aur charges WhatsApp par confirm honge" : "Home Delivery 4pm – 1am, charges WhatsApp par confirm";
function cartSummary(){
 if(!cart.length)return R("Aapki cart abhi khaali hai. Main kuch suggest karun? Zinger Burger Rs. 390 se shuru karte hain.",
   [byId("zinger-burger"),byId("crown-crust")].filter(Boolean),CHIPS.home);
 const lines=cart.map(c=>{const i=byId(c.id);return c.qty+" x "+i.name+" ("+i.variants[c.v][0]+") — "+rs(i.variants[c.v][1]*c.qty)});
 return R("Aapki cart:\n"+lines.join("\n")+"\n\nTotal: "+rs(cartTotal())+" · "+deliveryLine()+"\nCheckout par Home Delivery ya Pickup chun kar order WhatsApp par bhej dein.",[],CHIPS.cart)}

/* ---- multi-item cart parser: "burger, fries aur ek half liter bottle cart karo"
   Splits on commas/aur/and/phir/+, also finds several known items inside one
   segment, reads Roman-Urdu/English/digit quantities, variants and synonyms.
   Anything not understood is returned in `unknown` so Deeky can say so. */
const QTY={ek:1,aik:1,one:1,do:2,two:2,teen:3,three:3,chaar:4,char:4,four:4,
 paanch:5,panch:5,five:5,cheh:6,chhe:6,six:6,saat:7,seven:7,aath:8,eight:8,
 nau:9,nine:9,dus:10,das:10,ten:10};
const ALIASES=[
 /* drinks first (longest wins anyway) */
 ["half litre bottle","bottle-500ml"],["half litre","bottle-500ml"],
 ["aadha litre","bottle-500ml"],["adha litre","bottle-500ml"],["500ml","bottle-500ml"],
 ["500 ml","bottle-500ml"],["1 5 litre","bottle-1-5-litre"],["derh litre","bottle-1-5-litre"],
 ["1500ml","bottle-1-5-litre"],["ek litre","bottle-1-litre"],["1 litre","bottle-1-litre"],
 ["1000ml","bottle-1-litre"],["300ml","bottle-300ml"],["300 ml","bottle-300ml"],
 ["1 5 litre bottle","bottle-1-5-litre"],["1 5 litre drink","bottle-1-5-litre"],
 ["derh litre bottle","bottle-1-5-litre"],["1 litre bottle","bottle-1-litre"],
 ["ek litre bottle","bottle-1-litre"],["500ml bottle","bottle-500ml"],
 ["300ml bottle","bottle-300ml"],["aadha litre bottle","bottle-500ml"],["half litre","bottle-500ml"],["half liter","bottle-500ml"],["aadha litre","bottle-500ml"],
 ["cold drink","bottle-300ml",1],["coke","bottle-300ml",1],["sprite","bottle-300ml",1],["cola","bottle-300ml",1],
 ["soda","bottle-300ml",1],["drink","bottle-300ml",1],["bottle","bottle-300ml",1],
 /* short item names people actually type */
 ["zinger","zinger-burger"],["chapli extreme","chapli-extreme"],["fish","fish-burger"],
 ["tower","tower-burger"],["fiery","the-fiery-double"],["jumbo","jumbo-burger"],
 ["feast","feast-fillet"],["fillet","feast-fillet"],["patty burger","patty-burger"],
 ["gun smoke","gun-smoke-burger"],["double trouble","double-trouble-beef"],
 ["beef burger","double-trouble-beef"],["crown","crown-crust"],["kabab crust","kabab-crust"],
 ["lasagna","lasagna-pizza"],["afghani","afghani-malai-tikka"],["peri peri","peri-peri-pizza"],
 ["malai extreme","malai-extreme"],["butter chicken","butter-chicken"],
 ["super supreme","super-supreme"],["supreme","super-supreme"],["fajita","chicken-fajita"],
 ["bbq pizza","bar-b-q-pizza"],["bar b q","bar-b-q-pizza"],["tandori","tandori-chicken"],
 ["tandoori","tandori-chicken"],["tortilla","tortilla-wrap"],["crispy fun","crispy-fun"],
 ["korean","korean-wings"],["alfredo","alfredo-pasta"],["crunchy mac","crunchy-mac"],
 ["cocktail","cocktail-sandwich"],["family meal","family-meal"],["wow meal","wow-meal"],
 ["wow","wow-meal"],["cheese slice","cheese-slice"],["dip sauce","dip-sauce"],["dip","dip-sauce"],
 ["double crisper","double-crisper"],["double chapli","double-chapli"],["chapli","chapli-extreme"],
 ["stuff chicken","stuff-chicken"],["chinese rice","chinese-rice"],
 /* generic words -> sensible default, always named clearly in the reply */
 ["burger","zinger-burger",1],["fries","regular-fries",1],["pizza","chicken-tikka",1],
 ["pasta","alfredo-pasta",1],["sandwich","tikka-sandwich",1],["wings","korean-wings",1],
 ["wrap","tortilla-wrap",1]];
const PARSE_STOP=new Set(("cart mein me add karo kar karna do dein dena daal dal daalo dalo shamil please "+
 "mujhe mujko mera meri mere chahiye chahye chaiye want need get give put order mangwa mangwana bhi "+
 "the a an of for to in on with wala wali wale ka ki ke ko hai hain ho jaye jayen bhej bhejo "+
 "small regular large medium single double patty pcs pc piece pieces mayo size adad quantity qty x "+
 "tasty acha achi mazaydar fresh hot garam crispy sirf bas only total sab kuch item items cheez cheezein "+
 "wo woh ye yeh is us ek aik one do teen chaar char paanch panch cheh saat aath nau dus das "+
 "two three four five six seven eight nine ten litre liter bottle hata hatao hatana remove nikaal nikal nikalo delete cancel nahi nahin dont "+
 "oky oki ok okay okai achha accha jagah badle instead krna krne krni krdo kardo karde karke karkay karun karain karein karna chahyai chahiya "+
 "teeno teenon dono donon chaaron charon paanchon panchon lekin magar bhai yaar yar janab hn han haan ji bilkul theek thik sahi acha wahi wohi phir "+
 "dobara same again wala wali wale walay zara foran jaldi shukria thanks salam hello hlo hi hey assalam alaikum").split(" "));
function parseCartItems(raw){
 const all=items();
 /* every real menu name is an alias too, so new menu items work automatically */
 const table=[...all.map(i=>[norm(i.name),i.id,0]),...ALIASES]
  .filter((a,n,arr)=>a[0]&&arr.findIndex(b=>b[0]===a[0])===n);
 const cleaned=String(raw).toLowerCase().replace(/\bliter\b/g,"litre").replace(/\bltr\b/g,"litre");
 const segments=cleaned.split(/[,;+&]|\b(?:aur|and|phir|plus|ke saath|ke sath|saath mein)\b/);
 const found=[],unknown=[];
 for(const segRaw of segments){
  const seg=norm(segRaw); if(!seg)continue;
  const padded=" "+seg+" ",hits=[];
  for(const [alias,id,generic] of table){
   let at=padded.indexOf(" "+alias+" ");
   while(at>=0){hits.push({alias,id,generic:!!generic,start:at,end:at+alias.length});
    at=padded.indexOf(" "+alias+" ",at+1)}}
  /* longest alias wins where they overlap (loaded fries beats fries) */
  hits.sort((a,b)=>(b.end-b.start)-(a.end-a.start)||a.start-b.start);
  const picked=[];
  for(const h of hits)if(!picked.some(x=>h.start<x.end&&x.start<h.end))picked.push(h);
  picked.sort((a,b)=>a.start-b.start);
  /* STRICT, never add anything extra (Adil's bug: "Crown Crust pizza, fries
     aur cold drink bottle" also added a Chicken Tikka + a second bottle).
     A generic category word in the same phrase as a named item of that
     category belongs to that item ("crown crust PIZZA", "chapli extreme
     BURGER", "doner WRAP", "half litre bottle DRINK") - it is consumed,
     not ordered. One generic per category and one mention per item per
     phrase; a separate phrase ("crown crust aur ek pizza") still counts. */
  const catOf=id=>(byId(id)||{}).catId;
  const named=picked.filter(h=>!h.generic);
  const seenId=new Set(),seenGenericCat=new Set();
  const strict=picked.filter(h=>{
   if(h.generic&&named.some(x=>catOf(x.id)===catOf(h.id)))return false;
   if(seenId.has(h.id))return false; seenId.add(h.id);
   if(h.generic){const c=catOf(h.id);
    if(seenGenericCat.has(c))return false; seenGenericCat.add(c)}
   return true});
  const locals=localTexts(seg,strict);
  strict.forEach((h,n)=>{
   const it=byId(h.id); if(!it)return;
   const before=seg.slice(n?strict[n-1].end:0,h.start);
   const after=seg.slice(h.end,strict[n+1]?strict[n+1].start:seg.length);
   const local=locals[n];
   /* quantity: "2 zinger", "do zinger", "zinger x2" (never "4 pcs" / "daal do") */
   let qty=1,qtySpecified=false;
   const xm=after.match(/\bx\s?(\d{1,2})\b/)||after.match(/^\s*(\d{1,2})\s+(?:adad|qty|quantity)\b/)
    ||after.match(/^\s*(\d{1,2})\s+(?:add|daal|dal|kardo|kar|karo|chahiye|bhej|please|bhi)\b/)
    ||after.match(/^\s*(\d{1,2})\s*$/);
   if(xm){qty=+xm[1];qtySpecified=true}
   else{const words=before.trim().split(/\s+/).filter(Boolean);
    for(let k=words.length-1;k>=0;k--){
     if(/^(pcs|pc|piece|pieces)$/.test(words[k+1]||""))continue; /* 4 pcs = size, not qty */
     if(words[k]==="do"&&/^(kar|daal|dal|de|bhej|rakh|mangwa|add|hata|nikal|nikaal|bata|dikha|la)$/.test(words[k-1]||""))continue; /* "kar do" ka do verb hai, 2 nahi */
     if(QTY[words[k]]){qty=QTY[words[k]];qtySpecified=true;break}
     if(/^\d{1,2}$/.test(words[k])&&+words[k]>0&&+words[k]<=50){qty=+words[k];qtySpecified=true;break}
     if(words.length-k>3)break}}
   /* variant: large fries / crown crust large / hot wings 4 pcs / with mayo */
   const {v,specified:vSpecified}=pickVariant(it,local);
   const dup=found.find(f=>f.it.id===it.id&&f.v===v);
   if(dup){dup.qty+=qty;dup.qtySpecified=dup.qtySpecified||qtySpecified}
   else found.push({it,v,qty,generic:h.generic,alias:h.alias,vSpecified,qtySpecified})});
  /* whatever meaningful words are left were NOT understood - say so, never drop silently */
  let rest=seg; [...picked].sort((a,b)=>b.start-a.start)
   .forEach(h=>{rest=rest.slice(0,h.start)+" "+rest.slice(h.end)});
  const left=rest.split(/\s+/).filter(w=>w.length>2&&!PARSE_STOP.has(w)&&!/^\d+$/.test(w)&&!/^x\d+$/.test(w));
  if(left.length)unknown.push(left.join(" "))}
 return {found,unknown}}
function clearCart(){cart=[];save();renderCart()}
function addManyReply(raw){
 const already=cart.reduce((a,c)=>a+c.qty,0);
 const {found,unknown}=parseCartItems(raw);
 const added=[],soon=[];
 for(const f of found){
  if(f.it.comingSoon||!f.it.variants[f.v][1]){soon.push(f.it.name);continue}
  addToCartById(f.it.id,f.v,f.qty); added.push(f)}
 if(!added.length&&!soon.length&&!unknown.length)return null;
 let text="";
 if(added.length){
  text="Done! Ye sab cart mein add ho gaya:\n"+added.map(f=>
   "• "+f.qty+" x "+f.it.name+" ("+f.it.variants[f.v][0]+") — "+rs(f.it.variants[f.v][1]*f.qty)).join("\n")+
   "\n\nCart total: "+rs(cartTotal())+" · "+deliveryLine();
  if(added.some(f=>f.generic))
   text+="\n(Jahan aapne sirf burger/fries/bottle kaha, wahan maine upar likha hua item daala hai — badalna ho to naam likh dein.)";
  if(already)text+="\nNote: cart mein pehle se "+already+" item"+(already>1?"s":"")+" thay, total mein woh bhi shamil hain. Saaf karna ho to 'cart clear karo' likh dein.";
  text+="\nAur kuch add karun, ya checkout karein?"}
 if(soon.length)text+=(text?"\n\n":"")+soon.join(", ")+" abhi Coming Soon hai, is liye cart mein add nahi kiya.";
 if(unknown.length)text+=(text?"\n\n":"")+"Ye mujhe menu mein nahi mila: “"+unknown.join("”, “")+"”. Naam thoda saaf likh dein, main add kar dunga.";
 if(added.length){CTX.lastItem=added[added.length-1].it;CTX.lastCat=CTX.lastItem.catId}
 return R(text,added.map(f=>f.it),CHIPS.cart)}
function removeManyReply(raw){
 const {found,unknown}=parseCartItems(raw);
 if(!found.length&&!unknown.length)return null;
 if(!cart.length)return R("Cart pehle se khaali hai — remove karne ko kuch hai hi nahi.",[],CHIPS.home);
 const removed=[],notIn=[],asks=[];
 for(const f of found){
  let lines;
  if(f.generic){
   /* "pizza / fries / bottle hata do" means whatever of that kind is in the
      cart - but with 2+ types Deeky ASKS, never deletes them all */
   lines=f.alias==="wings" ? cart.filter(c=>/wings/.test(c.id))
    : cart.filter(c=>!isCafeId(c.id)&&(byId(c.id)||{}).catId===f.it.catId);
   if(f.vSpecified){const label=f.it.variants[f.v][0];
    const sized=lines.filter(c=>byId(c.id).variants[c.v][0]===label);
    if(sized.length)lines=sized}
   const types=[...new Set(lines.map(c=>c.id))];
   if(types.length>1){asks.push({word:f.alias,lines});continue}
  }else{
   lines=cart.filter(c=>c.id===f.it.id);   /* sirf naam wali cheez, aur kuch nahi */
   if(f.vSpecified)lines=lines.filter(c=>c.v===f.v)}  /* "crown large" = large only */
  if(!lines.length){notIn.push(f.it.name+(f.vSpecified?" ("+f.it.variants[f.v][0]+")":""));continue}
  removed.push(...removeLinesQty(lines,f.qty,f.qtySpecified))}
 if(removed.length){cartSelected.clear(); save(); renderCart()}
 let text="";
 if(removed.length)text="Remove kar diya:\n"+removed.map(x=>"\u2022 "+x).join("\n");
 if(asks.length)text+=(text?"\n\n":"")+asks.map(a=>
   "Cart mein "+a.word+" ki ek se zyada types hain, is liye maine kuch nahi hataya — konsi hataun?\n"+
   a.lines.map(c=>{const i=byId(c.id);return "\u2022 "+c.qty+" x "+i.name+" ("+i.variants[c.v][0]+")"}).join("\n")+
   "\nNaam likh dein, masalan '"+byId(a.lines[0].id).name+" hata do'.").join("\n\n");
 if(notIn.length)text+=(text?"\n\n":"")+notIn.join(", ")+" cart mein tha hi nahi, is liye kuch nahi hataya.";
 if(unknown.length)text+=(text?"\n\n":"")+"Ye samajh nahi aaya: \u201c"+unknown.join("\u201d, \u201c")+"\u201d.";
 text+="\n\n"+(cart.length
  ? "Cart mein ab ye reh gaya:\n"+cart.map(c=>{const i=byId(c.id);
     return "\u2022 "+c.qty+" x "+i.name+" ("+i.variants[c.v][0]+") \u2014 "+rs(i.variants[c.v][1]*c.qty)}).join("\n")+
    "\nTotal: "+rs(cartTotal())
  : "Cart ab khaali hai.");
 const askChips=asks.flatMap(a=>[...new Set(a.lines.map(c=>byId(c.id).name))]).map(n=>n+" hata do");
 return R(text,[],askChips.length?askChips.slice(0,4):cart.length?CHIPS.cart:CHIPS.home)}

/* ---- Deeky smart upgrade (Adil, 2026-12-18): partial names, typing
   mistakes, and "jo dikhaya tha wahi add karo" --------------------------
   Rules that keep the strict parser strict:
   * Exact names / exact aliases / exact generic words ("pizza add karo")
     behave exactly as before - this layer only looks at what the strict
     parser did NOT cleanly understand, plus tokens that were typos in the
     RAW message before norm()/FIX quietly repaired them ("zngr", "piza").
   * A partial or mistyped name is NEVER added silently. Deeky shows the
     photo card(s), numbers them, and asks; "haan / yeh wala / 2 wala /
     dusra" (or the card's own Add button) is what puts it in the cart.
   * Every reply that shows item cards remembers them IN ORDER
     (CTX.fdShown, set centrally in R(); "Done!" cart replies do not
     overwrite it, so the list the customer is looking at stays the list
     "teenon / sab / pehle 2 / 2 wala" refers to). Asking for more than
     was shown adds NOTHING and clarifies. */
const FD_TYPO={zingar:"zinger",zngr:"zinger",zingr:"zinger",
 piza:"pizza",pizz:"pizza",pijja:"pizza",pija:"pizza",pizaa:"pizza",pizzza:"pizza",
 burgar:"burger",burgr:"burger",barger:"burger",burgre:"burger",
 parata:"pratha",prata:"pratha",chiken:"chicken",chickn:"chicken",
 chikan:"chicken",chikn:"chicken",frise:"fries",frys:"fries",fraiz:"fries",fryz:"fries",
 wngs:"wings",wingz:"wings",malie:"malai",malae:"malai",cown:"crown",crwon:"crown",
 kraun:"crown",krust:"crust",sandwitch:"sandwich",sandvich:"sandwich",sendwich:"sandwich",
 psta:"pasta",alfraido:"alfredo",alfrado:"alfredo",comboo:"combo",kombo:"combo",
 combbo:"combo",towr:"tower",tover:"tower",tawar:"tower",chaplee:"chapli",
 botel:"bottle",bottal:"bottle",botle:"bottle",nagets:"nuggets",nugets:"nuggets",
 tika:"tikka",donar:"doner",raap:"wrap",tortila:"tortilla",
 korian:"korean",lasania:"lasagna",fajitta:"fajita",supreem:"supreme"};
const FD_GENERIC={
 pizza:["crown-crust","chicken-tikka","malai-extreme","super-supreme"],
 burger:["zinger-burger","tower-burger","chapli-extreme","patty-burger"],
 fries:["regular-fries","loaded-fries","mayo-fries"],
 pasta:["alfredo-pasta","crunchy-mac"],
 sandwich:["tikka-sandwich","cocktail-sandwich"],
 wings:["korean-wings","hot-wings","grilled-wings"],
 wrap:["tortilla-wrap","zinger-pratha","bihari-kabab-pratha","pratha-wrap"],
 pratha:["bihari-kabab-pratha","zinger-pratha","pratha-wrap","pizza-paratha"],
 combo:["combo-1","combo-2","family-meal","wow-meal"],
 meal:["family-meal","wow-meal","combo-1","combo-2"],
 drink:["bottle-300ml","bottle-500ml","bottle-1-litre","bottle-1-5-litre"],
 bottle:["bottle-300ml","bottle-500ml","bottle-1-litre","bottle-1-5-litre"],
 chicken:["crispy-fun","korean-wings","hot-wings","grilled-wings"]};
const FD_CATWORD={pizza:"pizza",burger:"burgers",fries:"fries",pasta:"pasta",
 sandwich:"sandwiches",wings:"chicken",wrap:"wraps",pratha:"wraps",drink:"drinks",
 bottle:"drinks",cola:"drinks",coke:"drinks",sprite:"drinks",soda:"drinks",combo:"meals",meal:"meals",
 chicken:"chicken"};
const FD_IGNORE=new Set(("add karo kar karna karun karain karein dein dena daal dal daalo dalo shamil cart "+
 "mein me please plz mujhe mujko mera meri mere hamara chahiye chahye chaiye want need get give put order "+
 "mangwa mangwana mangwain mangwana bhi the a an of for to in on with wala wali wale ka ki ke ko hai hain ho "+
 "jaye jayen jayega jayegi bhej bhejo sirf bas only total sab sabhi saare saaray sare kuch item items cheez "+
 "cheezein cheezain wo woh ye yeh is us iss uss inn un yahan wahan kya kyon kab kahan kaise kaisi konsa konsi "+
 "kon kitna kitni kitne price rate rupees rs dikhao dikha batao bata show menu list options option recommend "+
 "recommended suggest suggestion suggestions mashwara best acha achi ache tasty mazaydar mazedar fresh garam "+
 "size small regular large medium bara bari big chhota chota chhoti pcs pc piece pieces adad quantity qty "+
 "litre liter ltr cold thanda thandi haan han yes okay theek sahi bilkul nahi nahin mat dont don not thanks "+
 "shukria hello salam hey assalam alaikum khana khao bhook mood spicy cheesy creamy desi halka light sasta "+
 "sasti mehenga mehngi cheap expensive premium budget andar under below tak deal deals offer offers discount "+
 "promo sale group dost party upar neeche dikhaye dikhai hue hui wahi yehi yahi pehle pehli pehla "+
 "dusra dusri doosra doosri teesra teesri chautha chauthi paanchwa panchwa akhri aakhri last first second "+
 "third fourth fifth dusre doosre teesre chauthe number teenon teeno dono donon chaaron charon paanchon panchon saaton all aur and phir "+
 "plus saath sath phir ab abhi aaj kal log banda banday afraad persons people janab bhai sir madam "+
 "zara thoda thora jaldi foran shukriya mehrbani meherbani koi kisi liye lie par se "+
 "hoga hogi honge sakta sakti sakte cheezon try khayen khaon khaun "+
 "honi hona hone chahiyen sa si se wala piyen pina peena maza mazay flavour flavor taste "+
 "oky oki ok okai achha accha jagah badle instead krna krne krni krdo kardo karde karke karkay chahyai chahiya chahye "+
 "lekin magar bhai yaar yar hn thik wahi wohi dobara same again walay waley chalo bolo batain bataein karain mangwao "+
 "hata hatao hatana nikaal nikal nikalo remove delete cancel rehne choro chorro choro").split(/\s+/));
/* descriptive words: a suggestion on their own ("crispy add karo"), but
   never a second item next to a named one ("crispy zinger", "chicken burger") */
const FD_DESCRIPTIVE=new Set("crispy hot mayo double single patty chicken beef grilled loaded".split(" "));
const FD_ORDINAL={pehla:1,pehli:1,first:1,dusra:2,doosra:2,dusri:2,doosri:2,second:2,
 teesra:3,teesri:3,teesre:3,third:3,chautha:4,chauthi:4,chauthe:4,fourth:4,dusre:2,doosre:2,paanchwa:5,panchwa:5,fifth:5,
 akhri:-1,aakhri:-1,last:-1};
const FD_ALL_N={dono:2,donon:2,teenon:3,teeno:3,chaaron:4,charon:4,paanchon:5,panchon:5,chehon:6,saaton:7};
const fdWords=s=>String(s).toLowerCase().replace(/(\d),(?=\d)/g,"$1")
 .replace(/[^a-z0-9 ]/g," ").split(/\s+/).filter(Boolean);
const fdAddIntent=q=>/(\badd\b|daal|daalo|\bdal do\b|\bdalo\b|cart karo|cart kar|cart mein|shamil|mangwa|\ble lo\b|chahiye|chaiye|\bkardo\b|\bkarde\b|bhej do|\bde do\b|\ble do\b|rakh do)/.test(q);
const fdSkeleton=w=>w[0]+w.slice(1).replace(/[aeiou]/g,"");
let fdVocabCache=null;
function fdVocab(){
 if(fdVocabCache)return fdVocabCache;
 const map=new Map();
 for(const[w,ids]of Object.entries(FD_GENERIC))map.set(w,{word:w,ids:[...ids],generic:true});
 /* a one-word alias is the canonical short name, so "zing" means the same
    thing "zinger" already means (the burger), not a coin toss with pratha */
 for(const[alias,id,generic]of ALIASES)
  if(!generic&&!alias.includes(" ")&&alias.length>=3&&!/\d/.test(alias)&&!map.has(alias))
   map.set(alias,{word:alias,ids:[id],alias:true});
 for(const[w,ids]of Object.entries({bbq:["bar-b-q-pizza"],barbeque:["bar-b-q-pizza"],
   shawarma:FD_GENERIC.wrap,shwarma:FD_GENERIC.wrap,chips:FD_GENERIC.fries,
   broast:["crispy-fun"],roll:["pratha-wrap","bihari-kabab-pratha","zinger-pratha"]}))
  if(!map.has(w))map.set(w,{word:w,ids:[...ids],generic:ids.length>1});
 for(const it of items())for(const w of norm(it.name).split(" ")){
  if(w.length<3||/\d/.test(w)||FD_IGNORE.has(w))continue;
  const e=map.get(w);
  if(!e)map.set(w,{word:w,ids:[it.id]});
  else if(!e.generic&&!e.alias&&!e.ids.includes(it.id))e.ids.push(it.id)}
 return fdVocabCache=[...map.values()]}
/* exact word > prefix/substring > typo (edit distance / dropped vowels).
   Only the best tier is offered, so "fris" is fries and never fish. */
function fdMatch(token){
 const vocab=fdVocab();
 const exact=vocab.find(e=>e.word===token);
 if(exact)return{entries:[exact],kind:"word"};
 if(token.length<3)return null;
 const pre=vocab.filter(e=>(e.word.length>token.length&&e.word.startsWith(token))
   ||(e.word.length>=4&&token.length>e.word.length&&token.length-e.word.length<=2&&token.startsWith(e.word)))
  .sort((a,b)=>a.word.length-b.word.length);
 if(pre.length)return{entries:pre,kind:"partial"};
 if(token.length>=4){
  const sub=vocab.filter(e=>e.word.includes(token));
  if(sub.length)return{entries:sub,kind:"partial"}}
 const limit=token.length<=4?1:2,sk=fdSkeleton(token);
 const scored=vocab.map(e=>{
   let d=lev(token,e.word);
   if(sk.length>=3&&sk===fdSkeleton(e.word))d=Math.min(d,1);   /* zngr, towr, fris */
   return{e,d}}).filter(x=>x.d<=limit&&(x.e.word[0]===token[0]||x.d===1));
 if(!scored.length)return null;
 const best=Math.min(...scored.map(x=>x.d));
 return{entries:scored.filter(x=>x.d===best).map(x=>x.e),kind:"typo"}}
function fdQtyAround(words,idx){
 const after=words.slice(idx+1,idx+3).join(" ");
 const xm=after.match(/^x\s?(\d{1,2})\b/)||after.match(/^(\d{1,2})\s+adad\b/);
 if(xm)return{qty:+xm[1],qtySpecified:true};
 for(let k=idx-1;k>=0&&idx-k<=3;k--){
  if(QTY[words[k]])return{qty:QTY[words[k]],qtySpecified:true};
  if(/^\d{1,2}$/.test(words[k])&&+words[k]>0&&+words[k]<=50)
   return{qty:+words[k],qtySpecified:true}}
 return{qty:1,qtySpecified:false}}
/* strict parse per phrase, then keep only what it could not cleanly read */
function fdParseSmart(raw){
 const segments=String(raw).toLowerCase().replace(/\bliter\b/g,"litre").replace(/\bltr\b/g,"litre")
  .split(/[,;+&]|\b(?:aur|and|phir|plus|ke saath|ke sath|saath mein)\b/);
 const exact=[],groups=[],unknown=[];
 for(const segRaw of segments){
  const rawWords=fdWords(segRaw); if(!rawWords.length)continue;
  const typoOf={};                       /* fixed word -> what was actually typed */
  rawWords.forEach(w=>{if(FD_TYPO[w])typoOf[FD_TYPO[w]]=w});
  const segFixed=rawWords.map(w=>FD_TYPO[w]||w).join(" ");
  const parsed=parseCartItems(segFixed);
  const segNorm=norm(segFixed),segWords=segNorm.split(" ").filter(Boolean);
  const consumed={};
  parsed.found.forEach(f=>f.alias.split(" ").forEach(w=>consumed[w]=(consumed[w]||0)+1));
  for(const f of parsed.found){
   const typoWord=f.alias.split(" ").find(w=>typoOf[w]);
   if(!typoWord){exact.push(f);continue}
   /* "cown crust large" / "chiken tikka": the parser found the item and its
      size and quantity, but the NAME was mistyped, so it becomes a photo
      card to confirm instead of a silent add. A mistyped category word
      ("piza") asks which one; it never defaults to Chicken Tikka. */
   groups.push({token:typoWord,original:typoOf[typoWord],kind:"typo",
    generic:!!f.generic,qty:f.qty,qtySpecified:f.qtySpecified,local:segNorm,
    ids:f.generic?(FD_GENERIC[typoWord]||FD_GENERIC[f.alias]||[f.it.id]):[f.it.id]})}
  const foundItems=parsed.found.map(f=>f.it),seen=new Set();
  segWords.forEach((w,idx)=>{
   if(consumed[w]>0){consumed[w]--;return}
   if(w.length<3||/^\d+$/.test(w)||/^x\d+$/.test(w)||FD_IGNORE.has(w)||QTY[w]||seen.has(w))return;
   seen.add(w);
   if(foundItems.length&&FD_DESCRIPTIVE.has(w))return;
   if(FD_CATWORD[w]&&foundItems.some(it=>it.catId===FD_CATWORD[w]))return; /* crown crust PIZZA */
   if(foundItems.some(it=>norm(it.name).split(" ").includes(w)))return;
   const original=rawWords[idx]||w,match=fdMatch(w);
   if(!match){unknown.push(original);return}
   const ids=[...new Set(match.entries.flatMap(e=>e.ids))];
   const {qty,qtySpecified}=fdQtyAround(segWords,idx);
   groups.push({token:w,word:match.entries.length===1?match.entries[0].word:w,
    original,kind:FD_TYPO[original]?"typo":match.kind,
    generic:match.entries.length===1&&!!match.entries[0].generic,
    qty,qtySpecified,ids,local:segWords.slice(Math.max(0,idx-4),idx+5).join(" ")})})}
 /* "zing burg" is one burger, not a burger plus a burger menu */
 const kept=groups.filter(g=>!(g.generic&&FD_CATWORD[g.token]&&groups.some(o=>o!==g&&o.local===g.local
   &&o.ids.length===1&&(byId(o.ids[0])||{}).catId===FD_CATWORD[g.token]))
  &&!(g.ids.length===1&&exact.some(f=>f.it.id===g.ids[0])));
 const merged=[];
 for(const f of exact){
  const d=merged.find(x=>x.it.id===f.it.id&&x.v===f.v);
  d?d.qty+=f.qty:merged.push({...f})}
 return{exact:merged,groups:kept,unknown:[...new Set(unknown)]}}
const fdEntry=(id,qty,local)=>({id,qty:qty||1,local:local||""});
function fdLine(e,n){
 const it=byId(e.id); if(!it)return"";
 const {v,specified}=pickVariant(it,e.local||"");
 const price=it.comingSoon||!it.variants[v][1]?"Coming Soon"
  :specified?it.variants[v][0]+" · "+rs(it.variants[v][1])
  :rs(it.variants[0][1])+(it.variants.length>1?" se shuru":"");
 return (n?n+". ":"")+it.name+" — "+price+(e.qty>1?"  ("+e.qty+" adad)":"")}
function fdSetPending(entries,mode,queue){
 CTX.fdPending={entries,mode:mode||"choose",queue:queue||[]};
 CTX.fdShown=entries.map(e=>({...e}))}
function fdAddEntries(entries){
 const added=[],soon=[];
 for(const e of entries){
  const it=byId(e.id); if(!it)continue;
  const v=pickVariant(it,e.local||"").v;
  if(it.comingSoon||!it.variants[v][1]){soon.push(it.name);continue}
  addToCartById(it.id,v,e.qty||1); added.push({it,v,qty:e.qty||1})}
 if(added.length)CTX.lastItem=added[added.length-1].it;
 return{added,soon}}
function fdAddedText(added,soon,lead){
 let text=added.length
  ? (lead||"Done! Cart mein add ho gaya:")+"\n"+added.map(f=>
     "• "+f.qty+" x "+f.it.name+" ("+f.it.variants[f.v][0]+") — "+rs(f.it.variants[f.v][1]*f.qty)).join("\n")+
    "\n\nCart total: "+rs(cartTotal())+" · "+deliveryLine()
  : "";
 if(soon.length)text+=(text?"\n\n":"")+soon.join(", ")+" abhi Coming Soon hai, is liye woh add nahi kiya — baaki sab theek hai.";
 return text}
function fdFinishAdd(entries,queue,lead){
 const {added,soon}=fdAddEntries(entries);
 CTX.fdPending=null;
 const text=fdAddedText(added,soon,lead)||"Kuch add nahi hua.";
 if(queue&&queue.length)return fdPresentGroups(queue,text+"\n\nAb agli cheez — ");
 return R(text+"\nAur kuch add karun, ya checkout karein?",
  added.map(f=>f.it),CHIPS.cart)}
/* photo card(s) + a question. Nothing here touches the cart. */
function fdPresentGroups(groups,prefix){
 prefix=prefix||"";
 if(groups.length>1&&groups.every(g=>g.ids.length===1&&byId(g.ids[0])&&!byId(g.ids[0]).comingSoon)){
  const entries=groups.map(g=>fdEntry(g.ids[0],g.qty,g.local));
  const r=R(prefix+"Shayad aap ka matlab ye hai? Photo dekh kar confirm kar dein:\n"+
   entries.map((e,i)=>fdLine(e,i+1)).join("\n")+
   "\n\n‘Haan’ likhein to ye sab add kar dunga, ya number bata dein (masalan ‘2 wala’). Card ka Add button bhi chalega.",
   entries.map(e=>byId(e.id)),["Haan, sab add karo",...entries.map((e,i)=>(i+1)+" wala add karo")].slice(0,4));
  fdSetPending(entries,"all",[]); return r}
 const g=groups[0],queue=groups.slice(1);
 const ids=g.ids.filter(id=>byId(id)).slice(0,4);
 const entries=ids.map(id=>fdEntry(id,g.qty,g.local));
 if(ids.length&&ids.every(id=>byId(id).comingSoon)){
  const text=prefix+ids.map(id=>byId(id).name).join(", ")+" abhi Coming Soon hai — order nahi ho sakta. Tab tak ye try karein:";
  if(queue.length)return fdPresentGroups(queue,text+"\n\n");
  return R(text,[byId("zinger-burger"),byId("crown-crust")].filter(Boolean),CHIPS.food)}
 const typed="‘"+g.original+"’";
 let head;
 if(entries.length===1)
  head=(g.kind==="typo"?"Shayad aap ka matlab ye hai? ":"Samajh gaya — ")+
   typed+" se ye mila, photo dekh lein:";
 else if(g.generic)
  head=(g.kind==="typo"?"Shayad aap ka matlab "+(g.word||g.token)+" hai? ":"")+typed+
   " mein ye options hain — konsa wala chahiye?";
 else head=typed+" se "+g.ids.length+" items mile hain — konsa wala?";
 const ask=entries.length===1
  ? "\n\nYeh wala add karun"+(g.qty>1?" ("+g.qty+" adad)":"")+"? ‘Haan’ likh dein, ya card ka Add button dabayein."
  : "\n\nNumber likh dein — masalan ‘2 wala’ ya ‘dusra’ — ya photo walay card se Add dabayein."+
    (g.ids.length>4?" Aur bhi hain; naam thoda sa aur likh dein to bilkul sahi wala dikha dunga.":"");
 const r=R(prefix+head+"\n"+entries.map((e,i)=>fdLine(e,i+1)).join("\n")+ask,
  entries.map(e=>byId(e.id)),
  entries.length===1?["Haan, yeh wala add karo","Nahi"]
   :entries.map((e,i)=>(i+1)+" wala add karo"));
 fdSetPending(entries,"choose",queue);
 return r}
function fdUnknownReply(unknown){
 const what=unknown.length?"‘"+unknown.join("’, ‘")+"’ mujhe menu mein nahi mila. ":"";
 return R(what+"Koi baat nahi — aadha naam bhi chalega, spelling ghalat ho to bhi photo dikha kar pooch lunga.\n"+
  "Try karein: ‘zing’, ‘cown crust’, ‘piza’, ya ‘3 items recommend karo’. Phir ‘teenon add karo’ keh dein, sab cart mein chala jayega.",
  [byId("zinger-burger"),byId("crown-crust"),byId("loaded-fries")].filter(Boolean),
  ["3 items recommend karo","Menu dikhao","500 ke andar kya hai?","Aaj ki offers?"])}
function fdHandleSmartAdd(raw,q){
 const {exact,groups,unknown}=fdParseSmart(raw);
 if(!exact.length&&!groups.length){
  if(!unknown.length&&/(kaise|how|order|checkout)/.test(q))return null; /* let checkout answer */
  return fdUnknownReply(unknown)}
 if(exact.length&&!groups.length&&!unknown.length)return addManyReply(raw);
 const added=[],soon=[];
 for(const f of exact){
  if(f.it.comingSoon||!f.it.variants[f.v][1]){soon.push(f.it.name);continue}
  addToCartById(f.it.id,f.v,f.qty); added.push(f)}
 if(added.length)CTX.lastItem=added[added.length-1].it;
 let prefix=fdAddedText(added,soon);
 if(unknown.length)prefix+=(prefix?"\n\n":"")+"‘"+unknown.join("’, ‘")+
  "’ menu mein nahi mila, woh add nahi kiya.";
 if(groups.length)return fdPresentGroups(groups,prefix?prefix+"\n\nLekin ek cheez confirm kar lein — ":"");
 return R(prefix+"\nAur kuch add karun, ya checkout karein?",added.map(f=>f.it),CHIPS.cart)}
const fdNum=w=>/^\d{1,2}$/.test(w)?+w:(QTY[w]||null);
function fdOrdinals(q){
 const out=[],push=n=>{if(n&&Math.abs(n)<=9&&!out.includes(n))out.push(n)};
 const multi=q.match(/\b(\d{1,2}(?:\s+(?:aur|and)\s+\d{1,2})+)\s+(?:wala|wale|wali)\b/);
 if(multi)(multi[1].match(/\d{1,2}/g)||[]).forEach(n=>push(+n));
 const words=q.split(" ");
 words.forEach((w,i)=>{
  if(/^(nahi|nahin|mat)$/.test(words[i+1]||""))return;  /* pehla NAHI dusra */
  if(FD_ORDINAL[w])push(FD_ORDINAL[w]);
  else if(w==="pehle"&&/^(wala|wali|wale|ki|ka)$/.test(words[i+1]||""))push(1);
  else if(/^\d{1,2}$/.test(w)&&(/^(wala|wali|wale|number|no)$/.test(words[i+1]||"")
    ||words[i-1]==="number"))push(+w)});
 return out}
function fdShownRequest(q){
 const ords=fdOrdinals(q);
 if(ords.length)return{type:"ordinal",ords};
 const words=q.split(" ");
 for(const w of words)if(FD_ALL_N[w])return{type:"first",n:FD_ALL_N[w],word:w};
 for(let i=0;i<words.length;i++){
  const n=fdNum(words[i]); if(!n||n>12)continue;
  const prev=words[i-1]||"",next=words[i+1]||"";
  if(["pehle","first","shuru","upar","yeh","ye","wo","woh","wahi","yehi","sirf","se"].includes(prev)
     ||["items","item","cheezein","cheezain","cheez","options","option"].includes(next)
     ||(prev==="ke"&&["shuru","upar"].includes(words[i-2]||"")))
   return{type:"first",n}}
 if(/\b(sabhi|saare|saaray|sare|all)\b/.test(q)||(/\bsab\b/.test(q)&&!/sab se\b/.test(q))
    ||/(recommended|upar|dikhaye|dikhai|yeh|ye|wahi|in)\s+(wale|items|cheezein|options)\b/.test(q)
    ||/\bpoori list\b/.test(q))return{type:"all"};
 return null}
function fdClarifyShown(shown,wanted){
 const r=R("Maine abhi "+shown.length+" item"+(shown.length>1?"s":"")+" dikhaye thay, "+
  wanted+" nahi — is liye maine kuch add nahi kiya, ghalat cheez cart mein na chali jaye.\n"+
  shown.map((e,i)=>fdLine(e,i+1)).join("\n")+
  "\n\n‘Sab add karo’ likh dein, ya number bata dein (masalan ‘2 wala’).",
  shown.map(e=>byId(e.id)),["Sab add karo",...shown.map((e,i)=>(i+1)+" wala add karo")].slice(0,4));
 CTX.fdShown=shown.map(e=>({...e}));
 return r}
/* "yeh 3 items add kar do" / "teenon" / "sab" / "pehle 2" / "2 wala" */
function fdHandleShown(raw,q){
 if(/(hata|remove|nikaal|nikal|delete|clear)/.test(q))return null;
 const req=fdShownRequest(q); if(!req)return null;
 const wantsAdd=fdAddIntent(q);
 if(req.type!=="ordinal"&&!wantsAdd)return null;
 if(parseCartItems(raw).found.length)return null;      /* a named item always wins */
 if(fdParseSmart(raw).groups.length)return null;        /* "sab zing" is about zing */
 const shown=(CTX.fdPending&&CTX.fdPending.entries)||CTX.fdShown||[];
 const queue=(CTX.fdPending&&CTX.fdPending.queue)||[];
 if(!shown.length){
  if(!wantsAdd)return null;
  const recs=["zinger-burger","crown-crust","bihari-kabab-pratha"].map(byId).filter(Boolean);
  return R("Abhi maine kuch dikhaya hi nahi, to guess karke cart nahi bharunga. Ye meri 3 recommendations hain:\n"+
   recs.map((it,i)=>fdLine(fdEntry(it.id),i+1)).join("\n")+
   "\n\nPasand aayen to ‘teenon add karo’ likh dein, ya number bata dein.",
   recs,["Teenon add karo","1 wala add karo","Menu dikhao"])}
 if(req.type==="ordinal"&&!wantsAdd&&/(price|kitna|kitni|kya hai|dikhao|batao|detail)/.test(q)){
  const i=req.ords[0]===-1?shown.length-1:req.ords[0]-1;
  if(!shown[i])return fdClarifyShown(shown,req.ords[0]+" number wala");
  const it=byId(shown[i].id);
  const r=R(fmt(it)+"\n"+(it.desc||"")+"\nAdd karun to ‘haan’ likh dein.",[it],
   ["Haan, yeh wala add karo","Nahi"]);
  fdSetPending([shown[i]],"choose",queue); return r}
 let entries;
 if(req.type==="all")entries=shown;
 else if(req.type==="first"){
  if(req.n>shown.length)return fdClarifyShown(shown,req.n);
  entries=shown.slice(0,req.n)}
 else{
  const idx=req.ords.map(n=>n===-1?shown.length-1:n-1);
  if(idx.some(i=>!shown[i]))return fdClarifyShown(shown,req.ords.join(", ")+" number wala");
  entries=idx.map(i=>shown[i])}
 entries=entries.map(e=>({...e}));
 if(/\b(large|small|regular|medium|bara|bari|chhota|chota|mayo|double)\b/.test(q))
  entries.forEach(e=>e.local=q);                        /* "2 wala large add karo" */
 const adad=q.match(/\b(\d{1,2})\s+adad\b/);
 if(adad)entries.forEach(e=>e.qty=+adad[1]);
 return fdFinishAdd(entries,queue)}
/* ---- substitution (Adil screenshot, 2026-12-20) ---------------------------
   "oky yeh teeno add kar do bas zinger ki jagah patty add krna" means the
   three cards on screen, Zinger OUT, Patty Burger IN. It used to add 2x
   Zinger ("kar do" ka do = 2), call oky/jagah unknown and fuzzy "krna"
   into Korean Wings. A customer writes his own way, so:
   * "X ki jagah Y", "X ke badle Y", "X hata kar Y", "X nahi Y" are all one
     substitution; a list word (teeno/sab/pehle 2) applies it to the cards
     shown, existing cart lines are NOT touched;
   * bare "patty" here is Patty Burger (never in the strict parser, where
     "double patty" is a variant); size swaps ("regular ki jagah large")
     stay with the change handler;
   * anything unclear (generic pizza, X not in the list, Coming Soon,
     unknown name) adds NOTHING and asks. Y is never added twice. */
function fdSubSide(text){
 const found=parseCartItems(text).found;
 if(!found.length&&/\bpatty\b/.test(text)&&!/\b(single|double)\b/.test(text)){
  const words=text.split(" "),i=words.indexOf("patty"); let qty=1,qtySpecified=false;
  for(let k=i-1;k>=0&&i-k<=3;k--){
   if(words[k]==="do"&&/^(kar|daal|dal|de|add)$/.test(words[k-1]||""))continue;
   if(QTY[words[k]]){qty=QTY[words[k]];qtySpecified=true;break}
   if(/^\d{1,2}$/.test(words[k])&&+words[k]>0&&+words[k]<=50){qty=+words[k];qtySpecified=true;break}}
  return [{it:byId("patty-burger"),v:0,qty,generic:false,alias:"patty",qtySpecified}]}
 return found}
function fdHandleSubstitution(raw,q){
 let m,kind=null;
 if((m=q.match(/^(.+?)\s+(?:ki|ke|ka)\s+(?:jagah|badle)(?:\s+(?:par|mein|pe))?\s+(.+)$/))
    ||(m=q.match(/^(.+?)\s+(?:jagah|badle)\s+(.+)$/)))kind="jagah";
 else if((m=q.match(/^(.+?)\s+(?:hata|nikaal|nikal|remove)\s+(?:kar|ke|karke|karkay|kr)\s+(.+)$/)))kind="hata";
 else if((m=q.match(/^(.+?)\s+(?:nahi|nahin)\s+(.+)$/)))kind="nahi";
 if(!m)return null;
 const left=m[1].trim(),right=m[2].trim();
 if(/(price|kitna|kitni|kitne|rate)\b/.test(q)&&!fdAddIntent(q))return null;
 const xs=fdSubSide(left),ys=fdSubSide(right);
 /* size / bottle swap, not an item substitution: change handler ka kaam */
 if(!ys.length&&/\b(large|small|regular|medium|bara|bari|chhota|chota|litre|ml|pcs|mayo)\b/.test(right))return null;
 if(!xs.length&&kind==="nahi")return null;
 if(!xs.length&&!ys.length)return null;
 if(xs.length===1&&ys.length===1&&xs[0].it.catId==="drinks"&&ys[0].it.catId==="drinks")return null;
 if(kind==="nahi"&&!ys.length)return null;      /* plain negation, purana jawab */
 const req=fdShownRequest(q),wantsAdd=fdAddIntent(q);
 if(!req&&!wantsAdd&&kind==="nahi")return null;
 const ask=why=>R(why+" Is liye maine kuch add nahi kiya — ghalat cheez cart mein na chali jaye.\n"+
  "Saaf naam likh dein, masalan ‘teeno add karo bas zinger ki jagah patty’, main bilkul waisa hi kar dunga.",
  [],CHIPS.cart);
 if(xs.length!==1||ys.length!==1)
  return ask(!ys.length?"Jis cheez se badalna hai woh mujhe menu mein saaf nahi mili."
   :"Ek cheez ki jagah ek hi cheez samajh aati hai, yahan naam uljhe hue hain.");
 let x=xs[0]; const y=ys[0];
 if(y.generic)return ask("‘"+y.alias+"’ mein kai options hain — konsa wala?");
 if(y.it.comingSoon)return ask(y.it.name+" abhi Coming Soon hai.");
 if(x.it.id===y.it.id)return ask(x.it.name+" ki jagah wohi "+y.it.name+" kaha hai.");
 const yEntry={id:y.it.id,qty:y.qty||1,local:right};
 const lead="Done! "+x.it.name+" ki jagah "+y.it.name+" rakha hai:";
 if(req){
  const shown=(CTX.fdPending&&CTX.fdPending.entries)||CTX.fdShown||[];
  if(!shown.length)return ask("Abhi maine koi list dikhayi hi nahi, to ‘teeno/sab’ se guess nahi karunga. Pehle ‘3 items recommend karo’ keh dein.");
  let entries;
  if(req.type==="all")entries=shown;
  else if(req.type==="first"){
   if(req.n>shown.length)return fdClarifyShown(shown,req.n);
   entries=shown.slice(0,req.n)}
  else{
   const idx=req.ords.map(n=>n===-1?shown.length-1:n-1);
   if(idx.some(i=>!shown[i]))return fdClarifyShown(shown,req.ords.join(", ")+" number wala");
   entries=idx.map(i=>shown[i])}
  entries=entries.map(e=>({...e}));
  if(x.generic){
   const cand=entries.filter(e=>(byId(e.id)||{}).catId===x.it.catId);
   if(cand.length!==1)return ask("Dikhayi hui list mein ‘"+x.alias+"’ saaf ek nahi hai.");
   x={...x,it:byId(cand[0].id),generic:false}}
  const at=entries.findIndex(e=>e.id===x.it.id);
  if(at<0)return ask(x.it.name+" dikhayi hui list mein hai hi nahi ("+
   entries.map(e=>byId(e.id).name).join(", ")+").");
  entries.splice(at,1);
  /* Y pehle se list mein hai to dobara nahi — ek hi dafa */
  if(!entries.some(e=>e.id===y.it.id))entries.splice(at,0,yEntry);
  CTX.fdPending=null;
  return fdFinishAdd(entries,[],"Done! "+x.it.name+" ki jagah "+y.it.name+" rakha hai:")}
 /* bare: cart line swap, ya sirf Y add */
 const lines=cart.filter(c=>c.id===x.it.id);
 if(lines.length&&(kind==="hata"||!wantsAdd)){
  if(lines.length>1)return ask("Cart mein "+x.it.name+" ki ek se zyada lines hain — konsi wali?");
  const qty=wantsAdd&&y.qtySpecified?y.qty:lines[0].qty;
  cart=cart.filter(c=>c!==lines[0]); save(); renderCart();
  return fdFinishAdd([{...yEntry,qty}],[],lead)}
 if(wantsAdd)return fdFinishAdd([yEntry],[],lead);
 return ask(x.it.name+" cart mein hai hi nahi, to badalne ko kuch nahi. ‘"+y.it.name+" add karo’ likh dein to daal dunga.")}
function fdHandleConfirm(raw,q){
 if(/(hata|remove|nikaal|nikal|delete|clear)/.test(q))return null;
 const pending=CTX.fdPending,shown=CTX.fdShown||[];
 const decline=/\b(nahi|nahin)\b/.test(q)||/^(no|na)\b/.test(q);
 const yes=/\b(haan|han|ji|yes|bilkul|yehi|yahi)\b/.test(q)
  ||/^(ok|okay|theek|sahi|add karo|add kar do|daal do|dal do|kar do|chahiye|le lo|yeh wala|ye wala)\b/.test(q)
  ||/\b(yeh|ye) wala\b/.test(q)
  ||(fdAddIntent(q)&&q.split(" ").length<=5);
 if(!decline&&!yes)return null;
 if(parseCartItems(raw).found.length||fdParseSmart(raw).groups.length)return null;
 if(decline){
  if(!pending)return null;
  const queue=pending.queue||[]; CTX.fdPending=null;
  if(queue.length)return fdPresentGroups(queue,"Theek hai, woh nahi add kiya. Ab agli cheez — ");
  CTX.fdShown=[];                        /* a declined card stays declined */
  return R("Theek hai, kuch add nahi kiya — cart waisi hi hai"+
   (cart.length?" ("+rs(cartTotal())+")":" (khaali hai)")+". Aur kya dikhaun?",
   [],["3 items recommend karo","Menu dikhao","500 ke andar kya hai?","Cart dikhao"])}
 if(!pending){
  if(shown.length===1&&/\b(yeh|ye|yehi|yahi|haan|han)\b/.test(q))return fdFinishAdd(shown,[]);
  if(shown.length>1&&/^(haan|han|ji|yes|ok|okay|add karo|add kar do|daal do)\b/.test(q)){
   const r=R("Zaroor — in mein se konsa add karun?\n"+shown.map((e,i)=>fdLine(e,i+1)).join("\n")+
    "\n\nNumber likh dein (masalan ‘2 wala’), ya ‘sab add karo’.",
    shown.map(e=>byId(e.id)),["Sab add karo",...shown.map((e,i)=>(i+1)+" wala add karo")].slice(0,4));
   fdSetPending(shown.map(e=>({...e})),"choose",[]); return r}
  return null}
 if(pending.mode!=="all"&&pending.entries.length>1){
  const entries=pending.entries;
  const r=R("Konsa wala? Number bata dein, main ghalat cheez add nahi karna chahta:\n"+
   entries.map((e,i)=>fdLine(e,i+1)).join("\n"),
   entries.map(e=>byId(e.id)),entries.map((e,i)=>(i+1)+" wala add karo"));
  fdSetPending(entries,"choose",pending.queue||[]); return r}
 return fdFinishAdd(pending.entries,pending.queue||[])}
const FD_POOLS=[
 [/(spicy|mirchi|teekha|fiery)/,["the-fiery-double","hot-wings","peri-peri-pizza","tikka-sandwich","korean-wings"]],
 [/(cheesy|cheese|creamy)/,["crown-crust","alfredo-pasta","malai-extreme","loaded-fries","kabab-crust"]],
 [/(family|ghar wal|group|dost|party)/,["family-meal","crown-crust","wow-meal","combo-1","combo-2"]],
 [/(light|halka|snack)/,["patty-burger","regular-fries","nuggets","pratha-wrap","jumbo-burger"]],
 [/(desi)/,["bihari-kabab-pratha","chapli-extreme","bihari-kabab-pizza","tandori-chicken","double-chapli"]]];
function fdRecPool(q){
 const all=items().filter(i=>!i.comingSoon&&i.variants[0][1]);
 const num=(q.match(/\b(\d{3,5})\b/)||[])[1];
 if(num&&/(andar|under|below|tak|budget)/.test(q))
  return all.filter(i=>i.variants[0][1]<=+num&&!["sides","drinks"].includes(i.catId))
   .sort((a,b)=>b.variants[0][1]-a.variants[0][1]);
 for(const[re,ids]of FD_POOLS)if(re.test(q))return ids.map(byId).filter(Boolean);
 for(const[w,cat]of Object.entries(FD_CATWORD))
  if(w!=="chicken"&&new RegExp("\\b"+w+"\\b").test(q))
   return w==="wings"?["korean-wings","hot-wings","grilled-wings"].map(byId).filter(Boolean)
    :all.filter(i=>i.catId===cat);
 return ["zinger-burger","crown-crust","bihari-kabab-pratha","family-meal",
  "loaded-fries","alfredo-pasta","korean-wings","tower-burger"].map(byId).filter(Boolean)}
function fdRecommendN(q){
 const words=q.split(" ");
 for(let i=0;i<words.length;i++){
  const n=fdNum(words[i]); if(!n||n>8)continue;
  if(["items","item","cheezein","cheezain","cheez","options","option","recommend","suggest",
      "recommendations",...Object.keys(FD_CATWORD),"burgers","pizzas"].includes(words[i+1]||"")||["recommend","suggest","sirf","mujhe"].includes(words[i-1]||""))return n}
 return null}
/* "3 items recommend karo" shows exactly 3, and "...aur add kar do" in the
   same breath adds exactly those 3 */
function fdHandleRecommend(raw,q){
 /* "recommended wale add karo" means the cards already on screen, not a
    fresh recommendation */
 if(!/(\brecommend\b|\bsuggest\b|mashwara)/.test(q))return null;
 const n=fdRecommendN(q),wantsAdd=fdAddIntent(q);
 if(!n&&!wantsAdd)return null;
 if(parseCartItems(raw).found.some(f=>!f.generic))return null;
 const pool=fdRecPool(q),count=n||3;
 if(!pool.length)return R("Is budget mein main item nahi mila. Sab se sasta Patty Burger Rs. 310 hai — woh dikhaun?",
   [byId("patty-burger")].filter(Boolean),CHIPS.food);
 if(count>pool.length){
  const r=R("Is mein sirf "+pool.length+" items hain, "+count+" nahi — is liye maine kuch add nahi kiya:\n"+
   pool.slice(0,4).map((it,i)=>fdLine(fdEntry(it.id),i+1)).join("\n")+
   "\n\n‘Sab add karo’ likh dein ya number bata dein.",
   pool.slice(0,4),["Sab add karo","Menu dikhao","Cart dikhao"]);
  CTX.fdShown=pool.map(it=>fdEntry(it.id)); return r}
 const chosen=pool.slice(0,count),entries=chosen.map(it=>fdEntry(it.id));
 if(wantsAdd){
  const {added,soon}=fdAddEntries(entries); CTX.fdPending=null;
  const r=R(fdAddedText(added,soon,"Done! Maine ye "+count+" items recommend kiye aur cart mein add bhi kar diye:")+
   "\nPasand na aaye to naam likh kar hata bhi sakte hain, masalan ‘fries hata do’. Checkout karein?",
   chosen,CHIPS.cart);
  CTX.fdShown=entries; return r}
 const r=R("Ye rahe "+count+" recommendations:\n"+entries.map((e,i)=>fdLine(e,i+1)).join("\n")+
  "\n\nSab chahiye to ‘"+(count===3?"teenon":count===2?"dono":"sab")+" add karo’ likh dein, "+
  "ya number bata dein (masalan ‘2 wala’).",
  chosen,["Sab add karo","1 wala add karo","Cart dikhao","Menu dikhao"]);
 CTX.fdShown=entries; CTX.fdPending=null;
 if(chosen[0]){CTX.lastItem=chosen[0];CTX.lastCat=chosen[0].catId}
 return r}
function fdHandleBare(raw){
 const {groups}=fdParseSmart(raw);
 return groups.length?fdPresentGroups(groups,""):null}


/* ---- Deeky: cart badalna (Adil, 2026-12-18) -------------------------------
   "regular nahi large kar de" must change the item ALREADY in the cart,
   exactly as asked - never add a second one, never read "regular nahi" as
   a removal or a negation. Real menu shapes this is built around:
   * variants: pizzas Small/Regular/Large (Crown/Kabab/Lasagna/Bihari only
     Regular+Large), Regular Fries Regular/Large, pasta Regular/Large,
     Double Trouble Single/Double Patty, Hot Wings 2/4-Pcs., Grilled Wings
     6-Pcs./with Mayo, Nuggets 5/10-Pcs. Everything else is one size, and
     Deeky says so instead of inventing a Large Zinger.
   * bottles are SEPARATE item ids (bottle-300ml / 500ml / 1-litre /
     1-5-litre), so "bottle 1 litre kar do" swaps the line's item, keeping
     the quantity. There is no Medium anywhere on this menu.
   Rules, same spirit as the strict parser:
   * A change never adds a new item by itself. Not in the cart = photo card
     and a question; only "haan" adds it. Ambiguous (two pizzas, two sizes
     of one item, bare "large kar do" with several lines) = numbered cart
     lines, NOTHING changed, "2 wala / pehla" then applies it.
   * Partial/mistyped names ("fris ko large", "cown ko large") go through
     the same photo-card confirmation as smart adds, never a silent guess.
   * If the target size is already a cart line the quantities MERGE into
     one line. Cafe lines in the shared cart are never touched by Deeky.
   * Explicit adds still add ("large fries add karo", "2 wala large add
     karo", "teenon add karo"); price questions, recommendations, removals
     and clear-cart are left to their own handlers below. */
const FD_NUMWORD="ek|aik|one|do|two|teen|three|chaar|char|four|paanch|panch|five|cheh|chhe|six|saat|seven|aath|eight|nau|nine|dus|das|ten";
const FD_BOTTLES=["bottle-300ml","bottle-500ml","bottle-1-litre","bottle-1-5-litre"];
const FD_CHANGE_WORDS=new Set(("kam zyada barha barhao barhana ghata ghatao badal badlo badalna change convert switch "+
 "upgrade downgrade jagah badle instead make more less another increase reduce quantity tadaad tadad isko usko isi usi "+
 "isay isey usay wapis wapas dobara karde kardo banao bana set wala wali wale size medium mayo double single large "+
 "regular small bara bari big chhota chota chhoti choti darmiyana pehle ab abhi sirf bas theek sahi ji by to it the "+
 "mein hai hain tha thay thi jo woh wo yeh ye isi usi in un inn sab dono donon hata hatao nikal nikaal remove delete de do na").split(/\s+/));
const fdChNum=w=>w==null?null:/^\d+$/.test(w)?+w:(QTY[w]||null);
const fdRestLines=()=>cart.filter(c=>!isCafeId(c.id)&&byId(c.id));
const fdCartLineText=c=>{const i=byId(c.id);
 return c.qty+" x "+i.name+" ("+i.variants[c.v][0]+") \u2014 "+rs(i.variants[c.v][1]*c.qty)};
function fdSizeLabel(size){
 if(!size)return"";
 if(size.kind==="bottle")return (byId(size.key)||{}).name||size.key;
 if(size.key==="mayo")return "with Mayo";
 if(size.key==="single")return "Single Patty";
 if(size.key==="double")return "Double Patty";
 if(/ pcs$/.test(size.key))return size.key.replace(" pcs","-Pcs.");
 return size.key[0].toUpperCase()+size.key.slice(1)}
/* every size mentioned, in order. The LAST one that was not rejected is the
   target ("regular nahi large", "large nahi regular", "regular ko large",
   "large kar do, regular nahi" all read correctly); an earlier / rejected
   one is only a hint about which cart line was meant. */
function fdSizeMentions(q){
 const pats=[
  [/\b(?:1 5 litre|derh litre|1500 ?ml)\b/g,()=>"bottle-1-5-litre","bottle"],
  [/\b(?:1 litre|ek litre|1000 ?ml)\b/g,()=>"bottle-1-litre","bottle"],
  [/\b(?:half litre|aadha litre|adha litre|500 ?ml)\b/g,()=>"bottle-500ml","bottle"],
  [/\b300 ?ml\b/g,()=>"bottle-300ml","bottle"],
  [/\b(\d{1,2}) (?:pcs|pc|pieces)\b/g,m=>m[1]+" pcs","variant"],
  [/\b(?:small|smal|smoll|chhota|chota|chhoti|choti)\b/g,()=>"small","variant"],
  [/\b(?:regular|reguler|regulr)\b/g,()=>"regular","variant"],
  [/\b(?:medium|darmiyana)\b/g,()=>"medium","variant"],
  [/\b(?:large|larg|laarge|lrge|bara|bari|big)\b/g,()=>"large","variant"],
  [/\bmayo\b(?! fries)/g,()=>"mayo","variant"],          /* Mayo Fries is a name */
  [/\bsingle patty\b|\bsingle(?= (?:kar|karo|bana)\b)/g,()=>"single","variant"],
  [/\bdouble patty\b|\bdouble(?= (?:kar|karo|bana)\b)/g,()=>"double","variant"]];
 const out=[];
 for(const[re,key,kind]of pats){let m;
  while((m=re.exec(q)))out.push({key:key(m),kind,at:m.index,end:m.index+m[0].length})}
 out.sort((a,b)=>a.at-b.at||b.end-a.end);
 const kept=out.filter((x,i)=>!out.some((y,j)=>j<i&&x.at<y.end&&y.at<x.end));
 kept.forEach((x,i)=>{
  const after=(q.slice(x.end).trim().split(" ")[0]||"");
  const before=(q.slice(0,x.at).trim().split(" ").pop()||"");
  x.rejAfter=/^(nahi|nahin|mat|na)$/.test(after);
  /* "regular NAHI large": that nahi belongs to the size before it, and the
     size after it is exactly what was asked for */
  const prev=kept[i-1];
  const between=prev?q.slice(prev.end,x.at).trim():"";
  x.rejBefore=/^(nahi|nahin|not)$/.test(before)&&!/^(nahi|nahin|mat|na)$/.test(between);
  x.rejected=x.rejAfter||x.rejBefore});
 return kept}
function fdVariantFor(it,key){
 if(!it||!key)return -1;
 return it.variants.findIndex(v=>{const l=norm(v[0]);
  return key==="mayo"?/\bmayo\b/.test(l)
   :key==="single"?l.startsWith("single")
   :key==="double"?l.startsWith("double"):l===key})}
/* what is being asked for: a size, a quantity, or both. Item aliases are
   blanked out first so "combo 1 kar do" is a name, not "quantity 1", and a
   number in "4 pcs" / "1 litre" is a size, never a quantity. */
function fdChangeRequest(q,aliases){
 /* "1-Pc Crispy Chicken" - that pcs is the NAME, not a requested size */
 const mentions=fdSizeMentions(q).filter(x=>!(/ pcs$/.test(x.key)
  &&(aliases||[]).some(a=>a.includes(q.slice(x.at,x.end)))));
 let live=mentions.filter(x=>!x.rejected);
 /* "nahi, large kar do" - the nahi corrects what came before, not the size */
 if(!live.length&&mentions.length&&mentions.every(x=>x.rejBefore&&!x.rejAfter))live=mentions;
 const size=live.length?live[live.length-1]:null;
 const source=size?[...mentions].reverse().find(x=>x!==size&&x.key!==size.key)||null:null;
 let q2=" "+q+" ";
 (aliases||[]).forEach(a=>{if(a)q2=q2.split(" "+a+" ").join(" item ")});
 q2=q2.replace(/\s+/g," ").trim();
 const N="(\\d{1,2}|"+FD_NUMWORD+")",NB="(\\d{1,3}|"+FD_NUMWORD+")";
 const find=re=>q2.match(new RegExp(re));
 let delta=null,set=null,m;
 if((m=find("\\b"+N+" aur\\b"))||(m=find("\\baur "+N+"(?: kar| karo| chahiye)?$"))
    ||(m=find("\\b"+N+" more\\b")))delta=fdChNum(m[1]);
 else if(/\b(another|one more)\b/.test(q2))delta=1;
 else if((m=find("\\b"+N+" (?:kam|less)\\b")))delta=-fdChNum(m[1]);
 else if(/\b(kam kar|kam karo|kam karde|ghata|reduce|one less)\b/.test(q2))delta=-1;
 else if((m=find("\\b"+N+" (?:barha|zyada)\\b")))delta=fdChNum(m[1]);
 else if(/\b(barha do|barhao|increase|zyada kar|zyada karo)\b/.test(q2))delta=1;
 if(delta===null){
  if((m=find("\\b(?:quantity|qty|tadaad|tadad)(?: ko)? "+NB+"\\b"))
     ||(m=find("\\bmake (?:it |this )?"+NB+"\\b")))set=fdChNum(m[1]);
  else if((m=find("\\b"+NB+" adad\\b")))set=fdChNum(m[1]);
  else{const all=[...q2.matchAll(new RegExp("\\b"+NB+" (?:kar|karo|bana|karde|kardo)\\b","g"))];
   if(all.length)set=fdChNum(all[all.length-1][1])}}
 const verb=/\b(kar do|karo|kar dein|kar dena|kar dain|karde|kardo|kar|honi chahiye|hona chahiye|bana do|banao|bana|badal|badlo|change|convert|switch|upgrade|downgrade|set|make)\b/.test(q);
 const relative=!size&&/\bupgrade\b/.test(q)?1:!size&&/\bdowngrade\b/.test(q)?-1:null;
 const sizeAsk=!size&&!relative&&delta===null&&set===null
  &&(/\b(size|badal|badlo|change|convert|switch)\b/.test(q));
 return {size:size?{key:size.key,kind:size.kind}:null,
  source:source?{key:source.key,kind:source.kind,rejected:!!source.rejected}:null,
  mentions,delta,set,verb,relative,sizeAsk}}
const fdReqWords=req=>req.size?fdSizeLabel(req.size)
 :req.relative?(req.relative>0?"bara size":"chhota size")
 :req.delta!==null?(req.delta>0?Math.abs(req.delta)+" aur":Math.abs(req.delta)+" kam")
 :req.set!==null?req.set+" adad":"size";
function fdSpecLines(spec){
 if(spec.type==="line")return cart.filter(c=>c.id===spec.id&&c.v===spec.v);
 if(spec.type==="item")return cart.filter(c=>c.id===spec.id);
 if(spec.type==="bottle")return fdRestLines().filter(c=>byId(c.id).catId==="drinks");
 if(spec.alias==="wings")return fdRestLines().filter(c=>/wings/.test(c.id));
 return fdRestLines().filter(c=>byId(c.id).catId===spec.catId)}
const fdLineMatchesSize=(c,size)=>!size?true
 :size.kind==="bottle"?c.id===size.key
 :fdVariantFor(byId(c.id),size.key)===c.v;
/* one target + one request -> exactly one of: apply it, it is already so,
   ask which line, that size does not exist, or it is not in the cart.
   Nothing in here touches the cart. */
function fdPlanChange(spec,req){
 let lines=fdSpecLines(spec);
 if(!lines.length)return {status:"notInCart",spec};
 const bottle=spec.type==="bottle"||lines.every(c=>byId(c.id).catId==="drinks");
 /* quantity only - a stated size then says WHICH line ("large fries kam
    kar do" / "ek aur large fries"), it does not convert anything */
 if(req.delta!==null||(req.set!==null&&!req.size&&!req.relative)){
  const picked=req.size?lines.filter(c=>fdLineMatchesSize(c,req.size)):lines;
  if(req.size&&!picked.length)return {status:"missingSizeLine",spec,lines};
  if(picked.length>1)return {status:"ambiguous",spec,lines:picked};
  return {status:"ok",mode:"qty",spec,line:picked[0]}}
 if(req.sizeAsk){
  const ids=[...new Set(lines.map(c=>c.id))];
  if(ids.length>1&&!bottle)return {status:"ambiguous",spec,lines};
  return {status:"askSize",spec,lines,bottle}}
 if(bottle){
  if(req.size&&req.size.kind!=="bottle")return {status:"askSize",spec,lines,bottle:true};
  if(req.relative){
   if(lines.length>1)return {status:"ambiguous",spec,lines};
   const at=FD_BOTTLES.indexOf(lines[0].id),next=FD_BOTTLES[at+req.relative];
   return next?{status:"ok",mode:"size",spec,line:lines[0],targetId:next,targetV:0}
    :{status:"already",spec,line:lines[0],edge:true}}
  const targetId=req.size.key;
  const targetLine=lines.find(c=>c.id===targetId);
  if(req.set!==null&&targetLine)return {status:"ok",mode:"qty",spec,line:targetLine};
  let sources=lines.filter(c=>c.id!==targetId);
  if(!sources.length)return {status:"already",spec,line:targetLine};
  if(req.source){const s=sources.filter(c=>c.id===req.source.key); if(s.length)sources=s}
  if(sources.length>1)return {status:"ambiguous",spec,lines:sources};
  return {status:"ok",mode:"size",spec,line:sources[0],targetId,targetV:0}}
 /* several kinds ("pizza" with a Crown and a Tikka in the cart): a stated
    old size may narrow it to one, otherwise Deeky asks - never picks */
 if(new Set(lines.map(c=>c.id)).size>1){
  const cand=req.source?lines.filter(c=>fdLineMatchesSize(c,req.source)):[];
  if(cand.length&&new Set(cand.map(c=>c.id)).size===1)lines=cand;
  else return {status:"ambiguous",spec,lines:cand.length?cand:lines}}
 const it=byId(lines[0].id);
 if(req.relative){
  if(lines.length>1)return {status:"ambiguous",spec,lines};
  const v=lines[0].v+req.relative;
  if(!it.variants[v]||!it.variants[v][1])
   return it.variants.length>1?{status:"already",spec,line:lines[0],edge:true}
    :{status:"noVariant",spec,lines,it};
  return {status:"ok",mode:"size",spec,line:lines[0],targetId:it.id,targetV:v}}
 if(req.size.kind==="bottle")return {status:"noVariant",spec,lines,it};
 const targetV=fdVariantFor(it,req.size.key);
 if(targetV<0)return {status:"noVariant",spec,lines,it};
 const targetLine=lines.find(c=>c.v===targetV);
 /* "crown large 2 kar do" with a Large already there = that line, 2 adad */
 if(req.set!==null&&targetLine)return {status:"ok",mode:"qty",spec,line:targetLine};
 let sources=lines.filter(c=>c.v!==targetV);
 if(!sources.length)return {status:"already",spec,line:targetLine};
 if(req.source){const s=sources.filter(c=>fdLineMatchesSize(c,req.source));
  if(s.length)sources=s}
 if(sources.length>1)return {status:"ambiguous",spec,lines:sources};
 return {status:"ok",mode:"size",spec,line:sources[0],targetId:it.id,targetV}}
function fdApplyChange(plan,req){
 const c=plan.line,it=byId(c.id);
 if(plan.mode==="qty"){
  const old=c.qty,want=req.set!==null?req.set:old+(req.delta||0);
  const n=Math.min(50,want),label=it.name+" ("+it.variants[c.v][0]+")";
  if(n<1){cart=cart.filter(x=>x!==c);
   return {it,text:label+" "+old+" se 0 reh gaya, is liye cart se hata diya."}}
  c.qty=n;
  return {it,text:old===n
   ? label+" pehle se "+n+" adad hi tha, kuch change nahi kiya."
   : label+" "+old+" se "+n+" adad kar diya \u2014 "+rs(it.variants[c.v][1]*n)+"."
     +(want>50?" (Ek line mein zyada se zyada 50 hote hain.)":"")}}
 const oldV=it.variants[c.v],qty=c.qty,target=byId(plan.targetId),tv=target.variants[plan.targetV];
 const existing=cart.find(x=>x!==c&&x.id===plan.targetId&&x.v===plan.targetV);
 let final,note;
 if(existing){const was=existing.qty;
  existing.qty=Math.min(50,existing.qty+qty); cart=cart.filter(x=>x!==c); final=existing;
  note=tv[0]+" pehle se cart mein tha ("+was+" adad), dono mila kar ek hi line mein "+final.qty+" adad ho gaye."}
 else{c.id=plan.targetId; c.v=plan.targetV;
  if(req.set!==null)c.qty=Math.max(0,Math.min(50,req.set));
  final=c;
  note=req.set!==null?"Quantity "+final.qty+" kar di.":"Quantity wahi "+qty+" rahi."}
 if(final.qty<1){cart=cart.filter(x=>x!==final);
  return {it:target,text:it.name+" cart se hata diya (0 adad)."}}
 return {it:target,text:it.name+" ("+oldV[0]+" \u00b7 "+rs(oldV[1])+") \u2192 "
  +(target.id!==it.id?target.name+" (":"")+tv[0]+" \u00b7 "+rs(tv[1])
  +(target.id!==it.id?")":"")+" kar diya. "+note
  +" Line total: "+rs(tv[1]*final.qty)+"."}}
function fdChangedReply(results){
 cartSelected.clear(); save(); renderCart(); bounceCart();
 if(results.length)CTX.lastItem=results[results.length-1].it;
 return R("Done! Jaisa aapne kaha, waisa kar diya:\n"
  +results.map(x=>"\u2022 "+x.text).join("\n")
  +"\n\n"+(cart.length?"Cart total: "+rs(cartTotal())+" \u00b7 "+deliveryLine():"Cart ab khaali hai.")
  +"\nAur kuch badlun, ya checkout karein?",
  results.map(x=>x.it),cart.length?CHIPS.cart:CHIPS.home)}
function fdChangeUntouched(){
 return cart.length?"Cart bilkul waisi hi hai (Total: "+rs(cartTotal())+").":"Cart khaali hai."}
function fdAskLines(lines,req,head){
 const r=R((head||"Cart mein is se milti julti "+lines.length+" lines hain, is liye maine abhi kuch nahi badla \u2014 ghalat cheez na badal jaye.")
  +"\n"+lines.map((c,i)=>(i+1)+". "+fdCartLineText(c)).join("\n")
  +"\n\nKonsi wali "+fdReqWords(req)+" karun? Number likh dein \u2014 masalan \u20182 wala\u2019 ya \u2018pehla\u2019.",
  lines.map(c=>byId(c.id)),
  [...lines.map((c,i)=>(i+1)+" wala"),"Nahi, rehne do"].slice(0,4));
 CTX.fdChangePending={mode:"chooseLine",lines:lines.map(c=>({id:c.id,v:c.v})),req};
 return r}
function fdAskSizeReply(plan,req){
 if(plan.bottle){
  const now=plan.lines.map(c=>byId(c.id).name).join(", ");
  return R("Bottle ka \u2018large/regular\u2019 nahi hota \u2014 cart mein abhi "+now+" hai, aur sizes ye hain:\n"
   +FD_BOTTLES.map(id=>{const i=byId(id);return "\u2022 "+i.name+" \u2014 "+rs(i.variants[0][1])}).join("\n")
   +"\n\nKonsi kar dun? Masalan \u2018bottle 1 litre kar do\u2019. "+fdChangeUntouched(),
   plan.lines.map(c=>byId(c.id)),
   ["Bottle 500ml kar do","Bottle 1 litre kar do","Bottle 1.5 litre kar do","Cart dikhao"])}
 const it=byId(plan.lines[0].id);
 if(it.variants.length<2)return fdNoVariantReply({it,lines:plan.lines},req);
 return R(it.name+" ka size badalna hai? Cart mein abhi "
  +plan.lines.map(c=>it.variants[c.v][0]+" x"+c.qty).join(", ")+" hai. Sizes ye hain:\n"
  +it.variants.map(v=>"\u2022 "+v[0]+" \u2014 "+rs(v[1])).join("\n")
  +"\n\nKonsa kar dun? "+fdChangeUntouched(),[it],
  [...it.variants.map(v=>it.name+" "+v[0]+" kar do"),"Cart dikhao"].slice(0,4))}
function fdNoVariantReply(plan,req){
 const it=plan.it,asked=req.size?fdSizeLabel(req.size):fdReqWords(req);
 const extra=it.id==="loaded-fries"?" Large fries chahiye to Regular Fries ka Large "+rs(250)+" hai."
  :it.catId==="burgers"&&req.size&&req.size.key==="large"
   ? " Bara burger chahiye to Tower Burger "+rs(550)+" ya The Fiery Double "+rs(790)+" dekhein."
  :req.size&&req.size.key==="medium"?" Is menu mein Medium hai hi nahi.":"";
 return R(it.name+" ka "+asked+" nahi hota \u2014 main jhoota size nahi banaunga. "
  +(it.variants.length>1?"Is ke sizes ye hain: ":"Ye sirf ek hi size mein hai: ")
  +it.variants.map(v=>v[0]+" "+rs(v[1])).join(", ")+"."+extra
  +"\n"+fdChangeUntouched()+" Jo size hai woh likh dein, foran kar dunga.",
  [it],it.variants.length>1
   ? [...it.variants.map(v=>it.name+" "+v[0]+" kar do"),"Cart dikhao"].slice(0,4)
   : ["Cart dikhao","Menu dikhao","Recommend karo"])}
/* not in the cart: a change never quietly becomes an add */
function fdOfferChangeAdd(spec,req,head){
 let it=null,v=0;
 if(spec.type==="bottle"||(req.size&&req.size.kind==="bottle"&&spec.type!=="item"))
  it=byId(req.size&&req.size.kind==="bottle"?req.size.key:"bottle-300ml");
 else it=byId(spec.id||spec.defaultId);
 if(!it)return null;
 if(it.comingSoon)return R(it.name+" abhi Coming Soon hai, is liye na cart mein hai na add ho sakta hai. "
   +fdChangeUntouched(),[],CHIPS.home);
 if(req.size&&req.size.kind!=="bottle"){
  v=fdVariantFor(it,req.size.key);
  if(v<0)return fdNoVariantReply({it,lines:[]},req)}
 if(req.relative&&req.relative>0)v=it.variants.length-1;
 const qty=req.set!==null?req.set:req.delta!==null&&req.delta>0?req.delta:1;
 if(qty<1||(req.delta!==null&&req.delta<0))
  return R(it.name+" cart mein hai hi nahi, to kam kya karun? "+fdChangeUntouched()
   +"\nAdd karna ho to naam likh kar \u2018add karo\u2019 keh dein.",[it],CHIPS.cart);
 const r=R((head||it.name+" cart mein nahi hai, is liye badalne ko kuch nahi \u2014 aur main apni marzi se add bhi nahi karunga.")
  +"\nPhoto dekh lein: "+it.name+" ("+it.variants[v][0]+" \u00b7 "+rs(it.variants[v][1])+")"
  +(qty>1?", "+qty+" adad":"")+" add kar dun?\n\n\u2018Haan\u2019 likh dein to add kar dunga, \u2018nahi\u2019 to cart waisi hi rahegi.",
  [it],["Haan, add karo","Nahi, rehne do","Cart dikhao"]);
 CTX.fdChangePending={mode:"offerAdd",id:it.id,v,qty:Math.min(50,qty),req};
 return r}
function fdChangePlanReply(plan,req){
 if(plan.status==="ok")return fdChangedReply([fdApplyChange(plan,req)]);
 if(plan.status==="already"){const c=plan.line,it=byId(c.id);
  CTX.lastItem=it;
  return R(it.name+" cart mein pehle se "+it.variants[c.v][0]+" hai ("+c.qty+" adad \u00b7 "
   +rs(it.variants[c.v][1]*c.qty)+")"+(plan.edge?" \u2014 is se "+(req.relative>0?"bara":"chhota")+" size hai hi nahi":"")
   +", is liye kuch change nahi kiya.\nCart total: "+rs(cartTotal())+". Aur kuch badlun?",
   [it],CHIPS.cart)}
 if(plan.status==="ambiguous")return fdAskLines(plan.lines,req);
 if(plan.status==="askSize")return fdAskSizeReply(plan,req);
 if(plan.status==="noVariant")return fdNoVariantReply(plan,req);
 if(plan.status==="missingSizeLine"){
  const c=plan.lines[0],it=byId(c.id);
  if(req.delta!==null&&req.delta<0)
   return R("Cart mein "+fdCartLineText(c)+" hai, "+fdSizeLabel(req.size)
    +" wala hai hi nahi \u2014 to woh kam nahi kar sakta. "+fdChangeUntouched(),[it],CHIPS.cart);
  const spec=plan.spec.type==="cat"||plan.spec.type==="bottle"?{type:"item",id:it.id}:plan.spec;
  return fdOfferChangeAdd(req.size.kind==="bottle"?{type:"bottle"}:spec,req,
   "Cart mein "+fdCartLineText(c)+" hai, "+fdSizeLabel(req.size)
   +" wala alag se nahi hai \u2014 maine kuch nahi badla. Chahiye to "
   +(req.size.kind==="bottle"?"":it.name+" ko "+fdSizeLabel(req.size)+" bhi kar sakta hoon (\u2018"
     +it.name+" "+fdSizeLabel(req.size)+" kar do\u2019 likh dein), ya "))}
 return fdOfferChangeAdd(plan.spec,req)}
/* "haan / 2 wala / pehla / crown crust" answering a change question.
   Anything that is really a new request drops the question and is answered
   as itself, so a stale card can never fire later. */
function fdHandleChangePending(raw,q){
 const p=CTX.fdChangePending; if(!p)return null;
 /* "2 wala large ADD karo" is about the shown cards, not this question;
    "nahi, fries large kar do" is a new instruction, not a plain no */
 if((/\badd\b/.test(q)&&(p.mode==="chooseLine"||p.mode==="confirmSpec")&&!/^haan/.test(q))
    ||(/\bnahi\b/.test(q)&&fdSizeMentions(q).length&&/\b(kar do|karo)\b/.test(q)
       &&parseCartItems(raw).found.length)){CTX.fdChangePending=null; return null}
 const ords=fdOrdinals(q);
 const decline=/\b(nahi|nahin|rehne|cancel|mat)\b/.test(q)||/^(no|na)\b/.test(q);
 const yes=/\b(haan|han|ji|yes|bilkul|yehi|yahi)\b/.test(q)
  ||/^(ok|okay|theek|sahi|kar do|karo|badal do|add karo|yeh wala|ye wala|add kar do)\b/.test(q);
 /* a fresh change/add/menu request is not an answer to the old question */
 if(!ords.length&&!decline&&(!yes||/\b(menu|dikhao|recommend|price|clear|hata|remove|checkout)\b/.test(q)
    ||(fdSizeMentions(q).length&&/\b(kar do|karo|badal)\b/.test(q)&&parseCartItems(raw).found.length))){
  const named=q.split(" ").length<=5?parseCartItems(raw).found:[];
  const lines=p.lines||[];
  const hit=named.length&&lines.find(c=>c.id===named[0].it.id);
  if(!hit){CTX.fdChangePending=null; return null}
  CTX.fdChangePending=null;
  const line=cart.find(c=>c.id===hit.id&&c.v===hit.v);
  return line?fdChangePlanReply(fdPlanChange({type:"line",id:hit.id,v:hit.v},p.req),p.req)
   :R("Cart tab se badal gayi hai, woh line ab nahi hai. "+fdChangeUntouched(),[],CHIPS.cart)}
 if(decline&&!ords.length){CTX.fdChangePending=null;
  return R("Theek hai, kuch nahi badla \u2014 "+fdChangeUntouched()+" Aur kya karun?",
   [],cart.length?CHIPS.cart:CHIPS.home)}
 if(p.mode==="chooseLine"||p.mode==="chooseAdd"){
  const list=p.lines||p.entries;
  if(!ords.length){
   if(p.mode==="chooseLine")return fdAskLines(
    list.map(x=>cart.find(c=>c.id===x.id&&c.v===x.v)).filter(Boolean),p.req,
    "Konsi wali? Number bata dein, main ghalat cheez nahi badalna chahta:");
   CTX.fdChangePending=p;
   return R("Konsi wali? Number likh dein \u2014 masalan \u20182 wala\u2019. Maine abhi kuch nahi badla.",
    list.map(x=>byId(x.id)),list.map((x,i)=>(i+1)+" wala").slice(0,4))}
  const i=ords[0]===-1?list.length-1:ords[0]-1;
  if(!list[i]){
   const r=R("Maine "+list.length+" options dikhaye thay, "+ords[0]
    +" number wala hai hi nahi \u2014 kuch nahi badla. Number dobara likh dein.",
    list.map(x=>byId(x.id)),list.map((x,n)=>(n+1)+" wala").slice(0,4));
   CTX.fdChangePending=p; return r}
  CTX.fdChangePending=null;
  if(p.mode==="chooseAdd"){const e=list[i];
   addToCartById(e.id,e.v,e.qty); CTX.lastItem=byId(e.id);
   return fdChangedReply([{it:byId(e.id),text:byId(e.id).name+" ("
    +byId(e.id).variants[e.v][0]+" \u00b7 "+rs(byId(e.id).variants[e.v][1])+") x"+e.qty
    +" cart mein add kar diya, jaisa aapne chuna."}])}
  const hit=list[i],line=cart.find(c=>c.id===hit.id&&c.v===hit.v);
  if(!line)return R("Cart tab se badal gayi hai, woh line ab nahi hai. "+fdChangeUntouched(),[],CHIPS.cart);
  return fdChangePlanReply(fdPlanChange({type:"line",id:hit.id,v:hit.v},p.req),p.req)}
 if(!yes&&!ords.length){CTX.fdChangePending=null; return null}
 CTX.fdChangePending=null;
 if(p.mode==="offerAdd"){
  addToCartById(p.id,p.v,p.qty); const it=byId(p.id); CTX.lastItem=it;
  return fdChangedReply([{it,text:it.name+" ("+it.variants[p.v][0]+" \u00b7 "
   +rs(it.variants[p.v][1])+") x"+p.qty+" cart mein add kar diya."}])}
 if(p.mode==="confirmSpec")return fdChangePlanReply(fdPlanChange(p.spec,p.req),p.req);
 return null}
function fdChangeSpecOf(f){
 if(f.it.catId==="drinks")return {type:"bottle"};
 if(f.generic)return {type:"cat",catId:f.it.catId,alias:f.alias,defaultId:f.it.id};
 return {type:"item",id:f.it.id}}
/* partial / mistyped name in a change: photo card first, cart untouched */
function fdChangeGroupReply(g,req){
 const ids=g.ids.filter(id=>byId(id)&&!byId(id).comingSoon);
 const inCart=fdRestLines().filter(c=>ids.includes(c.id));
 const typed="\u2018"+g.original+"\u2019";
 if(inCart.length&&new Set(inCart.map(c=>c.id)).size>1)
  return fdAskLines(inCart,req,typed+" se cart mein ye lines mili hain, is liye maine abhi kuch nahi badla:");
 if(inCart.length){
  const it=byId(inCart[0].id);
  const r=R("Shayad aap ka matlab "+it.name+" hai? Photo dekh lein \u2014 cart mein abhi "
   +inCart.map(fdCartLineText).join(", ")+" hai.\n\n\u2018Haan\u2019 likh dein to "
   +fdReqWords(req)+" kar dunga, \u2018nahi\u2019 to kuch nahi badlunga.",
   [it],["Haan, kar do","Nahi, rehne do","Cart dikhao"]);
  CTX.fdChangePending={mode:"confirmSpec",spec:it.catId==="drinks"?{type:"bottle"}:{type:"item",id:it.id},req};
  return r}
 if(ids.length===1)return fdOfferChangeAdd(
  byId(ids[0]).catId==="drinks"?{type:"bottle"}:{type:"item",id:ids[0]},req,
  "Shayad aap ka matlab "+byId(ids[0]).name+" hai? Woh cart mein nahi hai, is liye badalne ko kuch nahi \u2014 aur main apni marzi se add bhi nahi karunga.");
 const entries=ids.slice(0,4).map(id=>{const it=byId(id);
  const v=req.size&&req.size.kind!=="bottle"?Math.max(0,fdVariantFor(it,req.size.key)):0;
  return {id,v,qty:req.set!==null?Math.min(50,req.set):req.delta>0?req.delta:1}});
 const r=R(typed+" cart mein nahi hai, aur is se ye items mile hain \u2014 maine kuch add nahi kiya:\n"
  +entries.map((e,i)=>{const it=byId(e.id);
    return (i+1)+". "+it.name+" \u2014 "+it.variants[e.v][0]+" \u00b7 "+rs(it.variants[e.v][1])}).join("\n")
  +"\n\nKonsa wala add karun? Number likh dein, masalan \u20182 wala\u2019 \u2014 ya \u2018nahi\u2019.",
  entries.map(e=>byId(e.id)),entries.map((e,i)=>(i+1)+" wala"));
 CTX.fdChangePending={mode:"chooseAdd",entries,req};
 return r}
function fdHandleChange(raw,q){
 const smart=fdParseSmart(raw);
 const exact=smart.exact;
 const groups=smart.groups.filter(g=>!FD_CHANGE_WORDS.has(g.token));
 const unknown=smart.unknown.filter(w=>!FD_CHANGE_WORDS.has(w));
 const req=fdChangeRequest(q,exact.map(f=>f.alias));
 const pronoun=/\b(isko|is ko|usko|us ko|isi|usi|isay|isey|yeh wala|ye wala|wo wala|woh wala|yehi|it)\b/.test(q);
 /* "2 zinger kar do" - the quantity sits before the name */
 if(!req.size&&req.delta===null&&req.set===null&&!req.relative&&!req.sizeAsk&&req.verb
    &&exact.length+groups.length===1){
  const f=exact[0]||groups[0];
  if(f&&f.qtySpecified)req.set=f.qty}
 if(!req.size&&req.delta===null&&req.set===null&&!req.relative&&!req.sizeAsk)return null;
 /* other people's jobs, left exactly as they were */
 if(/(cart clear|clear cart|cart khali|khali kar|sab hata|cart saaf|empty cart)/.test(q))return null;
 if(/\b(vs|compare|farq|difference)\b/.test(q))return null;
 if(/(kam|zyada) (spicy|mirchi|masala|namak|mayo|cheese)|\b(spicy|mirchi|masala) kam\b/.test(q))return null;
 if(/(recommend|suggest|mashwara|dikhao|menu|list|options)/.test(q)
    &&!/\b(cart|isko|is ko|usko|badal|jagah)\b/.test(q))return null;
 if(/(price|kitna|kitni|kitne|rate kya|daam|hoga|hogi)/.test(q)
    &&!/\b(kar do|karo|badal do|bana do|change kar|karde|kardo)\b/.test(q))return null;
 if(/(andar|under|below|budget)/.test(q)&&!/\bcart\b/.test(q))return null;
 if(/\b(hata do|hatao|remove|nikaal|nikal|delete|cancel kar)\b/.test(q)
    &&!(req.mentions.length>1&&req.verb))return null;
 /* an explicit add is an add - unless the sentence is plainly a swap
    ("regular nahi large add karo", "cart wali fries badal kar large karo") */
 const swap=(req.source&&req.source.rejected)
  ||/\b(jagah|badle|instead|badal|badlo|convert|switch|cart mein jo|cart wali|cart wala)\b/.test(q);
 if(/(\badd\b|daal|daalo|\bdal do\b|shamil|cart karo|cart kar do|mangwa)/.test(q)&&!swap)return null;
 /* "fries large mat karo" / "dont make it large" change nothing; a rejected
    OLD size with a new one after it ("regular mat karo, large karo") does */
 if(/\b(dont|don t|do not|never|mat)\b/.test(q)&&!(req.source&&req.source.rejected))return null;
 if(isNegated(q)&&!(req.size&&(req.verb||swap)&&(swap||req.source)))return null;
 if(req.size&&req.delta===null&&req.set===null&&!req.verb&&!swap&&!pronoun
    &&!/\bcart\b/.test(q))return null;               /* bare "fries large" is not an order */
 CTX.pendingClear=false;
 if(groups.length&&(exact.length||groups.length>1))
  return R("Ek ek karke badalte hain taake ghalat cheez na badle \u2014 pehle ek item ka naam likh dein, "
   +"masalan \u2018fries large kar do\u2019. "+fdChangeUntouched(),[],CHIPS.cart);
 if(groups.length===1&&!exact.length)return fdChangeGroupReply(groups[0],req);
 /* targets: named items (all bottle mentions are ONE bottle line), a shown
    card by number, "isko", the last item discussed, or the cart itself */
 let specs=[];
 for(const f of exact){const s=fdChangeSpecOf(f);
  if(!specs.some(x=>JSON.stringify(x)===JSON.stringify(s)))specs.push(s)}
 if(!specs.length){
  const ords=fdOrdinals(q),shown=CTX.fdShown||[];
  const at=ords.length?(ords[0]===-1?shown.length-1:ords[0]-1):-1;
  if(shown[at])specs=[byId(shown[at].id).catId==="drinks"?{type:"bottle"}:{type:"item",id:shown[at].id}];
  else if(unknown.length){
   const cafe=cafeItems().find(i=>norm(i.name).split(" ")
     .some(w=>w.length>4&&!FD_CHANGE_WORDS.has(w)&&!FD_IGNORE.has(w)
       &&q.split(" ").includes(w)));
   if(cafe)return R(cafe.name+" Fredez Cafe ka item hai \u2014 main Deeky hoon, cafe ke items main nahi badalta. "
     +"Cafe page par Fredez se keh dein, woh kar degi. "+fdChangeUntouched(),[],CHIPS.cart);
   return R("\u2018"+unknown.join("\u2019, \u2018")+"\u2019 mujhe menu mein nahi mila, is liye maine kuch nahi badla. "
     +fdChangeUntouched()+" Naam thoda saaf likh dein \u2014 aadha naam bhi chalega, photo dikha kar pooch lunga.",
     [],CHIPS.cart)}
  else if(pronoun&&CTX.lastItem)
   specs=[CTX.lastItem.catId==="drinks"?{type:"bottle"}:{type:"item",id:CTX.lastItem.id}];
  else{
   const lines=fdRestLines();
   if(!lines.length)return R(cart.length
     ?"Cart mein sirf Fredez Cafe ke items hain \u2014 woh main (Deeky) nahi badalta, cafe page par Fredez se keh dein. "+fdChangeUntouched()
     :"Cart khaali hai, badalne ko kuch hai hi nahi. Pehle kuch add karte hain?",
     cart.length?[]:[byId("zinger-burger"),byId("crown-crust")].filter(Boolean),CHIPS.home);
   const allWord=/\b(dono|donon|teenon|teeno|chaaron|sab|saare|saaray|sare|all)\b/.test(q);
   if(!allWord&&CTX.lastItem&&lines.some(c=>c.id===CTX.lastItem.id))
    specs=[CTX.lastItem.catId==="drinks"?{type:"bottle"}:{type:"item",id:CTX.lastItem.id}];
   else if(new Set(lines.map(c=>c.id)).size===1)
    specs=[byId(lines[0].id).catId==="drinks"?{type:"bottle"}:{type:"item",id:lines[0].id}];
   else{
    /* bare "large kar do": only the lines that CAN be large are candidates */
    const cand=req.size?lines.filter(c=>req.size.kind==="bottle"
      ?byId(c.id).catId==="drinks"
      :byId(c.id).catId!=="drinks"&&fdVariantFor(byId(c.id),req.size.key)>=0):lines;
    /* "dono / sab large kar do" is explicit: every line that CAN, at once
       (a Zinger simply has no Large, so it stays as it is) */
    if(allWord&&cand.length)
     specs=cand.map(c=>({type:"line",id:c.id,v:c.v}));
    else if(cand.length===1)specs=[{type:"line",id:cand[0].id,v:cand[0].v}];
    else if(!cand.length)return R("Cart ki koi cheez "+fdReqWords(req)
      +" nahi ho sakti:\n"+lines.map(c=>"\u2022 "+fdCartLineText(c)).join("\n")
      +"\n"+fdChangeUntouched()+" Item ka naam likh dein, main us ke sizes bata dunga.",[],CHIPS.cart);
    else return fdAskLines(cand,req,
      "Kis ko "+fdReqWords(req)+" karun? Maine abhi kuch nahi badla:")}}}
 if(specs.length===1)return fdChangePlanReply(fdPlanChange(specs[0],req),req);
 /* "fries aur crown crust large kar do": all of it, or none of it */
 const plans=specs.map(s=>fdPlanChange(s,req));
 if(plans.some(p=>p.status!=="ok"&&p.status!=="already"))
  return R("In mein se ek cheez par sawal hai (cart mein nahi hai, size nahi hai, ya do options hain), "
   +"is liye maine ABHI KUCH nahi badla \u2014 ek ek karke keh dein, masalan \u2018fries large kar do\u2019, "
   +"main har ek confirm karke kar dunga. "+fdChangeUntouched(),[],CHIPS.cart);
 return fdChangedReply(plans.map(p=>p.status==="already"
  ?{it:byId(p.line.id),text:byId(p.line.id).name+" pehle se "
    +byId(p.line.id).variants[p.line.v][0]+" tha."}
  :fdApplyChange(p,req)))}

/* ---- aam customer ki zuban (Adil, 2026-12-20) ------------------------------
   Customer apne tareeqay se likhta hai: "bhai 2 zinger krdo", "lekin fries
   nahi", "same phir se", "zinger kitne ka hai", "bas ek zinger". Asal QA
   sweep mein mile hue class bugs yahan theek hain. Usool wohi: saaf order
   foran, uljha ho to photo card + sawal, ghalat cheez kabhi chupke se nahi. */
function fdHandleExclusion(raw,q){
 const m=q.match(/^(.+?)\s+(?:lekin|magar|bas|par)\s+(.+?)\s+(?:nahi|nahin|mat)(?:\s+(?:chahiye|karo|karna|daalo|add|kardo))?\s*$/);
 if(!m)return null;
 const out=fdSubSide(m[2]); if(!out.length)return null;   /* "aur kuch nahi" */
 const outIds=out.map(f=>f.it.id),left=m[1],req=fdShownRequest(left);
 if(req&&fdAddIntent(left)){
  const shown=(CTX.fdPending&&CTX.fdPending.entries)||CTX.fdShown||[];
  if(!shown.length)return null;
  let entries=req.type==="all"?shown:req.type==="first"?shown.slice(0,req.n)
   :req.ords.map(n=>shown[n===-1?shown.length-1:n-1]).filter(Boolean);
  entries=entries.map(e=>({...e})).filter(e=>!outIds.includes(e.id));
  if(!entries.length)return R("Theek hai — "+out.map(f=>f.it.name).join(", ")+
   " nahi daala, aur baaki kuch bacha hi nahi, is liye kuch add nahi kiya.",[],CHIPS.cart);
  CTX.fdPending=null;
  return fdFinishAdd(entries,[],"Done! "+out.map(f=>f.it.name).join(", ")+" nahi daala, baaki ye hai:")}
 if(!fdAddIntent(left))return null;
 const keep=parseCartItems(left).found.filter(f=>!outIds.includes(f.it.id));
 if(!keep.length)return null;
 return fdFinishAdd(keep.map(f=>({id:f.it.id,qty:f.qty,local:left})),[],
  "Done! "+out.map(f=>f.it.name).join(", ")+" nahi daala, sirf ye hai:")}
function fdHandlePrice(raw,q){
 if(!/(price|kitna|kitne|kitni|daam|rate|ka hai|ki hai)/.test(q))return null;
 if(/(andar|under|below|budget|total|bill|delivery|baje)/.test(q))return null;
 const found=parseCartItems(raw).found.filter(f=>!f.generic);
 if(!found.length)return null;
 const its=found.map(f=>f.it); CTX.lastItem=its[0];
 return R(its.map(i=>fmt(i)+"\n"+(i.desc||"")).join("\n\n")+
  "\nAdd karna ho to ‘haan’ ya ‘add karo’ likh dein.",its,
  ["Haan, yeh wala add karo","Menu dikhao","Cart dikhao"])}
function fdHandleRepeat(raw,q){
 if(!/\b(same|wohi|wahi|phir se|dobara|again)\b/.test(q))return null;
 if(parseCartItems(raw).found.length)return null;
 const it=CTX.lastItem;
 if(!it||!cart.some(c=>c.id===it.id))return null;
 const line=cart.filter(c=>c.id===it.id).pop();
 addToCartById(it.id,line.v,1);
 return R("Done! Wohi phir se — "+it.name+" ("+it.variants[line.v][0]+") ek aur add ho gaya.\nCart total: "+
  rs(cartTotal())+".",[it],CHIPS.cart)}
function fdHandleMoodAdd(raw,q){
 if(!fdAddIntent(q)||parseCartItems(raw).found.length)return null;
 const pool=fdRecPool(q);
 if(!/(spicy|mirchi|teekha|cheesy|cheese|creamy|family|halka|light|desi|snack|kuch acha|kuch tasty)/.test(q))return null;
 const chosen=pool.slice(0,3);
 return R("Khud se ek cheez nahi chununga — ye 3 options hain, photo dekh lein:\n"+
  chosen.map((it,i)=>fdLine(fdEntry(it.id),i+1)).join("\n")+
  "\n\n‘2 wala add karo’ ya ‘teenon add karo’ likh dein.",chosen,
  ["1 wala add karo","Teenon add karo","Menu dikhao"])}
/* "bas ek zinger", "zinger, fries, bottle", "2 zinger aur ek patty" — verb
   nahi hai, lekin quantity/list order jaisi hai. Chupke se add nahi: bilkul
   wohi items dikha kar 'haan' maangta hai, koi extra card nahi. */
function fdHandleBareOrder(raw,q){
 if(fdAddIntent(q)||/\b(kya|kitna|kitne|price|dikhao|batao|menu|kaise|kahan|hai|hain|recommend|suggest|andar|hata|remove|clear|nahi|mat|baje|delivery|address|number)\b/.test(q))return null;
 let found=parseCartItems(raw).found;
 if(/\bpatty\b/.test(q)&&!/\b(single|double)\b/.test(q)&&!found.some(f=>f.it.id==="patty-burger"))
  found=[...found,...fdSubSide(q.replace(/\b(zinger|crown|tower|fries|bottle|pizza)\b/g," ")).filter(f=>f.it.id==="patty-burger")];
 if(!found.length)return null;
 if(!(found.length>1||found.some(f=>f.qtySpecified)||/\b(bas|sirf|please|bhai|yaar)\b/.test(q)))return null;
 const entries=found.map(f=>({id:f.it.id,qty:f.qty,local:q}));
 const r=R("Ye samjha hoon — photo dekh kar confirm kar dein:\n"+
  found.map(f=>"• "+f.qty+" x "+f.it.name+" ("+f.it.variants[f.v][0]+") — "+rs(f.it.variants[f.v][1]*f.qty)).join("\n")+
  "\n\n‘Haan’ likhein to bilkul yehi cart mein daal dunga, ‘nahi’ to kuch nahi hoga.",
  found.map(f=>f.it),["Haan, sab add karo","Nahi","Cart dikhao"]);
 fdSetPending(entries,"all",[]); return r}

/* ---- cheese slice (Adil, 2026-12-20) --------------------------------------
   Zinger mein cheese slice nahi hota. Kisi burger mein cheese chahiye to
   Cheese Slice side item ALAG se add hota hai (Rs. 50), aur customer
   checkout note mein burger ka naam likhta hai. "zinger mein cheese slice
   add karo" = Zinger + Cheese Slice, price alag alag saaf. Sirf "cheese"
   ya "extra cheese" bhi yehi hai; "cheese ke baghair" par cheese kabhi
   nahi, aur suggestion bhi nahi. Adil ne khud check karke confirm kiya
   (2026-12-20): zinger jitne hain un mein cheese nahi, Tower mein bhi nahi;
   The Fiery Double, Chapli Extreme, Double Chapli aur Double Trouble Beef
   mein cheese shamil hai -- wahan manga jaye to slice extra hai. */
const FD_CHEESE_INCLUDED=new Set(["the-fiery-double","chapli-extreme","double-chapli","double-trouble-beef"]);
function fdCheeseIncluded(it){return !!it&&FD_CHEESE_INCLUDED.has(it.id)}
function fdBurgerLike(it){return !!it&&(it.catId==="burgers"||it.id==="double-chapli")}
function fdHandleCheese(raw,q){
 if(!/\bcheese\b/.test(q))return null;
 const slice=byId("cheese-slice"); if(!slice)return null;
 const price=slice.variants[0][1];
 /* dusron ka kaam: substitution, removal, clear, price, recommend */
 if(/\b(jagah|badle|instead|hata|hatao|remove|nikaal|nikal|clear|recommend|suggest)\b/.test(q))return null;
 if(/\b(lekin|magar)\b[^.]*\b(nahi|mat)\b/.test(q)&&!/\bcheese\b[^.]*\b(nahi|mat)\b/.test(q))return null;
 const noCheese=/\bcheese\b(\s+slice)?\s+(ke\s+)?(baghair|bina|nahi|mat|na)\b|\b(baghair|bina|no|without)\s+cheese\b/.test(q);
 if(!fdAddIntent(q)){
  if(/\b(hota|hoti|hai|shamil|aata|aati|included|jata|jati)\b/.test(q)){
   const named=parseCartItems(raw).found.filter(f=>fdBurgerLike(f.it)&&!f.generic);
   if(named.length===1){const it=named[0].it;
    return fdCheeseIncluded(it)
     ? R(it.name+" mein cheese shamil hai"+(it.id==="the-fiery-double"?" — ek cheese slice pehle se hota hai":"")+". Extra cheese slice chahiye ho to alag se "+rs(price)+" ka add ho jayega, checkout note mein likh dijiyega.",[it,slice],["Menu dikhao"])
     : R(it.name+" mein cheese slice shamil nahi hota. Chahiye ho to Cheese Slice alag se add hota hai — "+rs(price)+" ka ek slice.\n‘"+it.name+" mein cheese slice add karo’ likh dein, main dono cart mein daal dunga. Checkout ke note mein burger ka naam likh dijiyega.",[it,slice],["Menu dikhao"])}
   if(/\b(zinger|burger|tower)\b/.test(q))
    return R("Zinger aur Tower mein cheese slice shamil nahi hota. Chahiye ho to Cheese Slice alag se add hota hai — "+rs(price)+" ka ek slice, kisi bhi burger mein.\n‘Zinger mein cheese slice add karo’ likh dein, main dono cart mein daal dunga. Checkout ke note mein burger ka naam likh dijiyega.\n(The Fiery Double, Chapli Extreme, Double Chapli aur Double Trouble Beef mein cheese pehle se shamil hai.)",
     [byId("zinger-burger"),slice].filter(Boolean),["Zinger mein cheese slice add karo","Menu dikhao"])}
  return null}
 if(/\b(price|kitna|kitne|kitni|daam|rate)\b/.test(q))return null;
 const {found,unknown}=parseCartItems(raw);
 const OK=new Set("extra baghair bina without cheese slice isko usko isi usi mein par wala wali bhi please bhai yaar".split(" "));
 if(unknown.some(u=>u.split(/\s+/).some(w=>!OK.has(w))))return null; /* uljha jumla: aam raasta */
 const burgers=found.filter(f=>fdBurgerLike(f.it));
 const cheeseF=found.find(f=>f.it.id==="cheese-slice");
 const others=found.filter(f=>!fdBurgerLike(f.it)&&f.it.id!=="cheese-slice");
 const noteFor=names=>"\nCheckout ke note mein likh dein: ‘cheese slice "+names+" mein’ — taake kitchen ko pata ho kis burger mein dalna hai.";
 const addLines=lines=>{const added=[];
  for(const f of lines){addToCartById(f.it.id,f.v||0,f.qty);added.push(f)}
  if(added.length)CTX.lastItem=added[0].it; return added};
 const show=added=>added.map(f=>"• "+f.qty+" x "+f.it.name+" ("+f.it.variants[f.v||0][0]+") — "+rs(f.it.variants[f.v||0][1]*f.qty)).join("\n");
 if(noCheese){
  const keep=[...burgers,...others]; if(!keep.length)return null;
  const added=addLines(keep);
  return R("Done! Cheese nahi dala, sirf ye hai:\n"+show(added)+"\n\nCart total: "+rs(cartTotal())+" · "+deliveryLine()+"\nAur kuch add karun, ya checkout karein?",
   added.map(f=>f.it),CHIPS.cart)}
 if(burgers.some(f=>f.generic))
  return R("Kis burger mein cheese slice dalun? Cheese Slice alag se "+rs(price)+" ka hai — burger ka naam likh dein, masalan ‘zinger mein cheese slice add karo’.",
   [byId("zinger-burger"),byId("patty-burger"),slice].filter(Boolean),["Zinger mein cheese slice add karo","Menu dikhao"]);
 if(!burgers.length){
  /* "isko cheese slice add kar do": cart wala burger */
  const lines=cart.filter(c=>fdBurgerLike(byId(c.id)));
  if(!lines.length||others.length)return null;
  if(new Set(lines.map(c=>c.id)).size>1)
   return R("Cart mein "+lines.map(c=>byId(c.id).name).join(" aur ")+" hain — cheese slice kis mein dalun? Naam likh dein, maine abhi kuch nahi dala.",[],CHIPS.cart);
  const it=byId(lines[0].id),n=cheeseF&&cheeseF.qtySpecified?cheeseF.qty:lines[0].qty;
  const added=addLines([{it:slice,v:0,qty:n}]);
  return R("Done! Cart walay "+it.name+" ke liye cheese slice alag se add kar diya:\n"+show(added)+
   "\n\nCart total: "+rs(cartTotal())+" · "+deliveryLine()+noteFor(it.name)+"\nAur kuch add karun, ya checkout karein?",
   [it,slice],CHIPS.cart)}
 const names=burgers.map(f=>f.it.name).join(" aur ");
 const burgerQty=burgers.reduce((x,f)=>x+f.qty,0);
 const n=cheeseF&&cheeseF.qtySpecified?cheeseF.qty:burgerQty;
 /* "zinger mein cheese slice add karo" aur zinger cart mein pehle se hai:
    naya burger nahi, sirf slice. "zinger add karo cheese ke saath" = naya. */
 const into=q.indexOf("mein")>=0&&q.indexOf("mein")<q.indexOf("cheese")&&!/\b(ek aur|aur ek|naya|new|bhi add)\b/.test(q);
 if(into&&!others.length&&burgers.every(f=>!f.qtySpecified&&cart.some(c=>c.id===f.it.id))){
  const inCart=burgers.reduce((x,f)=>x+cart.filter(c=>c.id===f.it.id).reduce((y,c)=>y+c.qty,0),0);
  const added=addLines([{it:slice,v:0,qty:cheeseF&&cheeseF.qtySpecified?cheeseF.qty:inCart}]);
  return R("Done! Cart walay "+names+" ke liye cheese slice alag se add kar diya, naya burger nahi dala:\n"+show(added)+
   "\n\nCart total: "+rs(cartTotal())+" · "+deliveryLine()+noteFor(names)+"\nAur kuch add karun, ya checkout karein?",
   [...burgers.map(f=>f.it),slice],CHIPS.cart)}
 const added=addLines([...burgers,{it:slice,v:0,qty:n},...others]);
 const included=burgers.filter(f=>fdCheeseIncluded(f.it));
 const head=included.length===burgers.length
  ? "Done! "+included.map(f=>f.it.name).join(" aur ")+" mein cheese pehle se hai, ye slice extra hai, alag se add kiya hai"
  : "Done! Cheese slice is burger mein shamil nahi hota, is liye alag se add kiya hai"+
    (included.length?" ("+included.map(f=>f.it.name).join(" aur ")+" mein cheese pehle se hai, wahan ye extra hai)":"");
 return R(head+
  (burgerQty>1&&n===burgerQty?" — har burger mein ek":"")+":\n"+show(added)+
  "\n\nCart total: "+rs(cartTotal())+" · "+deliveryLine()+noteFor(names)+
  "\nAur kuch add karun, ya checkout karein?",added.map(f=>f.it),CHIPS.cart)}

function answerRich(raw){
 const q=norm(raw),all=items(),orderable=all.filter(i=>!i.comingSoon&&i.variants[0][1]);
 const remember=list=>{if(list[0]){CTX.lastItem=list[0];CTX.lastCat=list[0].catId}return list};
 if(/^(assalam|salam|hello|hi|hey|aoa|hlo)\b/.test(q)&&q.length<28
    &&!/(\badd\b|daal|cart|hata|remove|menu|price|chahiye|order|dikhao|address|kardo|teeno|teenon|sab|zinger|pizza|burger|fries)/.test(q))
  return R("Wa Alaikum Assalam! Main Deeky hoon, Fried Deek ka assistant. Aaj kya khana hai — burger, pizza, ya family ke liye kuch bara?\nAadha naam bhi chalega, spelling ghalat ho to bhi photo dikha kar pooch lunga.",[],CHIPS.home);
 /* cart badalna first: "regular nahi large kar do" is a change, not a
    negation, a removal or an extra item (see fdHandleChange). It returns
    null for adds, removals, prices, recommendations and clear-cart. */
 if(/^\b(nahi|nahin|na|rehne|choro|cancel)\b/.test(q)&&/\b(rehne do|choro|rehne dein)\b/.test(q)&&!parseCartItems(raw).found.length)
  return R("Theek hai, rehne diya — cart waisi hi hai"+(cart.length?" (Total: "+rs(cartTotal())+")":" (khaali hai)")+". Kuch aur chahiye to bata dein.",[],cart.length?CHIPS.cart:CHIPS.home);
 /* payment ka sawal: COD/cash/account -- order add karne wale jumle ko
    yahan nahi rokna ("zinger add karo, payment online karunga") */
 if(/\b(cod|cash|payment|pay kar|paisay kaise|paise kaise|easypaisa|easy paisa|jazzcash|jazz cash|bank transfer|account number|account|advance)\b/.test(q)
    &&!/(\badd\b|daal|dal do|chahiye|chaiye|cart mein|shamil)/.test(q))
  return R("Payment pehle online hai, COD nahi \u2014 delivery ho ya pickup, dono par yehi rule hai.\nOrder WhatsApp par bhejein, hum account wahin bhejenge (account number website par nahi hai). Online payment karke screenshot bhej dein, phir order confirm ho jayega.\nDelivery ho to charges bhi WhatsApp par pehle confirm honge.",[],CHIPS.cart);
 const fdChange=fdHandleChangePending(raw,q)||fdHandleCheese(raw,q)||fdHandleExclusion(raw,q)||fdHandleSubstitution(raw,q)||fdHandleChange(raw,q)||fdHandlePrice(raw,q);
 if(fdChange)return fdChange;
 if(isNegated(q)&&!/(hata|remove|nikaal|nikal|delete)/.test(q)){CTX.fdPending=null;
  return R("Samajh gaya — maine kuch add ya clear nahi kiya, cart waisi hi hai"+
   (cart.length?" (Total: "+rs(cartTotal())+")":" (khaali hai)")+
   ". Jo chahiye woh naam likh kar bata dein — aadha naam bhi chalega.",[],cart.length?CHIPS.cart:CHIPS.home)}
 /* clear cart, with confirmation */
 if(CTX.pendingClear){
  const decision=(/(\badd\b|daal|shamil)/.test(q)&&!/clear/.test(q))?null:pendingClearDecision(q);
  CTX.pendingClear=false;
  if(decision==="yes"){
   clearCart();
   return R("Cart clear ho gayi — ab bilkul khaali hai. Nayi shuruaat karte hain, kya khana hai?",[],CHIPS.home)}
  if(decision==="no")
   return R("Theek hai, cart waisi hi rehne di. Total: "+rs(cartTotal())+".",[],CHIPS.cart)
  /* neither yes nor no ("look", a new question): cart stays, request is answered below */}
 if(/(cart clear|clear cart|cart khali|khali kar|sab hata|sab delete|cart empty|empty cart|cart saaf|sara cart hata)/.test(q)){
  if(!cart.length)return R("Cart pehle se khaali hai. Kuch tasty add karte hain?",[byId("zinger-burger")].filter(Boolean),CHIPS.home);
  CTX.pendingClear=true; CTX.fdChangePending=null;
  return R("Cart mein "+cart.reduce((a,c)=>a+c.qty,0)+" items hain ("+rs(cartTotal())+"). Sab clear kar dun?",
   [],["Haan, cart clear karo","Nahi, rehne do"])}
 /* remove ONLY the named items: "fries hata do", "bottle aur fries nikaal do" */
 if(/(hata|remove|nikaal|nikal|delete|cancel kar)/.test(q)&&!/(sab|sara|sari)/.test(q)){
  const rm=removeManyReply(raw); if(rm)return rm}
 if(/\b(address|location)\b/.test(q)&&!/\badd\b/.test(q))
  return R("Fried Deek — Branch No.1, 45-Commercial Building, Mall Road, Near Anarkali, Lahore.\nWhatsApp: 0308-1112238 · Call: 042-37244411",[],CHIPS.home);
 /* smart context: recommendations, the cards already on screen
    ("teenon / sab / pehle 2 / 2 wala"), and confirming a photo card.
    Anything else is a new request, so a stale suggestion is dropped. */
 const fdSmart=fdHandleRecommend(raw,q)||fdHandleShown(raw,q)||fdHandleConfirm(raw,q)
  ||fdHandleRepeat(raw,q)||fdHandleMoodAdd(raw,q)||fdHandleBareOrder(raw,q);
 if(fdSmart)return fdSmart;
 CTX.fdPending=null;
 /* add to cart - one item or many in a single message, exact names direct,
    partial/mistyped names as photo cards to confirm */
 if((/(\badd\b|daal|dal do|daalo|cart karo|cart kar|cart mein|shamil|mangwa|order kar do|\bkardo\b|\bkarde\b|bhej do|\bde do\b|rakh do)/.test(q)
    ||(/(chahiye|chaiye)/.test(q)&&(parseCartItems(raw).found.length||fdParseSmart(raw).groups.length)))
    &&!/cart (mein|me) (kya|kitna|kitne)/.test(q)){
  if(/\b(woh wala|wo wala|that one)\b/.test(q)&&(CTX.fdShown||[]).length>1&&!parseCartItems(raw).found.length){
   const shown=CTX.fdShown;
   const r=R("Konsa wala? Main guess nahi karunga:\n"+shown.map((e,i)=>fdLine(e,i+1)).join("\n")+
    "\n\nNumber likh dein, masalan ‘2 wala’.",shown.map(e=>byId(e.id)),
    shown.map((e,i)=>(i+1)+" wala add karo").slice(0,4));
   CTX.fdShown=shown.map(e=>({...e})); return r}
  if(/(wohi|woh wala|same|that one)/.test(q)&&CTX.lastItem&&!parseCartItems(raw).found.length){
   const it=CTX.lastItem;
   if(it.comingSoon)return R(it.name+" abhi Coming Soon hai, cart mein add nahi ho sakta.",[],CHIPS.home);
   addToCartById(it.id,0);
   return R("Done! "+it.name+" cart mein add ho gaya.\nCart total: "+rs(cartTotal())+".",[it],CHIPS.cart)}
  const multi=fdHandleSmartAdd(raw,q); if(multi)return multi}
 if(/(shukria|thanks|thank you|meherbani)/.test(q))
  return R("Khush aamdeed! Kuch aur chahiye to pooch lein, ya cart se order kar dein.",[],CHIPS.cart);
 if(/\b(bye|khuda hafiz|allah hafiz|goodbye)\b/.test(q))
  return R("Allah Hafiz! Bhook lage to Deeky yahin hai. WhatsApp: 0308-1112238",[],CHIPS.home);
 /* cart / checkout */
 if(/(cart|basket|mera order|total kitna|kitna hua|bill)/.test(q)&&!/(\badd\b|daal|dal)/.test(q))return cartSummary();
 if(/(checkout|order kar|order place|mangwana|order kaise|how.*order|order.*how)/.test(q))
  return R("Order 4 steps mein hota hai:\n1. Menu ya meri chat se items cart mein add karein\n2. Checkout par Home Delivery ya Pickup chunein, phir naam aur phone likhein (delivery ho to address bhi)\n3. 'Order on WhatsApp' dabayein — pura order restaurant ke WhatsApp par ready milega\n4. Hum account WhatsApp par bhejenge — online payment aur screenshot ke baad order confirm hoga\nCOD nahi hai, aur pickup par bhi pehle online payment hai",
   cart.length?[]:[byId("zinger-burger")].filter(Boolean),CHIPS.cart);
 if(/(timing|\btime\b|khulta|khulega|\bband\b|\bopen\b|close|kab khul|baje tak|baje se)/.test(q)&&!/(pickup time|ready)/.test(q))
  return R(fdStatusText()+"\nRestaurant: 11am \u2013 raat 1am\nHome Delivery: 4pm \u2013 raat 1am\nFredez Cafe ki timings alag hain \u2014 cafe WhatsApp 0301-4112444 par confirm kar lein.",[],CHIPS.home);
 if(/(review|rating|stars|google)/.test(q)&&!/(map|direction|rasta)/.test(q))
  return R("Google par Fried Deek ki rating 4.0 stars hai, 248 reviews ke saath. Asal reviews Google par hi parhein \u2014 hum yahan jhoote reviews nahi likhte.\nReviews: https://www.google.com/maps/search/Fried+Deek+Mall+Road+Lahore\nWebsite ke Reviews page par bhi yehi link hai. Rating naye reviews se badal sakti hai.",[],CHIPS.home);
 if(/(direction|rasta|map|route|kaise aa|kese aa|pohanch)/.test(q))
  return R("Fried Deek \u2014 Branch No.1, 45-Commercial Building, Mall Road, Near Anarkali, Lahore.\nGoogle Maps directions: https://www.google.com/maps/dir/?api=1&destination=Fried+Deek+45-Commercial+Building+Mall+Road+Lahore\nWhatsApp: 0308-1112238 \u00b7 Call: 042-37244411",[],CHIPS.home);
 if(/(pick ?up|takeaway|take away|khud aa|aa kar le|collect)/.test(q))
  return R("Ji haan, Pickup bhi hai. Restaurant 11am \u2013 raat 1am khula hai.\nCheckout par 'Pickup' chunein — address nahi likhna parega, bas naam, phone aur chahein to pickup time.\nPickup address: 45-Commercial Building, Mall Road, Near Anarkali, Lahore.\nPickup par bhi pehle online payment hai — account WhatsApp par milega, screenshot ke baad order confirm hoga aur ready hone ka time restaurant batayega. Ghar mangwana ho to checkout par Home Delivery chunein (4pm \u2013 raat 1am), charges WhatsApp par confirm honge.",[],CHIPS.cart);
 if(/(delivery|deliver|ghar|charge|free hai)/.test(q)&&!/order kaise/.test(q))
  return R("Dono options hain, checkout par aap khud chunein:\nHome Delivery (4pm \u2013 raat 1am) — apna address likhein, charges aur area WhatsApp par confirm honge: 0308-1112238.\nPickup — address ki zaroorat nahi, 45-Commercial Building, Mall Road, Near Anarkali, Lahore se khud le lein. Ready hone ka time restaurant WhatsApp par confirm karega.\nDono par payment pehle online hai, COD nahi — account WhatsApp par milega, screenshot ke baad order confirm hoga.",[],CHIPS.cart);
 if(/(phone|number|call|whatsapp|contact|rabta)/.test(q))
  return R("WhatsApp / Call: 0308-1112238\nLandline: 042-37244411\nNeeche green WhatsApp button se direct chat bhi ho sakti hai.",[],CHIPS.home);
 if(/(address|location|kahan|map|lahore)/.test(q))
  return R("Fried Deek — Branch No.1, 45-Commercial Building, Mall Road, Near Anarkali, Lahore.\nWhatsApp: 0308-1112238 · Call: 042-37244411",[],CHIPS.home);
 if(/(coming soon|stuff chicken|chinese)/.test(q))
  return R("Stuff Chicken aur Chinese Rice Coming Soon hain — abhi order nahi ho sakte. Tab tak ye try karein:",
   [byId("zinger-burger"),byId("crown-crust")].filter(Boolean),CHIPS.food);
 if(/\b(deal|deals|offer|offers|discount|promo|banner|sale|bachat)\b/.test(q)||/(koi deal|kya naya|new update|nayi offer|naya kya)/.test(q)){
  const offers=window.OFFERS||[];
  if(offers.length){
   const hasPct=offers.some(o=>/%/.test((o.badge||"")+(o.title||"")));
   const its=[...new Map(offers.map(o=>o.itemId&&byId(o.itemId)).filter(Boolean).map(i=>[i.id,i])).values()];
   return R("Abhi ye offers aur updates chal rahe hain:\n"+offers.map(o=>"• "+o.title+(o.badge?" — "+o.badge:"")+"\n  "+(o.subtitle||"")).join("\n")+
    (hasPct?"":"\n\nSach baat: abhi koi % wala discount nahi chal raha — jo offer aayegi, website ke bare banner par sab se pehle dikhegi.")+
    "\nKuch cart mein daal dun?",remember(its),CHIPS.food)}
  const l=all.filter(i=>i.catId==="meals");CTX.lastCat="meals";
  return R("Abhi koi khaas offer nahi — lekin Meals & Combos hamesha value mein hain:",remember(l),CHIPS.food)}
 /* context: more / that one */
 if(/(aur dikhao|aur batao|more|next|baaki|baki)/.test(q)&&CTX.lastCat){
  const l=all.filter(i=>i.catId===CTX.lastCat); CTX.shown=(CTX.shown+4)%Math.max(l.length,1);
  const slice=[...l.slice(CTX.shown),...l.slice(0,CTX.shown)].slice(0,4);
  return R("Ye rahe aur options:",remember(slice),CHIPS.food)}
 if(/(uski|iski|woh|wohi|that|same)/.test(q)&&CTX.lastItem&&!/(\badd\b|daal)/.test(q))
  return R(fmt(CTX.lastItem)+"\n"+(CTX.lastItem.desc||""),[CTX.lastItem],CHIPS.food);
 /* budget: 500 ke andar / under 1000 / Rs 700 */
 const num=(q.match(/\b(\d{3,5})\b/)||[])[1];
 if(num&&/(andar|under|below|tak|budget|mein kya|me kya|max)/.test(q)){
  const b=+num,l=orderable.filter(i=>i.variants[0][1]<=b&&!["sides","drinks"].includes(i.catId))
   .sort((a,c)=>c.variants[0][1]-a.variants[0][1]).slice(0,4);
  return l.length?R(rs(b)+" ke andar ye options hain:",remember(l),CHIPS.food)
   :R(rs(b)+" ke andar main item nahi mila. Sab se sasta Patty Burger Rs. 310 hai.",[byId("patty-burger")].filter(Boolean),CHIPS.food)}
 if(/(sasta|cheap|cheapest|kam price|budget|low price)/.test(q)){
  const l=orderable.filter(i=>!["sides","drinks"].includes(i.catId))
   .sort((a,c)=>a.variants[0][1]-c.variants[0][1]).slice(0,4);
  return R("Sab se budget-friendly options:",remember(l),CHIPS.food)}
 if(/(mehenga|expensive|premium|sab se bara|luxury)/.test(q)){
  const l=[...orderable].sort((a,c)=>Math.max(...c.variants.map(v=>v[1]))-Math.max(...a.variants.map(v=>v[1]))).slice(0,4);
  return R("Premium side par ye hain:",remember(l),CHIPS.food)}
 /* mood recommendations */
 const MOODS=[
  [/(spicy|mirchi|teekha|hot chahiye|fiery mood)/,["the-fiery-double","hot-wings","peri-peri-pizza","tikka-sandwich"],"Spicy mood? Ye aapke liye hain:"],
  [/(cheesy|cheese|creamy|malai mood)/,["crown-crust","alfredo-pasta","malai-extreme","loaded-fries"],"Cheesy aur creamy — ye rahenge:"],
  [/(family|ghar wal|sab ke liye|group|dost|party)/,["family-meal","crown-crust","wow-meal","combo-1"],"Family / group ke liye ye sahi rahega:"],
  [/(light|halka|kam bhook|snack|chhota)/,["patty-burger","regular-fries","nuggets","pratha-wrap"],"Halki bhook ke liye ye options hain:"],
  [/(desi|kabab mood|paratha mood)/,["bihari-kabab-pratha","chapli-extreme","bihari-kabab-pizza","tandori-chicken"],"Desi flavour chahiye to ye dekhein:"]];
 for(const[re,ids,text]of MOODS)if(re.test(q))
  return R(text,remember(ids.map(byId).filter(Boolean)),CHIPS.food);
 if(/(recommend|suggest|best|acha|mashwara|kya kha|popular|famous|try kar)/.test(q))
  return R("House picks — meri recommendations — crispy, cheesy aur family, teeno cover ho jayenge. Sab chahiye to ‘sab add karo’, ya ‘2 wala’ likh dein:",
   remember(["zinger-burger","crown-crust","bihari-kabab-pratha","family-meal"].map(byId).filter(Boolean)),
   ["Sab add karo","Pehle 2 add karo","Cart dikhao","Menu dikhao"]);
 /* compare two items */
 let hits=findItems(q,all);
 if(/(vs|compare|farq|difference|behtar konsa|konsa behtar|ya phir)/.test(q)){
  const parts=q.split(/\b(?:vs|versus|aur|or|ya)\b/).map(s=>findItems(s.trim(),all)[0]).filter(Boolean);
  const two=[...new Map([...parts,...hits].map(i=>[i.id,i])).values()].slice(0,2);
  if(two.length===2){const[a,b]=two;
   return R("Comparison:\n\n1. "+fmt(a)+"\n"+(a.desc||"")+"\n\n2. "+fmt(b)+"\n"+(b.desc||"")+
    "\n\nPrice mein "+(a.variants[0][1]<=b.variants[0][1]?a.name:b.name)+" sasta hai. Dono cart mein daal kar bhi try kar sakte hain.",
    remember(two),CHIPS.food)}}
 /* add to cart from chat */
 if(/(\badd\b|daal|dal do|cart mein|chahiye|mangwa do|order kar do)/.test(q)){
  const it=hits[0]||((/(wohi|woh|same|that)/.test(q))?CTX.lastItem:null);
  if(it&&!it.comingSoon){addToCartById(it.id,0);remember([it]);
   return R("Done! "+it.name+" ("+it.variants[0][0]+" · "+rs(it.variants[0][1])+") cart mein add ho gaya.\nCart total: "+rs(cartTotal())+". Aur kuch add karun ya checkout karein?",[it],CHIPS.cart)}
  if(it)return R(it.name+" abhi Coming Soon hai, cart mein add nahi ho sakta.",[],CHIPS.home)}
 /* bare partial or mistyped name ("zing", "piza", "malai"): photo cards */
 const fdBare=fdHandleBare(raw); if(fdBare)return fdBare;
 /* category lists */
 const wantsList=/(menu|sab|all|list|dikhao|batao|options|kya kya)/.test(q);
 for(const[k,c]of CATS)if(q.includes(k)&&(wantsList||!hits.length||hits.length>3)){
  const l=all.filter(i=>i.catId===c); if(!l.length)continue;
  CTX.lastCat=c;CTX.shown=0;
  return R(l[0].cat+" mein "+l.length+" items hain. Ye pehle options hain — 'aur dikhao' likhein to baaki bhi dikha dunga:",
   remember(l.slice(0,4)),CHIPS.food)}
 if(hits.length)return R(hits.length===1?fmt(hits[0])+"\n"+(hits[0].desc||""):"Ye mile hain:",
   remember(hits.slice(0,4)),CHIPS.food);
 if(/(menu|sab|all|list|dikhao|khana|food|bhook)/.test(q))
  return R("Hamare paas Burgers, 14 Pizza, Wraps & Pratha, Chicken & Wings, Fries, Pasta, Sandwiches, Meals & Combos, Sides aur Drinks hain — total "+all.length+" items.\nCategory ya item ka naam likhein, main photo aur price ke saath dikha dunga.",
   [byId("zinger-burger"),byId("crown-crust"),byId("family-meal")].filter(Boolean),CHIPS.home);
 return R("Ye mujhe confirm nahi — lekin koi baat nahi, aadha naam bhi chalega aur spelling ghalat ho to photo dikha kar pooch lunga.\nTry karein: ‘zing’, ‘3 items recommend karo’ phir ‘teenon add karo’, ya ‘500 ke andar kya hai?’.\nRestaurant se direct baat ke liye WhatsApp: 0308-1112238",[],
  ["3 items recommend karo","Menu dikhao","500 ke andar kya hai?","Aaj ki offers?"])}
function answer(raw){const r=answerRich(raw);
 return r.text+(r.items.length?"\n"+r.items.map(fmt).join("\n"):"")}
function initChat(){
 const p=document.getElementById("chatPanel"),log=document.getElementById("chatLog"),
 chipsBox=document.getElementById("chatChips"); if(!p||!log)return;
 const time=()=>new Date().toLocaleTimeString([],{hour:"numeric",minute:"2-digit"});
 const scroll=()=>{log.scrollTop=log.scrollHeight};
 function setChips(list){if(!chipsBox||!list)return;chipsBox.innerHTML="";
  list.forEach(t=>{const b=document.createElement("button");b.type="button";b.textContent=t;
   b.onclick=()=>send(t);chipsBox.append(b)})}
 function bubble(text,me){const row=document.createElement("div");
  row.className="msgRow"+(me?" me":"");
  row.innerHTML=(me?"":'<span class="botAvatar" aria-hidden="true">FD</span>')+
   '<div class="msgWrap"><div class="msg'+(me?" me":"")+'"></div><small class="msgTime">'+time()+'</small></div>';
  row.querySelector(".msg").textContent=text; log.append(row); scroll(); return row}
 function itemCard(it){
  const d=document.createElement("div"); d.className="chatCard";
  const opts=it.variants.length>1
   ? '<select class="chatSize" aria-label="Size">'+it.variants.map((v,n)=>'<option value="'+n+'">'+v[0]+' — '+rs(v[1])+'</option>').join("")+'</select>' : "";
  d.innerHTML='<img src="'+it.image+'" alt="" loading="lazy"><div class="chatCardBody"><b></b>'+
   '<span class="chatPrice">'+(it.comingSoon?"Coming Soon":rs(it.variants[0][1]))+'</span>'+opts+
   (it.comingSoon?'<button disabled>Coming Soon</button>':'<button class="chatAdd">Add to Cart</button>')+'</div>';
  d.querySelector("b").textContent=it.name;
  const sel=d.querySelector(".chatSize"),btn=d.querySelector(".chatAdd");
  if(sel)sel.onchange=()=>d.querySelector(".chatPrice").textContent=rs(it.variants[+sel.value][1]);
  if(btn)btn.onclick=()=>{const v=sel?+sel.value:0;
   if(addToCartById(it.id,v)){btn.textContent="Added ✓";btn.classList.add("added");
    toast(it.name+" added · Total "+rs(cartTotal()));
    setTimeout(()=>{btn.textContent="Add to Cart";btn.classList.remove("added")},1600)}};
  return d}
 function botReply(r){
  bubble(r.text,false);
  if(r.items&&r.items.length){const box=document.createElement("div");
   box.className="chatCards"; r.items.forEach(i=>box.append(itemCard(i))); log.append(box)}
  if(r.chips)setChips(r.chips); scroll()}
 let greeted=false;
 function openChat(){if(window.__deekyPositionPanel)window.__deekyPositionPanel();p.classList.add("open");renderCartBar();if(window.__deekyChatState)window.__deekyChatState(true);document.getElementById("botFab")?.classList.add("seen");
  if(!greeted){greeted=true;
   botReply(R("Assalam-o-Alaikum, main Deeky hoon. Kya khana hai?\nItem ka naam likh dein, aadha bhi chalega. Budget bata dein to usi mein bata dunga.",
    [],CHIPS.home))}
  setTimeout(()=>document.getElementById("chatInput")?.focus(),220)}
 document.getElementById("botFab").onclick=()=>{if(window.__deekySuppressClick&&Date.now()<window.__deekySuppressClick)return;if(p.classList.contains("open")){p.classList.remove("open");renderCartBar();if(window.__deekyChatState)window.__deekyChatState(false)}else openChat()};
 document.getElementById("chatClose").onclick=()=>{p.classList.remove("open");renderCartBar();if(window.__deekyChatState)window.__deekyChatState(false)};
 const clear=document.getElementById("chatClear");
 if(clear)clear.onclick=()=>{log.innerHTML="";CTX.lastItem=null;CTX.lastCat=null;CTX.fdShown=[];CTX.fdPending=null;CTX.fdChangePending=null;
  botReply(R("Chat clear ho gayi. Nayi shuruaat karte hain — aaj kya khana hai?",[],CHIPS.home))};
 function send(t){t=(t||"").trim(); if(!t)return; bubble(t,true);
  const typing=document.createElement("div"); typing.className="msgRow";
  typing.innerHTML='<span class="botAvatar" aria-hidden="true">FD</span><div class="msg typing"><span></span><span></span><span></span></div>';
  log.append(typing); scroll(); if(window.__deekyThink)window.__deekyThink(true);
  setTimeout(()=>{typing.remove();if(window.__deekyThink)window.__deekyThink(false);botReply(answerRich(t))},520+Math.random()*380)}
 document.getElementById("chatForm").onsubmit=e=>{e.preventDefault();
  const i=document.getElementById("chatInput"); send(i.value); i.value=""};
 setChips(CHIPS.home)}

renderCount();renderCart();initOrderType();initCartMenus();initChat();
if(typeof module!=="undefined")module.exports={answer,answerRich,cartTotal,addToCartById,findItems,parseCartItems,clearCart,removeCartLines,removeManyReply,cartKey,CTX,getCart:()=>cart,cafeItems,allItems,byId,isCafeId,DESTINATIONS,defaultDestination,chosenDestination,orderMessage,orderWhatsAppUrl,chosenOrderType,syncOrderType,PICKUP_ADDRESS,renderCart,syncDestination,setCart:c=>{cart=c},sanitiseCart,validateOrder,validPakistaniPhone,normalizeSearch,isNegated,pendingClearDecision};

/* ===== v2 motion: loader, scroll reveal, 3D tilt, ripple, fly-to-cart =====
   Transform/opacity only; tilt+float off on touch and reduced-motion. */
const REDUCED=matchMedia("(prefers-reduced-motion: reduce)").matches;
const FINE=matchMedia("(hover:hover) and (pointer:fine)").matches;
let FD_SEEN=false; try{FD_SEEN=sessionStorage.getItem("fd_loader_seen")==="1"; sessionStorage.setItem("fd_loader_seen","1")}catch(e){}
if(FD_SEEN)document.getElementById("loader")?.remove(); /* loader sirf pehli dafa, har page par nahi */
addEventListener("load",()=>setTimeout(()=>document.getElementById("loader")?.classList.add("done"),REDUCED?0:350));
setTimeout(()=>document.getElementById("loader")?.classList.add("done"),1800); /* never trap the page */
/* Mobile back/forward (bfcache): cafe jaane wali steam veil aur loader page
   ke snapshot mein "show" halat mein reh jate thay, is liye phone ke back
   button par loading page atki nazar aati thi. Jaane se pehle (pagehide)
   aur wapas aane par (pageshow persisted) dono overlays saaf — back hamesha
   asal page par aayega, loading par kabhi nahi. */
function fdClearOverlays(){
 document.getElementById("loader")?.classList.add("done");
 const v=document.getElementById("cafeVeil"); if(v){v.classList.remove("show");v.remove()}}
addEventListener("pagehide",fdClearOverlays);
addEventListener("pageshow",e=>{if(e.persisted){fdClearOverlays();reloadCart()}});
addEventListener("storage",e=>{if(!e||e.key==="fd_cart")reloadCart()});
if("IntersectionObserver" in window&&!REDUCED){
 const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target)}}),{threshold:.08});
 document.querySelectorAll(".reveal").forEach(e=>io.observe(e));
}else document.querySelectorAll(".reveal").forEach(e=>e.classList.add("in"));
if(FINE&&!REDUCED)document.querySelectorAll(".tilt").forEach(el=>{
 el.addEventListener("pointermove",e=>{const r=el.getBoundingClientRect();
  const x=(e.clientX-r.left)/r.width-.5, y=(e.clientY-r.top)/r.height-.5;
  el.style.transform=`rotateX(${(-y*3).toFixed(2)}deg) rotateY(${(x*4).toFixed(2)}deg) translateY(-2px)`;});
 el.addEventListener("pointerleave",()=>el.style.transform="");});
document.addEventListener("click",e=>{const b=e.target.closest(".btn,.add,.tab"); if(!b||REDUCED)return;
 const r=b.getBoundingClientRect(),d=Math.max(r.width,r.height),s=document.createElement("span");
 s.className="ripple"; s.style.cssText=`width:${d}px;height:${d}px;left:${e.clientX-r.left-d/2}px;top:${e.clientY-r.top-d/2}px`;
 b.append(s); setTimeout(()=>s.remove(),600);});
function flyToCart(card){const cart=document.getElementById("cartLink");
 if(!card||!cart||REDUCED){bounceCart();return}
 const img=card.querySelector(".cardImg img"); if(!img){bounceCart();return}
 const a=img.getBoundingClientRect(),b=cart.getBoundingClientRect(),c=img.cloneNode();
 c.className="flyImg"; c.style.cssText=`left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px`;
 document.body.append(c);
 c.animate([{transform:"translate(0,0) scale(1)",opacity:1},
  {transform:`translate(${b.left+b.width/2-a.left-a.width/2}px,${b.top+b.height/2-a.top-a.height/2}px) scale(.08) rotate(12deg)`,opacity:.35}],
  {duration:750,easing:"cubic-bezier(.3,.7,.3,1)"}).onfinish=()=>{c.remove();bounceCart()};}
function bounceCart(){const c=document.getElementById("cartLink"); if(!c)return;
 c.classList.remove("bouncing"); void c.offsetWidth; c.classList.add("bouncing");}

/* ===== v6: simple, normal chat button (Adil: no cartoon vibe) =====
   A clean assistant button like real restaurant/bank sites. It can still be
   held and dragged anywhere and remembers its spot; a tap opens the chat.
   No character, no behaviours, no speech bubbles. */
function clampMascotPos(x,y,vw,vh,w,h,margin){
 margin=margin==null?6:margin;
 return {x:Math.min(Math.max(x,margin),Math.max(margin,vw-w-margin)),
         y:Math.min(Math.max(y,margin),Math.max(margin,vh-h-margin))}}
function mascotFractions(x,y,vw,vh,w,h){
 return {fx:vw>w?x/(vw-w):0, fy:vh>h?y/(vh-h):0}}
function mascotFromFractions(f,vw,vh,w,h){
 return clampMascotPos((f.fx||0)*(vw-w),(f.fy||0)*(vh-h),vw,vh,w,h)}
function isDragMove(dx,dy,threshold){return Math.hypot(dx,dy)>(threshold==null?7:threshold)}
function initDeeky(){
 /* Burger Deeky hangs on the Fredez Cafe pill: fixed scene, no drag, so he
    never falls off. Chat panel opens bottom-right; mobile is a full sheet. */
 const wrap=document.getElementById("botWrap"),fab=document.getElementById("botFab"),
 panel=document.getElementById("chatPanel");
 if(!wrap||!fab)return;
 try{localStorage.removeItem("fd_deeky_pos")}catch(e){}
 wrap.style.left=wrap.style.top=wrap.style.bottom="";
 window.__deekyPositionPanel=()=>{
  if(!panel)return;
  if(innerWidth<=640){panel.style.left=panel.style.top=panel.style.bottom=panel.style.right="";return}
  panel.style.left="auto";panel.style.top="auto";panel.style.right="18px";panel.style.bottom="18px"};
 const tip=document.getElementById("botTip");
 function hideTip(){if(tip)tip.hidden=true}
 window.__deekyCelebrate=()=>{if(REDUCED)return; hideTip();
  wrap.classList.remove("celebrate"); void wrap.offsetWidth; wrap.classList.add("celebrate");
  setTimeout(()=>wrap.classList.remove("celebrate"),850)};
 window.__deekyThink=on=>wrap.classList.toggle("thinking",!!on);
 window.__deekyChatState=on=>{wrap.classList.toggle("chatOpen",!!on); if(on)hideTip()};
 document.addEventListener("visibilitychange",()=>wrap.classList.toggle("paused",document.hidden));
 if(tip){
  document.getElementById("botTipClose")?.addEventListener("click",e=>{e.stopPropagation();hideTip()});
  let shown=false; try{shown=sessionStorage.getItem("fd_deeky_tip")==="1"}catch(e){}
  if(!shown)setTimeout(()=>{
   if(panel&&panel.classList.contains("open"))return;
   try{sessionStorage.setItem("fd_deeky_tip","1")}catch(e){}
   tip.hidden=false; setTimeout(hideTip,7500)},6000)}
 addEventListener("resize",()=>{if(panel&&panel.classList.contains("open"))window.__deekyPositionPanel()})}
initDeeky();
if(typeof module!=="undefined")Object.assign(module.exports,
 {clampMascotPos,mascotFractions,mascotFromFractions,isDragMove});

/* ===== v5: promo banner carousel (data/offers.json) + category deep links =====
   One offer at a time, auto-slide 5s, arrows/dots/swipe, pauses on hover,
   touch, hidden tab and while the visitor is reading it. */
function initPromo(){
 const frame=document.getElementById("promoCarousel"); if(!frame)return;
 const track=frame.querySelector(".promoTrack"),
  slides=[...frame.querySelectorAll(".promoSlide")],
  dots=[...frame.querySelectorAll(".promoDot")];
 if(slides.length<2){slides[0]&&slides[0].classList.add("active");return}
 let i=0,timer=null,paused=false,touched=false;
 function go(n){
  i=(n+slides.length)%slides.length;
  track.style.transform="translateX("+(-i*100)+"%)";
  slides.forEach((sl,k)=>{sl.classList.toggle("active",k===i);
   sl.setAttribute("aria-hidden",k===i?"false":"true");
   sl.querySelectorAll("a,button").forEach(el=>el.tabIndex=k===i?0:-1)});
  dots.forEach((d,k)=>d.classList.toggle("active",k===i))}
 function play(){stop(); if(REDUCED||touched)return; /* customer ne banner chhua to auto-slide band */
  timer=setInterval(()=>{if(!paused&&!document.hidden)go(i+1)},8000)}
 function stop(){if(timer)clearInterval(timer);timer=null}
 frame.querySelector(".next")?.addEventListener("click",()=>{go(i+1);touched=true;stop()});
 frame.querySelector(".prev")?.addEventListener("click",()=>{go(i-1);touched=true;stop()});
 dots.forEach(d=>d.addEventListener("click",()=>{go(+d.dataset.goto);touched=true;stop()}));
 frame.addEventListener("pointerenter",()=>paused=true);
 frame.addEventListener("pointerleave",()=>paused=false);
 frame.addEventListener("focusin",()=>paused=true);
 frame.addEventListener("focusout",()=>paused=false);
 /* swipe on mobile (horizontal only, page still scrolls vertically) */
 let sx=0,sy=0,swiping=false;
 frame.addEventListener("pointerdown",e=>{sx=e.clientX;sy=e.clientY;swiping=true;paused=true});
 frame.addEventListener("pointerup",e=>{paused=false; if(!swiping)return; swiping=false;
  const dx=e.clientX-sx,dy=e.clientY-sy;
  if(Math.abs(dx)>42&&Math.abs(dx)>Math.abs(dy)*1.4){go(dx<0?i+1:i-1);touched=true;stop();frame.dataset.swiped=Date.now()}});
 /* swipe ke baad wala click item sheet na khole */
 frame.addEventListener("click",e=>{if(Date.now()-(+frame.dataset.swiped||0)<350){e.stopPropagation();e.preventDefault()}},true);
 frame.addEventListener("pointercancel",()=>{swiping=false;paused=false});
 document.addEventListener("visibilitychange",()=>document.hidden?stop():play());
 go(0); play();
 window.__promo={go,current:()=>i,count:slides.length}}
initPromo();
/* menu.html#pizza (category tiles) opens the menu already filtered */
(function(){if(typeof location==="undefined")return; const id=(location.hash||"").slice(1); if(!id)return;
 const tab=document.querySelector('[data-filter="'+CSS.escape(id)+'"]');
 if(tab){tab.click(); setTimeout(()=>document.querySelector(".cats")?.scrollIntoView({behavior:REDUCED?"auto":"smooth"}),60)}})();

/* ===== Fredez Cafe entry: soft steam transition into the cafe =====
   Normal click only (ctrl/cmd/middle-click and reduced-motion navigate as
   usual); a warm steam veil rises, then cafe.html opens. Never traps: the
   navigation timer is fixed and short. */
(function(){if(typeof document==="undefined")return;
 document.addEventListener("click",e=>{
  const a=e.target.closest&&e.target.closest("[data-cafe-go]");
  if(!a||REDUCED||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button>0)return;
  e.preventDefault();
  let veil=document.getElementById("cafeVeil");
  if(!veil){veil=document.createElement("div");veil.id="cafeVeil";veil.setAttribute("aria-hidden","true");
   veil.innerHTML='<span class="veilSteam"><i></i><i></i><i></i><i></i><i></i></span>'+
    '<b>FREDEZ</b><small>CAFE \u00b7 A LITTLE COFFEE, A LOT OF HAPPINESS</small>';
   document.body.append(veil)}
  requestAnimationFrame(()=>veil.classList.add("show"));
  setTimeout(()=>{location.href=a.getAttribute("href")||"cafe.html"},680)})})();

/* Sticky category bar sits exactly under the real header (app.js measures it,
   so the mobile site-switch row, fonts and borders can never hide the bar).
   CSS pixel values remain the no-JS fallback. */
(function(){if(typeof document==="undefined")return;
 function syncHeaderHeight(){const h=document.querySelector("header");
  if(h&&h.offsetHeight)document.documentElement.style.setProperty("--header-h",h.offsetHeight+"px")}
 syncHeaderHeight();
 if(typeof addEventListener==="function"){addEventListener("load",syncHeaderHeight);
  addEventListener("resize",syncHeaderHeight)}})();

/* ===== Order-first fixes (Adil, 2026-12-20; MEG se inspiration, copy nahi) =====
   1) Delivery/Pickup toggle upar (checkout se sync, fd_order_type)
   2) Item sheet: card tap -> bari photo, size, quantity, live total
   3) Sticky cart bar: items + total -> checkout; floating scene upar shift
   Identity wohi: burger, cafe pill, bots, compact cards, pictures. */
function savedOrderType(){try{return localStorage.getItem("fd_order_type")==="pickup"?"pickup":"delivery"}catch(e){return "delivery"}}
function setOrderType(t){t=t==="pickup"?"pickup":"delivery";
 try{localStorage.setItem("fd_order_type",t)}catch(e){}
 if(typeof document!=="undefined"){
  document.querySelectorAll("[data-order-toggle]").forEach(b=>{
   const on=b.dataset.orderToggle===t; b.classList.toggle("on",on); b.setAttribute("aria-pressed",on?"true":"false")});
  const n=document.getElementById("orderToggleNote");
  if(n)n.textContent=t==="pickup"?"Pickup: 45-Commercial Building, Mall Road, Near Anarkali. Ready kab hoga, WhatsApp par confirm hoga."
   :"Home Delivery 4pm – raat 1am — charges aur area WhatsApp par confirm kar lein.";
  const radios=[...document.querySelectorAll('input[name="orderType"]')];
  if(radios.length){radios.forEach(r=>r.checked=r.value===t); syncOrderType()}}
 return t}

/* cheese ka rule Adil ne check karke bataya: zinger/Tower mein nahi,
   Fiery/Chapli/Double Chapli/Double Trouble mein shamil. Sheet ki saaf line. */
function fdSheetNote(it){
 if(!fdBurgerLike(it)||it.comingSoon)return "";
 const s=byId("cheese-slice"),p=s?rs(s.variants[0][1]):"";
 if(it.id==="the-fiery-double")
  return "Is mein ek cheese slice hai. Extra chahiye to Side Order se Cheese Slice ("+p+") add karein, aur checkout note mein likh dein.";
 return fdCheeseIncluded(it)
  ? "Is mein cheese shamil hai. Extra cheese slice chahiye to Side Order se Cheese Slice ("+p+") add karein, aur checkout note mein likh dein."
  : "Cheese slice chahiye? Burger mein shamil nahi — Side Order se Cheese Slice ("+p+") alag add karein, aur checkout note mein likh dein ke is burger mein dalna hai."}
function sheetTotal(id,v,qty){const it=byId(id); if(!it||it.comingSoon||!it.variants[v])return 0;
 return it.variants[v][1]*Math.max(1,Math.min(50,Math.round(qty)||1))}
function cartBarState(lines){lines=lines||cart;
 const n=lines.reduce((a,c)=>a+c.qty,0);
 const total=lines.reduce((a,c)=>{const i=byId(c.id);return i&&i.variants[c.v]?a+i.variants[c.v][1]*c.qty:a},0);
 return {n,total,show:n>0,label:n?(n+" item"+(n>1?"s":"")+" · "+rs(total)):""}}
/* renderCount() init par pehle hi pill bana deta hai; yahan null likhne se
   uska reference mit jata tha aur DUSRI pill ban jati thi -- purani wali
   cart clear par bhi nazar aati rehti thi, refresh par hi jati thi. */
var fdCartBar=typeof fdCartBar!=="undefined"?fdCartBar:null;
function renderCartBar(){
 if(typeof document==="undefined"||!document.body||!document.querySelector("header"))return;
 if(document.body.dataset&&document.body.dataset.page==="checkout.html"){document.body.classList.remove("hasCartBar");return}
 /* ek hi pill, hamesha: mojooda mile to wohi, extra hon to hata do */
 const bars=[...document.querySelectorAll("#cartBar")];
 if(!fdCartBar||!fdCartBar.isConnected)fdCartBar=bars[0]||null;
 bars.forEach(b=>{if(b!==fdCartBar)b.remove()});
 if(!fdCartBar){
  fdCartBar=document.createElement("a"); fdCartBar.id="cartBar";
  const cafe=document.body.dataset&&document.body.dataset.site==="cafe";
  fdCartBar.href=cafe?"checkout.html?dest=cafe":"checkout.html";
  fdCartBar.innerHTML='<span class="cartPillCount"></span><b>View Cart</b><span class="cartPillTotal"></span><span class="cartPillArrow" aria-hidden="true">\u2192</span>';
  document.body.append(fdCartBar)}
 const st=cartBarState();
 fdCartBar.querySelector(".cartPillCount").textContent=st.n;
 fdCartBar.querySelector(".cartPillTotal").textContent=rs(st.total);
 fdCartBar.setAttribute("aria-label","View Cart, "+st.label);
 /* item sheet / area sheet / chatbot khula ho to pill chhup jati hai --
    overlap nahi. Band karne par, cart mein items hon to, wapas aa jati hai. */
 const show=st.show&&!fdOverlayOpen();
 fdCartBar.classList.toggle("show",show);
 document.body.classList.toggle("hasCartBar",show)}
function fdOverlayOpen(){
 if(typeof document==="undefined"||!document.body)return false;
 return document.body.classList.contains("sheetOpen")
  ||!!document.querySelector("#chatPanel.open,#cafePanel.open")}
var fdSheet=null,fdSheetState=null;
function closeSheet(){if(fdSheet){fdSheet.classList.remove("show");document.body.classList.remove("sheetOpen")}fdSheetState=null;renderCartBar()}
function openSheet(id,presetV){
 const it=byId(id); if(!it||typeof document==="undefined"||!document.querySelector("header"))return null;
 if(!fdSheet){
  fdSheet=document.createElement("div"); fdSheet.id="itemSheet";
  fdSheet.innerHTML='<div class="sheetBackdrop" data-sheet-close></div><div class="sheetCard" role="dialog" aria-modal="true" aria-label="Item details">'
   +'<button type="button" class="sheetClose" data-sheet-close aria-label="Band karein">×</button>'
   +'<div class="sheetImg"><img alt=""></div><div class="sheetBody"><h3></h3><p class="sheetDesc"></p><p class="sheetNote"></p>'
   +'<div class="sheetSizes" role="group" aria-label="Size chunein"></div>'
   +'<div class="sheetFoot"><div class="sheetQty"><button type="button" data-sheet-q="-1" aria-label="Ek kam">−</button><b>1</b><button type="button" data-sheet-q="1" aria-label="Ek aur">+</button></div>'
   +'<button type="button" class="sheetAdd"></button></div></div></div>';
  document.body.append(fdSheet);
  fdSheet.addEventListener("click",e=>{
   if(e.target.closest("[data-sheet-close]")){closeSheet();return}
   const sz=e.target.closest("[data-sheet-v]");
   if(sz&&fdSheetState){fdSheetState.v=+sz.dataset.sheetV;paintSheet();return}
   const q=e.target.closest("[data-sheet-q]");
   if(q&&fdSheetState){fdSheetState.qty=Math.max(1,Math.min(50,fdSheetState.qty+ +q.dataset.sheetQ));paintSheet();return}
   if(e.target.closest(".sheetAdd")&&fdSheetState){
    const st=fdSheetState,item=byId(st.id);
    if(item&&!item.comingSoon&&addToCartById(st.id,st.v,st.qty)){
     toast(st.qty+" x "+item.name+" cart mein · Total "+rs(cartTotal())); closeSheet()}}});
  document.addEventListener("keydown",e=>{if(e.key==="Escape")closeSheet()})}
 const v=(presetV!=null&&it.variants[presetV])?presetV:0;
 fdSheetState={id,v,qty:1};
 const img=fdSheet.querySelector(".sheetImg img"); img.src=it.image; img.alt=it.name;
 fdSheet.querySelector("h3").textContent=it.name;
 fdSheet.querySelector(".sheetDesc").textContent=it.desc||"";
 const sn=fdSheet.querySelector(".sheetNote"); sn.textContent=fdSheetNote(it); sn.style.display=sn.textContent?"":"none";
 paintSheet();
 fdSheet.classList.add("show"); document.body.classList.add("sheetOpen"); renderCartBar();
 return it}
function paintSheet(){if(!fdSheet||!fdSheetState)return;
 const it=byId(fdSheetState.id); if(!it)return;
 const box=fdSheet.querySelector(".sheetSizes");
 box.innerHTML=it.comingSoon?"":it.variants.map((va,n)=>
  '<button type="button" data-sheet-v="'+n+'" class="'+(n===fdSheetState.v?"on":"")+'" aria-pressed="'+(n===fdSheetState.v)+'"><span></span><b>'+rs(va[1])+'</b></button>').join("");
 [...box.querySelectorAll("span")].forEach((el,n)=>el.textContent=it.variants[n][0]);
 fdSheet.querySelector(".sheetQty b").textContent=fdSheetState.qty;
 fdSheet.querySelector(".sheetQty").style.display=it.comingSoon?"none":"";
 const add=fdSheet.querySelector(".sheetAdd");
 add.disabled=!!it.comingSoon;
 add.textContent=it.comingSoon?"Coming Soon — jald aa raha hai"
  :"Cart mein daalo — "+rs(sheetTotal(it.id,fdSheetState.v,fdSheetState.qty))}
function initOrderFirst(){
 if(typeof document==="undefined"||!document.querySelector("header"))return;
 setOrderType(savedOrderType());
 document.querySelectorAll("[data-order-toggle]").forEach(b=>
  b.addEventListener("click",()=>setOrderType(b.dataset.orderToggle)));
 /* card tap = sheet (Add button, size select, links apna kaam karte rahenge) */
 document.addEventListener("click",e=>{
  const open=e.target.closest&&e.target.closest("[data-open-item]");
  if(open){openSheet(open.dataset.openItem);return}
  if(e.target.closest("button,select,a,input,textarea,label,#itemSheet,#chatPanel,#cafePanel"))return;
  const card=e.target.closest&&e.target.closest("[data-item-id]");
  if(card){const sel=card.querySelector(".sizeSel");
   openSheet(card.dataset.itemId,sel?+sel.value:0)}});
 /* search karte waqt House picks chhup jata hai, duplicate items nahi aate */
 const s=document.getElementById("menuSearch"),hp=document.getElementById("house-picks");
 if(s&&hp)s.addEventListener("input",()=>{hp.style.display=s.value.trim()?"none":""});
 const clr=document.getElementById("searchClear");
 if(clr&&hp)clr.addEventListener("click",()=>{hp.style.display=""});
 /* sticky category rail scroll-spy */
 const links=[...document.querySelectorAll(".catRail [data-spy]")];
 if(links.length&&"IntersectionObserver" in window){
  const byKey={}; links.forEach(a=>byKey[a.dataset.spy]=a);
  const io=new IntersectionObserver(es=>{es.forEach(en=>{
   if(!en.isIntersecting)return;
   const key=en.target.id; if(!byKey[key])return;
   links.forEach(a=>a.classList.toggle("on",a.dataset.spy===key));
   {const rail=byKey[key].parentNode; if(rail)rail.scrollTo({left:byKey[key].offsetLeft-rail.clientWidth/2+byKey[key].clientWidth/2,behavior:REDUCED?"auto":"smooth"})}})},
   {rootMargin:"-35% 0px -55% 0px"});
  links.forEach(a=>{const sec=document.getElementById(a.dataset.spy); if(sec)io.observe(sec)});
  links[0].classList.add("on")}
 renderCartBar()}
initOrderFirst();
if(typeof module!=="undefined")Object.assign(module.exports,{savedOrderType,setOrderType,sheetTotal,cartBarState,fdSheetNote});

/* ===== Area sheet (Adil approved, Skip ke saath) =====
   Pehli dafa sirf: Delivery ya Pickup? Area free text / qareebi suggestions
   sirf suggestion hain — delivery ka koi wada nahi, WhatsApp par confirm hogi.
   Skip ya save, dono yaad rehte hain; dobara tang nahi karta. Toggle se badal sakte hain. */
function savedArea(){try{return (localStorage.getItem("fd_area")||"").trim()}catch(e){return ""}}
function areaAsked(){try{return localStorage.getItem("fd_area_asked")==="1"}catch(e){return true}}
function saveAreaChoice(type,area){
 type=type==="pickup"?"pickup":"delivery"; area=String(area||"").trim().slice(0,80);
 try{localStorage.setItem("fd_area_asked","1");
  if(type==="delivery"&&area)localStorage.setItem("fd_area",area)}catch(e){}
 setOrderType(type); renderAreaChip(); return {type,area:savedArea()}}
function skipArea(){try{localStorage.setItem("fd_area_asked","1")}catch(e){} renderAreaChip()}
var fdAreaSheet=null,fdAreaType="delivery";
function closeAreaSheet(){if(fdAreaSheet){fdAreaSheet.classList.remove("show");document.body.classList.remove("sheetOpen")}renderCartBar()}
function renderAreaChip(){
 if(typeof document==="undefined"||!document.querySelector("header"))return;
 let chip=document.getElementById("areaChip");
 if(!chip){
  const host=document.querySelector(".orderControls");
  const cafeSearch=document.body.dataset&&document.body.dataset.site==="cafe"?document.getElementById("menuSearch"):null;
  if(!host&&!cafeSearch)return;
  chip=document.createElement("button"); chip.type="button"; chip.id="areaChip";
  chip.addEventListener("click",()=>openAreaSheet(true));
  if(host){const n=document.getElementById("orderToggleNote"); n?n.after(chip):host.append(chip)}
  else cafeSearch.before(chip)}
 const t=savedOrderType(),a=savedArea();
 chip.textContent=t==="pickup"?"Pickup · Mall Road, Near Anarkali — Badlein"
  :a?"Delivery area: "+a+" — Badlein":"Delivery area chunein (optional)"}
function openAreaSheet(manual){
 if(typeof document==="undefined"||!document.querySelector("header"))return;
 fdAreaType=savedOrderType();
 if(!fdAreaSheet){
  fdAreaSheet=document.createElement("div"); fdAreaSheet.id="areaSheet";
  const sugg=["Anarkali","Mall Road","Gawalmandi","Lakshmi Chowk","Mozang","Garhi Shahu","Data Darbar","Shimla Pahari"];
  fdAreaSheet.innerHTML='<div class="sheetBackdrop" data-area-skip></div><div class="areaCard" role="dialog" aria-modal="true" aria-label="Delivery ya Pickup">'
   +'<h3>Order kaise lena hai?</h3><p class="sheetDesc">Area bata dein to checkout asan ho jayega. Na batana ho to Skip kar dein — website phir bhi poori chalegi.</p>'
   +'<div class="orderToggle areaToggle" role="group"><button type="button" data-area-type="delivery">Home Delivery</button><button type="button" data-area-type="pickup">Pickup</button></div>'
   +'<div class="areaDelivery"><label for="areaInput">Apna area likhein</label>'
   +'<input id="areaInput" maxlength="80" placeholder="Masalan Mozang, Gawalmandi, Anarkali…" autocomplete="off">'
   +'<div class="areaSugg">'+sugg.map(a=>'<button type="button" data-area-sugg="'+a+'">'+a+'</button>').join("")+'</div>'
   +'<p class="areaNote">Ye sirf qareebi areas ki suggestions hain. Aapke area mein delivery ho sakegi ya nahi, ye <b>WhatsApp par confirm</b> ho jayegi — yahan koi wada nahi.</p></div>'
   +'<div class="areaPickup" hidden><p><b>Pickup address</b><br>45-Commercial Building, Mall Road, Near Anarkali, Lahore</p><p class="areaNote">Order kab ready hoga, WhatsApp par confirm hoga.</p></div>'
   +'<div class="sheetFoot"><button type="button" class="areaSkip" data-area-skip>Skip</button><button type="button" class="sheetAdd" data-area-save>Save karein</button></div></div>';
  document.body.append(fdAreaSheet);
  fdAreaSheet.addEventListener("click",e=>{
   if(e.target.closest("[data-area-skip]")){skipArea();closeAreaSheet();return}
   const t=e.target.closest("[data-area-type]"); if(t){fdAreaType=t.dataset.areaType;paintAreaSheet();return}
   const sg=e.target.closest("[data-area-sugg]");
   if(sg){fdAreaSheet.querySelector("#areaInput").value=sg.dataset.areaSugg;paintAreaSheet();return}
   if(e.target.closest("[data-area-save]")){
    const v=fdAreaSheet.querySelector("#areaInput").value.trim();
    saveAreaChoice(fdAreaType,v); closeAreaSheet();
    toast(fdAreaType==="pickup"?"Pickup set ho gaya":v?"Area save: "+v:"Home Delivery set ho gayi")}});
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&fdAreaSheet.classList.contains("show")){skipArea();closeAreaSheet()}})}
 fdAreaSheet.querySelector("#areaInput").value=savedArea();
 paintAreaSheet();
 fdAreaSheet.classList.add("show"); document.body.classList.add("sheetOpen"); renderCartBar()}
function paintAreaSheet(){if(!fdAreaSheet)return;
 fdAreaSheet.querySelectorAll("[data-area-type]").forEach(b=>b.classList.toggle("on",b.dataset.areaType===fdAreaType));
 fdAreaSheet.querySelector(".areaDelivery").hidden=fdAreaType!=="delivery";
 fdAreaSheet.querySelector(".areaPickup").hidden=fdAreaType!=="pickup";
 const v=fdAreaSheet.querySelector("#areaInput").value.trim();
 fdAreaSheet.querySelectorAll("[data-area-sugg]").forEach(b=>b.classList.toggle("on",b.dataset.areaSugg===v))}
function initArea(){
 if(typeof document==="undefined"||!document.querySelector("header"))return;
 renderAreaChip();
 const addr=document.getElementById("address");
 if(addr&&!addr.value&&savedArea())addr.value=savedArea()+", Lahore";
 const page=(document.body.dataset&&document.body.dataset.page)||"";
 if(!areaAsked()&&page!=="checkout.html"&&page!=="404.html")
  setTimeout(()=>{if(!areaAsked())openAreaSheet(false)},900);
 addEventListener("pagehide",()=>{closeAreaSheet();closeSheet()})}
initArea();
if(typeof module!=="undefined")Object.assign(module.exports,{savedArea,areaAsked,saveAreaChoice,skipArea});

/* ===== Timings (Adil confirm 2026-12-20): restaurant 11am-1am,
   home delivery 4pm-1am (Google wali timing delivery ki hai).
   Cafe ki timings NAHI lagayi -- cafe WhatsApp par confirm.
   Status sirf maloomat hai: order kabhi roka nahi jata. ===== */
function fdStatusFor(mins){ /* mins = PKT din ke minutes */
 const m=((mins%1440)+1440)%1440;
 const restaurant=m>=660||m<60;   /* 11:00 - 01:00 */
 const delivery=m>=960||m<60;     /* 16:00 - 01:00 */
 if(delivery)return {restaurant,delivery,cls:"isOpen",
  text:"Abhi khula hai \u2014 home delivery bhi chal rahi hai (4pm \u2013 raat 1am)."};
 if(restaurant)return {restaurant,delivery,cls:"isOpen",
  text:"Restaurant khula hai (11am \u2013 raat 1am). Home delivery 4pm se shuru hogi \u2014 abhi pickup ho sakta hai, WhatsApp par confirm kar lein."};
 return {restaurant,delivery,cls:"isClosed",
  text:"Abhi band hai \u2014 restaurant 11am khulega, home delivery 4pm \u2013 raat 1am. Menu dekh sakte hain, order WhatsApp par confirm hoga."}}
function fdPktMinutes(now){
 try{const parts=new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Karachi",hour:"2-digit",minute:"2-digit",hourCycle:"h23"})
   .formatToParts(now||new Date());
  const h=+parts.find(x=>x.type==="hour").value, mi=+parts.find(x=>x.type==="minute").value;
  return (h%24)*60+mi}catch(e){const d=now||new Date();return d.getHours()*60+d.getMinutes()}}
function fdStatusText(){return fdStatusFor(fdPktMinutes()).text}
function initOpenStatus(){
 if(typeof document==="undefined"||!document.querySelectorAll)return;
 const els=document.querySelectorAll("[data-open-status]"); if(!els.length)return;
 const st=fdStatusFor(fdPktMinutes());
 els.forEach(e=>{e.classList.add(st.cls);
  e.innerHTML='<span class="dot" aria-hidden="true"></span>';
  e.append(document.createTextNode?document.createTextNode(st.text):st.text)})}
initOpenStatus();
if(typeof module!=="undefined")Object.assign(module.exports,{fdStatusFor,fdPktMinutes,fdStatusText});
