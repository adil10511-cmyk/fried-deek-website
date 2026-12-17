#!/usr/bin/env python3
"""Generate the Fried Deek static site from data/menu.json.

EDIT MENU HERE -> data/menu.json  (names, variants/prices, descriptions, image paths)
Then run:  python3 tools/build.py
Real food photos: drop images/items/<item-id>.webp in (see IMAGE-PROMPTS.md);
until then each card falls back to its designed category illustration.
Menu text is rendered into static HTML so Google can read it.
"""
import json, html, pathlib
R = pathlib.Path(__file__).resolve().parent.parent
data = json.loads((R / 'data/menu.json').read_text()); cats = data['categories']
BASE = 'https://fried-deek-website.vercel.app'
ADDRESS = 'Branch No.1, 45-Commercial Building, Mall Road, Near Anarkali, Lahore'
WA = 'https://wa.me/923081112238'; E = html.escape
for c in cats:
    for i in c['items']: i['_cat'] = c['id']
(R / 'assets/menu-data.js').write_text('window.MENU=' + json.dumps(cats, ensure_ascii=False) + ';\n')

def card(i):
    """One menu card: image (webp -> illustrated fallback), name, description,
    size selector when there are variants, price, Add to Cart."""
    tag = f'<span class="tag">{E(i["tag"])}</span>' if i.get('tag') else ''
    img = (f'<div class="cardImg"><img src="{i["image"]}" alt="{E(i["name"])} at Fried Deek" '
           f'loading="lazy" width="400" height="300" '
           f'onerror="this.onerror=null;this.src=\'{i["placeholder"]}\'">{tag}</div>')
    if i.get('comingSoon'):
        action = '<div class="priceRow"><div class="price"><small>Coming Soon</small>Rs. 000</div><button class="add" disabled>Coming Soon</button></div>'
    elif len(i['variants']) > 1:
        opts = ''.join(f'<option value="{n}">{E(l)} — Rs. {p:,}</option>' for n, (l, p) in enumerate(i['variants']))
        action = (f'<label class="sizeLbl">Size / option<select class="sizeSel" aria-label="{E(i["name"])} size">{opts}</select></label>'
                  f'<div class="priceRow"><div class="price" data-price>Rs. {i["variants"][0][1]:,}</div>'
                  f'<button class="add" data-add="{i["id"]}">Add to Cart</button></div>')
    else:
        l, p = i['variants'][0]
        action = f'<div class="priceRow"><div class="price"><small>{E(l)}</small>Rs. {p:,}</div><button class="add" data-add="{i["id"]}" data-variant="0">Add to Cart</button></div>'
    return (f'<article class="card tilt reveal" data-cat-id="{i["_cat"]}" '
            f'data-search="{E((i["name"]+" "+i["desc"]).lower())}">{img}'
            f'<div class="cardBody"><h3>{E(i["name"])}</h3><p>{E(i["desc"])}</p>{action}</div></article>')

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
<div id="chatLog"></div><div class="chips"><button data-chip="Meals aur combos dikhao">Meals</button><button data-chip="Zinger Burger ki price?">Zinger price</button><button data-chip="Sab se sasta kya hai?">Budget</button><button data-chip="Delivery kaise hogi?">Delivery</button><button data-chip="Recommend karo">Recommend</button></div>
<form class="chatForm" id="chatForm"><input id="chatInput" placeholder="Poochain… e.g. Tower Burger price" autocomplete="off"><button>Send</button></form></div>
<a class="fab" id="waFab" href="https://wa.me/923081112238?text=Assalam-o-Alaikum%20Fried%20Deek!" target="_blank" rel="noopener" aria-label="Chat on WhatsApp"><svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.2 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.4-.7-2.9-1.2-4.7-4.1-4.9-4.3-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1.1 2.2 1.4 2.5 1.6.3.1.5.1.7-.1l1-1.2c.2-.3.4-.2.7-.1l2.1 1c.3.2.5.3.6.4 0 .1 0 .7-.2 1.2z"/></svg></a>'''

