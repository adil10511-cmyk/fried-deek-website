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
let cart=[]; try{cart=JSON.parse(localStorage.getItem("fd_cart")||"[]")}catch(e){cart=[]}
const save=()=>{localStorage.setItem("fd_cart",JSON.stringify(cart));renderCount()};
function renderCount(){const n=cart.reduce((a,c)=>a+c.qty,0);document.querySelectorAll("[data-cart-count]").forEach(e=>e.textContent=n)}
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
  const found=cart.find(c=>c.id===id&&c.v===v); found?found.qty++:cart.push({id,v,qty:1}); save();
  toast(it.name+" ("+it.variants[v][0]+") added to cart"); flyToCart(card); if(window.__deekyCelebrate)setTimeout(window.__deekyCelebrate,650); return;}
 const q=e.target.closest("[data-qty]"); if(q){const i=+q.dataset.index;cart[i].qty+=+q.dataset.qty; if(cart[i].qty<1)cart.splice(i,1); save(); renderCart();}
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
function applyFilter(){const q=(document.getElementById("menuSearch")?.value||"").toLowerCase().trim();
 document.querySelectorAll("[data-cat-section]").forEach(sec=>{
  const showCat=activeFilter==="all"||sec.dataset.catSection===activeFilter; let any=false;
  sec.querySelectorAll("[data-search]").forEach(c=>{const ok=showCat&&c.dataset.search.includes(q);
   c.style.display=ok?"":"none"; if(ok){any=true;c.classList.add("in")}});
  sec.classList.toggle("sectionOut",!any); if(any){sec.classList.remove("popIn");void sec.offsetWidth;sec.classList.add("popIn")}})}
const search=document.getElementById("menuSearch");
if(search)search.addEventListener("input",applyFilter);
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
   : hasCafe ? "Cafe items hain, is liye Fredez Cafe ("+DESTINATIONS.cafe.display+") pehle se chuna hua hai."
   : "Restaurant items hain, is liye Fried Deek ("+DESTINATIONS.restaurant.display+") pehle se chuna hua hai.";
 const btn=document.getElementById("orderBtn");
 if(btn)btn.textContent="Order on WhatsApp \u2192 "+d.name+" "+d.display}
document.addEventListener("change",e=>{
 if(e.target&&e.target.name==="dest"){destTouched=true;syncDestination()}});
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
 /* never promise cafe delivery/timings we do not know; restaurant free
    home delivery is printed on its menu */
 const delivery=cafe.length
  ? "Please confirm delivery / pickup, any charges and timings."
  : "Delivery: Free Home Delivery (as advertised \u2014 please confirm my area)";
 const payment=cafe.length?"Payment: Cash (please confirm)":"Payment: Cash on Delivery";
 return ["Assalam-o-Alaikum "+d.name+"! I want to place an order"+
   (cafe.length&&food.length?" (Fredez Cafe + Fried Deek)":"")+":","",
  ...body,"","Total: "+rs(total),delivery,payment,"",
  "Name: "+(details.name||""),"Phone: "+(details.phone||""),
  "Address: "+(details.address||""),
  details.notes?"Notes: "+details.notes:""].filter(Boolean).join("\n")}
function orderWhatsAppUrl(details,destKey,lines){
 const d=DESTINATIONS[destKey]||DESTINATIONS[defaultDestination(lines)];
 return "https://wa.me/"+d.wa+"?text="+encodeURIComponent(orderMessage(details,d.key,lines))}
const form=document.getElementById("orderForm");
if(form)form.addEventListener("submit",e=>{e.preventDefault(); if(!cart.length){toast("Cart is empty");return}
 const f=new FormData(form);
 const url=orderWhatsAppUrl({name:f.get("name"),phone:f.get("phone"),
  address:f.get("address"),notes:f.get("notes")},chosenDestination());
 const ok=document.getElementById("success"); if(ok)ok.classList.add("show");
 setTimeout(()=>{window.open(url,"_blank");
  setTimeout(()=>ok&&ok.classList.remove("show"),1600)},650);});

