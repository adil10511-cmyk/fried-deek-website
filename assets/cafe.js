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
 "kitne batao dikhao menu coffee cafe fredez oky oki ok okay okai achha accha jagah badle instead krna krne krni krdo kardo karde karke "+
 "chahyai chahiya teeno teenon dono donon chaaron charon lekin magar bhai yaar yar hn han haan ji bilkul theek thik sahi wahi wohi dobara same again zara salam hello hlo").split(" "));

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
     if(words[k]==="do"&&/^(kar|daal|dal|de|bhej|rakh|mangwa|add|hata|nikal|nikaal|bata|dikha|la)$/.test(words[k-1]||""))continue;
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

/* CR hi har card-list ko IN ORDER yaad rakhta hai, isi liye "2 wala / teenon /
   sab" har list (menu, budget, recommendation, suggestion) par chalta hai.
   Cards 8 tak dikhte hain, lekin numbered text ke saare items yaad rehte hain. */
function CR(text,items2=[],chips=null,links=null,cafeMeta=null){
 const its=(items2||[]).filter(Boolean);
 if(its.length){
  CAFE_CTX.cafeShown=cafeMeta&&cafeMeta.cafeEntries&&cafeMeta.cafeEntries.length
   ?cafeMeta.cafeEntries:its.map(i=>({id:i.id,v:0,qty:1}));
  CAFE_CTX.cafeAwaiting=cafeMeta?cafeMeta.cafeAwaiting||null:null;
  CAFE_CTX.cafeShownKind=cafeMeta?cafeMeta.cafeKind||"list":"list"}
 return {text,items:its.slice(0,8),chips,links}}
const CCHIPS={
 home:["3 items recommend karo","Coffee menu dikhao","600 ke andar kya hai?","Desserts dikhao"],
 food:["Cart dikhao","Shakes dikhao","Matcha kya hai?","Order kaise karun?"],
 cart:["Checkout","Cart clear karo","Coffee menu dikhao","Desserts dikhao"]};
const cfmt=i=>i.name+" — "+i.variants.map(v=>v[0]+" "+rs(v[1])).join(", ");
const CAFE_CTX={pendingClear:false,cafeShown:[],cafeAwaiting:null,cafeShownKind:null,
 cafePending:null,cafeLast:null};  /* cafeLast = "isko" wali line, cafePending = change ka sawal */
function cafeCartSummary(){
 if(!cart.length)return CR("Cart abhi khaali hai. Ek Iced Spanish Latte se shuru karein?",
  [byId("cafe-spanish-latte-iced"),byId("cafe-cafe-latte")],CCHIPS.home);
 const lines=cart.map(c=>{const i=byId(c.id);
  return c.qty+" x "+i.name+" ("+i.variants[c.v][0]+") — "+rs(i.variants[c.v][1]*c.qty)+
   (i.site==="cafe"?"  · Fredez":"  · Fried Deek")});
 return CR("Aapki cart (cafe + restaurant ek saath chal sakti hai):\n"+lines.join("\n")+
  "\n\nTotal: "+rs(cartTotal())+"\nKuch badalna ho to bas keh dein: 'isko large kar do', 'cappacino 2 kar do', 'ek kam kar do'.\nCheckout par aap khud chunein ge ke order cafe ke WhatsApp par jaye ya restaurant ke.",
  [],CCHIPS.cart,[["Checkout","checkout.html?dest=cafe"]])}
function ambigReply(keys,prefix,details=[],cafeKind="choice"){
 const entries=[],seen=new Set();
 for(const key of keys){
  const d=(details||[]).find(x=>x.key===key)||{};
  for(const i of ambigItems(key)){
   if(seen.has(i.id))continue; seen.add(i.id);
   entries.push({id:i.id,v:pickVariant(i,d.local||"").v,qty:d.qty||1})}}
 const its=entries.map(e=>byId(e.id));
 const names=keys.map(k=>AMBIG_LABEL[k]||(k[0].toUpperCase()+k.slice(1)+" Latte")).join(", ");
 const hotIced=keys.some(k=>FLAVOURS.includes(k)||k==="latte");
 const removing=cafeKind==="remove";
 return CR((prefix?prefix+"\n\n":"")+names+" mein ye options hain"+(hotIced?" — hot bhi, iced bhi":"")+
  ". Main khud se koi item "+(removing?"nahi hataunga":"cart mein nahi daalunga")+", aap chunein:\n"+
  entries.map((e,n)=>cafeEntryLine(e,n+1)).join("\n")+
  (removing?"\n\n'2 wala hata do' likhein, ya pura naam likhein."
   :"\n\nPhoto dekh kar '2 wala add karo', 'pehle 2 add karo' ya 'sab add karo' likhein — card se Add, ya pura naam bhi chalega."),
  its,removing?["1 wala hata do","2 wala hata do","Cart dikhao"]:cafeChoiceChips(its.length),null,
  {cafeEntries:entries,cafeAwaiting:"choice",cafeKind:removing?"remove":"choice"})}
