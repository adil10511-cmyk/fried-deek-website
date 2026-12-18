/* ===== Fredez Cafe assistant (cafe page only, no external AI API) =====
   Same strict rule as Deeky: one mention = one item, NEVER add extras.
   Flavoured lattes exist hot AND iced, so a bare "Spanish Latte add karo"
   asks hot-or-iced instead of guessing; "large/medium" can only be iced
   (only iced lattes have sizes), so that resolves safely.
   Shared globals come from app.js: cart, byId, cafeItems, rs, cartTotal,
   addToCartById, norm, QTY, toast, save, renderCart, cartKey, clearCart. */
const cnorm=s=>norm(String(s).normalize("NFD").replace(/[\u0300-\u036f]/g,"")
 .replace(/\bcappuccino\b/g,"cappacino").replace(/\bcheesecake\b/g,"cheese cake")
 .replace(/\biced tea\b/g,"iced tea").replace(/\bice tea\b/g,"iced tea"));
const FLAVOURS=["vanilla","hazelnut","pistachio","spanish","toffee"];
const CAFE_ALIASES=[
 /* explicit hot / iced first (longest match wins anyway) */
 ...FLAVOURS.flatMap(f=>[
  ["iced "+f+" latte","cafe-"+f+"-latte-iced"],["ice "+f+" latte","cafe-"+f+"-latte-iced"],
  ["cold "+f+" latte","cafe-"+f+"-latte-iced"],["thanda "+f+" latte","cafe-"+f+"-latte-iced"],
  ["iced "+f,"cafe-"+f+"-latte-iced"],["ice "+f,"cafe-"+f+"-latte-iced"],
  [f+" latte hot","cafe-"+f+"-latte-hot"],["hot "+f+" latte","cafe-"+f+"-latte-hot"],
  ["garam "+f+" latte","cafe-"+f+"-latte-hot"],["hot "+f,"cafe-"+f+"-latte-hot"],
  [f+" latte","AMBIG:"+f],[f,"AMBIG:"+f]]),
 ["cafe latte","cafe-cafe-latte"],["hot latte","cafe-cafe-latte"],
 ["iced latte","cafe-iced-latte"],["ice latte","cafe-iced-latte"],["cold latte","cafe-iced-latte"],
 ["iced americano","cafe-iced-americano"],["ice americano","cafe-iced-americano"],
 ["cold americano","cafe-iced-americano"],["americano","cafe-americano"],
 ["espresso","cafe-espresso"],["cappacino","cafe-cappacino"],
 ["pistachio blast","cafe-pistachio-blast"],["lotus biscoff","cafe-lotus-biscoff-shake"],
 ["biscoff","cafe-lotus-biscoff-shake"],["red velvet","cafe-red-velvet-shake"],
 ["oreo nutella","cafe-oreo-nutella-shake"],["oreo","cafe-oreo-nutella-shake"],
 ["nutella shake","cafe-oreo-nutella-shake"],["cloud berry","cafe-cloud-berry-shake"],
 ["passion fruit","cafe-passion-fruit-mojito"],
 ["peach iced tea","cafe-peach-iced-tea"],["lychee iced tea","cafe-lychee-iced-tea"],
 ["lychee","cafe-lychee-iced-tea"],["peach mojito","cafe-peach-mojito"],
 ["peach tea","cafe-peach-iced-tea"],["peach","AMBIG:peach"],
 ["matcha frappe","cafe-matcha-frappe"],["ice matcha","cafe-ice-matcha"],
 ["iced matcha","cafe-ice-matcha"],["cold matcha","cafe-ice-matcha"],["matcha","cafe-matcha"],
 ["sprinkle donut","cafe-sprinkle-donut"],["lotus donut","cafe-lotus-donut"],
 ["large lotus eclair","cafe-large-lotus-eclair"],["lotus eclair","cafe-large-lotus-eclair"],
 ["chocolate eclair","cafe-chocolate-eclair"],
 ["nut coated brownie","cafe-nut-coated-brownie"],["nut brownie","cafe-nut-coated-brownie"],
 ["fudge brownie","cafe-fudge-brownie"],["ny cheese cake","cafe-ny-cheese-cake"],
 ["cheese cake","cafe-ny-cheese-cake"],
 ["frappe","cafe-matcha-frappe"],["lychee tea","cafe-lychee-iced-tea"],
 ["passion mojito","cafe-passion-fruit-mojito"],
 /* v9 (Adil bug): generic words NEVER guess an item. Old defaults silently
    turned "shake" into Lotus Biscoff and "strawberry shake" into mojito+shake,
    and "coffee" was a stop-word so it vanished. Now generics ASK with cards. */
 ["hot coffee","AMBIG:hot-coffee",1],["garam coffee","AMBIG:hot-coffee",1],
 ["coffee garam","AMBIG:hot-coffee",1],["iced coffee","AMBIG:cold-coffee",1],
 ["cold coffee","AMBIG:cold-coffee",1],["thandi coffee","AMBIG:cold-coffee",1],
 ["thanda coffee","AMBIG:cold-coffee",1],["coffee thandi","AMBIG:cold-coffee",1],
 ["coffee","AMBIG:coffee",1],
 ["donut","AMBIG:donut",1],["doughnut","AMBIG:donut",1],
 ["brownie","AMBIG:brownie",1],["eclair","AMBIG:eclair",1],
 ["shake","AMBIG:shake",1],["milkshake","AMBIG:shake",1],
 ["mojito","AMBIG:mojito",1],["iced tea","AMBIG:tea",1],["ice tea","AMBIG:tea",1],
 ["tea","AMBIG:tea",1],["chai","AMBIG:tea",1],
 ["dessert","AMBIG:dessert",1],["desserts","AMBIG:dessert",1],
 ["pastry","AMBIG:dessert",1],["meetha","AMBIG:dessert",1],
 ["cake","AMBIG:cake",1],["lotus","AMBIG:lotus",1],
 ["latte","AMBIG:latte"]];
