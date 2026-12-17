#!/usr/bin/env python3
"""Generate static HTML from data/menu.json. Run after editing menu: python3 tools/build.py"""
import json,html,re,pathlib
R=pathlib.Path(__file__).resolve().parent.parent
data=json.loads((R/'data/menu.json').read_text()); cats=data['categories']
for c in cats:
 for i in c['items']: i['id']=re.sub(r'[^a-z0-9]+','-',i['name'].lower()).strip('-')
(R/'assets/menu-data.js').write_text('window.MENU='+json.dumps(cats,ensure_ascii=False)+';\n')
E=html.escape; WA='https://wa.me/923081112238'
def card(i):
 rows=''
 for n,(label,price) in enumerate(i['variants']):
  if price is None: rows+=f'<div class="priceRow"><div class="price"><small>{E(label)}</small>Confirm price</div><a class="add" href="{WA}?text=Assalam-o-Alaikum!%20{E(i["name"])}%20ki%20price%20confirm%20karni%20hai." target="_blank" rel="noopener">WhatsApp</a></div>'
  else: rows+=f'<div class="priceRow"><div class="price"><small>{E(label)}</small>Rs. {price:,}</div><button class="add" data-add="{i["id"]}" data-variant="{n}">Add +</button></div>'
 tag=f'<span class="tag">{E(i["tag"])}</span>' if i.get('tag') else ''
 return f'<article class="card" data-search="{E((i["name"]+" "+i["desc"]).lower())}">{tag}<h3>{E(i["name"])}</h3><p>{E(i["desc"])}</p>{rows}</article>'
