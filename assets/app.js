const WA="923081112238";
const items=()=> (window.MENU||[]).flatMap(c=>c.items.map(i=>({...i,cat:c.name,catId:c.id})));
const byId=id=>items().find(i=>i.id===id);
const rs=n=>"Rs. "+Number(n).toLocaleString("en-PK");
let cart=[]; try{cart=JSON.parse(localStorage.getItem("fd_cart")||"[]")}catch(e){cart=[]}
const save=()=>{localStorage.setItem("fd_cart",JSON.stringify(cart));renderCount()};
function renderCount(){const n=cart.reduce((a,c)=>a+c.qty,0);document.querySelectorAll("[data-cart-count]").forEach(e=>e.textContent=n)}
function toast(t){let e=document.querySelector(".toast");if(!e){e=document.createElement("div");e.className="toast";document.body.append(e)}e.textContent=t;e.classList.add("show");setTimeout(()=>e.classList.remove("show"),1800)}
document.addEventListener("click",e=>{
 const b=e.target.closest("[data-add]"); if(b){const card=b.closest(".card"),sel=card&&card.querySelector(".sizeSel");
  const id=b.dataset.add,v=sel?+sel.value:+(b.dataset.variant||0);const it=byId(id);
  if(!it||it.comingSoon||!it.variants[v][1])return;
  const found=cart.find(c=>c.id===id&&c.v===v); found?found.qty++:cart.push({id,v,qty:1}); save();
  toast(it.name+" ("+it.variants[v][0]+") added to cart"); flyToCart(card); return;}
 const q=e.target.closest("[data-qty]"); if(q){const i=+q.dataset.index;cart[i].qty+=+q.dataset.qty; if(cart[i].qty<1)cart.splice(i,1); save(); renderCart();}
 if(e.target.closest(".menuBtn"))document.querySelector("nav").classList.toggle("open");
});
function cartTotal(){return cart.reduce((a,c)=>{const i=byId(c.id);return i?a+i.variants[c.v][1]*c.qty:a},0)}
function renderCart(){const box=document.getElementById("cartItems");if(!box)return;
 cart=cart.filter(c=>byId(c.id)&&byId(c.id).variants[c.v]);
 box.innerHTML=cart.length?cart.map((c,i)=>{const it=byId(c.id),v=it.variants[c.v];return `<div class="cartItem"><div><b>${it.name}</b><br><small>${v[0]} · ${rs(v[1])}</small></div><div class="qty"><button aria-label="Decrease" data-qty="-1" data-index="${i}">−</button><b>${c.qty}</b><button aria-label="Increase" data-qty="1" data-index="${i}">+</button></div><b>${rs(v[1]*c.qty)}</b></div>`}).join(""):`<div class="notice">Your cart is empty. <a href="menu.html"><b>Browse the menu →</b></a></div>`;
 const t=document.getElementById("cartTotal"); if(t)t.textContent=rs(cartTotal());
}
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
const form=document.getElementById("orderForm");
if(form)form.addEventListener("submit",e=>{e.preventDefault(); if(!cart.length){toast("Cart is empty");return}
 const f=new FormData(form);
 const lines=cart.map(c=>{const i=byId(c.id),v=i.variants[c.v];return `• ${c.qty} x ${i.name} (${v[0]}) — ${rs(v[1]*c.qty)}`});
 const msg=["Assalam-o-Alaikum Fried Deek! I want to place an order:","",...lines,"",`Total: ${rs(cartTotal())}`,"Delivery: Free Home Delivery (as advertised — please confirm my area)","Payment: Cash on Delivery","",`Name: ${f.get("name")}`,`Phone: ${f.get("phone")}`,`Address: ${f.get("address")}`,f.get("notes")?`Notes: ${f.get("notes")}`:""].filter(Boolean).join("\n");
 const ok=document.getElementById("success"); if(ok)ok.classList.add("show");
 setTimeout(()=>{window.open(`https://wa.me/${WA}?text=${encodeURIComponent(msg)}`,"_blank");
  setTimeout(()=>ok&&ok.classList.remove("show"),1600)},650);});