const AMBIG_ITEMS={
 coffee:["cafe-cafe-latte","cafe-iced-latte","cafe-cappacino","cafe-espresso"],
 "hot-coffee":["cafe-cafe-latte","cafe-cappacino","cafe-espresso","cafe-americano"],
 "cold-coffee":["cafe-iced-latte","cafe-iced-americano","cafe-spanish-latte-iced"],
 donut:["cafe-sprinkle-donut","cafe-lotus-donut"],
 brownie:["cafe-fudge-brownie","cafe-nut-coated-brownie"],
 eclair:["cafe-chocolate-eclair","cafe-large-lotus-eclair"],
 shake:["cafe-lotus-biscoff-shake","cafe-oreo-nutella-shake","cafe-pistachio-blast","cafe-cloud-berry-shake","cafe-red-velvet-shake"],
 mojito:["cafe-passion-fruit-mojito","cafe-strawberry-mojito","cafe-blue-berry-mojito","cafe-peach-mojito"],
 tea:["cafe-peach-iced-tea","cafe-lychee-iced-tea"],
 dessert:["cafe-lotus-donut","cafe-ny-cheese-cake","cafe-fudge-brownie","cafe-chocolate-eclair"],
 cake:["cafe-ny-cheese-cake"],
 lotus:["cafe-lotus-biscoff-shake","cafe-lotus-donut","cafe-large-lotus-eclair"],
 peach:["cafe-peach-mojito","cafe-peach-iced-tea"],
 latte:["cafe-cafe-latte","cafe-iced-latte","cafe-spanish-latte-hot","cafe-spanish-latte-iced"]};
const AMBIG_LABEL={coffee:"Coffee","hot-coffee":"Hot coffee","cold-coffee":"Iced / cold coffee",
 donut:"Donut",brownie:"Brownie",eclair:"Éclair",shake:"Shake",mojito:"Mojito",tea:"Iced tea",
 dessert:"Dessert",cake:"Cake",lotus:"Lotus",peach:"Peach",latte:"Latte"};
function ambigItems(key){
 if(AMBIG_ITEMS[key])return AMBIG_ITEMS[key].map(byId).filter(Boolean);
 return[byId("cafe-"+key+"-latte-hot"),byId("cafe-"+key+"-latte-iced")].filter(Boolean)}
const CAFE_STOP=new Set(("cart mein me add karo kar karna do dein dena daal dal daalo dalo shamil please "+
 "mujhe mujko mera meri mere chahiye chahye chaiye want need get give put order mangwa bhi the a an of for to "+
 "in on with wala wali wale ka ki ke ko hai hain ho jaye bhej bhejo small regular large medium size garam "+
 "thanda thandi hot iced ice cold cup glass adad quantity qty x sirf bas only sab kuch item items wo woh ye "+
 "yeh is us ek aik one do teen chaar char paanch panch cheh saat aath nau dus das two three four five six "+
 "seven eight nine ten hata hatao remove nikaal nikal nikalo delete cancel nahi nahin price qeemat kitna "+
 "kitne batao dikhao menu coffee cafe fredez").split(" "));

