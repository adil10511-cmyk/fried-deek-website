#!/usr/bin/env python3
"""Fredez Cafe page + shared social icons + the cafe entry on the home page.

Imported by tools/build.py — cafe.html is GENERATED, never hand-edit it.
Edit the cafe menu in data/cafe-menu.json, the look in assets/cafe.css,
the cafe assistant in assets/cafe.js, then run: python3 tools/build.py
"""
import json, html
E = html.escape
BASE = 'https://fried-deek-website.vercel.app'
ADDRESS = '45-Commercial Building, Mall Road, Near Anarkali, Lahore'
CAFE_WA = 'https://wa.me/923014112444'      # cafe cell +92 301 4112444
REST_WA = 'https://wa.me/923081112238'      # restaurant WhatsApp
IG_REST = 'https://www.instagram.com/frieddeek'
IG_CAFE = 'https://www.instagram.com/fredezcafe'
FB = 'https://www.facebook.com/share/1JJBD2idUE/'
MAPS = 'https://www.google.com/maps/search/?api=1&query=Fried%20Deek%2C%2045-Commercial%20Building%2C%20Mall%20Road%2C%20Near%20Anarkali%2C%20Lahore'

_IG = ('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" '
       'stroke-linecap="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/>'
       '<circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".6" fill="currentColor"/></svg>')
_FB = ('<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14 8h3V4.5h-3c-2.2 0-4 1.8-4 4V11H7v3.5h3V21h3.5v-6.5h3l.5-3.5h-3.5V8.7c0-.4.3-.7.5-.7z"/></svg>')
WA_ICON = ('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.2 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.4-.7-2.9-1.2-4.7-4.1-4.9-4.3-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1.1 2.2 1.4 2.5 1.6.3.1.5.1.7-.1l1-1.2c.2-.3.4-.2.7-.1l2.1 1c.3.2.5.3.6.4 0 .1 0 .7-.2 1.2z"/></svg>')
CUP = ('<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">'
       '<path d="M10 20h24v7c0 7-5 11-12 11S10 34 10 27z"/><path d="M34 22h3a6 6 0 0 1 0 12h-4"/>'
       '<path d="M8 43h28"/></svg>')

def socials(which):
    """Social links with SVG icons. which='restaurant' | 'cafe'"""
    rows = ([(IG_REST, _IG, 'Instagram · @frieddeek'), (FB, _FB, 'Facebook')]
            if which == 'restaurant' else
            [(IG_CAFE, _IG, 'Instagram · @fredezcafe'), (FB, _FB, 'Facebook'),
             (IG_REST, _IG, 'Fried Deek · @frieddeek')])
    return ('<div class="socials">' + ''.join(
        f'<a class="social" href="{h}" target="_blank" rel="noopener" aria-label="{E(t)}">{icon}<span>{E(t)}</span></a>'
        for h, icon, t in rows) + '</div>')

def cafe_home_section():
    """Elegant cafe strip for the restaurant home page (styles in style.css)."""
    return f'''
<section class="cafeHome" aria-label="Fredez Cafe"><div class="wrap cafeHomeGrid">
<div class="cafeHomeText"><div class="cafeEyebrow">Now pouring · A Project by Fried Deek</div>
<h2 class="cafeHomeTitle">Fredez <em>Cafe</em></h2>
<p class="cafeHomeLead">A Little Coffee, A Lot of Happiness. Slow down with a Spanish latte,
a matcha frappe or a warm brownie — our own quiet corner, right here at Mall Road.</p>
<div class="cafeHomeChips"><span>Hot &amp; Iced Lattes</span><span>Matcha</span><span>Shakes</span><span>Pastry &amp; Desserts</span></div>
<div class="btns"><a class="cafeBtn" href="cafe.html" data-cafe-go>Enter the cafe <span aria-hidden="true">→</span></a>
<a class="cafeBtn ghost" href="cafe.html#cafe-menu">Cafe menu &amp; prices</a></div></div>
<a class="cafeHomeImg tilt" href="cafe.html" data-cafe-go aria-label="Open Fredez Cafe">
<img src="images/cafe/hero-coffee.svg" alt="Fredez Cafe coffee with latte art" loading="lazy" width="800" height="600">
<span class="cafeSteam" aria-hidden="true"><i></i><i></i><i></i></span></a>
</div></section>'''