/* ---- Deeky Pro: professional menu-trained assistant (no external AI API) ----
   Intents in English + Roman Urdu, fuzzy spelling, budget, compare, mood
   recommendations, cart actions, and short-term conversation context. */
const FIX={zingar:"zinger",zngr:"zinger",piza:"pizza",pizz:"pizza",burgar:"burger",burgr:"burger",
 paratha:"pratha",parata:"pratha",prata:"pratha",chiken:"chicken",chickn:"chicken",frise:"fries",
 frys:"fries",wngs:"wings",kabab:"kabab",kebab:"kabab",malie:"malai",cown:"crown",crwon:"crown",
 sandwitch:"sandwich",psta:"pasta",alfraido:"alfredo",nugget:"nuggets",comboo:"combo",sastta:"sasta",
 mehnga:"mehenga",prce:"price",qeemat:"price",qemat:"price",daam:"price",delevry:"delivery"};
const norm=s=>s.toLowerCase().replace(/[^a-z0-9 ]/g," ").split(/\s+/)
 .map(w=>FIX[w]||w).join(" ").replace(/\s+/g," ").trim();
function lev(a,b){const m=a.length,n=b.length;if(Math.abs(m-n)>2)return 9;
 let p=[...Array(n+1).keys()];
 for(let i=1;i<=m;i++){const c=[i];
  for(let j=1;j<=n;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c}
 return p[n]}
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
function fmt(i){return i.name+" — "+i.variants.map(v=>!v[1]?"Coming Soon (Rs. 000)":v[0]+" "+rs(v[1])).join(", ")}
const CTX={lastItem:null,lastCat:null,shown:0};
const R=(text,items2=[],chips=null)=>({text,items:items2.slice(0,4),chips});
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
 const f=cart.find(c=>c.id===id&&c.v===v); f?f.qty+=qty:cart.push({id,v,qty});
 save(); renderCart(); bounceCart(); if(window.__deekyCelebrate)window.__deekyCelebrate(); return it}