# Animated fast-food background: SVG symbols + drifting pieces (transform/opacity only)
BG = '''<div class="bgfx" aria-hidden="true"><svg width="0" height="0" style="position:absolute"><defs>
<symbol id="i-burger" viewBox="0 0 100 100"><path d="M12 48Q15 14 50 12Q85 14 88 48Z" fill="#e89a2e"/><path d="M8 52Q20 64 32 53Q44 65 56 53Q68 65 80 53Q88 60 92 52L92 59L8 59Z" fill="#5da83c"/><rect x="12" y="62" width="76" height="10" rx="5" fill="#6b3410"/><path d="M14 76Q50 90 86 76L82 87Q50 97 18 87Z" fill="#e89a2e"/></symbol>
<symbol id="i-pizza" viewBox="0 0 100 100"><path d="M50 96L8 22Q50 4 92 22Z" fill="#f4b63f"/><path d="M8 22Q50 4 92 22L88 32Q50 16 12 32Z" fill="#d98a2b"/><circle cx="38" cy="38" r="8" fill="#b91c12"/><circle cx="64" cy="34" r="8" fill="#b91c12"/><circle cx="50" cy="62" r="7" fill="#b91c12"/></symbol>
<symbol id="i-fries" viewBox="0 0 100 100"><g fill="#f6c453"><rect x="26" y="8" width="9" height="46" rx="3" transform="rotate(-12 30 30)"/><rect x="44" y="4" width="9" height="50" rx="3"/><rect x="62" y="8" width="9" height="46" rx="3" transform="rotate(12 66 30)"/></g><path d="M18 42Q50 58 82 42L74 94Q50 102 26 94Z" fill="#c8160f"/></symbol>
<symbol id="i-soda" viewBox="0 0 100 100"><rect x="58" y="2" width="7" height="34" rx="3" fill="#e2231a" transform="rotate(14 61 18)"/><path d="M26 28L74 28L68 96Q50 102 32 96Z" fill="#f4f4f6"/><path d="M29 46L71 46L68 96Q50 102 32 96Z" fill="#7a1a08"/><rect x="22" y="22" width="56" height="9" rx="4" fill="#ffc20e"/></symbol>
<symbol id="i-chicken" viewBox="0 0 100 100"><path d="M24 72Q6 38 34 18Q64 0 82 26Q96 52 70 74Q42 94 24 72Z" fill="#d98a2b"/><rect x="66" y="66" width="10" height="28" rx="5" fill="#fff3cf" transform="rotate(-35 71 80)"/><circle cx="84" cy="90" r="8" fill="#fff3cf"/></symbol>
</defs></svg>''' + ''.join(
    f'<span class="floaty" style="--x:{x}%;--y:{y}%;--s:{s}px;--d:{d}s;--dl:{dl}s;--o:{o}"><svg><use href="#i-{k}"/></svg></span>'
    for k, x, y, s, d, dl, o in [
        ('burger',4,12,74,26,0,.20),('pizza',88,8,66,30,-6,.18),('fries',14,72,58,24,-3,.16),
        ('soda',92,64,52,28,-10,.16),('chicken',76,36,60,25,-14,.14),('pizza',30,4,44,32,-8,.12),
        ('burger',64,84,56,27,-5,.14),('fries',46,90,42,23,-16,.12),('chicken',6,42,48,29,-12,.12),
        ('soda',36,58,38,31,-18,.10)]) + '<div class="sparkles"></div></div>'

schema = {"@context":"https://schema.org","@type":"Restaurant","name":"Fried Deek","slogan":"flavor on your terms.",
 "description":"Fried Deek — Premium Quality Foods, Lahore. Burgers, pizza, pratha wraps, wings, pasta and free home delivery.",
 "url":BASE+"/","telephone":"+92-308-1112238","servesCuisine":["Fast Food","Burgers","Pizza"],
 "priceRange":"Rs. 50 - Rs. 2,900","hasMenu":BASE+"/menu.html","acceptsReservations":False,
 "address":{"@type":"PostalAddress","streetAddress":"Branch No.1, 45-Commercial Building, Mall Road, Near Anarkali","addressLocality":"Lahore","addressCountry":"PK"},
 "hasMenuSection":[{"@type":"MenuSection","name":c['name'],"hasMenuItem":[
   {"@type":"MenuItem","name":i['name'],"description":i['desc'],
    **({"offers":{"@type":"Offer","price":i['variants'][0][1],"priceCurrency":"PKR"}} if i['variants'][0][1] else {})}
   for i in c['items']]} for c in cats]}