def cafe_pill():
    """Floating Fredez Cafe pill (home only). Sits ABOVE the WhatsApp button
    (bottom:88px vs WhatsApp top edge at 76px) and on the opposite side from
    Deeky, so the three floating controls never stack on mobile."""
    return (f'<a id="cafePill" href="cafe.html" data-cafe-go aria-label="Open Fredez Cafe">'
            f'<span class="cafePillSteam" aria-hidden="true"><i></i><i></i><i></i></span>'
            f'<span class="cafePillCup">{CUP}</span>'
            f'<span class="cafePillText"><b>Fredez Cafe</b><small>coffee · matcha · desserts</small></span></a>')

# ---------------------------------------------------------------- cafe page
LOGO = f'''<a class="cafeLogo" href="cafe.html" aria-label="Fredez Cafe home">
<span class="cafeLogoMark"><svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
<circle cx="32" cy="32" r="30" stroke="currentColor" stroke-width="1.4" opacity=".55"/>
<circle cx="32" cy="32" r="26" stroke="currentColor" stroke-width=".8" opacity=".35"/>
<g stroke="currentColor" stroke-width="2.1" stroke-linecap="round">
<path d="M18 28h24v6c0 7-5 11-12 11S18 41 18 34z"/><path d="M42 30h2.5a5.5 5.5 0 0 1 0 11H43"/>
<path d="M16 50h28"/></g>
<g stroke="currentColor" stroke-width="1.8" stroke-linecap="round" opacity=".8">
<path d="M25 23c-2-2.5 2-4 0-7"/><path d="M32 23c-2-2.5 2-4 0-7"/><path d="M39 23c-2-2.5 2-4 0-7"/></g>
</svg></span><span class="cafeLogoText"><b>FREDEZ</b><small>CAFE · BY FRIED DEEK</small></span></a>'''

# Calm background: drifting coffee beans + rising steam wisps, free-space only
BG = '''<div class="cafeBg" aria-hidden="true"><svg width="0" height="0" style="position:absolute"><defs>
<symbol id="i-bean" viewBox="0 0 100 100"><ellipse cx="50" cy="50" rx="30" ry="42" fill="#5a3822"/>
<path d="M50 10Q30 32 50 50Q70 68 50 90" fill="none" stroke="#2e1a0e" stroke-width="6" stroke-linecap="round"/></symbol>
<symbol id="i-cup" viewBox="0 0 100 100"><g fill="none" stroke="#a97c50" stroke-width="4" stroke-linecap="round">
<path d="M18 42h52v12c0 16-11 26-26 26S18 70 18 54z"/><path d="M70 46h5a11 11 0 0 1 0 22h-7"/><path d="M14 90h60"/></g></symbol>
</defs></svg>''' + ''.join(
    f'<span class="bean" style="--x:{x}%;--y:{y}%;--s:{s}px;--d:{d}s;--dl:{dl}s;--o:{o};--r:{r}deg"><svg><use href="#i-{k}"/></svg></span>'
    for k, x, y, s, d, dl, o, r in [
        ('bean',3,10,46,34,0,.20,-24),('bean',90,7,38,40,-8,.17,30),('cup',86,58,64,38,-14,.12,0),
        ('bean',7,68,34,36,-5,.15,18),('bean',70,88,42,42,-18,.13,-38),('bean',26,3,26,44,-11,.11,52),
        ('bean',94,36,28,37,-22,.12,-12),('cup',2,38,54,46,-26,.09,0),('bean',44,94,30,39,-16,.10,24)]) \
    + '<span class="steamWisp w1"></span><span class="steamWisp w2"></span><span class="steamWisp w3"></span></div>'

CHAT = f'''
<div id="cafeChatWrap">
<button id="cafeFab" aria-label="Chat with the Fredez Cafe assistant" aria-haspopup="dialog" aria-expanded="false">
<span class="cafeFabSteam" aria-hidden="true"><i></i><i></i><i></i></span>
<span class="cafeFabCup">{CUP}</span>
<span class="cafeFabText"><b>Ask Fredez</b><small>coffee assistant</small></span><i class="cafeOnline" aria-hidden="true"></i></button><a class="fab" id="waFab" href="{CAFE_WA}?text=Assalam-o-Alaikum%20Fredez%20Cafe!" target="_blank" rel="noopener" aria-label="Chat with Fredez Cafe on WhatsApp">{WA_ICON}</a>
</div>
<div id="cafePanel" role="dialog" aria-label="Fredez Cafe assistant">
<div class="cafeChatHead"><span class="cafeChatMark">{CUP}</span>
<span class="cafeChatTitle"><b>Fredez</b><small><i class="onlineDot"></i>Cafe Assistant · Online</small></span>
<span class="cafeChatActions"><button id="cafeChatClear" title="Clear chat" aria-label="Clear chat">↺</button>
<button id="cafeChatClose" aria-label="Minimize chat">—</button></span></div>
<div id="cafeChatLog" aria-live="polite"></div><div class="cafeChips" id="cafeChatChips"></div>
<form class="cafeChatForm" id="cafeChatForm"><input id="cafeChatInput" placeholder="Iced Spanish large add karo…" autocomplete="off" aria-label="Message the cafe assistant"><button aria-label="Send message">➤</button></form>
<div class="cafeChatFoot">Trained on the Fredez menu · Cafe WhatsApp 0301-4112444</div></div>
'''