function parseCafeItems(raw){
 /* every real cafe display name works too, so menu edits keep working */
 const table=[...cafeItems().map(i=>[cnorm(i.name),i.id,0]),...CAFE_ALIASES]
  .filter((a,n,arr)=>a[0]&&arr.findIndex(b=>b[0]===a[0])===n);
 const segments=String(raw).toLowerCase()
  .split(/[,;+&]|\b(?:aur|and|phir|plus|ke saath|ke sath|saath mein)\b/);
 const found=[],ambiguous=[],ambiguousDetails=[],unknown=[];
 for(const segRaw of segments){
  const seg=cnorm(segRaw); if(!seg)continue;
  const padded=" "+seg+" ",hits=[];
  for(const [alias,id,generic] of table){
   let at=padded.indexOf(" "+alias+" ");
   while(at>=0){hits.push({alias,id,generic:!!generic,start:at,end:at+alias.length});
    at=padded.indexOf(" "+alias+" ",at+1)}}
  hits.sort((a,b)=>(b.end-b.start)-(a.end-a.start)||a.start-b.start);
  const picked=[];
  for(const h of hits)if(!picked.some(x=>h.start<x.end&&x.start<h.end))picked.push(h);
  picked.sort((a,b)=>a.start-b.start);
  /* STRICT: one mention per item per phrase; a generic word beside a named
     item of the same category belongs to that item ("lotus donut DONUT") */
  const catOf=id=>(byId(id)||{}).catId;
  const named=picked.filter(h=>!h.id.startsWith("AMBIG:"));
  /* descriptor right beside its own named item is part of that mention:
     "iced spanish latte COFFEE", "matcha TEA", "lotus biscoff SHAKE" (consumed
     by longest match), "red velvet CAKE". A generic anywhere else is a real
     second mention and must be ASKED about, never dropped or guessed. */
  const DESC={coffee:["hot-coffee","specialty-lattes","iced-latte"],
   "hot-coffee":["hot-coffee","specialty-lattes"],"cold-coffee":["iced-latte"],
   shake:["shakes"],mojito:["mojito"],tea:["ice-tea-matcha"],
   dessert:["pastry-desserts"],cake:["pastry-desserts","shakes"],
   donut:["pastry-desserts"],brownie:["pastry-desserts"],eclair:["pastry-desserts"]};
  const beside=(a,b)=>Math.min(Math.abs(a.start-b.end),Math.abs(b.start-a.end))<=2;
  const seen=new Set();
  const strict=picked.filter(h=>{
   if(h.id.startsWith("AMBIG:")){
    const key=h.id.slice(6),cats=DESC[key];
    /* type words (donut/brownie/eclair) only describe an item of that type */
    if(cats&&named.some(x=>beside(h,x)&&cats.includes(catOf(x.id))&&
        (!["donut","brownie","eclair"].includes(key)||x.id.includes(key))))return false}
   if(seen.has(h.id))return false; seen.add(h.id);
   return true});
  const locals=localTexts(seg,strict);
  strict.forEach((h,n)=>{
   const before=seg.slice(n?strict[n-1].end:0,h.start);
   const after=seg.slice(h.end,strict[n+1]?strict[n+1].start:seg.length);
   const local=locals[n];
   let qty=1,qtySpecified=false;
   const xm=after.match(/\bx\s?(\d{1,2})\b/);
   if(xm){qty=+xm[1];qtySpecified=true}
   else{const words=before.trim().split(/\s+/).filter(Boolean);
    for(let k=words.length-1;k>=0;k--){
     if(QTY[words[k]]){qty=QTY[words[k]];qtySpecified=true;break}
     if(/^\d{1,2}$/.test(words[k])&&+words[k]>0&&+words[k]<=50){qty=+words[k];qtySpecified=true;break}
     if(words.length-k>3)break}}
   let id=h.id;
   if(id.startsWith("AMBIG:")){
    const key=id.slice(6);
    if(FLAVOURS.includes(key)){
     /* sizes exist only on iced lattes, so medium/large is unambiguous */
     if(/\b(iced|ice|cold|thanda|thandi|medium|large)\b/.test(local))id="cafe-"+key+"-latte-iced";
     else if(/\b(hot|garam)\b/.test(local))id="cafe-"+key+"-latte-hot";
     else{ambiguous.push(key);ambiguousDetails.push({key,qty,qtySpecified,local});return}}
    else if(key==="peach"&&/\btea\b/.test(local))id="cafe-peach-iced-tea";
    else if(key==="peach"&&/\bmojito\b/.test(local))id="cafe-peach-mojito";
    else if(key==="latte"&&/\b(iced|ice|cold|thanda|thandi)\b/.test(local))id="cafe-iced-latte";
    else if(key==="latte"&&/\b(hot|garam)\b/.test(local))id="cafe-cafe-latte";
    else{ambiguous.push(key);ambiguousDetails.push({key,qty,qtySpecified,local});return}}
   const it=byId(id); if(!it)return;
   const {v,specified:vSpecified}=pickVariant(it,local);
   const dup=found.find(f=>f.it.id===it.id&&f.v===v);
   if(dup){dup.qty+=qty;dup.qtySpecified=dup.qtySpecified||qtySpecified}
   else found.push({it,v,qty,generic:h.generic,alias:h.alias,vSpecified,qtySpecified})});
  let rest=seg; [...picked].sort((a,b)=>b.start-a.start)
   .forEach(h=>{rest=rest.slice(0,h.start)+" "+rest.slice(h.end)});
  const left=rest.split(/\s+/).filter(w=>w.length>2&&!CAFE_STOP.has(w)&&!/^\d+$/.test(w)&&!/^x\d+$/.test(w));
  if(left.length)unknown.push(left.join(" "))}
 return {found,ambiguous:[...new Set(ambiguous)],ambiguousDetails,unknown}}