function cartSummary(){
 if(!cart.length)return R("Aapki cart abhi khaali hai. Main kuch suggest karun? Zinger Burger Rs. 390 se shuru karte hain.",
   [byId("zinger-burger"),byId("crown-crust")].filter(Boolean),CHIPS.home);
 const lines=cart.map(c=>{const i=byId(c.id);return c.qty+" x "+i.name+" ("+i.variants[c.v][0]+") — "+rs(i.variants[c.v][1]*c.qty)});
 return R("Aapki cart:\n"+lines.join("\n")+"\n\nTotal: "+rs(cartTotal())+" · Free Home Delivery\nCheckout page par naam, phone aur address likh kar order WhatsApp par bhej dein.",[],CHIPS.cart)}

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
 ["300ml bottle","bottle-300ml"],["aadha litre bottle","bottle-500ml"],
 ["cold drink","bottle-300ml",1],["coke","bottle-300ml",1],["cola","bottle-300ml",1],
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
 "two three four five six seven eight nine ten litre liter bottle hata hatao hatana remove nikaal nikal nikalo delete cancel nahi nahin dont").split(" "));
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
  strict.forEach((h,n)=>{
   const it=byId(h.id); if(!it)return;
   const before=seg.slice(n?strict[n-1].end:0,h.start);
   const after=seg.slice(h.end,strict[n+1]?strict[n+1].start:seg.length);
   const local=(before+" "+after).trim();
   /* quantity: "2 zinger", "do zinger", "zinger x2" (never "4 pcs" / "daal do") */
   let qty=1;
   const xm=after.match(/\bx\s?(\d{1,2})\b/)||after.match(/^\s*(\d{1,2})\s+(?:adad|qty|quantity)\b/);
   if(xm)qty=+xm[1];
   else{const words=before.trim().split(/\s+/).filter(Boolean);
    for(let k=words.length-1;k>=0;k--){
     if(/^(pcs|pc|piece|pieces)$/.test(words[k+1]||""))continue; /* 4 pcs = size, not qty */
     if(QTY[words[k]]){qty=QTY[words[k]];break}
     if(/^\d{1,2}$/.test(words[k])&&+words[k]>0&&+words[k]<=50){qty=+words[k];break}
     if(words.length-k>3)break}}
   /* variant: large fries / crown crust large / hot wings 4 pcs / with mayo */
   let v=0;
   it.variants.forEach((va,idx)=>{
    const label=norm(va[0]);
    if(label&&(" "+local+" ").includes(" "+label+" "))v=idx;
    else if(/large/.test(label)&&/\b(large|bara|bari|big)\b/.test(local))v=idx;
    else if(/small/.test(label)&&/\b(small|chhota|chota|chhoti)\b/.test(local))v=idx;
    else if(/with mayo/.test(label)&&/\bmayo\b/.test(local))v=idx;
    else if(/double patty/.test(label)&&/\bdouble\b/.test(local))v=idx});
   const dup=found.find(f=>f.it.id===it.id&&f.v===v);
   dup?dup.qty+=qty:found.push({it,v,qty,generic:h.generic})});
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
   "\n\nCart total: "+rs(cartTotal())+" · Free Home Delivery";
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
 const removed=[],notIn=[];
 for(const f of found){
  let lines=cart.filter(c=>c.id===f.it.id);   /* sirf naam wali cheez, aur kuch nahi */
  /* generic word ("bottle", "fries") means the one actually in the cart,
     even if it is the 500ml / Loaded one - reply names it clearly */
  if(!lines.length&&f.generic)
   lines=cart.filter(c=>(byId(c.id)||{}).catId===f.it.catId);
  if(!lines.length){notIn.push(f.it.name); continue}
  lines.forEach(c=>{const i=byId(c.id);
   removed.push(c.qty+" x "+i.name+" ("+i.variants[c.v][0]+")")});
  const keys=lines.map(cartKey); cart=cart.filter(c=>!keys.includes(cartKey(c)))}
 if(removed.length){cartSelected.clear(); save(); renderCart()}
 let text="";
 if(removed.length)text="Remove kar diya:\n"+removed.map(x=>"\u2022 "+x).join("\n");
 if(notIn.length)text+=(text?"\n\n":"")+notIn.join(", ")+" cart mein tha hi nahi, is liye kuch nahi hataya.";
 if(unknown.length)text+=(text?"\n\n":"")+"Ye samajh nahi aaya: \u201c"+unknown.join("\u201d, \u201c")+"\u201d.";
 text+="\n\n"+(cart.length
  ? "Cart mein ab ye reh gaya:\n"+cart.map(c=>{const i=byId(c.id);
     return "\u2022 "+c.qty+" x "+i.name+" ("+i.variants[c.v][0]+") \u2014 "+rs(i.variants[c.v][1]*c.qty)}).join("\n")+
    "\nTotal: "+rs(cartTotal())
  : "Cart ab khaali hai.");
 return R(text,[],cart.length?CHIPS.cart:CHIPS.home)}