def _card(i, cat):
    tag = f'<span class="tag">{E(i["tag"])}</span>' if i.get('tag') else ''
    temp = {'hot-coffee': 'Hot', 'specialty-lattes': 'Hot', 'iced-latte': 'Iced'}.get(cat['id'], '')
    if temp and temp.lower() in i['name'].lower(): temp = ''  # naam mein Hot/Iced hai to badge dobara nahi
    temp = f'<span class="temp {"iced" if temp == "Iced" else "hot"}">{temp}</span>' if temp else ''
    img = (f'<div class="cardImg"><img src="{i["image"]}" alt="{E(i["name"])} at Fredez Cafe" '
           f'loading="lazy" width="800" height="600">{tag}{temp}</div>')
    if len(i['variants']) > 1:
        opts = ''.join(f'<option value="{n}">{E(l)} — Rs. {p:,}</option>' for n, (l, p) in enumerate(i['variants']))
        action = (f'<label class="sizeLbl">Size<select class="sizeSel" aria-label="{E(i["name"])} size">{opts}</select></label>'
                  f'<div class="priceRow"><div class="price" data-price>Rs. {i["variants"][0][1]:,}</div>'
                  f'<button class="add" data-add="{i["id"]}">Add to Cart</button></div>')
    else:
        l, p = i['variants'][0]
        action = (f'<div class="priceRow"><div class="price"><small>{E(l)}</small>Rs. {p:,}</div>'
                  f'<button class="add" data-add="{i["id"]}" data-variant="0">Add to Cart</button></div>')
    search = E((i['name'] + ' ' + i.get('printedName', '') + ' ' + cat['name'] + ' ' + i['desc']).lower())
    return (f'<article class="card tilt reveal" data-cat-id="{cat["id"]}" data-search="{search}">{img}'
            f'<div class="cardBody"><h3>{E(i["name"])}</h3><p>{E(i["desc"])}</p>{action}</div></article>')