def page(fn, title, desc, body, current=''):
    links = [('index.html','Home'),('menu.html','Menu'),('deals.html','Meals & Combos'),('about.html','About'),('reviews.html','Reviews'),('contact.html','Contact')]
    nav = ''.join(f'<a href="{h}"{" aria-current=page" if h==current else ""}>{t}</a>' for h, t in links)
    canon = BASE + '/' + ('' if fn == 'index.html' else fn)
    doc = f'''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title><meta name="description" content="{desc}"><link rel="canonical" href="{canon}">
<meta property="og:type" content="website"><meta property="og:title" content="{title}"><meta property="og:description" content="{desc}"><meta property="og:url" content="{canon}"><meta property="og:image" content="{BASE}/images/hero.svg"><meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#1c0705">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo:wght@600;800;900&family=Inter:wght@400;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/style.css">
<script type="application/ld+json">{json.dumps(schema, ensure_ascii=False)}</script></head><body>
<div id="loader" aria-hidden="true"><div class="loaderBurger"><svg><use href="#i-burger"/></svg></div><span>Fried Deek</span></div>
{BG}
<div class="topbar">FREE HOME DELIVERY · Mall Road, Lahore · WhatsApp 0308-1112238</div>
<header><div class="wrap nav"><a class="logo" href="index.html">Fri<b>e</b>d <span>Deek</span><small>PREMIUM QUALITY FOODS</small></a>
<button class="menuBtn" aria-label="Open navigation">☰</button><nav>{nav}</nav><a class="cartlink" id="cartLink" href="checkout.html">Cart (<span data-cart-count>0</span>)</a></div></header>
<main>{body}</main>
<footer><div class="wrap cols"><div><a class="logo" href="index.html">Fri<b>e</b>d <span>Deek</span></a><p>Premium Quality Foods. Flavor on your terms — burgers, pizza, pratha wraps, wings, pasta and free home delivery.</p><p>{ADDRESS}</p></div>
<div><h3>Explore</h3><a href="menu.html">Full Menu</a><a href="deals.html">Meals &amp; Combos</a><a href="about.html">About</a><a href="reviews.html">Reviews</a><a href="checkout.html">Order Online</a></div>
<div><h3>Order</h3><a href="{WA}" target="_blank" rel="noopener">WhatsApp: 0308-1112238</a><a href="tel:+924237244411">Call: 042-37244411</a><a href="contact.html">Contact us</a></div></div>
<div class="wrap"><p>© Fried Deek. Prices taken from the restaurant menu; please confirm availability on WhatsApp. Website by Adil — portfolio project.</p></div></footer>
{BOT}<script src="assets/menu-data.js"></script><script src="assets/app.js"></script></body></html>'''
    (R / fn).write_text(doc)

allitems = [i for c in cats for i in c['items']]
find = lambda n: next(i for i in allitems if i['name'] == n)
featured = ''.join(card(find(n)) for n in ['Zinger Burger','Crown Crust','Tower Burger','Bihari Kabab Pratha','Family Meal','Loaded Fries'])
page('index.html','Fried Deek Lahore | Burgers, Pizza & Free Home Delivery — Order Online',
 'Fried Deek Premium Quality Foods, Mall Road Lahore: Zinger and Tower burgers, Crown Crust pizza, Bihari Kabab Pratha, wings, pasta and free home delivery. Order on WhatsApp 0308-1112238.', f'''
<div class="hero"><div class="wrap heroGrid"><div><div class="eyebrow">Premium Quality Foods · Lahore</div><h1>Flavor<br>on <em>your</em><br><span class="red">terms.</span></h1>
<p class="lead">Crispy Zingers, Crown Crust pizza, Bihari Kabab Pratha, wings and a Family Meal for the whole table — made fresh at Fried Deek and delivered free.</p>
<div class="btns"><a class="btn" href="menu.html">Order from the Menu</a><a class="btn green" href="{WA}?text=Assalam-o-Alaikum%20Fried%20Deek!%20Order%20karna%20hai." target="_blank" rel="noopener">WhatsApp Order</a></div>
<div class="stats"><div><b>{len(allitems)}</b><span>menu items</span></div><div><b>14</b><span>pizzas</span></div><div><b>FREE</b><span>home delivery</span></div></div></div>
<div class="heroImg tilt"><img src="images/hero.svg" alt="Fried Deek burger, fries and drink illustration" width="600" height="450"></div></div></div>
<section><div class="wrap"><div class="eyebrow">Customer favourites</div><h2>Start with the legends</h2><p class="lead">Real items and prices from the Fried Deek menu. Add to cart and send your order straight to WhatsApp.</p><div class="grid">{featured}</div>
<div class="btns"><a class="btn yellow" href="menu.html">See the full menu</a><a class="btn ghost" href="deals.html">Meals &amp; Combos</a></div></div></section>
<section class="alt"><div class="wrap grid2"><div class="heroImg tilt"><img src="images/placeholders/pizza.svg" alt="Fried Deek pizza illustration" loading="lazy"></div>
<div><div class="eyebrow">How ordering works</div><h2>Three taps. Hot food.</h2><p class="lead">1. Pick your burgers, pizza or meals.<br>2. Add your name, phone and address at checkout.<br>3. Your complete order opens in WhatsApp — just press send.</p><p class="lead">Cash on Delivery. Questions? Tap Deeky, our burger assistant, or chat directly with the restaurant.</p><div class="btns"><a class="btn" href="checkout.html">Go to checkout</a></div></div></div></section>''', 'index.html')