const CR=(text,items2=[],chips=null,links=null)=>({text,items:items2.filter(Boolean).slice(0,8),chips,links});
const CCHIPS={
 home:["Coffee menu dikhao","Iced lattes?","600 ke andar kya hai?","Desserts dikhao"],
 food:["Cart dikhao","Shakes dikhao","Matcha kya hai?","Order kaise karun?"],
 cart:["Checkout","Cart clear karo","Coffee menu dikhao","Desserts dikhao"]};
const cfmt=i=>i.name+" — "+i.variants.map(v=>v[0]+" "+rs(v[1])).join(", ");
const CAFE_CTX={pendingClear:false};
function cafeCartSummary(){
 if(!cart.length)return CR("Cart abhi khaali hai. Ek Iced Spanish Latte se shuru karein?",
  [byId("cafe-spanish-latte-iced"),byId("cafe-cafe-latte")],CCHIPS.home);
 const lines=cart.map(c=>{const i=byId(c.id);
  return c.qty+" x "+i.name+" ("+i.variants[c.v][0]+") — "+rs(i.variants[c.v][1]*c.qty)+
   (i.site==="cafe"?"  · Fredez":"  · Fried Deek")});
 return CR("Aapki cart (cafe + restaurant ek saath chal sakti hai):\n"+lines.join("\n")+
  "\n\nTotal: "+rs(cartTotal())+"\nCheckout par aap khud chunein ge ke order cafe ke WhatsApp par jaye ya restaurant ke.",
  [],CCHIPS.cart,[["Checkout","checkout.html?dest=cafe"]])}
function ambigReply(keys,prefix){
 const its=[...new Map(keys.flatMap(ambigItems).map(i=>[i.id,i])).values()];
 const names=keys.map(k=>AMBIG_LABEL[k]||(k[0].toUpperCase()+k.slice(1)+" Latte")).join(", ");
 const hotIced=keys.some(k=>FLAVOURS.includes(k)||k==="latte");
 return CR((prefix?prefix+"\n\n":"")+names+" mein ye options hain"+(hotIced?" — hot bhi, iced bhi":"")+
  ". Main khud se koi item cart mein nahi daalunga, aap chunein:\n"+
  its.map(cfmt).join("\n")+"\n\nNeeche card se Add karein, ya pura naam likhein.",
  its,CCHIPS.food)}
function cafeAddReply(raw){
 const {found,ambiguous,unknown}=parseCafeItems(raw);
 if(!found.length&&ambiguous.length)return ambigReply(ambiguous,unknown.length?"Ye cafe menu mein nahi mila: “"+unknown.join("”, “")+"”.":"");
 if(!found.length&&!unknown.length)return null;
 const already=cart.reduce((a,c)=>a+c.qty,0);
 found.forEach(f=>addToCartById(f.it.id,f.v,f.qty));
 let text="";
 if(found.length){
  text="Done! Ye cart mein add ho gaya:\n"+found.map(f=>
   "• "+f.qty+" x "+f.it.name+" ("+f.it.variants[f.v][0]+") — "+rs(f.it.variants[f.v][1]*f.qty)).join("\n")+
   "\n\nCart total: "+rs(cartTotal());
  if(already)text+="\nNote: cart mein pehle se "+already+" item"+(already>1?"s":"")+" thay, total mein woh bhi shamil hain."}
 if(unknown.length)text+=(text?"\n\n":"")+"Ye cafe menu mein nahi mila: “"+unknown.join("”, “")+"”.";
 if(ambiguous.length)return ambigReply(ambiguous,text);
 return CR(text+"\nAur kuch add karun, ya checkout karein?",found.map(f=>f.it),CCHIPS.cart,
  [["Checkout · cafe","checkout.html?dest=cafe"]])}