function cafeAddReply(raw){
 const {found,ambiguous,ambiguousDetails,unknown}=parseCafeItems(raw);
 if(!found.length&&ambiguous.length)return ambigReply(ambiguous,unknown.length?"Ye cafe menu mein nahi mila: “"+unknown.join("”, “")+"”.":"",ambiguousDetails);
 if(!found.length&&!unknown.length)return null;
 const already=cart.reduce((a,c)=>a+c.qty,0);
 found.forEach(f=>addToCartById(f.it.id,f.v,f.qty));
 if(found.length)CAFE_CTX.cafeLast={id:found[found.length-1].it.id,v:found[found.length-1].v};
 let text="";
 if(found.length){
  text="Done! Ye cart mein add ho gaya:\n"+found.map(f=>
   "• "+f.qty+" x "+f.it.name+" ("+f.it.variants[f.v][0]+") — "+rs(f.it.variants[f.v][1]*f.qty)).join("\n")+
   "\n\nCart total: "+rs(cartTotal());
  if(already)text+="\nNote: cart mein pehle se "+already+" item"+(already>1?"s":"")+" thay, total mein woh bhi shamil hain."}
 if(unknown.length)text+=(text?"\n\n":"")+"Ye cafe menu mein nahi mila: “"+unknown.join("”, “")+"” — is liye woh add nahi kiya."+
   (found.length?"":"\nKoi baat nahi, aadha naam bhi chalega: 'cappu', 'espre', 'spanis latte', 'lotu' likhein, main photo dikha kar pooch lunga. Ya '3 items recommend karo' keh dein.");
 if(ambiguous.length)return ambigReply(ambiguous,text,ambiguousDetails);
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
 if(askKeys.length&&!found.length)return ambigReply(askKeys,"Cart mein is ki ek se zyada types hain — konsi hataun?",parsed.ambiguousDetails,"remove");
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

/* ===== v10 smart cafe bot (Adil): aadha naam / typing mistakes + "teenon
   add karo". Rules that never bend:
   - a partial or misspelt name is NEVER added silently: photo card(s) first,
     "yeh wala?", and only a confirmation ("haan", "2 wala", "sab") adds it;
   - hot vs iced is never guessed, generics still ask, nothing extra is added;
   - shown items are remembered IN ORDER (CR tracks every card list), so
     "pehle 2", "dusra", "teenon", "sab" and "recommended wale" add exactly
     those items. Every new global is cafe-prefixed (app.js is a shared scope). */
const cafeCollective={dono:2,donoon:2,teenon:3,teeno:3,teenoon:3,tinon:3,chaaron:4,charon:4,
 chaaroon:4,paanchon:5,panchon:5,chehon:6,chhehon:6,saaton:7,aathon:8,nauon:9,dason:10,duson:10};
const cafeOrdinals={pehla:1,pehli:1,pahla:1,pahli:1,first:1,dusra:2,dusri:2,doosra:2,doosri:2,
 dosra:2,second:2,teesra:3,teesri:3,tisra:3,third:3,chautha:4,chauthi:4,chotha:4,fourth:4,
 paanchwa:5,panchwa:5,paanchvi:5,paanchwan:5,fifth:5,chhata:6,chehata:6,chhathi:6,sixth:6,
 saatwa:7,saatvi:7,seventh:7,aathwa:8,aathvi:8,eighth:8,nauwa:9,ninth:9,daswa:10,tenth:10};
const cafeNumToken=w=>/^\d{1,2}$/.test(w)&&+w>=1&&+w<=20?+w:(QTY[w]||(w==="ik"?1:null));
/* "add kar DO" ka do verb hai, quantity 2 nahi; "do cappu" ka do quantity hai */
const cafeCleanVerbs=q=>q.replace(/\b(kar|daal|dal|de|bhej|rakh|mangwa|la|add|dikh|dikha|bata)\s+do\b/g,"$1");
const cafeAddIntent=q=>/\b(add|daal|dal|daalo|dalo|shamil|cart|chahiye|chaiye|chahye|mangwa|rakh|kardo|karde)\b/.test(q)
 ||/\b(order kar|kar do|de do|le do|bhej do)\b/.test(q);
const cafeEntryLine=(e,n)=>{const i=byId(e.id);
 return (n!=null?n+". ":"")+cfmt(i)+
  ((e.qty>1||i.variants.length>1)?"  ← "+(e.qty>1?e.qty+" x ":"")+i.variants[e.v||0][0]:"")};
function cafeChoiceChips(n){
 return n<=1?["Haan, yeh wala add karo","Nahi","Cart dikhao"]
  :["1 wala add karo","2 wala add karo","Sab add karo","Cart dikhao"]}
const cafeShownItems=()=>CAFE_CTX.cafeShown.map(e=>byId(e.id)).filter(Boolean);
function cafeAskShown(prefix){
 const its=cafeShownItems();
 return CR(prefix+"\n"+CAFE_CTX.cafeShown.map((e,n)=>cafeEntryLine(e,n+1)).join("\n")+
  "\n\n'2 wala add karo', 'pehle 2 add karo' ya 'sab add karo' likhein — photo card se bhi Add ho sakta hai.",
  its,cafeChoiceChips(its.length),null,
  {cafeEntries:CAFE_CTX.cafeShown,cafeAwaiting:"choice",cafeKind:CAFE_CTX.cafeShownKind})}
function cafeAddEntries(entries,q,heading){
 const added=[];
 for(const e of entries){
  const it=byId(e.id); if(!it)continue;
  let v=e.v||0;
  if(/\b(large|bara|bari|big|medium|small|chhota|chota)\b/.test(q||"")){
   const p=pickVariant(it,q); if(p.specified)v=p.v}
  if(addToCartById(it.id,v,e.qty||1))added.push({id:it.id,v,qty:e.qty||1})}
 if(added.length)CAFE_CTX.cafeLast={id:added[added.length-1].id,v:added[added.length-1].v};
 const sum=added.reduce((a,e)=>a+byId(e.id).variants[e.v][1]*e.qty,0);
 return CR((heading||"Done! Ye cart mein add ho gaya:")+"\n"+added.map(e=>{const i=byId(e.id);
   return "• "+e.qty+" x "+i.name+" ("+i.variants[e.v][0]+") — "+rs(i.variants[e.v][1]*e.qty)}).join("\n")+
  "\n\nIn ka total: "+rs(sum)+"\nCart total: "+rs(cartTotal())+
  "\nAur kuch add karun, ya checkout karein?",
  added.map(e=>byId(e.id)),CCHIPS.cart,[["Checkout · cafe","checkout.html?dest=cafe"]],
  {cafeEntries:added,cafeAwaiting:null,cafeKind:"added"})}
function cafeNoShown(){
 return CR("Pehle main kuch dikha dun, phir 'teenon add karo' ya '2 wala add karo' keh dijiye ga.\n"+
  "Meri suggestion se shuru karein, ya kisi drink ka aadha naam bhi likh dein — 'cappu', 'espre', 'spanis' — photo dikha kar pooch lunga.",
  [],["3 items recommend karo","Coffee menu dikhao","Shakes dikhao","Desserts dikhao"])}

/* "yeh 3 items", "pehle 2", "2 wala", "dusra", "teenon", "sab", "in mein se 2",
   "recommended wale", "aakhri wala" — pehle-N aur N-wan hamesha alag rehte hain */
function cafeParseRef(rawQ){
 const q=cafeCleanVerbs(rawQ),toks=q.split(" ").filter(Boolean),add=cafeAddIntent(rawQ);
 let firstN=null,nth=null,collective=null,count=null;
 toks.forEach((w,i)=>{
  if(["pehle","pahle","first","shuru"].includes(w)&&firstN==null){
   for(let j=i+1;j<=Math.min(i+2,toks.length-1);j++){
    if(["wale","wala","wali","ke","ki","walay"].includes(toks[j]))continue;
    if(cafeNumToken(toks[j]))firstN=cafeNumToken(toks[j]); break}}
  if(/^(nahi|nahin|mat)$/.test(toks[i+1]||""))return;
  if(["aakhri","aakhiri","akhri","last"].includes(w))nth="last";
  else if(cafeOrdinals[w]&&nth==null&&!(w==="first"&&firstN))nth=cafeOrdinals[w];
  if((w==="pehle"||w==="pahle")&&["wala","wali"].includes(toks[i+1])&&nth==null)nth=1;
  const suffixed=w.match(/^(\d{1,2})(st|nd|rd|th)$/);
  if(suffixed)nth=+suffixed[1];
  if(["number","no","num","#"].includes(w)&&cafeNumToken(toks[i+1]||""))nth=cafeNumToken(toks[i+1]);
  if(cafeNumToken(w)&&(["wala","wali","number"].includes(toks[i+1])))nth=cafeNumToken(w);
  if(cafeCollective[w])collective=cafeCollective[w]});
 if(firstN==null&&nth==null&&collective==null){
  toks.forEach((w,i)=>{
   const n=cafeNumToken(w); if(!n||count!=null)return;
   const around=toks.slice(Math.max(0,i-3),i+4).join(" ");
   if(/\b(items|item|cheezein|cheezen|chizein|cheez|recommended|suggested|yeh|ye|in|inn|upar|dikhaye|dikhai|wale|wali|se|drinks|cups)\b/.test(around)
      ||(add&&toks.length<=6))count=n})}
 const sab=/\b(sab|sare|sari|saray|saare|saari|all|tamam|poore|poora)\b/.test(q);
 const recRef=/\b(recommended|suggested)\b/.test(q)
  ||/\b(recommend|suggest|suggestion|mashwara)\b[^]*\b(wale|wali|kiye|kiya|hue|huay)\b/.test(q)
  ||/\b(wale|wali)\b[^]*\b(recommend|suggest)\b/.test(q);
 const deicticAll=/\b(yeh|ye|upar|in|inn)\b[^]*\b(wale|wali|ko|items)\b/.test(q);
 const short=toks.length<=4&&!/\b(kya|price|dikhao|batao|kitna|kitne|kaise|kahan)\b/.test(q);
 if(firstN!=null&&(add||short))return{cafeType:"first",cafeN:firstN};
 if(nth!=null&&(add||short))return nth==="last"?{cafeType:"last"}:{cafeType:"nth",cafeN:nth};
 if(collective!=null&&(add||short))return{cafeType:"first",cafeN:collective};
 if(count!=null&&add)return{cafeType:"first",cafeN:count};
 if(sab&&(add||toks.length===1))return{cafeType:"all"};
 if((recRef||deicticAll)&&add)return{cafeType:"all"};
 return null}
const cafeBareConfirm=q=>{
 const rest=cafeCleanVerbs(q).split(" ").filter(w=>w&&
  !("haan han ji yes ok okay theek hai add karo kar daal dal daalo cart mein me please yeh ye "+
    "wala wali yehi yahi isko usko is us ko bas zara bhai dear bilkul zaroor sure done le lo "+
    "shamil chahiye mangwa de do acha achha good great perfect").split(" ").includes(w));
 return !rest.length&&/\b(haan|han|ji|yes|ok|okay|add|daal|dal|yehi|yahi|wala|wali|bilkul|sure|theek)\b/.test(q)};

function cafeShownReply(raw,q){
 const kind=CAFE_CTX.cafeShownKind,shown=CAFE_CTX.cafeShown;
 const removing=/(hata|remove|nikaal|nikal|delete)/.test(q);
 if(kind==="change")return null;   /* change ke cards "sab add karo" se add nahi hote */
 if(removing&&kind!=="remove")return null;
 const ref=cafeParseRef(q),confirm=!ref&&cafeBareConfirm(q);
 const saidNo=!ref&&CAFE_CTX.cafeAwaiting&&/^(nahi|nahin|na|no|rehne|choro|chor|cancel|nhi)\b/.test(q);
 if(!ref&&!confirm&&!saidNo)return null;
 const parsed=parseCafeItems(raw);
 if(parsed.found.length)return null;      /* naam likha hai to normal parser ka kaam hai */
 /* "2 espre add karo" mein 2 quantity hai, list ka number nahi */
 if(parsed.unknown.join(" ").split(" ").some(w=>w.length>=3&&!cafeOrdinals[w]&&!cafeCollective[w]
    &&!cafeFuzzyStop.has(w)
    &&!["recommended","suggested","pehle","pahle","aakhri","aakhiri","walay","dikhaye","upar","items"].includes(w)
    &&cafeMatchToken(w,cafeTokenIndex())))return null;
 if(parsed.ambiguous.length&&
    !/\b(yeh|ye|in|inn|upar|recommended|dikhaye|wala|wali|dono|teenon|chaaron|pehle|pehla|pehli|dusra|dusri|teesra|aakhri|number)\b/.test(q))
  return null;                             /* "sab shakes" = shakes pehle dikhao, guess nahi */
 if(saidNo){CAFE_CTX.cafeAwaiting=null;
  return CR("Theek hai, kuch add nahi kiya — cart waisi hi hai"+
   (cart.length?" (Total: "+rs(cartTotal())+")":" (khaali hai)")+
   ".\nKuch aur dikhaun? Aadha naam bhi chalega.",[],
   ["3 items recommend karo","Coffee menu dikhao","Desserts dikhao","Cart dikhao"])}
 if(!shown.length)return (ref||cafeAddIntent(q))?cafeNoShown():null;
 if(confirm){
  if(kind==="remove")return cafeAskShown("Konsi hataun? Number bata dein:");
  if(CAFE_CTX.cafeAwaiting==="choice")
   return cafeAskShown("Zaroor — lekin in mein se konsa wala? Main khud se nahi chununga:");
  if(CAFE_CTX.cafeAwaiting==="confirm"||shown.length===1)return cafeAddEntries(shown,q);
  if(kind==="recommend"&&(cafeAddIntent(q)||/\b(haan|han|yes|ji)\b/.test(q)))
   return cafeAddEntries(shown,q,"Done! Meri suggestion wale sab add ho gaye:");
  if(cafeAddIntent(q))return cafeAskShown("In mein se konsa add karun?");
  return null}
 let picked=null;
 if(ref.cafeType==="all")picked=shown;
 else if(ref.cafeType==="last")picked=[shown[shown.length-1]];
 else if(ref.cafeN>shown.length)
  return cafeAskShown("Maine "+shown.length+" item"+(shown.length>1?"s":"")+" dikhaye thay, "+
   ref.cafeN+" nahi — is liye kuch add nahi kiya. In mein se bata dein:");
 else picked=ref.cafeType==="nth"?[shown[ref.cafeN-1]]:shown.slice(0,ref.cafeN);
 if(kind==="remove"){
  const removed=[];
  for(const e of picked){
   const lines=cart.filter(c=>c.id===e.id);
   if(lines.length)removed.push(...removeLinesQty(lines,1,false))}
  if(removed.length){save();renderCart()}
  CAFE_CTX.cafeAwaiting=null;CAFE_CTX.cafeShownKind=null;
  return CR(removed.length?"Remove kar diya:\n"+removed.map(x=>"• "+x).join("\n")
    :"Woh cart mein tha hi nahi, kuch nahi hataya.",
   [],cart.length?CCHIPS.cart:CCHIPS.home)}
 return cafeAddEntries(picked,q)}

/* ---- recommendations: meri suggestion, koi fake "sab se popular" daawa nahi ---- */
const cafePicks={
 shakes:["cafe-lotus-biscoff-shake","cafe-oreo-nutella-shake","cafe-pistachio-blast","cafe-cloud-berry-shake","cafe-red-velvet-shake"],
 desserts:["cafe-lotus-donut","cafe-ny-cheese-cake","cafe-fudge-brownie","cafe-sprinkle-donut","cafe-chocolate-eclair","cafe-nut-coated-brownie","cafe-large-lotus-eclair"],
 mojito:["cafe-passion-fruit-mojito","cafe-peach-mojito","cafe-strawberry-mojito","cafe-blue-berry-mojito"],
 matcha:["cafe-matcha-frappe","cafe-peach-iced-tea","cafe-lychee-iced-tea","cafe-matcha","cafe-ice-matcha"],
 iced:["cafe-spanish-latte-iced","cafe-iced-latte","cafe-pistachio-latte-iced","cafe-vanilla-latte-iced","cafe-hazelnut-latte-iced","cafe-iced-americano","cafe-toffee-latte-iced"],
 hot:["cafe-cafe-latte","cafe-cappacino","cafe-spanish-latte-hot","cafe-espresso","cafe-americano","cafe-pistachio-latte-hot","cafe-vanilla-latte-hot"],
 coffee:["cafe-spanish-latte-iced","cafe-cafe-latte","cafe-cappacino","cafe-iced-latte","cafe-espresso","cafe-spanish-latte-hot","cafe-iced-americano"],
 any:["cafe-spanish-latte-iced","cafe-lotus-donut","cafe-matcha-frappe","cafe-cafe-latte","cafe-oreo-nutella-shake","cafe-peach-mojito","cafe-cappacino","cafe-ny-cheese-cake"]};
function cafeRecommendReply(q){
 if(!/\b(recommend|suggest|mashwara|recommendation|suggestion)\b/.test(q))return null;
 if(/\b(recommended|suggested|kiye|kiya|hue|huay|upar wale)\b/.test(q))return null; /* purani list ki baat hai */
 const key=/\bshake/.test(q)?"shakes":/(dessert|meetha|pastry|sweet|donut|brownie|cake)/.test(q)?"desserts"
  :/mojito/.test(q)?"mojito":/(matcha|iced tea|tea|chai)/.test(q)?"matcha"
  :/(iced|ice|cold|thanda|thandi)/.test(q)?"iced":/(hot|garam)/.test(q)?"hot"
  :/(coffee|latte)/.test(q)?"coffee":"any";
 const budget=(q.match(/\b(\d{3,5})\b/)||[])[1];
 let pool=cafePicks[key].map(byId).filter(Boolean);
 if(budget&&/(andar|under|below|tak|budget|max)/.test(q)){
  const b=+budget,extra=cafeItems().filter(i=>i.variants[0][1]<=b&&!pool.some(p=>p.id===i.id));
  pool=[...pool.filter(i=>i.variants[0][1]<=b),...extra]}
 const toks=cafeCleanVerbs(q).split(" ");
 let n=null; for(const w of toks){if(cafeNumToken(w)){n=cafeNumToken(w);break}}
 const wantAdd=cafeAddIntent(q)&&/\b(add|daal|dal|cart|shamil)\b/.test(q);
 n=n||3;
 if(!pool.length)return CR("Is budget mein meri suggestion nahi ban rahi — sab se sasta Nut Coated Brownie Rs. 160 hai.",
  [byId("cafe-nut-coated-brownie")],CCHIPS.food);
 if(n>pool.length)return CR("Main "+pool.length+" tak suggest kar sakta hoon, "+n+" nahi — is liye kuch add nahi kiya.\n"+
   pool.map((i,x)=>(x+1)+". "+cfmt(i)).join("\n")+"\n\n'Sab add karo' ya 'pehle 3 add karo' keh dein.",
  pool,cafeChoiceChips(pool.length),null,
  {cafeEntries:pool.map(i=>({id:i.id,v:0,qty:1})),cafeAwaiting:null,cafeKind:"recommend"});
 const picks=pool.slice(0,n),entries=picks.map(i=>({id:i.id,v:0,qty:1}));
 if(wantAdd)return cafeAddEntries(entries,q,"Meri suggestion ke "+n+" items, aur aap ke kehne par add bhi kar diye:");
 const word={2:"Dono",3:"Teenon",4:"Chaaron"}[n]||"Sab";
 return CR("Meri suggestion ye hai (pasand apni apni, zabardasti koi nahi):\n"+
  entries.map((e,x)=>cafeEntryLine(e,x+1)).join("\n")+
  "\n\nPhoto dekh lein. '"+word.toLowerCase()+" add karo', 'pehle 2 add karo' ya '2 wala add karo' — jo kahein, sirf wahi add hoga.",
  picks,[word+" add karo","Pehla wala add karo","Cart dikhao","Coffee menu dikhao"],null,
  {cafeEntries:entries,cafeAwaiting:null,cafeKind:"recommend"})}

/* ---- aadha naam / typo: prefix, substring aur fuzzy, Roman Urdu spellings samet ---- */
const cafeFuzzyStop=new Set(("kya andar under below budget tak max sirf bas recommend recommended "+
 "suggest suggestion mashwara pasand best acha achi achay achha mood sweet refreshing fizzy options "+
 "list category kaise karun karna hoga hogi checkout total bill basket sasta cheap cheapest mehenga "+
 "mehnga popular famous signature special shukria thanks thank look please bhai yaar zara number "+
 "items item cheezein cheezen drink drinks cup cups kuch naya nayi try kar ke liye wala wali wale "+
 "haan han nahi nahin yes theek bilkul phir to abhi aaj kal log banda dost family doodh patti paratha pratha anda naan roti biryani karahi qorma daal sabzi walay waley kiye hue huay upar dikhaye dikhai photo tasveer dikha dijiye bataein aap main hum konsa konsi konsay kuchh wala oky oki okai jagah badle instead krna krne krni krdo kardo karde karke chahyai chahiya lekin magar yaar yar hn thik wahi wohi dobara same again walay chalo hata hatao nikaal nikal rehne choro").split(" "));
const cafeWordFix={kofi:"coffee",kafi:"coffee",coffe:"coffee",cofee:"coffee",coffy:"coffee",
 koffee:"coffee",chaay:"chai",chay:"chai",kapuchino:"cappacino",kapucino:"cappacino",
 capuchino:"cappacino",kappuccino:"cappacino",cappuchino:"cappacino",capaccino:"cappacino",
 espreso:"espresso",expresso:"espresso",aspresso:"espresso",espressso:"espresso",
 macha:"matcha",matchaa:"matcha",mactha:"matcha",laate:"latte",latee:"latte",lattay:"latte",
 latay:"latte",donat:"donut",dunat:"donut",doughnutt:"donut",shek:"shake",shak:"shake",
 mohito:"mojito",moheto:"mojito",mojitto:"mojito",browny:"brownie",brauni:"brownie",
 cheez:"cheese",chiz:"cheese",chease:"cheese",kek:"cake",orio:"oreo",oreoo:"oreo",
 biscuff:"biscoff",biskof:"biscoff",biscof:"biscoff",vanila:"vanilla",vanella:"vanilla",
 wanilla:"vanilla",spanich:"spanish",spenish:"spanish",ispanish:"spanish",tofi:"toffee",
 toffy:"toffee",tophy:"toffee",pistashio:"pistachio",pistaashio:"pistachio",hazelnet:"hazelnut",
 amricano:"americano",amerikano:"americano",lichi:"lychee",lechee:"lychee",lychi:"lychee",
 frape:"frappe",frappay:"frappe",ecler:"eclair",eklair:"eclair",velvat:"velvet",
 strawbery:"strawberry",straberry:"strawberry",peech:"peach",pich:"peach",fuj:"fudge",
 sprinklezz:"sprinkle",nutela:"nutella",claud:"cloud",pashion:"passion"};
const cafeGenericToken={coffee:"coffee",donut:"donut",doughnut:"donut",brownie:"brownie",
 eclair:"eclair",shake:"shake",milkshake:"shake",mojito:"mojito",tea:"tea",chai:"tea",
 latte:"latte",cake:"cake",dessert:"dessert"};
const cafeSound=w=>w.replace(/ph/g,"f").replace(/ck/g,"k").replace(/[cq]/g,"k")
 .replace(/z/g,"j").replace(/v/g,"w").replace(/(.)\1+/g,"$1").replace(/e$/,"");
function cafeTokenIndex(){
 const idx={};
 for(const i of cafeItems())for(const w of cnorm(i.name).split(" ")){
  if(w.length<3||["hot","iced","ice","large","cafe"].includes(w))continue;
  (idx[w]=idx[w]||[]).push(i.id)}
 return idx}
function cafeMatchToken(word,idx){
 const w=cafeWordFix[word]||word;
 const canon=[...new Set([...Object.keys(idx),...Object.keys(cafeGenericToken)])];
 let best=0,hit=[];
 for(const c of canon){
  let s=0;
  if(c===w)s=100;
  else if(w.length>=3&&c.startsWith(w))s=80+w.length;
  else if(c.length>=4&&w.startsWith(c))s=76+c.length;
  else if(w.length>=4&&c.includes(w))s=72;
  else if(c.length>=4&&w.includes(c))s=68+c.length;
  else if(w.length>=4){
   const sw=cafeSound(w),sc=cafeSound(c);
   const d=Math.min(lev(w,c),lev(sw,sc));
   /* "cappu" cappacino ka prefix nahi hai (cappa), lekin ek harf ka farq hai */
   const dp=c.length>w.length?Math.min(lev(w,c.slice(0,w.length)),
     sw.length>=4?lev(sw,sc.slice(0,sw.length)):9):9;
   if(dp<=(w.length>=7?2:1))s=78-dp*4;
   else if(d<=(w.length>=6?2:1))s=62-d*5}
  if(s>best){best=s;hit=[c]}else if(s===best&&s)hit.push(c)}
 return best?{cafeTokens:hit,cafeScore:best}:null}
function cafeTokenItems(token,idx){
 if(cafeGenericToken[token])return ambigItems(cafeGenericToken[token]);
 return (idx[token]||[]).map(byId).filter(Boolean)}
function cafeTypeFilter(items,key){
 const nm=i=>cnorm(i.name);
 const f={latte:i=>/\blatte\b/.test(nm(i)),shake:i=>i.catId==="shakes",
  mojito:i=>i.catId==="mojito",tea:i=>/\btea\b/.test(nm(i)),
  donut:i=>i.id.includes("donut"),brownie:i=>i.id.includes("brownie"),
  eclair:i=>i.id.includes("eclair"),cake:i=>i.catId==="pastry-desserts",
  dessert:i=>i.catId==="pastry-desserts",
  coffee:i=>["hot-coffee","specialty-lattes","iced-latte"].includes(i.catId),
  "hot-coffee":i=>["hot-coffee","specialty-lattes"].includes(i.catId),
  "cold-coffee":i=>i.catId==="iced-latte"}[key];
 if(f)return items.filter(f);
 const ids=ambigItems(key).map(i=>i.id);
 return items.filter(i=>ids.includes(i.id))}
function cafeQtyFor(seg,word){
 const toks=cafeCleanVerbs(seg).split(" ").filter(Boolean),i=toks.indexOf(word);
 if(i<0)return 1;
 const after=toks[i+1]||"";
 const x=after.match(/^x(\d{1,2})$/)||seg.match(/\bx\s?(\d{1,2})\b/);
 if(x)return Math.min(50,+x[1]);
 for(let j=i-1;j>=Math.max(0,i-3);j--){
  if(cafeNumToken(toks[j]))return cafeNumToken(toks[j]);
  if(!["iced","ice","hot","cold","garam","thanda","thandi","large","medium","small","yeh","ye","mujhe","please"].includes(toks[j]))break}
 if(cafeNumToken(after))return cafeNumToken(after);
 return 1}

function cafePartialReply(raw,q){
 if(/(hata|remove|nikaal|nikal|delete|clear)/.test(q))return null;
 const idx=cafeTokenIndex(),add=cafeAddIntent(q);
 const segments=String(raw).toLowerCase()
  .split(/[,;+&]|\b(?:aur|and|phir|plus|ke saath|ke sath|saath mein)\b/);
 const groups=[],looseAmbig=[];
 for(const segRaw of segments){
  const seg=cnorm(segRaw).replace(/\bhazel nut\b/g,"hazelnut")
   .replace(/\bstraw berry\b/g,"strawberry").replace(/\bbis coff\b/g,"biscoff");
  if(!seg)continue;
  const p=parseCafeItems(seg);
  const words=[...new Set(p.unknown.join(" ").split(" "))].filter(w=>
   w.length>=3&&!cafeFuzzyStop.has(w)&&!CAFE_STOP.has(w)&&!/^\d+$/.test(w)&&!/^x\d+$/.test(w)
   &&!cafeOrdinals[w]&&!cafeCollective[w]&&!QTY[w]
   &&!( !add&&w.endsWith("s")&&cafeGenericToken[w.slice(0,-1)] ));  /* "shakes dikhao" = list */
  const matched=words.map(w=>({w,m:cafeMatchToken(w,idx)})).filter(x=>x.m);
  if(!matched.length&&seg!==cnorm(segRaw)&&(p.ambiguous.length||p.found.length)){
   /* "hazel nut latte" / "bis coff": jura hua naam bhi pehle pooch kar */
   if(p.found.length)p.found.forEach(f=>groups.push({cafeItems:[f.it],cafeQty:f.qty,cafeSeg:seg,cafeWord:"",cafeMismatch:null}));
   else p.ambiguous.forEach(k=>groups.push({cafeItems:ambigItems(k),
    cafeQty:((p.ambiguousDetails||[]).find(d=>d.key===k)||{}).qty||1,cafeSeg:seg,cafeWord:k,cafeMismatch:null}));
   continue}
  if(!matched.length){looseAmbig.push(...p.ambiguous.map(k=>({key:k,seg,
    detail:(p.ambiguousDetails||[]).find(d=>d.key===k)})));continue}
  let sets=matched.map(x=>({w:x.w,
    items:[...new Map(x.m.cafeTokens.flatMap(t=>cafeTokenItems(t,idx)).map(i=>[i.id,i])).values()]}));
  if(sets.length>1){
   const common=sets[0].items.filter(i=>sets.every(s=>s.items.some(j=>j.id===i.id)));
   if(common.length)sets=[{w:matched[0].w,items:common}]}
  for(const s of sets){
   let items=s.items,mismatch=null;
   for(const key of p.ambiguous){                 /* "spanis latte", "pista shake", "lotu donut" */
    const kept=cafeTypeFilter(items,key);
    if(kept.length)items=kept; else mismatch=AMBIG_LABEL[key]||key}
   const icedWish=/\b(iced|ice|cold|thanda|thandi)\b/.test(seg)
    ||(/\b(medium|large)\b/.test(seg)&&items.some(i=>i.catId==="iced-latte"));
   const hotWish=/\b(hot|garam)\b/.test(seg);
   if(icedWish&&!hotWish){const k=items.filter(i=>/\b(iced|ice)\b/.test(cnorm(i.name)));
    if(k.length)items=k}
   else if(hotWish&&!icedWish){const k=items.filter(i=>
     ["hot-coffee","specialty-lattes"].includes(i.catId)||i.id==="cafe-matcha");
    if(k.length)items=k}
   groups.push({cafeItems:items.slice(0,6),cafeQty:cafeQtyFor(seg,s.w),cafeSeg:seg,
    cafeWord:s.w,cafeMismatch:mismatch})}}
 if(!groups.length)return null;
 const whole=parseCafeItems(raw);
 /* "oreo nutela add karo": wahi item dobara suggest na ho */
 if(whole.found.length){
  const have=new Set(whole.found.map(f=>f.it.id));
  for(let i=groups.length-1;i>=0;i--){
   groups[i].cafeItems=groups[i].cafeItems.filter(x=>!have.has(x.id));
   if(!groups[i].cafeItems.length)groups.splice(i,1)}
  if(!groups.length)return null}
 let prefix="";
 if(whole.found.length&&add){
  whole.found.forEach(f=>addToCartById(f.it.id,f.v,f.qty));
  CAFE_CTX.cafeLast={id:whole.found[whole.found.length-1].it.id,v:whole.found[whole.found.length-1].v};
  prefix="Done! Ye add ho gaya:\n"+whole.found.map(f=>"• "+f.qty+" x "+f.it.name+
   " ("+f.it.variants[f.v][0]+") — "+rs(f.it.variants[f.v][1]*f.qty)).join("\n")+
   "\nCart total: "+rs(cartTotal())+"\n\n"}
 else if(whole.found.length)
  prefix=whole.found.map(f=>cfmt(f.it)).join("\n")+"\n\n";
 for(const a of looseAmbig)groups.push({cafeItems:ambigItems(a.key),
  cafeQty:(a.detail||{}).qty||1,cafeSeg:a.seg,cafeWord:a.key,cafeMismatch:null});
 const entries=[],seen=new Set();
 for(const g of groups)for(const i of g.cafeItems){
  if(seen.has(i.id))continue; seen.add(i.id);
  entries.push({id:i.id,v:pickVariant(i,g.cafeSeg).v,qty:g.cafeQty})}
 const sure=groups.every(g=>g.cafeItems.length===1);
 const missed=groups.find(g=>g.cafeMismatch);
 const its=entries.map(e=>byId(e.id));
 if(sure)return CR(prefix+(missed
   ?missed.cafeMismatch+" mein ye naam nahi hai, lekin qareeb ye mila — shayad aap ka matlab ye hai?\n"
   :"Shayad aap ka matlab ye hai? Photo dekh lein:\n")+
  entries.map((e,n)=>cafeEntryLine(e,entries.length>1?n+1:null)).join("\n")+
  "\n\n"+(entries.length>1?"Yehi walay add karun?":"Yeh wala add karun?")+
  " 'Haan' likhein to cart mein daal dunga, 'nahi' likhein to kuch nahi hoga. Card se bhi Add kar sakte hain.",
  its,["Haan, yeh wala add karo","Nahi","Cart dikhao"],null,
  {cafeEntries:entries,cafeAwaiting:"confirm",cafeKind:"suggestion"});
 const hotIced=its.some(i=>i.id.endsWith("-hot"))&&its.some(i=>i.id.endsWith("-iced"));
 return CR(prefix+"Ye options milay hain — konsa wala? Main khud se nahi chununga"+
  (hotIced?", hot ya iced bhi aap hi bataein ge":"")+":\n"+
  entries.map((e,n)=>cafeEntryLine(e,n+1)).join("\n")+
  "\n\nPhoto dekh kar '2 wala add karo', 'pehle 2 add karo' ya 'sab add karo' likhein.",
  its,cafeChoiceChips(its.length),null,
  {cafeEntries:entries,cafeAwaiting:"choice",cafeKind:"suggestion"})}


/* ===== v11 cart change (Adil): "regular nahi large kar de — cart mein jo hai
   usi ko badal de, jaisa mein kahon waisa kar de". Rules that never bend:
   - the line ALREADY in cart is changed (size / hot-iced / quantity); a
     change request never silently adds a new item — not in cart = card +
     "haan" first, and "medium nahi large" is a change, not a negation;
   - only the 5 iced flavoured lattes have Medium/Large; everything else is
     one size and the bot says so instead of inventing a Large;
   - hot -> iced needs a size (Medium/Large), so it ASKS unless the customer
     said one; iced -> hot is unambiguous (hot is Regular only);
   - ambiguous / typo / generic = numbered cards or a "shayad ye wala?"
     confirmation, restaurant lines in the shared cart are never touched. */
const cafeChangePairs={};
FLAVOURS.forEach(f=>{cafeChangePairs["cafe-"+f+"-latte-hot"]="cafe-"+f+"-latte-iced";
 cafeChangePairs["cafe-"+f+"-latte-iced"]="cafe-"+f+"-latte-hot"});
Object.assign(cafeChangePairs,{"cafe-matcha":"cafe-ice-matcha","cafe-ice-matcha":"cafe-matcha",
 "cafe-americano":"cafe-iced-americano","cafe-iced-americano":"cafe-americano",
 "cafe-cafe-latte":"cafe-iced-latte","cafe-iced-latte":"cafe-cafe-latte"});
const cafeTempOf=id=>/-iced$/.test(id)||["cafe-ice-matcha","cafe-iced-americano","cafe-iced-latte"].includes(id)?"iced"
 :/-hot$/.test(id)||["cafe-matcha","cafe-americano","cafe-cafe-latte"].includes(id)?"hot":null;
const cafeSizeWords={medium:"medium",darmiyana:"medium",darmiyani:"medium",large:"large",
 bara:"large",bari:"large",barey:"large",bada:"large",badi:"large",bare:"large",big:"large",regular:"regular",normal:"regular",
 small:"small",chhota:"small",chota:"small",chhoti:"small",choti:"small"};
const cafeTempWords={iced:"iced",ice:"iced",cold:"iced",thanda:"iced",thandi:"iced",
 thande:"iced",hot:"hot",garam:"hot"};
const cafeChangeStop=new Set(("kam zyada badha barha ghata more less bana banao badal badlo "+
 "badal do change convert switch make turn instead jagah isko usko isi usi yehi yahi kul total "+
 "ab abhi phir jaldi foran please bhai zara na ji acha achha theek wala wali wale walay waley "+
 "jo hai hain tha thay thi cart mein me pehle already sirf bas bhi to aur quantity qty adad "+
 "cup cups glass piece pieces size wala kar karo karna do de dein dena ho jaye jayein ga gi "+
 "it this one that them all sab sare sari saare saari tamam dono teenon itna itni utna").split(" "));
const cafeChangeNum=w=>w==null?null:/^\d{1,3}$/.test(w)?+w
 :(QTY[w]!=null?QTY[w]:({ik:1,zero:0,sifar:0}[w]!=null?{ik:1,zero:0,sifar:0}[w]:null));
const cafeVariantIdx=(it,size)=>it.variants.findIndex(v=>v[0].toLowerCase()===size);
const cafeLineText=c=>{const i=byId(c.id);
 return c.qty+" x "+i.name+" ("+i.variants[c.v][0]+") — "+rs(i.variants[c.v][1]*c.qty)};
const cafeSizesText=it=>it.variants.map(v=>v[0]+" "+rs(v[1])).join(", ");
function cafeChangeActionText(a){
 const bits=[];
 if(a.temp)bits.push(a.temp==="iced"?"iced":"garam (hot)");
 if(a.size)bits.push(a.size[0].toUpperCase()+a.size.slice(1));
 if(a.setQty!=null)bits.push("quantity "+a.setQty);
 if(a.delta)bits.push(a.delta>0?Math.abs(a.delta)+" aur":Math.abs(a.delta)+" kam");
 return bits.join(" + ")||"change"}

/* quantity: "2 kar do" SETS 2, "ek aur" is +1, "ek kam" is -1. A number that
   is a list position ("2 wala"), a budget ("600 ke andar") or a recommendation
   count ("3 items") is never a quantity. */
function cafeChangeQty(toks){
 const near=i=>{for(const j of [i-1,i-2,i+1]){const n=cafeChangeNum(toks[j]);
   if(n!=null&&n>0)return n}return null};
 for(let i=0;i<toks.length;i++){const w=toks[i];
  if(["kam","less","ghata"].includes(w))return{delta:-(near(i)||1),idx:i};
  if(["zyada","badha","barha","more"].includes(w))return{delta:near(i)||1,idx:i};
  if(w==="aur"){
   const p=cafeChangeNum(toks[i-1])!=null?cafeChangeNum(toks[i-1])
    :(["cup","cups","adad","glass"].includes(toks[i-1])?cafeChangeNum(toks[i-2]):null);
   if(p)return{delta:p,idx:i};
   const n=cafeChangeNum(toks[i+1]);
   if(n&&!["kar","karo","bana"].includes(toks[i+2])
      &&(i===0||["add","daal","dal","de"].includes(toks[i+2])))return{delta:n,idx:i}}}
 for(let i=0;i<toks.length;i++){const w=toks[i];
  if(["quantity","qty"].includes(w)){const n=near(i);
   if(n!=null)return{setQty:n,idx:i};
   const z=toks.findIndex(x=>cafeChangeNum(x)===0); if(z>=0)return{setQty:0,idx:z}}
  const x=w.match(/^x(\d{1,2})$/); if(x)return{setQty:+x[1],idx:i};
  const n=cafeChangeNum(w); if(n==null)continue;
  if(["kar","karo","bana","banao","cup","cups","adad","glass","piece","pieces"].includes(toks[i+1])
     &&!["wala","wali","items","item"].includes(toks[i+1]))return{setQty:n,idx:i};
  if(["kul","total"].includes(toks[i-1]))return{setQty:n,idx:i};
  if(i===toks.length-1&&["it","to","ko","isko","usko","quantity"].includes(toks[i-1]))
   return{setQty:n,idx:i}}
 return null}
/* "medium nahi large" (rejected first), "large kar do medium nahi", "medium
   ko large", "ko medium se large": the target is what the customer ends on.
   A size BEFORE "ko" with nothing after it names the line ("medium wale ko
   2 kar do"), it is not a size change. */
function cafeChangePick(toks,words,koIdx,qtyIdx){
 const occ=toks.map((w,i)=>words[w]?{val:words[w],i}:null).filter(Boolean);
 if(!occ.length)return{target:null,source:null};
 const neg=toks.findIndex(w=>["nahi","nahin","not"].includes(w));
 if(neg>=0&&occ.length>1){
  const before=occ.filter(o=>o.i<neg),after=occ.filter(o=>o.i>neg);
  const rejected=before.length?before[before.length-1]:after[0];
  const rest=occ.filter(o=>o!==rejected&&o.val!==rejected.val);
  if(rest.length)return{target:rest[rest.length-1].val,source:rejected.val};
  return{target:occ[occ.length-1].val,source:null}}
 if(koIdx>=0){
  const before=occ.filter(o=>o.i<koIdx),after=occ.filter(o=>o.i>koIdx);
  if(after.length)return{target:after[after.length-1].val,
   source:before.length?before[before.length-1].val:(after.length>1?after[0].val:null)};
  if(before.length)return{target:null,source:before[before.length-1].val}}
 if(qtyIdx!=null&&occ.length===1&&occ[0].i<qtyIdx)return{target:null,source:occ[0].val};
 return{target:occ[occ.length-1].val,source:occ.length>1?occ[0].val:null}}

function cafeChangeAsk(title,options,footer){
 CAFE_CTX.cafePending={options};
 const its=[...new Map(options.map(o=>[o.cafeCard||o.id,byId(o.cafeCard||o.id)])).values()].filter(Boolean);
 const many=options.length>1;
 return CR(title+"\n"+options.map((o,n)=>(many?(n+1)+". ":"• ")+o.cafeLabel).join("\n")+
  "\n\n"+(footer||(many?"Photo dekh kar '2 wala' likhein — main khud se nahi chununga, aur abhi cart nahi badli."
    :"'Haan' likhein to kar dunga, 'nahi' likhein to cart waisi hi rahegi.")),
  its,many?["1 wala","2 wala","Nahi, rehne do"]:["Haan, kar do","Nahi, rehne do","Cart dikhao"],
  null,{cafeEntries:its.map(i=>({id:i.id,v:0,qty:1})),cafeAwaiting:null,cafeKind:"change"})}
const cafeChangeNoChange=text=>CR(text+"\nCart waisi hi hai"+
 (cart.length?" (Total: "+rs(cartTotal())+")":" (khaali hai)")+".",
 [],cart.length?CCHIPS.cart:CCHIPS.home);

/* validate one line + action into a plan, an "already", a question, or a
   clear refusal. Nothing is mutated here, so a multi-item request can be
   checked whole before any line moves. */
function cafeChangePlan(line,a){
 const from=byId(line.id); let to=from,toV=line.v;
 if(a.temp&&cafeTempOf(from.id)!==a.temp){
  const pair=cafeChangePairs[from.id];
  if(!pair)return{error:from.name+" ka "+(a.temp==="iced"?"iced":"garam")+
   " version cafe menu mein nahi hai — ye sirf "+cafeSizesText(from)+" mein aata hai."};
  to=byId(pair);
  const same=cafeVariantIdx(to,from.variants[line.v][0].toLowerCase());
  if(a.size)toV=null;
  else if(same>=0)toV=same;
  else if(to.variants.length===1)toV=0;
  else return{ask:{title:from.name+" ko "+to.name+" kar dun — lekin us ke do size hain, konsa wala? Main khud se nahi chununga:",
    options:to.variants.map((v,n)=>({id:line.id,v:line.v,cafeCard:to.id,action:{...a,size:v[0].toLowerCase()},
      cafeSize:v[0].toLowerCase(),
      cafeLabel:to.name+" ("+v[0]+") — "+rs(v[1])+" x "+line.qty+" = "+rs(v[1]*line.qty)})),
    footer:"'Medium', 'Large' ya '2 wala' likhein — abhi cart nahi badli."}}}
 if(a.size){
  const v=cafeVariantIdx(to,a.size);
  if(v<0){
   const want=a.size[0].toUpperCase()+a.size.slice(1);
   if(to.variants.length===1)return{error:to.name+" ka "+want+" nahi hota — sirf "+
    cafeSizesText(to)+" hai"+(to.id==="cafe-large-lotus-eclair"?" (naam mein Large hai, size ek hi hai)":"")+
    ".\nQuantity badalni ho to '"+cnorm(to.name)+" 2 kar do' ya 'ek aur' keh dein."};
   return{ask:{title:to.name+" ka "+want+" nahi hota — is ke size ye hain, konsa kar dun?",
     options:to.variants.map((va,n)=>({id:line.id,v:line.v,action:{...a,size:va[0].toLowerCase()},
       cafeSize:va[0].toLowerCase(),
       cafeLabel:to.name+" ("+va[0]+") — "+rs(va[1])+" x "+line.qty+" = "+rs(va[1]*line.qty)+
        (to.id===from.id&&n===line.v?"  ← abhi ye hai":"")})),
     footer:"'Medium', 'Large' ya '2 wala' likhein — abhi cart nahi badli."}}}
  toV=v}
 if(toV==null)toV=0;
 let toQty=a.setQty!=null?a.setQty:line.qty+(a.delta||0);
 if(toQty<0)return{error:from.name+" cart mein sirf "+line.qty+" hain, itne kam nahi ho sakte."};
 if(toQty>50)return{error:"Ek item ki quantity zyada se zyada 50 ho sakti hai, "+toQty+" nahi kar sakta."};
 const other=toQty>0?cart.find(c=>c!==line&&c.id===to.id&&c.v===toV):null;
 if(other&&other.qty+toQty>50)return{error:"Dono lines mila kar 50 se zyada ho jayenge, is liye nahi badla."};
 if(to.id===from.id&&toV===line.v&&toQty===line.qty)
  return{already:from.name+" cart mein pehle se "+from.variants[line.v][0]+
   (a.setQty!=null||a.delta?" x "+line.qty:"")+" hi hai ("+rs(from.variants[line.v][1]*line.qty)+
   ") — badalne ko kuch nahi."};
 return{plan:{line,fromId:from.id,fromV:line.v,fromQty:line.qty,toId:to.id,toV,toQty,
  merged:!!other,mergedQty:other?other.qty+toQty:toQty,action:a}}}
function cafeChangeApply(plans){
 const notes=[];
 for(const p of plans){
  const from=byId(p.fromId),to=byId(p.toId);
  cart=cart.filter(c=>c!==p.line);
  if(p.toQty===0){notes.push("• "+from.name+" ("+from.variants[p.fromV][0]+"): "+
    p.fromQty+" → 0, line cart se hata di");continue}
  const other=cart.find(c=>c.id===p.toId&&c.v===p.toV);
  if(other)other.qty=p.mergedQty; else cart.push({id:p.toId,v:p.toV,qty:p.toQty});
  CAFE_CTX.cafeLast={id:p.toId,v:p.toV};
  const moved=p.fromId!==p.toId||p.fromV!==p.toV;
  notes.push("• "+(moved
    ?from.name+" ("+from.variants[p.fromV][0]+" "+rs(from.variants[p.fromV][1])+") → "+
     to.name+" ("+to.variants[p.toV][0]+" "+rs(to.variants[p.toV][1])+")"
    :to.name+" ("+to.variants[p.toV][0]+" "+rs(to.variants[p.toV][1])+")")+
   (p.fromQty!==p.toQty?": quantity "+p.fromQty+" → "+p.toQty:" x "+p.toQty)+
   " — "+rs(to.variants[p.toV][1]*(other?p.mergedQty:p.toQty))+
   (other?"\n  ("+to.variants[p.toV][0]+" pehle se cart mein tha, dono ek line mein mila diye: kul "+p.mergedQty+")":""))}
 save();renderCart();
 const its=plans.filter(p=>p.toQty>0).map(p=>byId(p.toId));
 return CR("Ho gaya! Cart wala item hi badal diya, naya item add nahi kiya:\n"+notes.join("\n")+
  "\n\n"+(cart.length?"Cart total: "+rs(cartTotal())+"\nAur kuch badlun, ya checkout karein?"
    :"Cart ab khaali hai. Kuch aur dikhaun?"),
  its,cart.length?CCHIPS.cart:CCHIPS.home,
  cart.length?[["Checkout · cafe","checkout.html?dest=cafe"]]:null,
  its.length?{cafeEntries:plans.filter(p=>p.toQty>0).map(p=>({id:p.toId,v:p.toV,qty:p.toQty})),
   cafeAwaiting:null,cafeKind:"added"}:null)}
function cafeChangeExecute(option){
 if(option.add){
  const it=byId(option.id);
  if(!addToCartById(it.id,option.addV,option.addQty))return cafeChangeNoChange("Ye item add nahi ho saka.");
  CAFE_CTX.cafeLast={id:it.id,v:option.addV};
  return CR("Done! Aap ke kehne par add kar diya:\n• "+option.addQty+" x "+it.name+
   " ("+it.variants[option.addV][0]+") — "+rs(it.variants[option.addV][1]*option.addQty)+
   "\n\nCart total: "+rs(cartTotal())+"\nAur kuch add karun, ya checkout karein?",
   [it],CCHIPS.cart,[["Checkout · cafe","checkout.html?dest=cafe"]],
   {cafeEntries:[{id:it.id,v:option.addV,qty:option.addQty}],cafeAwaiting:null,cafeKind:"added"})}
 const line=cart.find(c=>c.id===option.id&&c.v===option.v);
 if(!line)return cafeChangeNoChange("Woh line cart mein ab hai hi nahi, is liye kuch nahi badla.");
 const r=cafeChangePlan(line,option.action);
 if(r.plan)return cafeChangeApply([r.plan]);
 if(r.ask)return cafeChangeAsk(r.ask.title,r.ask.options,r.ask.footer);
 return cafeChangeNoChange(r.already||r.error)}

/* a pending change question: "2 wala", "dusra", "large", "haan", "nahi", or
   the item's own name. Anything else is a new request and drops the question
   instead of swallowing it. */
function cafePendingReply(raw,q){
 const p=CAFE_CTX.cafePending; if(!p||!p.options.length)return null;
 const toks=cafeCleanVerbs(q).split(" ").filter(Boolean);
 let nth=null;
 toks.forEach((w,i)=>{
  if(["aakhri","aakhiri","akhri","last"].includes(w))nth=p.options.length;
  else if(cafeOrdinals[w])nth=cafeOrdinals[w];
  const s=w.match(/^(\d{1,2})(st|nd|rd|th)$/); if(s)nth=+s[1];
  if(["number","no"].includes(w)&&cafeChangeNum(toks[i+1]))nth=cafeChangeNum(toks[i+1]);
  if(cafeChangeNum(w)&&["wala","wali","number"].includes(toks[i+1]))nth=cafeChangeNum(w)});
 if(nth==null&&toks.length<=2&&cafeChangeNum(toks[0]))nth=cafeChangeNum(toks[0]);
 if(nth!=null){
  if(nth<1||nth>p.options.length)
   return cafeChangeAsk("Maine "+p.options.length+" options diye thay, "+nth+" nahi — in mein se bata dein:",p.options);
  const o=p.options[nth-1]; CAFE_CTX.cafePending=null; return cafeChangeExecute(o)}
 const size=toks.map(w=>cafeSizeWords[w]).find(Boolean);
 if(size){const hits=p.options.filter(o=>o.cafeSize===size||(o.action&&o.action.size===size&&p.options.length>1&&o.cafeSize));
  if(hits.length===1){CAFE_CTX.cafePending=null;return cafeChangeExecute(hits[0])}}
 const named=parseCafeItems(raw).found.map(f=>f.it.id);
 const byName=p.options.filter(o=>named.includes(o.id));
 if(byName.length===1&&p.options.length>1&&toks.length<=6){
  CAFE_CTX.cafePending=null;return cafeChangeExecute(byName[0])}
 if(/^(nahi|nahin|na|no|rehne|cancel|choro|chor|mat|nhi)\b/.test(q)&&toks.length<=4){
  CAFE_CTX.cafePending=null;
  return cafeChangeNoChange("Theek hai, kuch nahi badla.")}
 if(cafeBareConfirm(q)||/^(kar|karo|bana|badal|change)\b/.test(cafeCleanVerbs(q))){
  if(p.options.length===1){const o=p.options[0];CAFE_CTX.cafePending=null;return cafeChangeExecute(o)}
  return cafeChangeAsk("Zaroor — lekin in mein se konsa wala? Main khud se nahi chununga:",p.options)}
 CAFE_CTX.cafePending=null; return null}

/* not in cart: never a silent add. Offer exactly what was asked for (size and
   quantity included), or the real sizes when the asked one does not exist. */
function cafeChangeOffer(items,a,typo){
 if(a.setQty===0||(a.delta&&a.delta<0))
  return cafeChangeNoChange(items.map(i=>i.name).join(", ")+" cart mein hai hi nahi, is liye kam karne ko kuch nahi.");
 const qty=Math.min(50,a.setQty!=null?a.setQty:(a.delta>0?a.delta:1));
 const options=[];
 for(let it of items){
  if(a.temp&&cafeTempOf(it.id)!==a.temp){
   if(!cafeChangePairs[it.id])continue; it=byId(cafeChangePairs[it.id])}
  const vs=a.size?(cafeVariantIdx(it,a.size)>=0?[cafeVariantIdx(it,a.size)]:it.variants.map((v,n)=>n))
   :it.variants.map((v,n)=>n);
  for(const v of vs)options.push({id:it.id,v,add:true,addV:v,addQty:qty,action:a,
   cafeSize:it.variants[v][0].toLowerCase(),
   cafeLabel:qty+" x "+it.name+" ("+it.variants[v][0]+") — "+rs(it.variants[v][1]*qty)})}
 if(!options.length)return cafeChangeNoChange("Ye cafe menu mein is tarah nahi milta, is liye kuch nahi badla.");
 const one=items.length===1;
 return cafeChangeAsk((typo?"Shayad aap ka matlab ye hai? ":"")+
  (one?items[0].name+" cart mein hai hi nahi":"Ye cart mein hai hi nahi")+
  ", is liye change kuch nahi kiya."+
  (a.size&&one&&cafeVariantIdx(items[0],a.size)<0?" "+(a.size[0].toUpperCase()+a.size.slice(1))+
    " bhi nahi hota — sirf "+cafeSizesText(items[0])+" hai.":"")+
  "\nChaahein to add kar dun?",options,
  options.length>1?"'2 wala' likhein to wahi add hoga, 'nahi' likhein to kuch nahi hoga."
   :"'Haan' likhein to add kar dunga, 'nahi' likhein to kuch nahi hoga.")}

function cafeChangeReply(raw,q){
 if(/\b(mat|dont|never)\b/.test(q))return null;
 if(/\b(price|qeemat|bill|discount|rate|paise|paisay|sasta|cheap|budget)\b/.test(q)
    &&!/\b(ko|isko|usko|nahi)\b/.test(q))return null;   /* "kam price" quantity nahi hai */
 if(/\b(kya|konsa|konsi|kaun)\b/.test(q)&&!/\b(ko|isko|usko|nahi|badal)\b/.test(q))return null;
 if(/\b(recommend|suggest|mashwara|dikhao|dikha do|batao|menu|kitna|kitne|kaise|kahan)\b/.test(q)
    &&!/\b(ko|isko|usko|nahi|badal|jagah)\b/.test(q))return null;
 const parsed=parseCafeItems(raw);
 /* the action text is what is left once item names are taken out, so the
    "iced" in Iced Spanish and the "large" in Large Lotus Éclair can never
    be mistaken for an instruction */
 let act=" "+q+" ";
 /* placeholder, not deletion: "2 espresso aur lotus donut" must not
    collapse into "2 aur" and look like +2 */
 const strip=s=>{if(s)act=act.replace(" "+s+" "," item ")};
 parsed.found.forEach(f=>strip(f.alias));
 parsed.ambiguous.forEach(k=>{strip(k);strip((AMBIG_LABEL[k]||"").toLowerCase())});
 act=cafeCleanVerbs(act.replace(/\s+/g," ").trim());
 const toks=act.split(" ").filter(Boolean);
 const koIdx=toks.findIndex(w=>["ko","isko","usko","isi","usi","it"].includes(w));
 const qty=cafeChangeQty(toks);
 const sizeP=cafeChangePick(toks,cafeSizeWords,koIdx,qty?qty.idx:null);
 const tempP=cafeChangePick(toks,cafeTempWords,koIdx,qty?qty.idx:null);
 const a={size:sizeP.target,temp:tempP.target,srcSize:sizeP.source,
  setQty:qty&&qty.setQty!=null?qty.setQty:null,delta:qty?qty.delta||null:null};
 if(!a.size&&!a.temp&&a.setQty==null&&!a.delta)
  return /\b(change|badal|badlo|quantity)\b/.test(q)
   ?CR("Zaroor, kya badlun? Cart wala item hi badal dunga, naya add nahi karunga:\n"+
     "• Size: 'isko large kar do', 'iced spanish medium nahi large kar do'\n"+
     "• Quantity: 'cappacino 2 kar do', 'ek aur lotus donut', 'ek kam kar do'\n"+
     "• Garam/thanda: 'spanish ko iced kar do'",[],cart.length?CCHIPS.cart:CCHIPS.home):null;
 const strong=/\b(nahi|nahin|ko|isko|usko|isi|usi|badal|badlo|change|jagah|instead|convert|switch)\b/.test(q)
  ||/\bcart (wala|wali|mein jo)\b/.test(q)||/\bmake it\b/.test(q);
 const addVerb=/\b(add|daal|daalo|dalo|shamil|mangwa|chahiye|chaiye|chahye)\b/.test(q);
 /* "iced spanish large add karo" is an ADD, exactly as before */
 if(addVerb&&!strong&&!a.delta)return null;
 const verb=/\b(kar|karo|bana|banao|badal|badlo|change|convert|switch|make|turn|ho|chahiye|de|add|daal)\b/.test(q);
 const deictic=/\b(isko|usko|isi|usi|yehi|yahi)\b/.test(q)||/\b(is|us) ko\b/.test(q)
  ||/\b(yeh|ye) (wala|wali)\b/.test(q)||/\bcart (wala|wali)\b/.test(q)||/\bmake it\b/.test(q);
 if(!verb&&!deictic&&!strong&&a.setQty==null&&!a.delta)return null;
 if(/\b(nahi|nahin) (chahiye|chaiye|chahye)\b/.test(q)&&!/\b(kar|karo|bana|badal|change)\b/.test(q))return null;

 /* ---- who is being changed? exact / generic / typo / "isko" / sab ---- */
 const idx=cafeTokenIndex();
 const words=[...new Set(parsed.unknown.join(" ").split(" "))].filter(w=>
  w.length>=3&&!cafeFuzzyStop.has(w)&&!CAFE_STOP.has(w)&&!cafeChangeStop.has(w)
  &&!cafeSizeWords[w]&&!cafeTempWords[w]&&cafeChangeNum(w)==null&&!/^x\d+$/.test(w)
  &&!cafeOrdinals[w]&&!cafeCollective[w]);
 const matched=words.map(w=>({w,m:cafeMatchToken(w,idx)})).filter(x=>x.m);
 const groups=[];
 const seenId=new Set();
 for(const f of parsed.found){
  if(seenId.has(f.it.id))continue; seenId.add(f.it.id);
  groups.push({items:[f.it],explicit:/\b(iced|ice|cold|thanda|thandi|hot|garam)\b/.test(f.alias||"")})}
 if(matched.length&&!groups.length){
  let sets=matched.map(x=>[...new Map(x.m.cafeTokens.flatMap(t=>cafeTokenItems(t,idx))
   .map(i=>[i.id,i])).values()]);
  if(sets.length>1){const common=sets[0].filter(i=>sets.every(s=>s.some(j=>j.id===i.id)));
   if(common.length)sets=[common]}
  for(let items of sets){
   for(const key of parsed.ambiguous){const kept=cafeTypeFilter(items,key);
    if(kept.length)items=kept}
   if(a.size){const kept=items.filter(i=>cafeVariantIdx(i,a.size)>=0);
    if(kept.length)items=kept}
   groups.push({items:items.slice(0,6),typo:true})}}
 else for(const key of parsed.ambiguous)groups.push({items:ambigItems(key),generic:key});

 const cafeLines=()=>cart.filter(c=>isCafeId(c.id));
 if(!groups.length){
  if(words.length&&!matched.length)
   return cafeChangeNoChange("“"+words.join(" ")+"” cafe menu mein nahi mila, is liye cart nahi badli."+
    "\nAadha naam bhi chalega: 'spanis ko large kar do', 'cappu 2 kar do'.");
  const cafeColl=q.split(" ").map(w=>cafeCollective[w]).find(Boolean);
  if(cafeColl&&cafeLines().length!==cafeColl)
   return cafeChangeNoChange("Cart mein cafe ki "+cafeLines().length+" lines hain, "+cafeColl+
    " nahi — is liye kuch nahi badla. Naam likh kar bata dein, ya 'sab large kar do' keh dein.");
  if(cafeColl||/\b(sab|sare|sari|saare|saari|tamam|all)\b/.test(q)){
   const lines=cafeLines();
   if(!lines.length)return cafeChangeNoChange("Cart mein cafe ka koi item hai hi nahi, is liye badalne ko kuch nahi.");
   groups.push({lines})}
  else{
   let lines=cafeLines();
   if(a.srcSize){const kept=lines.filter(c=>byId(c.id).variants[c.v][0].toLowerCase()===a.srcSize);
    if(kept.length||!a.size)lines=kept}
   const last=CAFE_CTX.cafeLast&&lines.find(c=>c.id===CAFE_CTX.cafeLast.id&&c.v===CAFE_CTX.cafeLast.v);
   if(!lines.length)return cafeChangeNoChange(cart.length
     ?"Cart mein cafe ka koi item nahi hai (jo hai woh restaurant ka hai, use main nahi chhedunga), is liye kuch nahi badla."
     :"Cart khaali hai, is liye badalne ko kuch nahi. Pehle kuch add kar lein, phir 'isko large kar do' keh dijiye ga.");
   if(last&&(!a.srcSize||deictic||a.size))groups.push({lines:[last]});
   else if(lines.length===1)groups.push({lines});
   else return cafeChangeAsk("Konsa wala "+cafeChangeActionText(a)+" kar dun? Cart mein ye cafe items hain:",
     lines.map(c=>({id:c.id,v:c.v,action:a,cafeLabel:cafeLineText(c)})))}}

 /* ---- resolve every group before touching the cart ---- */
 const plans=[],notes=[];
 for(const g of groups){
  const act2={...a};
  let lines=g.lines||null;
  if(!lines){
   let items=g.items;
   if(act2.temp)items=[...new Map(items.map(it=>{
     if(!cafeChangePairs[it.id]||g.explicit)return it;
     return cafeTempOf(it.id)===act2.temp?byId(cafeChangePairs[it.id]):it})
    .map(i=>[i.id,i])).values()];
   lines=cart.filter(c=>items.some(i=>i.id===c.id));
   if(!lines.length&&act2.temp){          /* already the asked temperature? */
    const there=cart.filter(c=>items.some(i=>cafeChangePairs[i.id]===c.id));
    if(there.length){
     if(!act2.size&&act2.setQty==null&&!act2.delta)
      return cafeChangeNoChange(byId(there[0].id).name+" cart mein pehle se "+
       (act2.temp==="iced"?"iced":"garam")+" hi hai ("+cafeLineText(there[0])+").");
     lines=there; act2.temp=null}}
   if(!lines.length){
    /* "spanish ko large" while only the HOT one is in cart: large exists
       only iced, so offer that swap instead of guessing or adding */
    const pairLines=items.length===1?cart.filter(c=>cafeChangePairs[items[0].id]===c.id):[];
    if(pairLines.length===1&&act2.size&&cafeVariantIdx(items[0],act2.size)>=0)
     return cafeChangeAsk("Cart mein "+cafeLineText(pairLines[0])+" hai, aur "+
       (act2.size[0].toUpperCase()+act2.size.slice(1))+" sirf "+items[0].name+
       " mein hota hai. Usi line ko "+items[0].name+" ("+
       items[0].variants[cafeVariantIdx(items[0],act2.size)][0]+" "+
       rs(items[0].variants[cafeVariantIdx(items[0],act2.size)][1])+") kar dun?",
       [{id:pairLines[0].id,v:pairLines[0].v,
         action:{...act2,temp:cafeTempOf(items[0].id)},
         cafeLabel:cafeLineText(pairLines[0])+"  →  "+items[0].name}]);
    if(groups.length>1)return cafeChangeNoChange(items.map(i=>i.name).join(", ")+
      " cart mein nahi hai, is liye kuch bhi nahi badla. Ek ek kar ke bata dein.");
    if(a.delta>0&&addVerb&&!g.typo&&items.length===1)return null;  /* "ek aur donut add karo", khaali cart */
    return cafeChangeOffer(items,act2,g.typo)}
   if(a.srcSize&&!g.lines){
    const kept=lines.filter(c=>byId(c.id).variants[c.v][0].toLowerCase()===a.srcSize);
    if(kept.length)lines=kept;
    else if(act2.size&&lines.every(c=>byId(c.id).variants[c.v][0].toLowerCase()===act2.size))
     return cafeChangeNoChange(byId(lines[0].id).name+" cart mein pehle se "+
      byId(lines[0].id).variants[lines[0].v][0]+" hi hai ("+cafeLineText(lines[0])+").");
    else if(!act2.size)return cafeChangeNoChange((a.srcSize[0].toUpperCase()+a.srcSize.slice(1))+
      " wala cart mein nahi hai — cart mein ye hai: "+lines.map(cafeLineText).join(", ")+".")}
   /* both sizes in cart and "large kar do": the Medium line is the only one
      that can move, and it merges into the Large line */
   if(act2.size&&lines.length>1&&new Set(lines.map(c=>c.id)).size===1){
    const movable=lines.filter(c=>byId(c.id).variants[c.v][0].toLowerCase()!==act2.size);
    if(movable.length)lines=movable}
   if(lines.length>1)
    return cafeChangeAsk("Cart mein is ki ek se zyada lines hain — konsi wali "+
      cafeChangeActionText(act2)+" kar dun?",
      lines.map(c=>({id:c.id,v:c.v,action:act2,cafeLabel:cafeLineText(c)})));
   if(g.typo){
    const c=lines[0];
    return cafeChangeAsk("Shayad aap ka matlab ye hai? Isi line ko "+
      cafeChangeActionText(act2)+" kar dun?",
      [{id:c.id,v:c.v,action:act2,cafeLabel:cafeLineText(c)}])}}
  for(const line of lines){
   const r=cafeChangePlan(line,act2);
   if(r.ask){
    if(groups.length>1||lines.length>1)
     return cafeChangeNoChange("Is mein ek size chunna parega, is liye abhi kuch nahi badla. Ek item ek waqt mein bata dein.");
    return cafeChangeAsk(r.ask.title,r.ask.options,r.ask.footer)}
   if(r.error)return cafeChangeNoChange(r.error);
   if(r.already){notes.push(r.already);continue}
   plans.push(r.plan)}}
 if(!plans.length)return cafeChangeNoChange(notes.join("\n")||"Badalne ko kuch nahi mila.");
 return cafeChangeApply(plans)}

/* ---- cafe substitution (Adil, 2026-12-20): Deeky wala hi asool ----------
   "oky teeno add kar do bas espresso ki jagah cappacino add krna" = dikhayi
   hui list, Espresso out, Cappacino in. Hot/iced ya generic uljha ho to
   KUCH add nahi, saaf sawal. Size swap change handler ka kaam rehta hai. */
function cafeSubstitutionReply(raw,q){
 let m,kind=null;
 if((m=q.match(/^(.+?)\s+(?:ki|ke|ka)\s+(?:jagah|badle)(?:\s+(?:par|mein|pe))?\s+(.+)$/))
    ||(m=q.match(/^(.+?)\s+(?:jagah|badle)\s+(.+)$/)))kind="jagah";
 else if((m=q.match(/^(.+?)\s+(?:hata|nikaal|nikal|remove)\s+(?:kar|ke|karke|karkay|kr)\s+(.+)$/)))kind="hata";
 else if((m=q.match(/^(.+?)\s+(?:nahi|nahin)\s+(.+)$/)))kind="nahi";
 if(!m)return null;
 const left=m[1].trim(),right=m[2].trim();
 if(/(price|kitna|kitni|kitne|rate)\b/.test(q)&&!cafeAddIntent(q))return null;
 const px=parseCafeItems(left),py=parseCafeItems(right);
 if(!py.found.length&&!py.ambiguous.length
    &&/\b(large|small|regular|medium|bara|bari|chhota|chota|iced|hot|garam|thanda|thandi)\b/.test(right))return null;
 if(!px.found.length&&kind==="nahi")return null;
 if(!px.found.length&&!py.found.length&&!py.ambiguous.length)return null;
 if(kind==="nahi"&&!py.found.length&&!py.ambiguous.length)return null;
 const ref=cafeParseRef(q),wantsAdd=/\b(add|daal|dal|daalo|dalo|shamil|cart|chahiye|chaiye|chahyai|chahiya|mangwa)\b/.test(q); /* "kar do" swap hai, add nahi */
 if(!ref&&!wantsAdd&&kind==="nahi")return null;
 const ask=why=>CR(why+" Is liye maine kuch add nahi kiya — ghalat cheez cart mein na chali jaye.\n"+
  "Saaf naam likh dein, masalan ‘teeno add karo bas espresso ki jagah cappacino’, main bilkul waisa hi kar dunga.",
  [],CCHIPS.cart);
 if(py.ambiguous.length)return ask("‘"+(AMBIG_LABEL[py.ambiguous[0]]||py.ambiguous[0])+
  "’ mein kai options hain (hot/iced bhi) — konsa wala?");
 if(px.found.length!==1||py.found.length!==1)
  return ask(!py.found.length?"Jis cheez se badalna hai woh cafe menu mein saaf nahi mili."
   :"Ek cheez ki jagah ek hi cheez samajh aati hai, yahan naam uljhe hue hain.");
 const x=px.found[0],y=py.found[0];
 if(x.it.id===y.it.id)return ask(x.it.name+" ki jagah wohi "+y.it.name+" kaha hai.");
 const yEntry={id:y.it.id,v:y.v,qty:y.qty||1};
 const lead="Done! "+x.it.name+" ki jagah "+y.it.name+" rakha hai:";
 if(ref){
  const shown=CAFE_CTX.cafeShown||[];
  if(!shown.length)return ask("Abhi maine koi list dikhayi hi nahi, to guess nahi karunga. Pehle ‘3 items recommend karo’ keh dein.");
  let entries;
  if(ref.cafeType==="all")entries=shown;
  else if(ref.cafeType==="last")entries=[shown[shown.length-1]];
  else if(ref.cafeN>shown.length)
   return cafeAskShown("Maine "+shown.length+" items dikhaye thay, "+ref.cafeN+" nahi — is liye kuch add nahi kiya. In mein se bata dein:");
  else entries=ref.cafeType==="nth"?[shown[ref.cafeN-1]]:shown.slice(0,ref.cafeN);
  entries=entries.map(e=>({...e}));
  const at=entries.findIndex(e=>e.id===x.it.id);
  if(at<0)return ask(x.it.name+" dikhayi hui list mein hai hi nahi ("+
   entries.map(e=>byId(e.id).name).join(", ")+").");
  entries.splice(at,1);
  if(!entries.some(e=>e.id===y.it.id))entries.splice(at,0,yEntry);
  CAFE_CTX.cafeAwaiting=null;
  return cafeAddEntries(entries,"",lead)}
 const lines=cart.filter(c=>c.id===x.it.id);
 if(lines.length&&(kind==="hata"||!wantsAdd)){
  if(lines.length>1)return ask("Cart mein "+x.it.name+" ki ek se zyada lines hain — konsi wali?");
  const qty=wantsAdd&&y.qtySpecified?y.qty:lines[0].qty;
  cart=cart.filter(c=>c!==lines[0]); save(); renderCart();
  return cafeAddEntries([{...yEntry,qty}],"",lead)}
 if(wantsAdd)return cafeAddEntries([yEntry],"",lead);
 return ask(x.it.name+" cart mein hai hi nahi, to badalne ko kuch nahi. ‘"+y.it.name+" add karo’ likh dein to daal dunga.")}

/* cafe: aam customer ki zuban — "lekin donut nahi", "wohi phir se",
   "2 espresso aur ek lotus donut" (verb nahi to confirm, chupke se nahi) */
function cafeExclusionReply(raw,q){
 const m=q.match(/^(.+?)\s+(?:lekin|magar|bas|par)\s+(.+?)\s+(?:nahi|nahin|mat)(?:\s+(?:chahiye|karo|karna|daalo|add|kardo))?\s*$/);
 if(!m)return null;
 const out=parseCafeItems(m[2]).found; if(!out.length)return null;
 const outIds=out.map(f=>f.it.id),left=m[1],ref=cafeParseRef(left);
 if(ref&&cafeAddIntent(left)&&(CAFE_CTX.cafeShown||[]).length){
  const shown=CAFE_CTX.cafeShown;
  let entries=ref.cafeType==="all"?shown:ref.cafeType==="last"?[shown[shown.length-1]]
   :ref.cafeType==="nth"?[shown[ref.cafeN-1]].filter(Boolean):shown.slice(0,ref.cafeN);
  entries=entries.map(e=>({...e})).filter(e=>!outIds.includes(e.id));
  if(!entries.length)return CR("Theek hai, kuch add nahi kiya.",[],CCHIPS.cart);
  return cafeAddEntries(entries,"","Done! "+out.map(f=>f.it.name).join(", ")+" nahi daala, baaki ye hai:")}
 if(!cafeAddIntent(left))return null;
 const keep=parseCafeItems(left).found.filter(f=>!outIds.includes(f.it.id));
 if(!keep.length)return null;
 return cafeAddEntries(keep.map(f=>({id:f.it.id,v:f.v,qty:f.qty})),"",
  "Done! "+out.map(f=>f.it.name).join(", ")+" nahi daala, sirf ye hai:")}
function cafeRepeatReply(raw,q){
 if(!/\b(same|wohi|wahi|phir se|dobara|again)\b/.test(q))return null;
 if(parseCafeItems(raw).found.length)return null;
 const last=CAFE_CTX.cafeLast; if(!last||!cart.some(c=>c.id===last.id))return null;
 const line=cart.filter(c=>c.id===last.id).pop(),it=byId(last.id);
 addToCartById(it.id,line.v,1);
 return CR("Done! Wohi phir se — "+it.name+" ("+it.variants[line.v][0]+") ek aur add ho gaya.\nCart total: "+
  rs(cartTotal())+".",[it],CCHIPS.cart)}
function cafeBareOrderReply(raw,q){
 if(cafeAddIntent(q)||/\b(kya|kitna|kitne|price|dikhao|batao|menu|kaise|kahan|hai|hain|recommend|suggest|andar|hata|remove|clear|nahi|mat|baje|delivery|address|number)\b/.test(q))return null;
 const p=parseCafeItems(raw);
 if(!p.found.length||p.ambiguous.length)return null;
 if(!(p.found.length>1||p.found.some(f=>f.qtySpecified||f.vSpecified)||/\b(bas|sirf|please|bhai|yaar|okay)\b/.test(q)))return null;
 const entries=p.found.map(f=>({id:f.it.id,v:f.v,qty:f.qty}));
 return CR("Ye samjha hoon — photo dekh kar confirm kar dein:\n"+
  p.found.map(f=>"• "+f.qty+" x "+f.it.name+" ("+f.it.variants[f.v][0]+") — "+rs(f.it.variants[f.v][1]*f.qty)).join("\n")+
  "\n\n'Haan' likhein to bilkul yehi cart mein daal dunga, 'nahi' to kuch nahi hoga.",
  p.found.map(f=>f.it),["Haan","Nahi","Cart dikhao"],null,
  {cafeEntries:entries,cafeAwaiting:"confirm",cafeKind:"suggestion"})}

function cafeAnswer(raw){
 const q=cnorm(raw),all=cafeItems();
 const inCat=(...ids)=>all.filter(i=>ids.includes(i.catId));
 if(/^(assalam|salam|hello|hi|hey|aoa|hlo)\b/.test(q)&&q.length<28
    &&!/(\badd\b|daal|cart|hata|remove|menu|price|chahiye|order|dikhao|address)/.test(q))
  return CR("Wa Alaikum Assalam! Fredez Cafe mein khush aamdeed — a little coffee, a lot of happiness.\nHot coffee, iced latte, matcha ya kuch meetha?\nPura naam yaad na ho to aadha bhi chalega — 'cappu', 'spanis' likhein, photo dikha kar pooch lunga. '3 items recommend karo' bhi keh sakte hain, phir 'teenon add karo'.",[],CCHIPS.home);
 if(CAFE_CTX.pendingClear){
  const decision=pendingClearDecision(q);
  CAFE_CTX.pendingClear=false;
  if(decision==="yes"){clearCart();return CR("Cart clear ho gayi. Nayi cup se shuru karte hain?",[],CCHIPS.home)}
  if(decision==="no")return CR("Theek hai, cart waisi hi rehne di. Total: "+rs(cartTotal())+".",[],CCHIPS.cart)
  /* neither yes nor no: cart stays, the new request is answered below */}
 /* cart clear: Adil ne report kiya ke cafe bot clear nahi karta tha — pehle
    woh sirf "Sab clear kar dun?" poochta tha, aur kai aam jumle ("cart ko
    clear karo", "sab clear karo", "cart khaali karo") samajhta hi nahi tha.
    Ab saaf hukam par cart FORAN clear hoti hai (badge bhi), aur ghalti se
    ho jaye to "wapas lao" par sab wapas aa jata hai. Chat clear alag hai,
    "clear mat karo" kabhi clear nahi karta. */
 if(CAFE_CTX.cafeCleared&&/\b(wapas lao|wapas la do|undo|restore|wapas karo)\b/.test(q)){
  cart=CAFE_CTX.cafeCleared; CAFE_CTX.cafeCleared=null; save(); renderCart();
  return CR("Cart wapas aa gayi — "+cart.reduce((a,c)=>a+c.qty,0)+" items, total "+rs(cartTotal())+".",[],CCHIPS.cart)}
 if(!/chat/.test(q)&&!isNegated(q)&&
    /(cart (ko |ki |se )?(clear|khali|khaali|empty|saaf|delete)|clear (cart|kar|karo|kr)|sab (items |kuch )?(hata|clear|delete|nikaal|nikal)|khali kar|khaali kar|(sara|poora|pura) cart (clear|khali|khaali|hata|delete|saaf|empty)|^clear$)/.test(q)){
  if(!cart.length)return CR("Cart pehle se khaali hai.",[byId("cafe-cafe-latte")],CCHIPS.home);
  const n=cart.reduce((a,c)=>a+c.qty,0),tot=rs(cartTotal());
  CAFE_CTX.cafeCleared=cart.map(c=>({...c}));
  CAFE_CTX.pendingClear=false; CAFE_CTX.cafePending=null;
  CAFE_CTX.cafeAwaiting=null; CAFE_CTX.cafeShown=[];
  clearCart();
  return CR("Cart clear ho gayi ✅ "+n+" items ("+tot+") hata diye, cart ab bilkul khaali hai.\nGhalti se ho gaya ho to 'wapas lao' likh dein.",
   [],["Wapas lao","Coffee menu dikhao","Desserts dikhao"])}
 {const cafePend=cafePendingReply(raw,q); if(cafePend)return cafePend;
  const cafeSub=cafeExclusionReply(raw,q)||cafeSubstitutionReply(raw,q); if(cafeSub)return cafeSub;
  const cafeChg=cafeChangeReply(raw,q); if(cafeChg)return cafeChg}
 /* payment: cafe par bhi wohi rule (Adil 2026-12-20) -- pehle online,
    COD/cash nahi, account WhatsApp par. Add wale jumle yahan nahi rukte */
 if(/\b(cod|cash|payment|pay kar|paisay kaise|paise kaise|easypaisa|easy paisa|jazzcash|jazz cash|bank transfer|account number|account|advance)\b/.test(q)
    &&!/(\badd\b|daal|dal do|chahiye|chaiye|cart mein|shamil)/.test(q))
  return CR("Payment pehle online hai, COD nahi \u2014 delivery ho ya pickup, dono par yehi rule hai.\nOrder cafe WhatsApp 0301-4112444 par bhejein, hum account wahin bhejenge (account number website par nahi hai). Online payment karke screenshot bhej dein, phir order confirm ho jayega.",
   [],CCHIPS.cart,[["Checkout","checkout.html?dest=cafe"]]);
 if(isNegated(q)&&!/(hata|remove|nikaal|nikal|delete)/.test(q))
  return CR("Samajh gaya — maine kuch add ya clear nahi kiya, cart waisi hi hai"+
   (cart.length?" (Total: "+rs(cartTotal())+")":" (khaali hai)")+
   ". Jo chahiye woh naam likh kar bata dein.",[],cart.length?CCHIPS.cart:CCHIPS.home);
 if(/(cart clear|clear cart|cart khali|khali kar|sab hata|cart empty|cart saaf)/.test(q)){
  if(!cart.length)return CR("Cart pehle se khaali hai.",[byId("cafe-cafe-latte")],CCHIPS.home);
  CAFE_CTX.pendingClear=true; CAFE_CTX.cafePending=null;
  return CR("Cart mein "+cart.reduce((a,c)=>a+c.qty,0)+" items hain ("+rs(cartTotal())+"). Sab clear kar dun?",
   [],["Haan, cart clear karo","Nahi, rehne do"])}
 /* recommendation (+ek hi message mein add) aur dikhayi hui list se add:
    "number 2 add karo" contact wala "number" nahi hai, is liye ye pehle hai */
 {const cafeRec=cafeRecommendReply(q); if(cafeRec)return cafeRec;
  const cafeShownR=cafeShownReply(raw,q)||cafeRepeatReply(raw,q)||cafeBareOrderReply(raw,q); if(cafeShownR)return cafeShownR}
 if(/(instagram|facebook|social|follow|insta)/.test(q))
  return CR("Hamein yahan follow karein:\n• Cafe: @fredezcafe\n• Restaurant: @frieddeek\n• Facebook bhi hai — neeche link hai.",
   [],CCHIPS.home,[["@fredezcafe","https://www.instagram.com/fredezcafe"],
    ["@frieddeek","https://www.instagram.com/frieddeek"],
    ["Facebook","https://www.facebook.com/share/1JJBD2idUE/"]]);
 if(/(restaurant|burger|pizza|fried deek|khana|food menu|wapas)/.test(q)&&!/(cafe|coffee)/.test(q.replace(/fried deek/g,"")))
  return CR("Bhook bhi lagi hai? Fried Deek restaurant yahin hai — burgers, pizza aur wings. Cart ek hi rahegi, cafe aur khana saath order ho sakta hai.",
   [],CCHIPS.home,[["← Back to Restaurant","index.html"],["Restaurant menu","menu.html"]]);
 if(/(pick ?up|takeaway|take away|khud aa|aa kar le|collect|delivery|deliver|ghar bhej)/.test(q)&&!/order kaise/.test(q))
  return CR("Checkout par dono options hain, aap khud chunein:\nHome Delivery — apna address likhein. Cafe ki delivery aur charges cafe WhatsApp 0301-4112444 par confirm honge, main baghair confirm kiye promise nahi karunga.\nPickup — address nahi likhna parega. 45-Commercial Building, Mall Road, Near Anarkali, Lahore se le lein, chahein to pickup time bhi likh dein. Order kab ready hoga, cafe WhatsApp par confirm karega.\nDono par payment pehle online hai, COD nahi — account WhatsApp par milega, screenshot ke baad order confirm hoga.",
   [],CCHIPS.cart,[["Checkout","checkout.html?dest=cafe"]]);
 if(/(timing|\btime\b|khulta|\bband\b|\bopen\b|close|kab khul|hours)/.test(q))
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
 {const cafePart=cafePartialReply(raw,q); if(cafePart)return cafePart}
 if(/(\badd\b|daal|dal do|daalo|cart karo|cart kar|cart mein|shamil|mangwa|order kar do|\bkardo\b|\bkarde\b|bhej do|\bde do\b|rakh do)/.test(q)
    ||(/(chahiye|chaiye)/.test(q)&&(()=>{const z=parseCafeItems(raw);return z.found.length||z.ambiguous.length})())){
  const r=cafeAddReply(raw); if(r)return r}
 if(/(cart|basket|mera order|total kitna|kitna hua|bill)/.test(q))return cafeCartSummary();
 if(/(checkout|order kaise|how.*order|order.*how|order kar)/.test(q))
  return CR("Order 4 steps mein:\n1. Menu ya is chat se items cart mein add karein (cafe + restaurant ek cart mein aa sakte hain)\n2. Checkout par Home Delivery ya Pickup chunein, naam aur phone likhein (delivery ho to address bhi), aur chunein: Cafe WhatsApp 0301-4112444 ya Restaurant 0308-1112238\n3. 'Order on WhatsApp' dabayein — pura order ready milega\n4. Hum account WhatsApp par bhejenge — online payment aur screenshot ke baad order confirm hoga\nCOD nahi hai, aur pickup par bhi pehle online payment hai",
   [],CCHIPS.cart,[["Checkout","checkout.html?dest=cafe"]]);
 /* budget */
 const num=(q.match(/\b(\d{3,5})\b/)||[])[1];
 if(num&&/(andar|under|below|tak|budget|mein kya|me kya|max)/.test(q)){
  const b=+num,l=all.filter(i=>i.variants[0][1]<=b).sort((a,c)=>c.variants[0][1]-a.variants[0][1]);
  return l.length?CR(rs(b)+" ke andar "+l.length+" cafe items hain. Best ye rahe:\n"+
    l.slice(0,6).map((i,n)=>(n+1)+". "+cfmt(i)).join("\n")+
    "\n\n'2 wala add karo' ya 'pehle 3 add karo' bhi chalega.",l.slice(0,6),CCHIPS.food)
   :CR(rs(b)+" ke andar kuch nahi mila. Sab se sasta Nut Coated Brownie Rs. 160 hai.",
     [byId("cafe-nut-coated-brownie")],CCHIPS.food)}
 if(/(sasta|cheap|cheapest|kam price|budget)/.test(q)){
  const l=[...all].sort((a,c)=>a.variants[0][1]-c.variants[0][1]);
  return CR("Sab se budget-friendly:\n"+l.slice(0,6).map((i,n)=>(n+1)+". "+cfmt(i)).join("\n")+
   "\n\n'2 wala add karo' ya 'sab add karo' bhi chalega.",l.slice(0,6),CCHIPS.food)}
 /* latte questions: ALWAYS show hot and iced, never one confusing price */
 const parsed=parseCafeItems(raw);
 const latteListQ=/\blatte\b/.test(q)&&/(price|kitna|kitne|all|sab|menu|list|dikhao|batao)/.test(q)
  &&!parsed.found.length&&parsed.ambiguous.every(k=>k==="latte");
 if(parsed.ambiguous.length&&!parsed.found.length&&!latteListQ)return ambigReply(parsed.ambiguous,"",parsed.ambiguousDetails);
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
  return CR(text+"\n"+l.map((i,n)=>(n+1)+". "+cfmt(i)).join("\n")+
   "\n\n'2 wala add karo', 'pehle 2 add karo' ya 'sab add karo' — jo kahein, sirf wahi add hoga.",l,CCHIPS.food)}
 if(/(best|acha|achi|popular|famous|try kar|signature|pasand)/.test(q))
  return cafeRecommendReply(q+" recommend")||CR("Meri suggestion se shuru karein?",[],CCHIPS.home);
 if(parsed.found.length){
  const its=parsed.found.map(f=>f.it);
  return CR(its.map(i=>cfmt(i)+"\n"+(i.desc||"")).join("\n\n"),its,CCHIPS.food)}
 if(/(shukria|thanks|thank you)/.test(q))
  return CR("Khush aamdeed! Aur ek cup ho jaye?",[],CCHIPS.cart);
 return CR("Ye mujhe confirm nahi, aur maine cart mein kuch add bhi nahi kiya — main Fredez ke menu, prices, budget aur cart mein expert hoon.\nPura naam yaad na ho to aadha likh dein: 'cappu', 'espre', 'spanis latte', 'lotu' — photo dikha kar pooch lunga.\nTry karein: '3 items recommend karo' phir 'teenon add karo', '600 ke andar kya hai?', ya 'iced spanish large add karo'.\nCafe se direct baat: WhatsApp 0301-4112444",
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
 function openChat(){p.classList.add("open");renderCartBar();fab.setAttribute("aria-expanded","true");
  if(!greeted){greeted=true;
   botReply(CR("Assalam-o-Alaikum. Coffee, matcha ya kuch meetha?\nNaam likh dein, aadha bhi chalega. Hot ya iced, aap hi batayenge.",
    [],CCHIPS.home))}
  setTimeout(()=>document.getElementById("cafeChatInput")?.focus(),220)}
 fab.onclick=()=>p.classList.contains("open")
  ? (p.classList.remove("open"),renderCartBar(),fab.setAttribute("aria-expanded","false")) : openChat();
 document.getElementById("cafeChatClose").onclick=()=>{
  p.classList.remove("open");renderCartBar();fab.setAttribute("aria-expanded","false")};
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