/* ---- Deeky, the menu-trained burger chatbot (no external AI API) ---- */
const norm=s=>s.toLowerCase().replace(/[^a-z0-9 ]/g," ");
function fmt(i){return i.name+" — "+i.variants.map(v=>!v[1]?"Coming Soon (Rs. 000)":v[0]+" "+rs(v[1])).join(", ")}
function answer(raw){const q=norm(raw),all=items();
 if(/\b(assalam|salam|hello|hi|hey|aoa)\b/.test(q)&&q.length<25)return "Wa Alaikum Assalam! Main Deeky hoon 🍔 Menu, prices, pizza ya delivery — kuch bhi poochain. Try: 'Zinger ki price?' ya 'sab se sasta burger'";
 if(/(delivery|deliver|home|ghar|charge)/.test(q))return "Fried Deek offers Free Home Delivery (menu board par printed hai). Apna area confirm karne ke liye WhatsApp karein: 0308-1112238.";
 if(/(phone|number|call|whatsapp|contact|rabta)/.test(q))return "WhatsApp / Call: 0308-1112238\nLandline: 042-37244411\nNeeche green WhatsApp button se direct chat bhi kar sakte hain.";
 if(/(order|mangwa|kaise|how)/.test(q)&&/(order|mangwa)/.test(q))return "Order easy hai: 1) Menu se items cart mein add karein 2) Checkout par naam, phone, address likhein 3) 'Order on WhatsApp' dabayein — pura order restaurant ke WhatsApp par chala jayega. Payment: Cash on Delivery.";
 if(/(address|location|kahan|timing|time|khulta|band|open|close)/.test(q))return "Fried Deek: Branch No.1, 45-Commercial Building, Mall Road, Near Anarkali, Lahore.\nTimings ke liye WhatsApp karein: 0308-1112238.";
 if(/(sasta|cheap|cheapest|kam price|budget)/.test(q)){const s=all.filter(i=>i.variants[0][1]&&!["sides","drinks","coming-soon"].includes(i.catId)).sort((a,b)=>a.variants[0][1]-b.variants[0][1]).slice(0,4);return "Sab se budget-friendly:\n"+s.map(fmt).join("\n")}
 if(/(recommend|suggest|best|acha|mashwara|kya kha|popular)/.test(q))return "Meri recommendation:\n"+["Zinger Burger","Crown Crust","Tower Burger","Bihari Kabab Pratha"].map(n=>fmt(all.find(i=>i.name===n))).join("\n")+"\nFamily ke liye Family Meal (Rs. 2,900) dekhein.";
 const cats=[["pizza","pizza"],["burger","burgers"],["pasta","pasta"],["sandwich","sandwiches"],["wing","chicken"],["fries","fries"],["wrap","wraps"],["pratha","wraps"],["paratha","wraps"],["drink","drinks"],["bottle","drinks"],["combo","meals"],["meal","meals"],["side","sides"],["chicken","chicken"]];
 // exact-ish item match first
 let hits=all.filter(i=>q.includes(norm(i.name)));
 if(!hits.length)hits=all.filter(i=>norm(i.name).split(" ").filter(w=>w.length>3&&!["burger","pizza","meal","wrap","drink","fries","wings","bottle","pasta","sandwich"].includes(w)).some(w=>q.includes(w)));
 if(/(coming soon|stuff chicken|chinese)/.test(q))return "Coming Soon: Stuff Chicken aur Chinese Rice — ye abhi order nahi ho sakte, jald menu mein aayenge!\nTab tak Zinger ya Crown Crust try karein 🍔";
 if(/(deal|deals)/.test(q))return "Purani Deals 1-8 ab menu mein nahi hain — ab Meals & Combos hain:\n"+all.filter(i=>i.catId==="meals").map(fmt).join("\n");
 if(hits.length&&hits.length<=6&&!/(menu|sab|all|list|dikhao)/.test(q))return hits.map(i=>fmt(i)+(i.desc?"\n"+i.desc:"")).join("\n\n");
 for(const [k,c] of cats)if(q.includes(k)){const l=all.filter(i=>i.catId===c);return l[0].cat+":\n"+l.map(fmt).join("\n")}
 if(/(menu|sab|all|list|dikhao|khana|food)/.test(q))return "Hamare paas Burgers, 14 Pizza, Wraps & Pratha, Chicken & Wings, Fries, Pasta, Sandwiches, Meals & Combos, Sides aur Drinks hain — total "+all.length+" items. Menu page par sab prices ke saath hain. Kisi item ka naam likhein, main price bata dunga!";
 if(/(shukria|thanks|thank)/.test(q))return "Khush aamdeed! 🍔 Kuch aur chahiye to pooch lein, ya WhatsApp par order kar dein.";
 if(hits.length)return hits.slice(0,6).map(fmt).join("\n");
 return "Ye mujhe confirm nahi — main sirf Fried Deek ke menu, prices, pizza aur delivery par trained hoon. Restaurant se direct WhatsApp par pooch lein: 0308-1112238, woh sahi jawab de dein ge.";}
function initChat(){const p=document.getElementById("chatPanel"),log=document.getElementById("chatLog");if(!p)return;
 const add=(t,me)=>{const d=document.createElement("div");d.className="msg"+(me?" me":"");d.textContent=t;log.append(d);log.scrollTop=log.scrollHeight};
 let greeted=false;
 document.getElementById("botFab").onclick=()=>{p.classList.toggle("open");if(p.classList.contains("open")&&!greeted){greeted=true;add("Assalam-o-Alaikum! Main Deeky, Fried Deek ka burger bot 🍔\nMenu, price, pizza ya delivery poochain — English ya Roman Urdu mein!")}};
 document.getElementById("chatClose").onclick=()=>p.classList.remove("open");
 const send=t=>{if(!t.trim())return;add(t,1);setTimeout(()=>add(answer(t)),250)};
 document.getElementById("chatForm").onsubmit=e=>{e.preventDefault();const i=document.getElementById("chatInput");send(i.value);i.value=""};
 document.querySelectorAll("[data-chip]").forEach(b=>b.onclick=()=>send(b.dataset.chip));}
renderCount();renderCart();initChat();
if(typeof module!=="undefined")module.exports={answer,cartTotal};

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