BOT='''<div class="bubble">Bhook lagi hai? Mujhse poochain!</div>
<button class="fab" id="botFab" aria-label="Chat with Deeky, the Fried Deek burger assistant">
<svg class="burgerBot" viewBox="0 0 100 100" role="img" aria-label="Animated burger assistant">
<path class="arm" d="M22 62 Q6 56 8 42" stroke="#ffc20e" stroke-width="6" fill="none" stroke-linecap="round"/>
<path d="M78 62 Q94 58 92 48" stroke="#ffc20e" stroke-width="6" fill="none" stroke-linecap="round"/>
<path d="M14 46 Q16 14 50 13 Q84 14 86 46 Z" fill="#e89a2e"/>
<g fill="#fff3cf"><ellipse cx="32" cy="26" rx="3" ry="1.6"/><ellipse cx="50" cy="20" rx="3" ry="1.6"/><ellipse cx="68" cy="27" rx="3" ry="1.6"/><ellipse cx="42" cy="33" rx="3" ry="1.6"/><ellipse cx="62" cy="35" rx="3" ry="1.6"/></g>
<path d="M10 48 Q20 58 30 49 Q40 59 50 50 Q60 59 70 49 Q82 58 90 48 L90 54 L10 54Z" fill="#57a639"/>
<rect x="13" y="55" width="74" height="9" rx="4" fill="#6b3410"/>
<path d="M14 65 L86 65 L74 76 L62 67 L50 78 L38 67 L26 75Z" fill="#ffc20e"/>
<path d="M15 74 Q50 88 85 74 L82 84 Q50 94 18 84Z" fill="#e89a2e"/>
<g class="eye"><circle cx="38" cy="42" r="5.5" fill="#fff"/><circle cx="38" cy="42" r="2.8" fill="#111"/></g>
<g class="eye"><circle cx="62" cy="42" r="5.5" fill="#fff"/><circle cx="62" cy="42" r="2.8" fill="#111"/></g>
<circle cx="29" cy="50" r="4" fill="#e2231a" opacity=".55"/><circle cx="71" cy="50" r="4" fill="#e2231a" opacity=".55"/>
</svg></button>
<div id="chatPanel" role="dialog" aria-label="Deeky chatbot"><div class="chatHead"><span>🍔 Deeky — Fried Deek Assistant</span><button id="chatClose" aria-label="Close chat">×</button></div>
<div id="chatLog"></div><div class="chips"><button data-chip="Deals dikhao">Deals</button><button data-chip="Zinger Burger ki price?">Zinger price</button><button data-chip="Sab se sasta kya hai?">Budget</button><button data-chip="Delivery kaise hogi?">Delivery</button><button data-chip="Recommend karo">Recommend</button></div>
<form class="chatForm" id="chatForm"><input id="chatInput" placeholder="Poochain… e.g. Tower Burger price" autocomplete="off"><button>Send</button></form></div>
<a class="fab" id="waFab" href="https://wa.me/923081112238?text=Assalam-o-Alaikum%20Fried%20Deek!" target="_blank" rel="noopener" aria-label="Chat on WhatsApp"><svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.2 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.4-.7-2.9-1.2-4.7-4.1-4.9-4.3-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1.1 2.2 1.4 2.5 1.6.3.1.5.1.7-.1l1-1.2c.2-.3.4-.2.7-.1l2.1 1c.3.2.5.3.6.4 0 .1 0 .7-.2 1.2z"/></svg></a>'''
schema={"@context":"https://schema.org","@type":"Restaurant","name":"Fried Deek","slogan":"flavor on your terms.","description":"Fried Deek — Premium Quality Foods. Burgers, wraps, wings, pizza deals and free home delivery.","url":"https://www.frieddeek.pk/","telephone":"+92-308-1112238","servesCuisine":["Fast Food","Burgers","Pizza"],"priceRange":"Rs. 50 - Rs. 3,050","hasMenu":"https://www.frieddeek.pk/menu.html","acceptsReservations":False,
"hasMenuSection":[{"@type":"MenuSection","name":c['name'],"hasMenuItem":[{"@type":"MenuItem","name":i['name'],"description":i['desc'],**({"offers":{"@type":"Offer","price":i['variants'][0][1],"priceCurrency":"PKR"}} if i['variants'][0][1] else {})} for i in c['items']]} for c in cats]}
def page(fn,title,desc,body,current=''):
 links=[('index.html','Home'),('menu.html','Menu'),('deals.html','Deals'),('about.html','About'),('reviews.html','Reviews'),('contact.html','Contact')]
 nav=''.join(f'<a href="{h}"{" aria-current=page" if h==current else ""}>{t}</a>' for h,t in links)
 canon='https://www.frieddeek.pk/'+('' if fn=='index.html' else fn)
 doc=f'''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title><meta name="description" content="{desc}"><link rel="canonical" href="{canon}">
<meta property="og:type" content="website"><meta property="og:title" content="{title}"><meta property="og:description" content="{desc}"><meta property="og:url" content="{canon}"><meta property="og:image" content="https://www.frieddeek.pk/images/hero-burger.svg"><meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#0d0d0f">
<link rel="icon" href="favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="assets/style.css">
<script type="application/ld+json">{json.dumps(schema,ensure_ascii=False)}</script></head><body>
<div class="topbar">FREE HOME DELIVERY · WhatsApp 0308-1112238 · 042-37244411</div>
<header><div class="wrap nav"><a class="logo" href="index.html">Fri<b>e</b>d <span>Deek</span><small>PREMIUM QUALITY FOODS</small></a>
<button class="menuBtn" aria-label="Open navigation">☰</button><nav>{nav}</nav><a class="cartlink" href="checkout.html">Cart (<span data-cart-count>0</span>)</a></div></header>
<main>{body}</main>
<footer><div class="wrap cols"><div><a class="logo" href="index.html">Fri<b>e</b>d <span>Deek</span></a><p>Premium Quality Foods. Flavor on your terms — burgers, pratha wraps, wings, pizza deals and free home delivery.</p></div>
<div><h3>Explore</h3><a href="menu.html">Full Menu</a><a href="deals.html">Deals</a><a href="about.html">About</a><a href="reviews.html">Reviews</a><a href="checkout.html">Order Online</a></div>
<div><h3>Order</h3><a href="{WA}" target="_blank" rel="noopener">WhatsApp: 0308-1112238</a><a href="tel:+924237244411">Call: 042-37244411</a><a href="contact.html">Contact us</a></div></div>
<div class="wrap"><p>© Fried Deek. Prices taken from the restaurant menu board; please confirm availability on WhatsApp.</p></div></footer>
{BOT}<script src="assets/menu-data.js"></script><script src="assets/app.js"></script></body></html>'''
 (R/fn).write_text(doc)