function cafeRemoveReply(raw){
 const parsed=parseCafeItems(raw),found=[...parsed.found],askKeys=[];
 for(const key of parsed.ambiguous){
  const inCart=[...new Set(ambigItems(key).filter(i=>cart.some(c=>c.id===i.id)).map(i=>i.id))];
  if(inCart.length===1){const it=byId(inCart[0]);
   const d=(parsed.ambiguousDetails||[]).find(x=>x.key===key)||{};
   const pv=pickVariant(it,d.local||"");
   found.push({it,v:pv.v,vSpecified:pv.specified,qty:d.qty||1,qtySpecified:!!d.qtySpecified})}
  else if(inCart.length>1)askKeys.push(key)}
 if(askKeys.length&&!found.length)return ambigReply(askKeys,"Cart mein is ki ek se zyada types hain — konsi hataun?");
 if(!found.length)return parsed.ambiguous.length
  ? CR("Woh item cart mein hai hi nahi, is liye kuch nahi hataya. Cart total: "+rs(cartTotal())+".",[],CCHIPS.cart) : null;
 if(!cart.length)return CR("Cart pehle se khaali hai.",[],CCHIPS.home);
 const removed=[],notIn=[];
 for(const f of found){
  let lines=cart.filter(c=>c.id===f.it.id);
  if(!lines.length&&f.generic)lines=cart.filter(c=>(byId(c.id)||{}).catId===f.it.catId&&isCafeId(c.id));
  if(f.vSpecified&&lines.some(c=>c.id===f.it.id))lines=lines.filter(c=>c.id!==f.it.id||c.v===f.v);
  if(!lines.length){notIn.push(f.it.name+(f.vSpecified?" ("+f.it.variants[f.v][0]+")":""));continue}
  removed.push(...removeLinesQty(lines,f.qty,f.qtySpecified))}
 if(removed.length){save();renderCart()}
 let text=removed.length?"Remove kar diya:\n"+removed.map(x=>"• "+x).join("\n"):"";
 if(notIn.length)text+=(text?"\n\n":"")+notIn.join(", ")+" cart mein tha hi nahi, is liye kuch nahi hataya.";
 text+="\n\n"+(cart.length?"Cart total ab: "+rs(cartTotal()):"Cart ab khaali hai.");
 return CR(text,[],cart.length?CCHIPS.cart:CCHIPS.home)}