function answerRich(raw){
 const q=norm(raw),all=items(),orderable=all.filter(i=>!i.comingSoon&&i.variants[0][1]);
 const remember=list=>{if(list[0]){CTX.lastItem=list[0];CTX.lastCat=list[0].catId}return list};
 if(/\b(assalam|salam|hello|hi|hey|aoa|hlo)\b/.test(q)&&q.length<28)
  return R("Wa Alaikum Assalam! Main Deeky hoon, Fried Deek ka assistant. Aaj kya khana hai — burger, pizza, ya family ke liye kuch bara?",[],CHIPS.home);
 /* clear cart, with confirmation */
 if(CTX.pendingClear){
  CTX.pendingClear=false;
  if(/(haan|han|yes|clear|kar do|sure|ok)/.test(q)&&!/(nahi|nahin|no|rehne)/.test(q)){
   clearCart();
   return R("Cart clear ho gayi — ab bilkul khaali hai. Nayi shuruaat karte hain, kya khana hai?",[],CHIPS.home)}
  return R("Theek hai, cart waisi hi rehne di. Total: "+rs(cartTotal())+".",[],CHIPS.cart)}
 if(/(cart clear|clear cart|cart khali|khali kar|sab hata|sab delete|cart empty|empty cart|cart saaf|sara cart hata)/.test(q)){
  if(!cart.length)return R("Cart pehle se khaali hai. Kuch tasty add karte hain?",[byId("zinger-burger")].filter(Boolean),CHIPS.home);
  CTX.pendingClear=true;
  return R("Cart mein "+cart.reduce((a,c)=>a+c.qty,0)+" items hain ("+rs(cartTotal())+"). Sab clear kar dun?",
   [],["Haan, cart clear karo","Nahi, rehne do"])}
 /* remove ONLY the named items: "fries hata do", "bottle aur fries nikaal do" */
 if(/(hata|remove|nikaal|nikal|delete|cancel kar)/.test(q)&&!/(sab|sara|sari)/.test(q)){
  const rm=removeManyReply(raw); if(rm)return rm}
 /* add to cart - one item or many in a single message */
 if(/(add|daal|dal do|daalo|cart karo|cart kar|cart mein|shamil|mangwa do|order kar do)/.test(q)
    ||(/(chahiye|chaiye)/.test(q)&&parseCartItems(raw).found.length)){
  if(/(wohi|woh wala|same|that one)/.test(q)&&CTX.lastItem&&!parseCartItems(raw).found.length){
   const it=CTX.lastItem;
   if(it.comingSoon)return R(it.name+" abhi Coming Soon hai, cart mein add nahi ho sakta.",[],CHIPS.home);
   addToCartById(it.id,0);
   return R("Done! "+it.name+" cart mein add ho gaya.\nCart total: "+rs(cartTotal())+".",[it],CHIPS.cart)}
  const multi=addManyReply(raw); if(multi)return multi}
 if(/(shukria|thanks|thank you|meherbani)/.test(q))
  return R("Khush aamdeed! Kuch aur chahiye to pooch lein, ya cart se order kar dein.",[],CHIPS.cart);
 if(/\b(bye|khuda hafiz|allah hafiz|goodbye)\b/.test(q))
  return R("Allah Hafiz! Bhook lage to Deeky yahin hai. WhatsApp: 0308-1112238",[],CHIPS.home);
 /* cart / checkout */
 if(/(cart|basket|mera order|total kitna|kitna hua|bill)/.test(q)&&!/(add|daal|dal)/.test(q))return cartSummary();
 if(/(checkout|order kar|order place|mangwana|order kaise|how.*order|order.*how)/.test(q))
  return R("Order 3 steps mein hota hai:\n1. Menu ya meri chat se items cart mein add karein\n2. Checkout page par naam, phone aur address likhein\n3. 'Order on WhatsApp' dabayein — pura order restaurant ke WhatsApp par ready milega\nPayment: Cash on Delivery · Free Home Delivery",
   cart.length?[]:[byId("zinger-burger")].filter(Boolean),CHIPS.cart);
 if(/(delivery|deliver|ghar|charge|free hai)/.test(q)&&!/order kaise/.test(q))
  return R("Free Home Delivery available hai — ye menu par printed hai. Apna area confirm karne ke liye WhatsApp karein: 0308-1112238.",[],CHIPS.home);
 if(/(phone|number|call|whatsapp|contact|rabta)/.test(q))
  return R("WhatsApp / Call: 0308-1112238\nLandline: 042-37244411\nNeeche green WhatsApp button se direct chat bhi ho sakti hai.",[],CHIPS.home);
 if(/(timing|time|khulta|band|open|close|kab khul)/.test(q))
  return R("Timings website par confirm nahi hain, is liye main ghalat time nahi bataunga. WhatsApp 0308-1112238 par restaurant se confirm kar lein.\nAddress: Branch No.1, 45-Commercial Building, Mall Road, Near Anarkali, Lahore.",[],CHIPS.home);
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
 if(/(uski|iski|woh|wohi|that|same)/.test(q)&&CTX.lastItem&&!/(add|daal)/.test(q))
  return R(fmt(CTX.lastItem)+"\n"+(CTX.lastItem.desc||""),[CTX.lastItem],CHIPS.food);
 /* budget: 500 ke andar / under 1000 / Rs 700 */
 const num=(q.match(/\b(\d{3,5})\b/)||[])[1];
 if(num&&/(andar|under|below|tak|budget|mein kya|me kya|max)/.test(q)){
  const b=+num,l=orderable.filter(i=>i.variants[0][1]<=b&&!["sides","drinks"].includes(i.catId))
   .sort((a,c)=>c.variants[0][1]-a.variants[0][1]).slice(0,4);
  return l.length?R(rs(b)+" ke andar best options ye hain:",remember(l),CHIPS.food)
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
  [/(cheesy|cheese|creamy|malai mood)/,["crown-crust","alfredo-pasta","malai-extreme","loaded-fries"],"Cheesy aur creamy — ye best rahenge:"],
  [/(family|ghar wal|sab ke liye|group|dost|party)/,["family-meal","crown-crust","wow-meal","combo-1"],"Family / group ke liye ye sahi rahega:"],
  [/(light|halka|kam bhook|snack|chhota)/,["patty-burger","regular-fries","nuggets","pratha-wrap"],"Halki bhook ke liye ye options hain:"],
  [/(desi|kabab mood|paratha mood)/,["bihari-kabab-pratha","chapli-extreme","bihari-kabab-pizza","tandori-chicken"],"Desi flavour chahiye to ye dekhein:"]];
 for(const[re,ids,text]of MOODS)if(re.test(q))
  return R(text,remember(ids.map(byId).filter(Boolean)),CHIPS.food);
 if(/(recommend|suggest|best|acha|mashwara|kya kha|popular|famous|try kar)/.test(q))
  return R("Meri top recommendations — crispy, cheesy aur family, teeno cover ho jayenge:",
   remember(["zinger-burger","crown-crust","bihari-kabab-pratha","family-meal"].map(byId).filter(Boolean)),CHIPS.food);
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
 if(/(add|daal|dal do|cart mein|chahiye|mangwa do|order kar do)/.test(q)){
  const it=hits[0]||((/(wohi|woh|same|that)/.test(q))?CTX.lastItem:null);
  if(it&&!it.comingSoon){addToCartById(it.id,0);remember([it]);
   return R("Done! "+it.name+" ("+it.variants[0][0]+" · "+rs(it.variants[0][1])+") cart mein add ho gaya.\nCart total: "+rs(cartTotal())+". Aur kuch add karun ya checkout karein?",[it],CHIPS.cart)}
  if(it)return R(it.name+" abhi Coming Soon hai, cart mein add nahi ho sakta.",[],CHIPS.home)}
 /* category lists */
 const wantsList=/(menu|sab|all|list|dikhao|batao|options|kya kya)/.test(q);
 for(const[k,c]of CATS)if(q.includes(k)&&(wantsList||!hits.length||hits.length>3)){
  const l=all.filter(i=>i.catId===c); if(!l.length)continue;
  CTX.lastCat=c;CTX.shown=0;
  return R(l[0].cat+" mein "+l.length+" items hain. Ye top options hain — 'aur dikhao' likhein to baaki bhi dikha dunga:",
   remember(l.slice(0,4)),CHIPS.food)}
 if(hits.length)return R(hits.length===1?fmt(hits[0])+"\n"+(hits[0].desc||""):"Ye mile hain:",
   remember(hits.slice(0,4)),CHIPS.food);
 if(/(menu|sab|all|list|dikhao|khana|food|bhook)/.test(q))
  return R("Hamare paas Burgers, 14 Pizza, Wraps & Pratha, Chicken & Wings, Fries, Pasta, Sandwiches, Meals & Combos, Sides aur Drinks hain — total "+all.length+" items.\nCategory ya item ka naam likhein, main photo aur price ke saath dikha dunga.",
   [byId("zinger-burger"),byId("crown-crust"),byId("family-meal")].filter(Boolean),CHIPS.home);
 return R("Ye mujhe confirm nahi — main Fried Deek ke menu, prices, budget, cart aur delivery mein expert hoon.\nTry karein: '500 ke andar kya hai?', 'spicy kuch dikhao', ya 'Zinger vs Tower'.\nRestaurant se direct baat ke liye WhatsApp: 0308-1112238",[],CHIPS.home)}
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
 function openChat(){if(window.__deekyPositionPanel)window.__deekyPositionPanel();p.classList.add("open");if(window.__deekyChatState)window.__deekyChatState(true);document.getElementById("botFab")?.classList.add("seen");
  if(!greeted){greeted=true;
   botReply(R("Assalam-o-Alaikum! Main Deeky hoon, Fried Deek ka assistant.\nMenu, prices, budget ya recommendation — English ya Roman Urdu mein poochain. Main cart mein add bhi kar sakta hoon.",
    [],CHIPS.home))}
  setTimeout(()=>document.getElementById("chatInput")?.focus(),220)}
 document.getElementById("botFab").onclick=()=>{if(window.__deekySuppressClick&&Date.now()<window.__deekySuppressClick)return;if(p.classList.contains("open")){p.classList.remove("open");if(window.__deekyChatState)window.__deekyChatState(false)}else openChat()};
 document.getElementById("chatClose").onclick=()=>{p.classList.remove("open");if(window.__deekyChatState)window.__deekyChatState(false)};
 const clear=document.getElementById("chatClear");
 if(clear)clear.onclick=()=>{log.innerHTML="";CTX.lastItem=null;CTX.lastCat=null;
  botReply(R("Chat clear ho gayi. Nayi shuruaat karte hain — aaj kya khana hai?",[],CHIPS.home))};
 function send(t){t=(t||"").trim(); if(!t)return; bubble(t,true);
  const typing=document.createElement("div"); typing.className="msgRow";
  typing.innerHTML='<span class="botAvatar" aria-hidden="true">FD</span><div class="msg typing"><span></span><span></span><span></span></div>';
  log.append(typing); scroll(); if(window.__deekyThink)window.__deekyThink(true);
  setTimeout(()=>{typing.remove();if(window.__deekyThink)window.__deekyThink(false);botReply(answerRich(t))},520+Math.random()*380)}
 document.getElementById("chatForm").onsubmit=e=>{e.preventDefault();
  const i=document.getElementById("chatInput"); send(i.value); i.value=""};
 setChips(CHIPS.home)}