allitems=[i for c in cats for i in c['items']]; find=lambda n:next(i for i in allitems if i['name']==n)
featured=''.join(card(find(n)) for n in ['Zinger Burger','Tower Burger','Bihari Kabab Pratha','Korean Wings','Deal 3','Loaded Fries'])
page('index.html','Fried Deek | Burgers, Pizza Deals & Free Home Delivery — Order Online','Fried Deek Premium Quality Foods: Zinger and Tower burgers, Bihari Kabab Pratha, wings, pizza deals and free home delivery. Order online on WhatsApp 0308-1112238.',f'''
<div class="hero"><div class="wrap heroGrid"><div><div class="eyebrow">Premium Quality Foods</div><h1>Flavor<br>on <em>your</em><br><span class="red">terms.</span></h1>
<p class="lead">Crispy Zingers, loaded Tower Burgers, Bihari Kabab Pratha, wings and family pizza deals — made fresh at Fried Deek and delivered to your door, free.</p>
<div class="btns"><a class="btn" href="menu.html">Order from the Menu</a><a class="btn green" href="{WA}?text=Assalam-o-Alaikum%20Fried%20Deek!%20Order%20karna%20hai." target="_blank" rel="noopener">WhatsApp Order</a></div>
<div class="stats"><div><b>{len(allitems)}+</b><span>menu items</span></div><div><b>8</b><span>value deals</span></div><div><b>FREE</b><span>home delivery</span></div></div></div>
<div class="heroImg"><img src="images/hero-burger.svg" alt="Fried Deek double cheese burger on the restaurant's black, red and yellow packaging" width="430" height="525"></div></div></div>
<section><div class="wrap"><div class="eyebrow">Customer favourites</div><h2>Start with the legends</h2><p class="lead">Real items and prices from the Fried Deek menu board. Add to cart and send your order straight to our WhatsApp.</p><div class="grid">{featured}</div>
<div class="btns"><a class="btn yellow" href="menu.html">See the full menu</a><a class="btn ghost" href="deals.html">Today's deals</a></div></div></section>
<section class="alt"><div class="wrap grid2"><div class="heroImg"><img src="images/fried-deek-box.svg" alt="Fried Deek burger box — flavor on your terms" loading="lazy"></div>
<div><div class="eyebrow">How ordering works</div><h2>Three taps. Hot food.</h2><p class="lead">1. Pick your burgers, wraps or deals.<br>2. Add your name, phone and address at checkout.<br>3. Your complete order opens in WhatsApp — just press send.</p><p class="lead">Cash on Delivery. Questions? Tap Deeky, our burger assistant, or chat directly with the restaurant.</p><div class="btns"><a class="btn" href="checkout.html">Go to checkout</a></div></div></div></section>''','index.html')
menu_body='<section><div class="wrap"><div class="eyebrow">Fried Deek Menu</div><h1 style="font-size:clamp(2.4rem,6vw,4rem)">The full <em>menu</em></h1><p class="lead">Burgers, wraps, pratha, wings, fries, combos, deals and drinks — with prices from our menu board.</p><input class="search" id="menuSearch" type="search" placeholder="Search zinger, pizza, wings, pratha…" aria-label="Search menu">'
menu_body+='<div class="cats">'+''.join(f'<a href="#{c["id"]}">{E(c["name"])}</a>' for c in cats)+'</div>'
for c in cats: menu_body+=f'<div data-cat id="{c["id"]}"><div class="catHead"><span>●</span><h2>{E(c["name"])}</h2></div><div class="grid">' + ''.join(card(i) for i in c['items']) + '</div></div>'
menu_body+='</div></section>'
page('menu.html','Fried Deek Menu with Prices | Burgers, Wraps, Wings & Deals','Full Fried Deek menu with prices: Zinger Burger Rs. 380, Tower Burger, Bihari Kabab Pratha, Korean wings, loaded fries, combos, deals and drinks. Order on WhatsApp.',menu_body,'menu.html')
deals=[c for c in cats if c['id'] in ('deals','meals')]
b='<section><div class="wrap"><div class="eyebrow">Save more, eat more</div><h1 style="font-size:clamp(2.4rem,6vw,4rem)">Deals & <em>combos</em></h1><p class="lead">Eight value deals plus family and combo meals, exactly as printed on the menu board.</p>'
for c in deals: b+=f'<div class="catHead"><span>●</span><h2>{E(c["name"])}</h2></div><div class="grid">'+''.join(card(i) for i in c['items'])+'</div>'
page('deals.html','Fried Deek Deals | Pizza, Zinger & Family Deals with Prices','Fried Deek deals 1 to 8: pizza and zinger deals, Crown Crust deal, tortilla wrap deal, family meal and combos. Free home delivery, order on WhatsApp.',b+'</div></section>','deals.html')
page('about.html','About Fried Deek | Premium Quality Foods','About Fried Deek — Premium Quality Foods. Flavor on your terms: crispy burgers, pratha wraps, wings and pizza deals with free home delivery.',f'''
<section><div class="wrap grid2"><div><div class="eyebrow">Our story</div><h1 style="font-size:clamp(2.4rem,6vw,4rem)">Premium quality. <em>Your terms.</em></h1>
<p class="lead">Fried Deek is built on a simple promise printed on every box: <b>flavor on your terms.</b> Crispy fried chicken, juicy chapli and zinger burgers, desi Bihari Kabab Pratha, Korean and grilled wings, and pizza deals big enough for the whole family.</p>
<p class="lead">Whether it is a quick Patty Burger, a loaded Tower Burger, or Deal 5 with two large pizzas, the menu is made for every appetite and every budget — with free home delivery and ordering as easy as a WhatsApp message.</p>
<div class="notice">Our full address, opening hours and restaurant photos will be added here as soon as the owner confirms them — we would rather leave a space honest than publish a guess.</div></div>
<div class="heroImg"><img src="images/menu-board.svg" alt="The Fried Deek menu board with burgers, wraps, wings and deals" loading="lazy"></div></div></section>''','about.html')
page('reviews.html','Fried Deek Reviews | Share Your Experience','Tried Fried Deek? Share your real review on WhatsApp and help other food lovers. Genuine customer reviews will be published here.',f'''
<section><div class="wrap"><div class="eyebrow">Reviews</div><h1 style="font-size:clamp(2.4rem,6vw,4rem)">Your words, <em>not fake ones.</em></h1>
<p class="lead">This website is new, so we will not invent five-star reviews. Real customer reviews will appear here as they come in — and yours can be the first.</p>
<div class="grid"><div class="card"><h3>Review on WhatsApp</h3><p>Tell us what you ordered and how it tasted. With your permission, we will publish your name and review here.</p><a class="btn green" href="{WA}?text=Assalam-o-Alaikum!%20Mera%20Fried%20Deek%20review%3A%20" target="_blank" rel="noopener">Send a review</a></div>
<div class="card"><h3>Google reviews</h3><p>Once the Fried Deek Google Business Profile is verified, the direct Google review link will be added here.</p></div>
<div class="card"><h3>Something wrong?</h3><p>Cold fries or a missing drink? Message us directly and give the restaurant a chance to fix it.</p><a class="btn ghost" href="contact.html">Contact us</a></div></div></div></section>''','reviews.html')
page('contact.html','Contact Fried Deek | WhatsApp 0308-1112238, Free Home Delivery','Contact Fried Deek for free home delivery and orders: WhatsApp 0308-1112238 or call 042-37244411.',f'''
<section><div class="wrap"><div class="eyebrow">Contact</div><h1 style="font-size:clamp(2.4rem,6vw,4rem)">Talk to <em>Fried Deek</em></h1>
<div class="grid"><div class="card"><h3>WhatsApp orders & chat</h3><p>Fastest way to order, confirm your delivery area, or ask anything.</p><h3>0308-1112238</h3><a class="btn green" href="{WA}?text=Assalam-o-Alaikum%20Fried%20Deek!" target="_blank" rel="noopener">Chat now</a></div>
<div class="card"><h3>Call the restaurant</h3><p>Landline for orders and enquiries.</p><h3>042-37244411</h3><a class="btn" href="tel:+924237244411">Call now</a></div>
<div class="card"><h3>Free Home Delivery</h3><p>Free home delivery is advertised on our packaging. Please confirm your area on WhatsApp before ordering.</p></div></div>
<div class="notice" style="margin-top:22px">Address, Google Maps location and opening hours: to be confirmed by the owner and added here.</div></div></section>''','contact.html')
page('checkout.html','Order Online | Fried Deek Checkout','Complete your Fried Deek order and send it directly to the restaurant on WhatsApp. Cash on Delivery and free home delivery.','''
<section><div class="wrap grid2" style="align-items:start"><div><div class="eyebrow">Checkout</div><h1 style="font-size:clamp(2.2rem,5vw,3.4rem)">Your <em>order</em></h1><div id="cartItems"></div>
<div class="total"><span>Total</span><span id="cartTotal">Rs. 0</span></div><p class="lead">Delivery: Free Home Delivery as advertised — the restaurant will confirm your area on WhatsApp.</p></div>
<form id="orderForm" class="card"><h2>Delivery details</h2>
<label for="name">Your name</label><input id="name" name="name" required autocomplete="name">
<label for="phone">Phone number</label><input id="phone" name="phone" required type="tel" autocomplete="tel" placeholder="03xx-xxxxxxx">
<label for="address">Full delivery address</label><textarea id="address" name="address" required rows="3"></textarea>
<label for="notes">Notes (optional)</label><textarea id="notes" name="notes" rows="2" placeholder="Spicy kam, drink flavour, landmark…"></textarea>
<p><b>Payment:</b> Cash on Delivery</p><button class="btn green" type="submit" style="justify-content:center">Order on WhatsApp →</button>
<p><small>Pressing this opens WhatsApp with your complete order written for you. Nothing is charged online.</small></p></form></div></section>''')
page('404.html','Page Not Found | Fried Deek','This Fried Deek page could not be found. Browse the menu or order on WhatsApp.','<section><div class="wrap"><h1>404 — <em>still hungry?</em></h1><p class="lead">That page is not on the menu.</p><div class="btns"><a class="btn" href="menu.html">See the real menu</a><a class="btn ghost" href="index.html">Home</a></div></div></section>')
pages=['','menu.html','deals.html','about.html','reviews.html','contact.html','checkout.html']
(R/'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+'\n'.join(f'<url><loc>https://www.frieddeek.pk/{p}</loc></url>' for p in pages)+'\n</urlset>\n')
(R/'robots.txt').write_text('User-agent: *\nAllow: /\nSitemap: https://www.frieddeek.pk/sitemap.xml\n')
(R/'favicon.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="20" fill="#0d0d0f"/><path d="M14 46Q16 14 50 13Q84 14 86 46Z" fill="#e89a2e"/><rect x="12" y="52" width="76" height="10" rx="5" fill="#e2231a"/><path d="M14 66L86 66L70 80L55 69L42 81L28 69Z" fill="#ffc20e"/><path d="M16 78Q50 92 84 78L80 88Q50 97 20 88Z" fill="#e89a2e"/></svg>')
print(len(allitems),'items',[(c['name'],len(c['items'])) for c in cats])