function cafeAnswer(raw){
 const q=cnorm(raw),all=cafeItems();
 const inCat=(...ids)=>all.filter(i=>ids.includes(i.catId));
 if(/\b(assalam|salam|hello|hi|hey|aoa|hlo)\b/.test(q)&&q.length<28
    &&!/(\badd\b|daal|cart|hata|remove|menu|price|chahiye|order|dikhao|address)/.test(q))
  return CR("Wa Alaikum Assalam! Fredez Cafe mein khush aamdeed — a little coffee, a lot of happiness.\nHot coffee, iced latte, matcha ya kuch meetha?",[],CCHIPS.home);
 if(CAFE_CTX.pendingClear){
  const decision=pendingClearDecision(q);
  CAFE_CTX.pendingClear=false;
  if(decision==="yes"){clearCart();return CR("Cart clear ho gayi. Nayi cup se shuru karte hain?",[],CCHIPS.home)}
  if(decision==="no")return CR("Theek hai, cart waisi hi rehne di. Total: "+rs(cartTotal())+".",[],CCHIPS.cart)
  /* neither yes nor no: cart stays, the new request is answered below */}
 if(isNegated(q)&&!/(hata|remove|nikaal|nikal|delete)/.test(q))
  return CR("Samajh gaya — maine kuch add ya clear nahi kiya, cart waisi hi hai"+
   (cart.length?" (Total: "+rs(cartTotal())+")":" (khaali hai)")+
   ". Jo chahiye woh naam likh kar bata dein.",[],cart.length?CCHIPS.cart:CCHIPS.home);
 if(/(cart clear|clear cart|cart khali|khali kar|sab hata|cart empty|cart saaf)/.test(q)){
  if(!cart.length)return CR("Cart pehle se khaali hai.",[byId("cafe-cafe-latte")],CCHIPS.home);
  CAFE_CTX.pendingClear=true;
  return CR("Cart mein "+cart.reduce((a,c)=>a+c.qty,0)+" items hain ("+rs(cartTotal())+"). Sab clear kar dun?",
   [],["Haan, cart clear karo","Nahi, rehne do"])}
 if(/(instagram|facebook|social|follow|insta)/.test(q))
  return CR("Hamein yahan follow karein:\n• Cafe: @fredezcafe\n• Restaurant: @frieddeek\n• Facebook bhi hai — neeche link hai.",
   [],CCHIPS.home,[["@fredezcafe","https://www.instagram.com/fredezcafe"],
    ["@frieddeek","https://www.instagram.com/frieddeek"],
    ["Facebook","https://www.facebook.com/share/1JJBD2idUE/"]]);
 if(/(restaurant|burger|pizza|fried deek|khana|food menu|wapas)/.test(q)&&!/(cafe|coffee)/.test(q.replace(/fried deek/g,"")))
  return CR("Bhook bhi lagi hai? Fried Deek restaurant yahin hai — burgers, pizza aur wings. Cart ek hi rahegi, cafe aur khana saath order ho sakta hai.",
   [],CCHIPS.home,[["← Back to Restaurant","index.html"],["Restaurant menu","menu.html"]]);
 if(/(pick ?up|takeaway|take away|khud aa|aa kar le|collect|delivery|deliver|ghar bhej)/.test(q)&&!/order kaise/.test(q))
  return CR("Checkout par dono options hain, aap khud chunein:\n🛵 Home Delivery — apna address likhein. Cafe ki delivery aur charges cafe WhatsApp 0301-4112444 par confirm honge, main baghair confirm kiye promise nahi karunga.\n🛍️ Pickup — address nahi likhna parega. 45-Commercial Building, Mall Road, Near Anarkali, Lahore se le lein, chahein to pickup time bhi likh dein. Order kab ready hoga, cafe WhatsApp par confirm karega.",
   [],CCHIPS.cart,[["Checkout","checkout.html?dest=cafe"]]);
 if(/(timing|time|khulta|band|open|close|kab khul|hours)/.test(q))
  return CR("Timings website par confirm nahi hain, is liye main ghalat time nahi bataunga. Cafe WhatsApp 0301-4112444 par confirm kar lein.\nAddress: 45-Commercial Building, Mall Road, Near Anarkali, Lahore.",
   [],CCHIPS.home,[["WhatsApp the cafe","https://wa.me/923014112444"]]);
 if(/(address|location|kahan|map|lahore|visit)/.test(q))
  return CR("Fredez Cafe — 45-Commercial Building, Mall Road, Near Anarkali, Lahore.\nCafe WhatsApp: 0301-4112444 · Restaurant: 0308-1112238 · Landline: 042-37244411",
   [],CCHIPS.home,[["WhatsApp the cafe","https://wa.me/923014112444"]]);
 if(/(phone|number|call|whatsapp|contact|rabta|delivery)/.test(q)&&!/order kaise/.test(q))
  return CR("Cafe WhatsApp / Cell: 0301-4112444\nRestaurant WhatsApp: 0308-1112238\nLandline: 042-37244411\nDelivery ya pickup ki tafseel cafe WhatsApp par confirm kar lein — main confirm kiye baghair promise nahi karunga.",
   [],CCHIPS.home,[["WhatsApp the cafe","https://wa.me/923014112444"]]);
 if(/(hata|remove|nikaal|nikal|delete|cancel kar)/.test(q)&&!/(sab|sara|sari)/.test(q)){
  const rm=cafeRemoveReply(raw); if(rm)return rm}
 if(/(\badd\b|daal|dal do|daalo|cart karo|cart kar|cart mein|shamil|mangwa do|order kar do)/.test(q)
    ||(/(chahiye|chaiye)/.test(q)&&(()=>{const z=parseCafeItems(raw);return z.found.length||z.ambiguous.length})())){
  const r=cafeAddReply(raw); if(r)return r}
 if(/(cart|basket|mera order|total kitna|kitna hua|bill)/.test(q))return cafeCartSummary();
 if(/(checkout|order kaise|how.*order|order.*how|order kar)/.test(q))
  return CR("Order 3 steps mein:\n1. Menu ya is chat se items cart mein add karein (cafe + restaurant ek cart mein aa sakte hain)\n2. Checkout par Home Delivery ya Pickup chunein, naam aur phone likhein (delivery ho to address bhi), aur chunein: Cafe WhatsApp 0301-4112444 ya Restaurant 0308-1112238\n3. 'Order on WhatsApp' dabayein — pura order ready milega",
   [],CCHIPS.cart,[["Checkout","checkout.html?dest=cafe"]]);
 /* budget */
 const num=(q.match(/\b(\d{3,5})\b/)||[])[1];
 if(num&&/(andar|under|below|tak|budget|mein kya|me kya|max)/.test(q)){
  const b=+num,l=all.filter(i=>i.variants[0][1]<=b).sort((a,c)=>c.variants[0][1]-a.variants[0][1]);
  return l.length?CR(rs(b)+" ke andar "+l.length+" cafe items hain. Best ye rahe:\n"+
    l.slice(0,6).map(cfmt).join("\n"),l,CCHIPS.food)
   :CR(rs(b)+" ke andar kuch nahi mila. Sab se sasta Nut Coated Brownie Rs. 160 hai.",
     [byId("cafe-nut-coated-brownie")],CCHIPS.food)}
 if(/(sasta|cheap|cheapest|kam price|budget)/.test(q)){
  const l=[...all].sort((a,c)=>a.variants[0][1]-c.variants[0][1]);
  return CR("Sab se budget-friendly:\n"+l.slice(0,6).map(cfmt).join("\n"),l,CCHIPS.food)}
 /* latte questions: ALWAYS show hot and iced, never one confusing price */
 const parsed=parseCafeItems(raw);
 const latteListQ=/\blatte\b/.test(q)&&/(price|kitna|kitne|all|sab|menu|list|dikhao|batao)/.test(q)
  &&!parsed.found.length&&parsed.ambiguous.every(k=>k==="latte");
 if(parsed.ambiguous.length&&!parsed.found.length&&!latteListQ)return ambigReply(parsed.ambiguous);
 if(latteListQ){
  const hot=inCat("specialty-lattes"),iced=inCat("iced-latte");
  return CR("Lattes hot bhi hain, iced bhi — dono ke prices alag hain:\n\nHOT\n"+
   cfmt(byId("cafe-cafe-latte"))+"\n"+hot.map(cfmt).join("\n")+"\n\nICED (Medium / Large)\n"+
   iced.map(cfmt).join("\n"),[byId("cafe-spanish-latte-iced"),byId("cafe-cafe-latte"),
   byId("cafe-pistachio-latte-hot"),byId("cafe-iced-latte")],CCHIPS.food)}
 const LISTS=[
  [/(iced latte|ice latte|cold coffee|thandi coffee)/,["iced-latte"],"Iced side par ye sab hai (flavoured lattes Medium/Large):"],
  [/(shake|milkshake)/,["shakes"],"Thick, creamy shakes:"],
  [/(mojito|refreshing|fizzy)/,["mojito"],"Thande, sparkling mojitos:"],
  [/(matcha|iced tea|ice tea|tea|chai)/,["ice-tea-matcha"],"Ice Tea & Matcha:"],
  [/(dessert|pastry|meetha|sweet|cake|donut|brownie|eclair)/,["pastry-desserts"],"Pastry & Desserts — coffee ke best dost:"],
  [/(hot coffee|garam coffee|espresso menu)/,["hot-coffee","specialty-lattes"],"Hot coffee aur specialty lattes:"],
  [/(coffee|coffees|menu|sab|all|list|dikhao|kya kya|options)/,null,null]];
 for(const[re,cats,text]of LISTS)if(re.test(q)){
  if(!cats&&parsed.found.length)break;
  if(!cats)return CR("Fredez par Hot Coffee, Specialty Lattes, Iced Latte, Shakes, Mojito, Ice Tea & Matcha aur Pastry & Desserts hain — total "+all.length+" items.\nCategory ya drink ka naam likhein, photo aur price ke saath dikha dunga.",
   [byId("cafe-spanish-latte-iced"),byId("cafe-matcha-frappe"),byId("cafe-lotus-donut")],CCHIPS.home);
  const l=inCat(...cats);
  if(parsed.found.length&&/(price|kitna|kitne)/.test(q))break;
  return CR(text+"\n"+l.map(cfmt).join("\n"),l,CCHIPS.food)}
 if(/(recommend|suggest|best|acha|mashwara|popular|famous|try kar|signature)/.test(q))
  return CR("Meri recommendation: Iced Spanish Latte agar thanda mood hai, Cafe Latte agar sukoon chahiye, aur saath Lotus Donut.",
   [byId("cafe-spanish-latte-iced"),byId("cafe-cafe-latte"),byId("cafe-matcha-frappe"),byId("cafe-lotus-donut")],CCHIPS.food);
 if(parsed.found.length){
  const its=parsed.found.map(f=>f.it);
  return CR(its.map(i=>cfmt(i)+"\n"+(i.desc||"")).join("\n\n"),its,CCHIPS.food)}
 if(/(shukria|thanks|thank you)/.test(q))
  return CR("Khush aamdeed! Aur ek cup ho jaye?",[],CCHIPS.cart);
 return CR("Ye mujhe confirm nahi — main Fredez ke menu, prices, budget aur cart mein expert hoon.\nTry karein: 'latte price?', '600 ke andar kya hai?', ya 'iced spanish large add karo'.\nCafe se direct baat: WhatsApp 0301-4112444",
  [],CCHIPS.home,[["WhatsApp the cafe","https://wa.me/923014112444"]])}