menu_body = '''<section><div class="wrap"><div class="eyebrow">Fried Deek Menu</div><h1 style="font-size:clamp(2.4rem,6vw,4rem)">The full <em>menu</em></h1><p class="lead">Burgers, pizza, wraps, wings, fries, pasta, sandwiches, meals and drinks — with prices from our menu.</p><input class="search" id="menuSearch" type="search" placeholder="Search zinger, crown crust, wings, pratha…" aria-label="Search menu">'''
menu_body += '<div class="cats" role="tablist"><button class="tab active" data-filter="all">All</button>' + ''.join(
    f'<button class="tab" data-filter="{c["id"]}">{E(c["name"])}</button>' for c in cats) + '</div>'
for c in cats:
    menu_body += (f'<div data-cat data-cat-section="{c["id"]}" id="{c["id"]}"><div class="catHead"><span>●</span><h2>{E(c["name"])}</h2></div>'
                  '<div class="grid">' + ''.join(card(i) for i in c['items']) + '</div></div>')
page('menu.html','Fried Deek Menu with Prices | Burgers, Pizza, Wings & Pasta — Lahore',
 'Full Fried Deek menu with prices: Zinger Burger Rs. 390, Crown Crust pizza, Family Meal Rs. 2,900, Bihari Kabab Pratha, wings, pasta, sandwiches and drinks. Order on WhatsApp.',
 menu_body + '</div></section>', 'menu.html')

b = '<section><div class="wrap"><div class="eyebrow">Save more, eat more</div><h1 style="font-size:clamp(2.4rem,6vw,4rem)">Meals & <em>combos</em></h1><p class="lead">The Family Meal, WOW Meal and combos — exactly as printed on the menu.</p>'
for c in [c for c in cats if c['id'] in ('meals','coming-soon')]:
    b += f'<div class="catHead"><span>●</span><h2>{E(c["name"])}</h2></div><div class="grid">' + ''.join(card(i) for i in c['items']) + '</div>'
page('deals.html','Fried Deek Meals & Combos | Family Meal Rs. 2,900, WOW Meal, Combos',
 'Fried Deek Family Meal Rs. 2,900, WOW Meal, Combo-1 and Combo-2 in Lahore. Free home delivery, order on WhatsApp.', b + '</div></section>', 'deals.html')

page('about.html','About Fried Deek | Premium Quality Foods, Mall Road Lahore',
 'About Fried Deek — Premium Quality Foods at Mall Road, Near Anarkali, Lahore. Flavor on your terms: burgers, pizza, pratha wraps and wings.', f'''
<section><div class="wrap grid2"><div><div class="eyebrow">Our story</div><h1 style="font-size:clamp(2.4rem,6vw,4rem)">Premium quality. <em>Your terms.</em></h1>
<p class="lead">Fried Deek is built on a simple promise: <b>flavor on your terms.</b> Crispy fried chicken, juicy chapli and zinger burgers, desi Bihari Kabab Pratha, Korean and grilled wings, fourteen pizzas, pasta and sandwiches.</p>
<p class="lead">Whether it is a quick Patty Burger, a loaded Crown Crust, or the Family Meal for everyone, the menu is made for every appetite and every budget — with free home delivery and ordering as easy as a WhatsApp message.</p>
<div class="notice"><b>Find us:</b> {ADDRESS}<br>WhatsApp 0308-1112238 · Call 042-37244411</div></div>
<div class="heroImg tilt"><img src="images/placeholders/burgers.svg" alt="Fried Deek burger illustration" loading="lazy"></div></div></section>''', 'about.html')

