const WA="923081112238";
const items=()=> (window.MENU||[]).flatMap(c=>c.items.map(i=>({...i,cat:c.name,catId:c.id})));
const byId=id=>items().find(i=>i.id===id);
const rs=n=>"Rs. "+Number(n).toLocaleString("en-PK");
let cart=[]; try{cart=JSON.parse(localStorage.getItem("fd_cart")||"[]")}catch(e){cart=[]}
const save=()=>{localStorage.setItem("fd_cart",JSON.stringify(cart));renderCount()};
function renderCount(){const n=cart.reduce((a,c)=>a+c.qty,0);document.querySelectorAll("[data-cart-count]").forEach(e=>e.textContent=n)}
function toast(t){let e=document.querySelector(".toast");if(!e){e=document.createElement("div");e.className="toast";document.body.append(e)}e.textContent=t;e.classList.add("show");setTimeout(()=>e.classList.remove("show"),1800)}
document.addEventListener("click",e=>{
 const b=e.target.closest("[data-add]"); if(b){const id=b.dataset.add,v=+b.dataset.variant;const it=byId(id);if(!it||it.variants[v][1]==null)return;
  const found=cart.find(c=>c.id===id&&c.v===v); found?found.qty++:cart.push({id,v,qty:1}); save(); toast(it.name+" added to cart"); return;}
 const q=e.target.closest("[data-qty]"); if(q){const i=+q.dataset.index;cart[i].qty+=+q.dataset.qty; if(cart[i].qty<1)cart.splice(i,1); save(); renderCart();}
 if(e.target.closest(".menuBtn"))document.querySelector("nav").classList.toggle("open");
});
function cartTotal(){return cart.reduce((a,c)=>{const i=byId(c.id);return i?a+i.variants[c.v][1]*c.qty:a},0)}
function renderCart(){const box=document.getElementById("cartItems");if(!box)return;
 cart=cart.filter(c=>byId(c.id)&&byId(c.id).variants[c.v]);
 box.innerHTML=cart.length?cart.map((c,i)=>{const it=byId(c.id),v=it.variants[c.v];return `<div class="cartItem"><div><b>${it.name}</b><br><small>${v[0]} · ${rs(v[1])}</small></div><div class="qty"><button aria-label="Decrease" data-qty="-1" data-index="${i}">−</button><b>${c.qty}</b><button aria-label="Increase" data-qty="1" data-index="${i}">+</button></div><b>${rs(v[1]*c.qty)}</b></div>`}).join(""):`<div class="notice">Your cart is empty. <a href="menu.html"><b>Browse the menu →</b></a></div>`;
 const t=document.getElementById("cartTotal"); if(t)t.textContent=rs(cartTotal());
}
const search=document.getElementById("menuSearch");
if(search)search.addEventListener("input",()=>{const q=search.value.toLowerCase().trim();
 document.querySelectorAll("[data-search]").forEach(c=>c.style.display=c.dataset.search.includes(q)?"":"none");
 document.querySelectorAll("[data-cat]").forEach(s=>{const any=[...s.querySelectorAll("[data-search]")].some(c=>c.style.display!=="none");s.style.display=any?"":"none"})});
const form=document.getElementById("orderForm");
if(form)form.addEventListener("submit",e=>{e.preventDefault(); if(!cart.length){toast("Cart is empty");return}
 const f=new FormData(form);
 const lines=cart.map(c=>{const i=byId(c.id),v=i.variants[c.v];return `• ${c.qty} x ${i.name} (${v[0]}) — ${rs(v[1]*c.qty)}`});
 const msg=["Assalam-o-Alaikum Fried Deek! I want to place an order:","",...lines,"",`Total: ${rs(cartTotal())}`,"Delivery: Free Home Delivery (as advertised — please confirm my area)","Payment: Cash on Delivery","",`Name: ${f.get("name")}`,`Phone: ${f.get("phone")}`,`Address: ${f.get("address")}`,f.get("notes")?`Notes: ${f.get("notes")}`:""].filter(Boolean).join("\n");
 window.open(`https://wa.me/${WA}?text=${encodeURIComponent(msg)}`,"_blank");});