function initCafeChat(){
 const p=document.getElementById("cafePanel"),log=document.getElementById("cafeChatLog"),
 chipsBox=document.getElementById("cafeChatChips"),fab=document.getElementById("cafeFab");
 if(!p||!log||!fab)return;
 const time=()=>new Date().toLocaleTimeString([],{hour:"numeric",minute:"2-digit"});
 const scroll=()=>{log.scrollTop=log.scrollHeight};
 function setChips(list){if(!chipsBox||!list)return;chipsBox.innerHTML="";
  list.forEach(t=>{const b=document.createElement("button");b.type="button";b.textContent=t;
   b.onclick=()=>send(t);chipsBox.append(b)})}
 function bubble(text,me){const row=document.createElement("div");
  row.className="msgRow"+(me?" me":"");
  row.innerHTML=(me?"":'<span class="botAvatar" aria-hidden="true">F</span>')+
   '<div class="msgWrap"><div class="msg'+(me?" me":"")+'"></div><small class="msgTime">'+time()+'</small></div>';
  row.querySelector(".msg").textContent=text;log.append(row);scroll();return row}
 function itemCard(it){
  const d=document.createElement("div");d.className="chatCard";
  const opts=it.variants.length>1
   ? '<select class="chatSize" aria-label="Size">'+it.variants.map((v,n)=>'<option value="'+n+'">'+v[0]+' — '+rs(v[1])+'</option>').join("")+'</select>' : "";
  d.innerHTML='<img src="'+it.image+'" alt="" loading="lazy"><div class="chatCardBody"><b></b>'+
   '<span class="chatPrice">'+rs(it.variants[0][1])+'</span>'+opts+
   '<button class="chatAdd">Add to Cart</button></div>';
  d.querySelector("b").textContent=it.name;
  const sel=d.querySelector(".chatSize"),btn=d.querySelector(".chatAdd");
  if(sel)sel.onchange=()=>d.querySelector(".chatPrice").textContent=rs(it.variants[+sel.value][1]);
  btn.onclick=()=>{const v=sel?+sel.value:0;
   if(addToCartById(it.id,v)){btn.textContent="Added ✓";btn.classList.add("added");
    toast(it.name+" added · Total "+rs(cartTotal()));
    setTimeout(()=>{btn.textContent="Add to Cart";btn.classList.remove("added")},1600)}};
  return d}
 function botReply(r){
  bubble(r.text,false);
  if(r.items&&r.items.length){const box=document.createElement("div");
   box.className="chatCards";r.items.forEach(i=>box.append(itemCard(i)));log.append(box)}
  if(r.links&&r.links.length){const box=document.createElement("div");box.className="chatLinks";
   r.links.forEach(([label,href])=>{const a=document.createElement("a");a.textContent=label;a.href=href;
    if(/^https:/.test(href)){a.target="_blank";a.rel="noopener"} box.append(a)});
   log.append(box)}
  if(r.chips)setChips(r.chips);scroll()}
 let greeted=false;
 function openChat(){p.classList.add("open");fab.setAttribute("aria-expanded","true");
  if(!greeted){greeted=true;
   botReply(CR("Assalam-o-Alaikum! Main Fredez Cafe ka assistant hoon.\nCoffee, iced lattes, matcha, shakes ya desserts — English ya Roman Urdu mein poochain. Main cart mein add bhi kar sakta hoon, aur hot/iced kabhi confuse nahi karunga.",
    [],CCHIPS.home))}
  setTimeout(()=>document.getElementById("cafeChatInput")?.focus(),220)}
 fab.onclick=()=>p.classList.contains("open")
  ? (p.classList.remove("open"),fab.setAttribute("aria-expanded","false")) : openChat();
 document.getElementById("cafeChatClose").onclick=()=>{
  p.classList.remove("open");fab.setAttribute("aria-expanded","false")};
 const clear=document.getElementById("cafeChatClear");
 if(clear)clear.onclick=()=>{log.innerHTML="";
  botReply(CR("Chat clear ho gayi. Nayi cup se shuru karte hain?",[],CCHIPS.home))};
 function send(t){t=(t||"").trim();if(!t)return;bubble(t,true);
  const typing=document.createElement("div");typing.className="msgRow";
  typing.innerHTML='<span class="botAvatar" aria-hidden="true">F</span><div class="msg typing"><span></span><span></span><span></span></div>';
  log.append(typing);scroll();
  setTimeout(()=>{typing.remove();botReply(cafeAnswer(t))},480+Math.random()*340)}
 document.getElementById("cafeChatForm").onsubmit=e=>{e.preventDefault();
  const i=document.getElementById("cafeChatInput");send(i.value);i.value=""};
 setChips(CCHIPS.home)}
initCafeChat();
if(typeof module!=="undefined")Object.assign(module.exports,
 {cafeAnswer,parseCafeItems,cafeAddReply,cafeRemoveReply,ambigItems});