renderCount();renderCart();initCartMenus();initChat();
if(typeof module!=="undefined")module.exports={answer,answerRich,cartTotal,addToCartById,findItems,parseCartItems,clearCart,removeCartLines,removeManyReply,cartKey,CTX,getCart:()=>cart,cafeItems,allItems,byId,isCafeId,DESTINATIONS,defaultDestination,chosenDestination,orderMessage,orderWhatsAppUrl,renderCart,syncDestination,setCart:c=>{cart=c}};

/* ===== v2 motion: loader, scroll reveal, 3D tilt, ripple, fly-to-cart =====
   Transform/opacity only; tilt+float off on touch and reduced-motion. */
const REDUCED=matchMedia("(prefers-reduced-motion: reduce)").matches;
const FINE=matchMedia("(hover:hover) and (pointer:fine)").matches;
addEventListener("load",()=>setTimeout(()=>document.getElementById("loader")?.classList.add("done"),REDUCED?0:350));
setTimeout(()=>document.getElementById("loader")?.classList.add("done"),1800); /* never trap the page */
if("IntersectionObserver" in window&&!REDUCED){
 const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target)}}),{threshold:.08});
 document.querySelectorAll(".reveal").forEach(e=>io.observe(e));
}else document.querySelectorAll(".reveal").forEach(e=>e.classList.add("in"));
if(FINE&&!REDUCED)document.querySelectorAll(".tilt").forEach(el=>{
 el.addEventListener("pointermove",e=>{const r=el.getBoundingClientRect();
  const x=(e.clientX-r.left)/r.width-.5, y=(e.clientY-r.top)/r.height-.5;
  el.style.transform=`rotateX(${(-y*8).toFixed(2)}deg) rotateY(${(x*10).toFixed(2)}deg) translateY(-6px)`;});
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
 const wrap=document.getElementById("botWrap"),fab=document.getElementById("botFab"),
 panel=document.getElementById("chatPanel");
 if(!wrap||!fab)return;
 const vw=()=>innerWidth, vh=()=>innerHeight;
 const size=()=>({w:wrap.offsetWidth||132,h:wrap.offsetHeight||56});
 let pos={x:16,y:0};
 function defaultPos(){const{w,h}=size();return clampMascotPos(vw()-w-18,vh()-h-18,vw(),vh(),w,h)}
 function apply(x,y,remember){
  const{w,h}=size(); pos=clampMascotPos(x,y,vw(),vh(),w,h);
  wrap.style.left=pos.x+"px"; wrap.style.top=pos.y+"px"; wrap.style.bottom="auto";
  if(remember)try{localStorage.setItem("fd_deeky_pos",
    JSON.stringify(mascotFractions(pos.x,pos.y,vw(),vh(),w,h)))}catch(e){}
  return pos}
 const MOBILE=()=>vw()<=640;
 if(MOBILE()){wrap.style.left=wrap.style.top=wrap.style.bottom="";pos={x:vw()-150,y:vh()-80}}
 else try{const saved=JSON.parse(localStorage.getItem("fd_deeky_pos")||"null");
  if(saved&&isFinite(saved.fx)){const{w,h}=size();const p=mascotFromFractions(saved,vw(),vh(),w,h);apply(p.x,p.y)}
  else{const p=defaultPos();apply(p.x,p.y)}
 }catch(e){const p=defaultPos();apply(p.x,p.y)}
 window.__deekyPositionPanel=()=>{
  if(!panel)return;
  if(vw()<=640){panel.style.left=panel.style.top=panel.style.bottom=panel.style.right="";return}
  const w=Math.min(404,vw()-24),h=Math.min(620,vh()*.78),m=size();
  const px=pos.x>vw()/2?pos.x+m.w-w:pos.x;
  const above=pos.y-h-14, py=above>=12?above:Math.min(pos.y+m.h+14,vh()-h-12);
  panel.style.left=Math.min(Math.max(px,12),vw()-w-12)+"px";
  panel.style.top=Math.max(12,py)+"px"; panel.style.bottom="auto"; panel.style.right="auto"};
 /* hold and drag anywhere (mouse + touch); a tap still opens the chat */
 let down=null;
 fab.addEventListener("contextmenu",e=>e.preventDefault());
 fab.addEventListener("pointerdown",e=>{
  if(MOBILE())return;                 /* mobile: fixed professional spot, no drag */
  if(e.button!=null&&e.button>0)return;
  down={id:e.pointerId,sx:e.clientX,sy:e.clientY,ox:pos.x,oy:pos.y,moved:false}});
 fab.addEventListener("pointermove",e=>{
  if(!down||e.pointerId!==down.id)return;
  const dx=e.clientX-down.sx,dy=e.clientY-down.sy;
  if(!down.moved&&!isDragMove(dx,dy))return;          /* still a tap */
  if(!down.moved){down.moved=true; wrap.classList.add("dragging");
   try{fab.setPointerCapture(e.pointerId)}catch(err){}}
  e.preventDefault();
  apply(down.ox+dx,down.oy+dy,false)});
 function endDrag(e){
  if(!down||(e.pointerId!=null&&e.pointerId!==down.id))return;
  const moved=down.moved; down=null; if(!moved)return;
  window.__deekySuppressClick=Date.now()+400;         /* dropping it must not open chat */
  wrap.classList.remove("dragging");
  wrap.classList.add("landed"); setTimeout(()=>wrap.classList.remove("landed"),700);
  apply(pos.x,pos.y,true);                            /* remember this spot */
  if(panel&&panel.classList.contains("open"))window.__deekyPositionPanel()}
 fab.addEventListener("pointerup",endDrag);
 fab.addEventListener("pointercancel",endDrag);
 const reset=document.getElementById("botReset");
 if(reset)reset.onclick=()=>{try{localStorage.removeItem("fd_deeky_pos")}catch(e){}
  const p=defaultPos(); apply(p.x,p.y,false);
  if(panel&&panel.classList.contains("open"))window.__deekyPositionPanel();
  toast("Chat button wapas apni jagah par")};
 /* v8 life, without a cartoon: cart bounce, thinking shimmer, calm states,
    and one elegant tooltip per session */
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
   if(wrap.classList.contains("dragging"))return;
   try{sessionStorage.setItem("fd_deeky_tip","1")}catch(e){}
   tip.classList.toggle("below",pos.y<130);
   tip.style.left=pos.x>vw()/2?"auto":"4px"; tip.style.right=pos.x>vw()/2?"4px":"auto";
   tip.hidden=false; setTimeout(hideTip,7500)},6000)}
 addEventListener("resize",()=>{
  if(MOBILE()){wrap.style.left=wrap.style.top=wrap.style.bottom="";return}
  const{w,h}=size();
  const f=mascotFractions(pos.x,pos.y,Math.max(vw(),w+1),Math.max(vh(),h+1),w,h);
  const p=mascotFromFractions(f,vw(),vh(),w,h); apply(p.x,p.y,false);
  if(panel&&panel.classList.contains("open"))window.__deekyPositionPanel()})}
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
 let i=0,timer=null,paused=false;
 function go(n){
  i=(n+slides.length)%slides.length;
  track.style.transform="translateX("+(-i*100)+"%)";
  slides.forEach((sl,k)=>{sl.classList.toggle("active",k===i);
   sl.setAttribute("aria-hidden",k===i?"false":"true");
   sl.querySelectorAll("a,button").forEach(el=>el.tabIndex=k===i?0:-1)});
  dots.forEach((d,k)=>d.classList.toggle("active",k===i))}
 function play(){stop(); if(REDUCED)return;
  timer=setInterval(()=>{if(!paused&&!document.hidden)go(i+1)},5000)}
 function stop(){if(timer)clearInterval(timer);timer=null}
 frame.querySelector(".next")?.addEventListener("click",()=>{go(i+1);play()});
 frame.querySelector(".prev")?.addEventListener("click",()=>{go(i-1);play()});
 dots.forEach(d=>d.addEventListener("click",()=>{go(+d.dataset.goto);play()}));
 frame.addEventListener("pointerenter",()=>paused=true);
 frame.addEventListener("pointerleave",()=>paused=false);
 frame.addEventListener("focusin",()=>paused=true);
 frame.addEventListener("focusout",()=>paused=false);
 /* swipe on mobile (horizontal only, page still scrolls vertically) */
 let sx=0,sy=0,swiping=false;
 frame.addEventListener("pointerdown",e=>{sx=e.clientX;sy=e.clientY;swiping=true;paused=true});
 frame.addEventListener("pointerup",e=>{paused=false; if(!swiping)return; swiping=false;
  const dx=e.clientX-sx,dy=e.clientY-sy;
  if(Math.abs(dx)>42&&Math.abs(dx)>Math.abs(dy)*1.4){go(dx<0?i+1:i-1);play()}});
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