/* ---- Deeky, the menu-trained burger chatbot (no external AI API) ---- */
const norm=s=>s.toLowerCase().replace(/[^a-z0-9 ]/g," ");
function fmt(i){return i.name+" — "+i.variants.map(v=>v[1]==null?"price confirm on WhatsApp":v[0]+" "+rs(v[1])).join(", ")}
function answer(raw){const q=norm(raw),all=items();
 if(/(assalam|salam|hello|hi|hey|aoa)/.test(q)&&q.length<25)return "Wa Alaikum Assalam! Main Deeky hoon 🍔 Menu, prices, deals ya delivery — kuch bhi poochain. Try: 'Zinger ki price?' ya 'sab se sasta burger'";
 if(/(delivery|deliver|home|ghar|charge)/.test(q))return "Fried Deek offers Free Home Delivery (menu board par printed hai). Apna area confirm karne ke liye WhatsApp karein: 0308-1112238.";
 if(/(phone|number|call|whatsapp|contact|rabta)/.test(q))return "WhatsApp / Call: 0308-1112238\nLandline: 042-37244411\nNeeche green WhatsApp button se direct chat bhi kar sakte hain.";
 if(/(order|mangwa|kaise|how)/.test(q)&&/(order|mangwa)/.test(q))return "Order easy hai: 1) Menu se items cart mein add karein 2) Checkout par naam, phone, address likhein 3) 'Order on WhatsApp' dabayein — pura order restaurant ke WhatsApp par chala jayega. Payment: Cash on Delivery.";
 if(/(address|location|kahan|timing|time|khulta|band|open|close)/.test(q))return "Address aur timings website par abhi add nahi huye — owner se confirm karke jald lagaye jayenge. Abhi ke liye WhatsApp par pooch lein: 0308-1112238.";
 if(/(sasta|cheap|cheapest|kam price|budget)/.test(q)){const s=all.filter(i=>i.variants[0][1]!=null&&!["sides","drinks"].includes(i.catId)).sort((a,b)=>a.variants[0][1]-b.variants[0][1]).slice(0,4);return "Sab se budget-friendly:\n"+s.map(fmt).join("\n")}
 if(/(recommend|suggest|best|acha|mashwara|kya kha|popular)/.test(q))return "Meri recommendation:\n"+["Zinger Burger","Tower Burger","Bihari Kabab Pratha","Deal 3"].map(n=>fmt(all.find(i=>i.name===n))).join("\n")+"\nFamily ke liye Deal 5 ya Family Meal dekhein.";
 const cats=[["burger","burgers"],["deal","deals"],["wing","chicken"],["fries","fries"],["wrap","wraps"],["pratha","wraps"],["paratha","wraps"],["drink","drinks"],["beverage","drinks"],["combo","meals"],["chicken","chicken"]];
 // exact-ish item match first
 let hits=all.filter(i=>q.includes(norm(i.name)));
 if(!hits.length)hits=all.filter(i=>norm(i.name).split(" ").filter(w=>w.length>3&&!["burger","deal","meal","wrap","drink","fries","wings"].includes(w)).some(w=>q.includes(w)));
 if(/(pizza)/.test(q))hits=all.filter(i=>/pizza/i.test(i.name+" "+i.desc));
 if(hits.length&&hits.length<=6&&!/(menu|sab|all|list|dikhao)/.test(q))return hits.map(i=>fmt(i)+(i.desc?"\n"+i.desc:"")).join("\n\n");
 for(const [k,c] of cats)if(q.includes(k)){const l=all.filter(i=>i.catId===c);return l[0].cat+":\n"+l.map(fmt).join("\n")}
 if(/(menu|sab|all|list|dikhao|khana|food)/.test(q))return "Hamare paas Burgers, Wraps & Pratha, Chicken & Wings, Fries, Meals & Combos, 8 Deals, Sides aur Beverages hain — total "+all.length+" items. Menu page par sab prices ke saath hain. Kisi item ka naam likhein, main price bata dunga!";
 if(/(shukria|thanks|thank)/.test(q))return "Khush aamdeed! 🍔 Kuch aur chahiye to pooch lein, ya WhatsApp par order kar dein.";
 if(hits.length)return hits.slice(0,6).map(fmt).join("\n");
 return "Ye mujhe confirm nahi — main sirf Fried Deek ke menu, prices, deals aur delivery par trained hoon. Restaurant se direct WhatsApp par pooch lein: 0308-1112238, woh sahi jawab de dein ge.";}
function initChat(){const p=document.getElementById("chatPanel"),log=document.getElementById("chatLog");if(!p)return;
 const add=(t,me)=>{const d=document.createElement("div");d.className="msg"+(me?" me":"");d.textContent=t;log.append(d);log.scrollTop=log.scrollHeight};
 let greeted=false;
 document.getElementById("botFab").onclick=()=>{p.classList.toggle("open");if(p.classList.contains("open")&&!greeted){greeted=true;add("Assalam-o-Alaikum! Main Deeky, Fried Deek ka burger bot 🍔\nMenu, price, deals ya delivery poochain — English ya Roman Urdu mein!")}};
 document.getElementById("chatClose").onclick=()=>p.classList.remove("open");
 const send=t=>{if(!t.trim())return;add(t,1);setTimeout(()=>add(answer(t)),250)};
 document.getElementById("chatForm").onsubmit=e=>{e.preventDefault();const i=document.getElementById("chatInput");send(i.value);i.value=""};
 document.querySelectorAll("[data-chip]").forEach(b=>b.onclick=()=>send(b.dataset.chip));}
renderCount();renderCart();initChat();
if(typeof module!=="undefined")module.exports={answer,cartTotal};