page('reviews.html','Fried Deek Reviews | Share Your Experience',
 'Tried Fried Deek? Share your real review on WhatsApp. Genuine customer reviews will be published here.', f'''
<section><div class="wrap"><div class="eyebrow">Reviews</div><h1 style="font-size:clamp(2.4rem,6vw,4rem)">Your words, <em>not fake ones.</em></h1>
<p class="lead">We will not invent five-star reviews. Real customer reviews will appear here as they come in — and yours can be the first.</p>
<div class="grid"><div class="card tilt reveal"><div class="cardBody"><h3>Review on WhatsApp</h3><p>Tell us what you ordered and how it tasted. With your permission, we will publish your name and review here.</p><a class="btn green" href="{WA}?text=Assalam-o-Alaikum!%20Mera%20Fried%20Deek%20review%3A%20" target="_blank" rel="noopener">Send a review</a></div></div>
<div class="card tilt reveal"><div class="cardBody"><h3>Google reviews</h3><p>Once a Google Business Profile is verified, the direct Google review link will be added here.</p></div></div>
<div class="card tilt reveal"><div class="cardBody"><h3>Something wrong?</h3><p>Cold fries or a missing drink? Message us directly and give the restaurant a chance to fix it.</p><a class="btn ghost" href="contact.html">Contact us</a></div></div></div></div></section>''', 'reviews.html')

page('contact.html','Contact Fried Deek Lahore | WhatsApp 0308-1112238, Free Home Delivery',
 'Contact Fried Deek, Mall Road Near Anarkali Lahore: WhatsApp 0308-1112238 or call 042-37244411 for free home delivery.', f'''
<section><div class="wrap"><div class="eyebrow">Contact</div><h1 style="font-size:clamp(2.4rem,6vw,4rem)">Talk to <em>Fried Deek</em></h1>
<div class="grid"><div class="card tilt reveal"><div class="cardBody"><h3>WhatsApp orders &amp; chat</h3><p>Fastest way to order or confirm your delivery area.</p><h3>0308-1112238</h3><a class="btn green" href="{WA}?text=Assalam-o-Alaikum%20Fried%20Deek!" target="_blank" rel="noopener">Chat now</a></div></div>
<div class="card tilt reveal"><div class="cardBody"><h3>Call the restaurant</h3><p>Landline for orders and enquiries.</p><h3>042-37244411</h3><a class="btn" href="tel:+924237244411">Call now</a></div></div>
<div class="card tilt reveal"><div class="cardBody"><h3>Visit us</h3><p>{ADDRESS}</p><p>Free Home Delivery — please confirm your area on WhatsApp.</p></div></div></div></div></section>''', 'contact.html')

page('checkout.html','Order Online | Fried Deek Checkout',
 'Complete your Fried Deek order and send it directly on WhatsApp. Cash on Delivery and free home delivery.', '''
<section><div class="wrap grid2" style="align-items:start"><div><div class="eyebrow">Checkout</div><h1 style="font-size:clamp(2.2rem,5vw,3.4rem)">Your <em>order</em></h1><div id="cartItems"></div>
<div class="total"><span>Total</span><span id="cartTotal">Rs. 0</span></div><p class="lead">Delivery: Free Home Delivery — the restaurant will confirm your area on WhatsApp.</p></div>
<form id="orderForm" class="card"><div class="cardBody"><h2>Delivery details</h2>
<label for="name">Your name</label><input id="name" name="name" required autocomplete="name">
<label for="phone">Phone number</label><input id="phone" name="phone" required type="tel" autocomplete="tel" placeholder="03xx-xxxxxxx">
<label for="address">Full delivery address</label><textarea id="address" name="address" required rows="3"></textarea>
<label for="notes">Notes (optional)</label><textarea id="notes" name="notes" rows="2" placeholder="Spicy kam, drink flavour, landmark…"></textarea>
<p><b>Payment:</b> Cash on Delivery</p><button class="btn green" type="submit" style="justify-content:center">Order on WhatsApp →</button>
<p><small>Pressing this opens WhatsApp with your complete order written for you. Nothing is charged online.</small></p></div></form></div></section>
<div id="success" aria-hidden="true"><div class="successCard"><div class="successTick">✓</div><h2>Order ready!</h2><p>WhatsApp khul raha hai — bas <b>Send</b> dabayein. 🍔</p></div></div>''')

page('404.html','Page Not Found | Fried Deek','This Fried Deek page could not be found. Browse the menu or order on WhatsApp.',
 '<section><div class="wrap"><h1>404 — <em>still hungry?</em></h1><p class="lead">That page is not on the menu.</p><div class="btns"><a class="btn" href="menu.html">See the real menu</a><a class="btn ghost" href="index.html">Home</a></div></div></section>')

pages = ['','menu.html','deals.html','about.html','reviews.html','contact.html','checkout.html']
(R/'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + '\n'.join(f'<url><loc>{BASE}/{p}</loc></url>' for p in pages) + '\n</urlset>\n')
(R/'robots.txt').write_text(f'User-agent: *\nAllow: /\nSitemap: {BASE}/sitemap.xml\n')
print(len(allitems), 'items', [(c['name'], len(c['items'])) for c in cats])