def build_cafe(R, cafe):
    cats = cafe['categories']; info = cafe['cafe']
    title = 'Fredez Cafe Lahore | Coffee, Iced Lattes, Matcha & Desserts — Mall Road'
    desc = ('Fredez Cafe, a project by Fried Deek at Mall Road, Near Anarkali, Lahore. '
            'Espresso, Spanish and pistachio lattes hot or iced, matcha, shakes, mojitos and pastry. '
            'A Little Coffee, A Lot of Happiness. Order on WhatsApp 0301-4112444.')
    schema = {"@context": "https://schema.org", "@type": "CafeOrCoffeeShop", "name": "Fredez Cafe",
              "slogan": info['tagline'], "description": desc, "url": BASE + "/cafe.html",
              "telephone": "+92-301-4112444", "servesCuisine": ["Coffee", "Cafe", "Desserts"],
              "priceRange": "Rs. 160 - Rs. 1,040", "hasMenu": BASE + "/cafe.html#cafe-menu",
              "sameAs": [IG_CAFE, FB],
              "parentOrganization": {"@type": "Restaurant", "name": "Fried Deek", "url": BASE + "/"},
              "address": {"@type": "PostalAddress",
                          "streetAddress": "45-Commercial Building, Mall Road, Near Anarkali",
                          "addressLocality": "Lahore", "addressCountry": "PK"},
              "hasMenuSection": [{"@type": "MenuSection", "name": c['name'], "hasMenuItem": [
                  {"@type": "MenuItem", "name": i['name'], "description": i['desc'],
                   "offers": {"@type": "Offer", "price": i['variants'][0][1], "priceCurrency": "PKR"}}
                  for i in c['items']]} for c in cats]}
    menu = ('<div class="cats" role="tablist"><button class="tab active" data-filter="all">All</button>' + ''.join(
        f'<button class="tab" data-filter="{c["id"]}">{E(c["name"])}</button>' for c in cats) + '</div>')
    for c in cats:
        menu += (f'<div data-cat data-cat-section="{c["id"]}" id="{c["id"]}">'
                 f'<div class="catHead"><span aria-hidden="true">✦</span><h3>{E(c["name"])}</h3><i></i></div>'
                 '<div class="grid">' + ''.join(_card(i, c) for i in c['items']) + '</div></div>')
    gallery = ''.join(
        f'<figure class="galItem reveal"><img src="images/cafe/{f}.svg" alt="{E(a)} at Fredez Cafe" loading="lazy" width="800" height="600"><figcaption>{E(a)}</figcaption></figure>'
        for f, a in [('latte-art', 'Latte art'), ('iced-latte', 'Iced lattes'), ('matcha', 'Matcha'),
                     ('shake', 'Shakes'), ('mojito', 'Mojitos'), ('donut', 'Donuts'),
                     ('brownie', 'Brownies'), ('cheesecake', 'NY Cheese Cake')])
    doc = f'''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title><meta name="description" content="{desc}"><link rel="canonical" href="{BASE}/cafe.html">
<noscript><style>#loader{{display:none!important}}.reveal{{opacity:1!important;transform:none!important}}</style></noscript>
<meta property="og:type" content="website"><meta property="og:title" content="{title}"><meta property="og:description" content="{desc}"><meta property="og:url" content="{BASE}/cafe.html"><meta property="og:image" content="{BASE}/images/og-cafe.jpg"><meta property="og:image:type" content="image/jpeg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Fredez Cafe — coffee, iced lattes and matcha, Mall Road Lahore"><meta property="og:site_name" content="Fredez Cafe"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{title}"><meta name="twitter:description" content="{desc}"><meta name="twitter:image" content="{BASE}/images/og-cafe.jpg"><meta name="theme-color" content="#241408">
<link rel="icon" href="cafe-favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,500;0,700;0,800;1,500&family=Inter:wght@400;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/cafe.css">
<script type="application/ld+json">{json.dumps(schema, ensure_ascii=False)}</script></head>
<body data-site="cafe">
<div id="loader" aria-hidden="true"><div class="loaderCup"><span class="loaderSteam"><i></i><i></i><i></i></span>
<svg viewBox="0 0 80 64" aria-hidden="true"><defs><clipPath id="cupClip"><path d="M14 10h44v14c0 16-9 26-22 26S14 40 14 24z"/></clipPath></defs>
<g clip-path="url(#cupClip)"><rect class="coffeeFill" x="10" y="6" width="52" height="50"/></g>
<g fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round">
<path d="M14 10h44v14c0 16-9 26-22 26S14 40 14 24z"/><path d="M58 15h4a10 10 0 0 1 0 20h-6"/><path d="M10 58h52"/></g></svg></div>
<span class="loaderName">FREDEZ <small>CAFE</small></span></div>
{BG}
<header><div class="wrap nav">{LOGO}
<button class="menuBtn" aria-label="Open navigation">☰</button>
<nav><a href="#cafe-menu">Menu</a><a href="#about">About</a><a href="#gallery">Gallery</a><a href="#visit">Visit</a>
<a class="backRest" href="index.html">← Back to Restaurant</a></nav>
<a class="cartlink" id="cartLink" href="checkout.html?dest=cafe">Cart (<span data-cart-count>0</span>)</a></div>
<nav class="siteSwitch" aria-label="Restaurant or cafe"><a href="index.html">← 🍔 Fried Deek Restaurant</a><a class="on" href="cafe.html" aria-current="true">☕ Fredez Cafe</a></nav></header>
<main>
<section class="hero"><div class="wrap heroGrid">
<div class="heroText"><div class="eyebrow">A Project by Fried Deek · Mall Road, Lahore</div>
<h1>A Little Coffee,<br><em>A Lot of Happiness.</em></h1>
<p class="lead">Fredez is the quiet side of Fried Deek — slow lattes, cold matcha, thick shakes
and pastry still warm from the counter. Come for a cup, stay for the moment.</p>
<div class="btns"><a class="btn" href="#cafe-menu">Explore the menu</a>
<a class="btn green" href="{CAFE_WA}?text=Assalam-o-Alaikum%20Fredez%20Cafe!%20Order%20karna%20hai." target="_blank" rel="noopener">Order on WhatsApp</a></div>
<div class="heroMeta"><span><b>37</b> cafe items</span><span><b>Rs. 160</b> onwards</span><span><b>Hot · Iced</b> lattes</span></div></div>
<div class="heroImg tilt"><img src="images/cafe/hero-coffee.svg" alt="Fredez Cafe coffee" fetchpriority="high" width="800" height="600">
<span class="heroSteam" aria-hidden="true"><i></i><i></i><i></i></span>
<span class="heroBadge">Good Coffee<br><small>Better Moments</small></span></div>
</div></section>

<section id="cafe-menu"><div class="wrap">
<div class="sectionHead"><div class="eyebrow">The Fredez Menu</div><h2>Poured, whisked <em>&amp; baked</em></h2>
<p class="lead">Prices exactly as printed on the cafe menu. Flavoured lattes come hot, or iced in Medium and Large —
labelled clearly so your cart always has the right cup. Cafe and restaurant items can share one cart.</p></div>
<input class="search" id="menuSearch" type="search" placeholder="Search spanish, matcha, donut, mojito…" aria-label="Search the cafe menu"><div id="searchEmpty" class="notice" hidden>Is naam se koi cafe item nahi mila. Spelling check karein, ya <button type="button" id="searchClear">search clear karein</button>.</div>
{menu}
<div class="btns centre"><a class="btn" href="checkout.html?dest=cafe">Checkout · send to the cafe</a>
<a class="btn ghost" href="menu.html">Add Fried Deek food too</a></div>
</div></section>

<section id="about" class="alt"><div class="wrap aboutGrid">
<div class="heroImg tilt"><img src="images/cafe/latte-art.svg" alt="Latte art at Fredez Cafe" loading="lazy" width="800" height="600"></div>
<div><div class="eyebrow">Our story</div><h2>Every cup <em>tells a story</em></h2>
<blockquote class="printedAbout">“{E(info['about'])}”</blockquote>
<p class="lead">Fredez Cafe is a project by Fried Deek — Premium Quality Foods. The restaurant brings the
crunch; the cafe brings the calm. Same address, same care, a slower pace.</p>
<div class="btns"><a class="btn ghost" href="index.html">← Back to Restaurant</a></div></div>
</div></section>

<section id="gallery"><div class="wrap">
<div class="sectionHead"><div class="eyebrow">Gallery</div><h2>Moments, <em>by the cup</em></h2></div>
<div class="gallery">{gallery}</div></div></section>

<section id="visit" class="alt"><div class="wrap">
<div class="sectionHead"><div class="eyebrow">Location &amp; Contact</div><h2>Find your <em>quiet corner</em></h2></div>
<div class="grid infoGrid">
<div class="card reveal"><div class="cardBody"><h3>Visit us</h3><p>{ADDRESS}</p>
<p>Please call or WhatsApp to confirm today's timings — we would rather tell you the real hours than print a guess.</p><a class="btn ghost" href="{MAPS}" target="_blank" rel="noopener">Google Maps directions</a></div></div>
<div class="card reveal"><div class="cardBody"><h3>Cafe orders &amp; chat</h3><p class="bigNumber">0301-4112444</p>
<p>Cafe WhatsApp and cell. Restaurant: 0308-1112238 · Landline 042-37244411.</p>
<div class="btns"><a class="btn green" href="{CAFE_WA}?text=Assalam-o-Alaikum%20Fredez%20Cafe!" target="_blank" rel="noopener">WhatsApp the cafe</a>
<a class="btn ghost" href="tel:+923014112444">Call</a></div></div></div>
<div class="card reveal"><div class="cardBody"><h3>Follow along</h3>
<p>New drinks, pastry and cafe moments — first on Instagram.</p>{socials('cafe')}</div></div>
</div></div></section>
</main>
<footer><div class="wrap cols"><div>{LOGO}
<p>A Little Coffee, A Lot of Happiness. A project by Fried Deek — Premium Quality Foods.</p><p>{ADDRESS}</p>{socials('cafe')}</div>
<div><h3>Cafe</h3><a href="#cafe-menu">Menu &amp; prices</a><a href="#about">About</a><a href="#gallery">Gallery</a><a href="#visit">Visit us</a><a href="checkout.html?dest=cafe">Order online</a></div>
<div><h3>Fried Deek</h3><a href="index.html">← Back to Restaurant</a><a href="menu.html">Restaurant menu</a>
<a href="{CAFE_WA}" target="_blank" rel="noopener">Cafe WhatsApp: 0301-4112444</a>
<a href="{REST_WA}" target="_blank" rel="noopener">Restaurant: 0308-1112238</a><a href="tel:+924237244411">Call: 042-37244411</a></div></div>
<div class="wrap"><p>© Fredez Cafe · A Project by Fried Deek. Prices taken from the cafe menu; please confirm availability and timings on WhatsApp. Website by Adil — portfolio project.</p><p><small>Food and drink images are illustrative.</small></p></div></footer>
{CHAT}<script src="assets/menu-data.js"></script><script src="assets/app.js"></script><script src="assets/cafe.js"></script></body></html>'''
    (R / 'cafe.html').write_text(doc)
    return sum(len(c['items']) for c in cats)
