#!/usr/bin/env python3
"""Generate the Fried Deek static site from data/menu.json.

EDIT MENU HERE -> data/menu.json  (names, variants/prices, descriptions, image paths)
Then run:  python3 tools/build.py
Real food photos: drop images/items/<item-id>.webp in (see IMAGE-PROMPTS.md);
until then each card falls back to its designed category illustration.
Menu text is rendered into static HTML so Google can read it.
"""
import json, html, pathlib, datetime, sys, re
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from cafe_build import build_cafe, cafe_home_section, cafe_pill, socials, WA_ICON
R = pathlib.Path(__file__).resolve().parent.parent
data = json.loads((R / 'data/menu.json').read_text()); cats = data['categories']
cafe = json.loads((R / 'data/cafe-menu.json').read_text()); cafe_cats = cafe['categories']
BASE = 'https://fried-deek-website.vercel.app'
ADDRESS = 'Branch No.1, 45-Commercial Building, Mall Road, Near Anarkali, Lahore'
WA = 'https://wa.me/923081112238'; E = html.escape
MAPS = 'https://www.google.com/maps/search/?api=1&query=Fried%20Deek%2C%2045-Commercial%20Building%2C%20Mall%20Road%2C%20Near%20Anarkali%2C%20Lahore'
# Pakki Directions (destination pehle se bhara hua) + Google profile (reviews wahin)
DIRECTIONS = 'https://www.google.com/maps/dir/?api=1&destination=Fried%20Deek%2C%2045-Commercial%20Building%2C%20Mall%20Road%2C%20Near%20Anarkali%2C%20Lahore'
# Timings Adil ne confirm kein 2026-12-20: restaurant 11am-1am, delivery 4pm-1am.
# Google par 4pm-1am delivery ki timing hai. Cafe ki timings confirm NAHI -- cafe par ye mat lagao.
HOURS = 'Restaurant <b>11am – 1am</b> · Home Delivery <b>4pm – 1am</b>'
GOOGLE_LINE = f'<a class="googleLine" href="{MAPS}" target="_blank" rel="noopener"><b>4.0</b> <span aria-hidden="true">★★★★☆</span> · 248 Google reviews</a>'
for c in cats:
    for i in c['items']: i['_cat'] = c['id']
# --- Promo banners/offers: ONE file, data/offers.json (inactive/expired hidden) ---
_off = json.loads((R / 'data/offers.json').read_text())
_today = datetime.date.today().isoformat()
OFFERS = [o for o in _off['offers'] if o.get('active', True)
          and (not o.get('startDate') or o['startDate'] <= _today)
          and (not o.get('endDate') or o['endDate'] >= _today)]
ANNOUNCE = _off.get('announcement') or {}
(R / 'assets/menu-data.js').write_text(
    'window.MENU=' + json.dumps(cats, ensure_ascii=False) + ';\n'
    'window.OFFERS=' + json.dumps(OFFERS, ensure_ascii=False) + ';\n'
    'window.ANNOUNCEMENT=' + json.dumps({k:v for k,v in ANNOUNCE.items() if not k.startswith('_')}, ensure_ascii=False) + ';\n'
    'window.CAFE_MENU=' + json.dumps(cafe_cats, ensure_ascii=False) + ';\n')

def promo_carousel():
    """KFC-style promo banner: one big offer at a time, from data/offers.json."""
    if not OFFERS: return ''
    slides = ''
    for n, o in enumerate(OFFERS):
        if o.get('itemId'):
            btn = (f'<button class="btn promoBtn" data-add="{o["itemId"]}" '
                   f'data-variant="{o.get("variant",0)}">{E(o.get("buttonText","Order Now"))}</button>')
        else:
            btn = f'<a class="btn promoBtn" href="{E(o.get("link") or "menu.html")}">{E(o.get("buttonText","Order Now"))}</a>'
        slides += (f'<article class="promoSlide" data-slide="{n}" aria-hidden="{"false" if n==0 else "true"}">'
                   f'<div class="promoText"><div class="eyebrow">{E(o.get("kicker",""))}</div>'
                   f'<h2 class="promoTitle">{E(o["title"])}</h2><p class="lead">{E(o.get("subtitle",""))}</p>'
                   f'<div class="promoRow"><span class="promoBadge">{E(o.get("badge",""))}</span>{btn}</div></div>'
                   f'<div class="promoImg"><img src="{o["image"]}" alt="{E(o["title"])}" '
                   f'{"fetchpriority=high" if n==0 else "loading=lazy"} width="800" height="600"></div></article>')
    dots = ''.join(f'<button class="promoDot{" active" if n==0 else ""}" data-goto="{n}" '
                   f'aria-label="Offer {n+1}: {E(o["title"])}"></button>' for n, o in enumerate(OFFERS))
    return (f'<section class="promo" aria-label="Current offers and updates"><div class="wrap">'
            f'<div class="promoFrame" id="promoCarousel"><div class="promoTrack">{slides}</div>'
            f'<button class="promoArrow prev" aria-label="Previous offer">‹</button>'
            f'<button class="promoArrow next" aria-label="Next offer">›</button>'
            f'<div class="promoDots">{dots}</div></div></div></section>')

def offer_strip():
    """Ek chota offer strip (5-slide carousel ka bojh khatm): pehli active offer,
    tap par item sheet khulti hai. Baaki offers menu/meals mein milti hain."""
    if not OFFERS: return ''
    o=OFFERS[0]
    btn=(f'<button class="btn offerStripBtn" data-open-item="{o["itemId"]}">{E(o.get("buttonText","Order Now"))}</button>'
         if o.get('itemId') else f'<a class="btn offerStripBtn" href="{E(o.get("link") or "menu.html")}">{E(o.get("buttonText","Order Now"))}</a>')
    return (f'<section class="offerStripWrap"><div class="wrap"><div class="offerStrip">'
            f'<img src="{o["image"]}" alt="{E(o["title"])}" fetchpriority="high" width="800" height="600">'
            f'<div class="offerStripText"><b>{E(o["title"].title())} · {E(o.get("badge",""))}</b>'
            f'<span>{E(o.get("subtitle",""))}</span></div>{btn}</div></div></section>')

def top5_slider():
    """Compact slider: menu se 5 House Picks (sales ka daawa nahi). Order-first
    home wohi hai; ye purane single offer strip ki jagah hai, taake khana
    neeche na jaye. Tap = item sheet. Dots/arrows/swipe, 8s auto, chhune par band."""
    picks=['zinger-burger','crown-crust','family-meal','wow-meal','bihari-kabab-pratha']
    items={i['id']:i for c in cats for i in c['items']}
    slides=''
    for n,pid in enumerate(picks):
        i=items[pid]
        price=' · '.join(f"{E(l)} Rs. {v:,}" if len(i['variants'])>1 else f"Rs. {v:,}" for l,v in i['variants'])
        slides+=(f'<article class="promoSlide top5Slide" data-slide="{n}" data-open-item="{i["id"]}" '
                 f'aria-hidden="{"false" if n==0 else "true"}" aria-label="{E(i["name"])} — {price}">'
                 f'<div class="top5Text"><span class="top5Chip">House picks · {n+1} / 5</span>'
                 f'<h2>{E(i["name"])}</h2><p>{E(i["desc"])}</p>'
                 f'<div class="top5Row"><b>{price}</b>'
                 f'<button class="btn top5Btn" data-open-item="{i["id"]}">Order karein</button></div></div>'
                 f'<div class="top5Img"><img src="{i["image"]}" alt="{E(i["name"])} at Fried Deek" '
                 f'{"fetchpriority=high" if n==0 else "loading=lazy"} width="800" height="600"></div></article>')
    dots=''.join(f'<button class="promoDot{" active" if n==0 else ""}" data-goto="{n}" aria-label="Pick {n+1}: {E(items[pid]["name"])}"></button>' for n,pid in enumerate(picks))
    return (f'<section class="top5" aria-label="Menu se 5 House Picks"><div class="wrap">'
            f'<div class="promoFrame top5Frame" id="promoCarousel"><div class="promoTrack">{slides}</div>'
            f'<button class="promoArrow prev" aria-label="Pichli pick">‹</button>'
            f'<button class="promoArrow next" aria-label="Agli pick">›</button>'
            f'<div class="promoDots">{dots}</div></div></div></section>')


def card(i):
    """One menu card: image (webp -> illustrated fallback), name, description,
    size selector when there are variants, price, Add to Cart."""
    tag = f'<span class="tag">{E(i["tag"])}</span>' if i.get('tag') else ''
    img = (f'<div class="cardImg"><img src="{i["image"]}" alt="{E(i["name"])} at Fried Deek" '
           f'loading="lazy" width="800" height="600">{tag}</div>')
    if i.get('comingSoon'):
        action = '<div class="priceRow"><div class="price">Jald aa raha hai</div></div>'
    elif len(i['variants']) > 1:
        opts = ''.join(f'<option value="{n}">{E(l)} — Rs. {p:,}</option>' for n, (l, p) in enumerate(i['variants']))
        action = (f'<label class="sizeLbl">Size / option<select class="sizeSel" aria-label="{E(i["name"])} size">{opts}</select></label>'
                  f'<div class="priceRow"><div class="price" data-price>Rs. {i["variants"][0][1]:,}</div>'
                  f'<button class="add" data-add="{i["id"]}">Add to Cart</button></div>')
    else:
        l, p = i['variants'][0]
        action = f'<div class="priceRow"><div class="price"><small>{E(l)}</small>Rs. {p:,}</div><button class="add" data-add="{i["id"]}" data-variant="0">Add to Cart</button></div>'
    return (f'<article class="card tilt reveal" data-item-id="{i["id"]}" data-cat-id="{i["_cat"]}" '
            f'data-search="{E((i["name"]+" "+i["desc"]).lower())}">{img}'
            f'<div class="cardBody"><h3>{E(i["name"])}</h3><p>{E(i["desc"])}</p>{action}</div></article>')

BOT=f'''<div id="botWrap">
{cafe_pill()}
<button id="botFab" aria-label="Chat with Deeky, the Fried Deek burger assistant">
<svg class="deekyBurger" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 126" fill="none">
<defs>
<linearGradient id="dkBunT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6c177"/><stop offset=".55" stop-color="#eaa252"/><stop offset="1" stop-color="#d9822e"/></linearGradient>
<linearGradient id="dkBunB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0b26a"/><stop offset="1" stop-color="#cf7c2c"/></linearGradient>
<linearGradient id="dkPatty" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7c4a26"/><stop offset="1" stop-color="#54300f"/></linearGradient>
<linearGradient id="dkCheese" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd968"/><stop offset="1" stop-color="#f2a81d"/></linearGradient>
</defs>
<!-- dangling legs (behind hands, in front of pill) -->
<g class="legL"><path d="M43 80c-1 9-2 16-4 24" stroke="#7a4d24" stroke-width="5.5" stroke-linecap="round"/>
<path d="M30 104c6-3 13-2 15 1 1.6 2.4-.6 5-4 5H31c-3.6 0-4.4-4-1-6z" fill="#c92114" stroke="#3a2412" stroke-width="2.2" stroke-linejoin="round"/>
<path d="M29 110h15" stroke="#f7ead9" stroke-width="2.4" stroke-linecap="round"/></g>
<g class="legR"><path d="M67 80c1 9 3 15 6 22" stroke="#7a4d24" stroke-width="5.5" stroke-linecap="round"/>
<path d="M64 102c6-3 14-2 16 1 1.6 2.4-.6 5-4 5H65c-3.6 0-4.4-4-1-6z" fill="#c92114" stroke="#3a2412" stroke-width="2.2" stroke-linejoin="round"/>
<path d="M63 108h16" stroke="#f7ead9" stroke-width="2.4" stroke-linecap="round"/></g>
<!-- arms reaching down to grip the pill edge -->
<path d="M24 58c-7 6-10 14-9 24" stroke="#7a4d24" stroke-width="5.5" stroke-linecap="round"/>
<path d="M86 58c7 6 10 14 9 24" stroke="#7a4d24" stroke-width="5.5" stroke-linecap="round"/>
<!-- bottom bun -->
<path d="M22 70h66c0 9-7 14-16 14H38c-9 0-16-5-16-14z" fill="url(#dkBunB)" stroke="#3a2412" stroke-width="2.6" stroke-linejoin="round"/>
<!-- patty -->
<rect x="19" y="62" width="72" height="11" rx="5.5" fill="url(#dkPatty)" stroke="#3a2412" stroke-width="2.6"/>
<!-- cheese dripping -->
<path d="M20 56h70l-6 7c-3 3.4-7 2-8-2l-1-3-7 8c-3 3.4-8 2.4-9-2l-1-4-8 7c-3.4 3-8 1.6-9-3l-1-3-7 5c-4 3-9 1-10-4z" fill="url(#dkCheese)" stroke="#3a2412" stroke-width="2.4" stroke-linejoin="round"/>
<!-- tomato -->
<path d="M26 52h58" stroke="#d92a1a" stroke-width="5" stroke-linecap="round"/>
<!-- lettuce -->
<path d="M18 50c5-6 10 2 15-3 4-4 8 2 13-2 4-3.4 8 2 13-1 4.4-2.6 8 3 13 0 4.6-2.8 9 0 13 3 4 3 7 2 7 5-6 4-11-1-16 2-4.4 2.6-8-2-13 1-4.4 2.6-8-2-13 0-4.4 1.8-8-2-12 0-5 2.4-10 1-15-2-4-2.4-5-2-5-3z" fill="#6fae3f" stroke="#3a2412" stroke-width="2.4" stroke-linejoin="round"/>
<!-- top bun -->
<path d="M20 48c0-20 15-34 35-34s35 14 35 34c0 2-1.6 3-4 3H24c-2.4 0-4-1-4-3z" fill="url(#dkBunT)" stroke="#3a2412" stroke-width="2.6" stroke-linejoin="round"/>
<path d="M29 34c3-8 9-13 17-15" stroke="#fbd9a3" stroke-width="4" stroke-linecap="round" opacity=".85"/>
<!-- sesame -->
<g fill="#fbe3b8"><ellipse cx="38" cy="24" rx="3" ry="1.7" transform="rotate(-24 38 24)"/><ellipse cx="55" cy="19" rx="3" ry="1.7" transform="rotate(12 55 19)"/><ellipse cx="71" cy="24" rx="3" ry="1.7" transform="rotate(28 71 24)"/><ellipse cx="46" cy="29" rx="2.6" ry="1.5" transform="rotate(20 46 29)"/><ellipse cx="65" cy="30" rx="2.6" ry="1.5" transform="rotate(-18 65 30)"/></g>
<!-- face -->
<g class="eyes"><ellipse cx="45" cy="40" rx="4.4" ry="5.4" fill="#2b1808"/><ellipse cx="65" cy="40" rx="4.4" ry="5.4" fill="#2b1808"/>
<circle cx="46.6" cy="38" r="1.7" fill="#fff"/><circle cx="66.6" cy="38" r="1.7" fill="#fff"/></g>
<path d="M50 46c2.4 2.8 7.6 2.8 10 0" stroke="#2b1808" stroke-width="2.6" stroke-linecap="round"/>
<ellipse cx="36" cy="45" rx="4.6" ry="2.6" fill="#e8703a" opacity=".55"/><ellipse cx="74" cy="45" rx="4.6" ry="2.6" fill="#e8703a" opacity=".55"/>
<!-- hands gripping the edge (fingers over the top) -->
<g fill="#f3c892" stroke="#3a2412" stroke-width="2.2" stroke-linecap="round">
<path d="M7 90c0-5 3.4-8 8-8s8 3 8 8c0 3-2 4-4 4l-1-4-2.4 4.4c-1.6.4-3-.4-3.4-2L11.6 88l-1 4.6C8.4 92.4 7 92 7 90z"/>
<path d="M87 90c0-5 3.4-8 8-8s8 3 8 8c0 3-2 4-4 4l-1-4-2.4 4.4c-1.6.4-3-.4-3.4-2L91.6 88l-1 4.6c-2.2-.2-3.6-.6-3.6-2.6z"/></g>
</svg>
<span class="deekyTag"><i></i>Deeky</span></button>
<div id="botTip" hidden><span>Order mein madad chahiye?</span><button id="botTipClose" aria-label="Dismiss">×</button></div>
</div>
<a class="fab" id="waFab" href="https://wa.me/923081112238?text=Assalam-o-Alaikum%20Fried%20Deek!" target="_blank" rel="noopener" aria-label="Chat on WhatsApp">{WA_ICON}</a>
<div id="chatPanel" role="dialog" aria-label="Deeky, Fried Deek assistant">
<div class="chatHead"><span class="chatHeadAvatar">FD</span><span class="chatHeadText"><b>Deeky</b><small><i class="onlineDot"></i>Fried Deek Assistant · Online</small></span>
<span class="chatActions"><button id="chatClear" title="Clear chat" aria-label="Clear chat">↺</button><button id="chatClose" aria-label="Minimize chat">—</button></span></div>
<div id="chatLog" aria-live="polite"></div><div class="chips" id="chatChips"></div>
<form class="chatForm" id="chatForm"><input id="chatInput" placeholder="Ask Deeky… 500 ke andar kya hai?" autocomplete="off" aria-label="Message Deeky"><button aria-label="Send message">➤</button></form>
<div class="chatFoot">Deeky menu se jawab deta hai · WhatsApp 0308-1112238</div></div>
'''

# Calm premium background (cafe-level): rising embers + steam wisps, no food clutter
BG = '<div class="bgfx" aria-hidden="true">' + ''.join(
    f'<span class="ember" style="--x:{x}%;--s:{sz}px;--d:{d}s;--dl:{dl}s;--o:{o}"></span>'
    for x, sz, d, dl, o in [(6,5,17,0,.7),(14,3,21,-6,.5),(23,4,15,-10,.6),(34,3,19,-3,.45),
        (46,5,22,-13,.55),(57,3,16,-7,.5),(68,4,20,-2,.6),(78,3,18,-11,.45),
        (87,5,23,-5,.65),(94,3,15,-9,.5),(40,3,24,-16,.4),(72,3,17,-14,.4)]) \
    + '<div class="steamWisp w1"></div><div class="steamWisp w2"></div><div class="steamWisp w3"></div></div>'

# Elegant loader, cafe-style: gold cloche lifts, steam curls, serif brand, hairline grows
LOADER = """<div id="loader" aria-hidden="true"><div class="loaderCloche">
<span class="loaderSteam"><i></i><i></i><i></i></span>
<svg viewBox="0 0 120 86" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round">
<g class="clocheLid"><path d="M16 66a44 40 0 0 1 88 0"/><path d="M28 52a30 28 0 0 1 12-17" opacity=".55"/>
<circle cx="60" cy="20" r="4.5"/><path d="M60 25v4"/></g>
<path d="M8 70h104"/><path d="M22 78h76" opacity=".65"/></svg></div>
<span class="loaderName">FRIED DEEK</span><span class="loaderRule"></span>
<small class="loaderSub">PREMIUM QUALITY FOODS</small></div>"""

schema = {"@context":"https://schema.org","@type":"Restaurant","name":"Fried Deek","slogan":"flavor on your terms.",
 "description":"Fried Deek — Premium Quality Foods, Lahore. Burgers, pizza, pratha wraps, wings, pasta and home delivery 4pm-1am.",
 "url":BASE+"/","telephone":"+92-308-1112238","servesCuisine":["Fast Food","Burgers","Pizza"],
 "priceRange":"Rs. 50 - Rs. 2,900","hasMenu":BASE+"/menu.html","acceptsReservations":False,
 "sameAs":["https://www.instagram.com/frieddeek","https://www.facebook.com/share/1JJBD2idUE/"],
 "hasMap":MAPS,
 "openingHoursSpecification":[{"@type":"OpeningHoursSpecification",
   "dayOfWeek":["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"],
   "opens":"11:00","closes":"01:00"}],
 "address":{"@type":"PostalAddress","streetAddress":"Branch No.1, 45-Commercial Building, Mall Road, Near Anarkali","addressLocality":"Lahore","addressCountry":"PK"},
 "hasMenuSection":[{"@type":"MenuSection","name":c['name'],"hasMenuItem":[
   {"@type":"MenuItem","name":i['name'],"description":i['desc'],
    **({"offers":{"@type":"Offer","price":i['variants'][0][1],"priceCurrency":"PKR"}} if i['variants'][0][1] else {})}
   for i in c['items']]} for c in cats]}

def page(fn, title, desc, body, current=''):
    links = [('index.html','Home'),('menu.html','Menu'),('deals.html','Meals & Combos'),('cafe.html','Cafe'),('about.html','About'),('reviews.html','Reviews'),('contact.html','Contact')]
    nav = ''.join(f'<a href="{h}"{" class=navCafe" if h=="cafe.html" else ""}{" aria-current=page" if h==current else ""}>{t}</a>' for h, t in links)
    canon = BASE + '/' + ('' if fn == 'index.html' else fn)
    noindex = '<meta name="robots" content="noindex,follow">' if fn in ('checkout.html', '404.html') else ''
    doc = f'''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title><meta name="description" content="{desc}">{noindex}<link rel="canonical" href="{canon}">
<noscript><style>#loader{{display:none!important}}.reveal{{opacity:1!important;transform:none!important}}</style></noscript>
<meta property="og:type" content="website"><meta property="og:title" content="{title}"><meta property="og:description" content="{desc}"><meta property="og:url" content="{canon}"><meta property="og:image" content="{BASE}/images/og.jpg?v=2"><meta property="og:image:type" content="image/jpeg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Fried Deek — burgers, pizza and home delivery, Mall Road Lahore"><meta property="og:site_name" content="Fried Deek"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{title}"><meta name="twitter:description" content="{desc}"><meta name="twitter:image" content="{BASE}/images/og.jpg?v=2"><meta name="theme-color" content="#16100c">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo:wght@600;800;900&family=Playfair+Display:ital,wght@0,600;0,700;0,800;1,500;1,600&family=Inter:wght@400;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/style.css">
<script type="application/ld+json">{json.dumps(schema, ensure_ascii=False)}</script></head><body data-page="{fn}">
{LOADER}
{BG}
{('<a class="topbar" href="' + E(ANNOUNCE.get('link') or 'menu.html') + '">' + E(ANNOUNCE.get('text','')) + '</a>') if ANNOUNCE.get('active') and ANNOUNCE.get('text') else ''}
<header><div class="wrap nav"><a class="logo" href="index.html">Fri<b>e</b>d <span>Deek</span><small>PREMIUM QUALITY FOODS</small></a>
<button class="menuBtn" aria-label="Open navigation">☰</button><nav>{nav}</nav><a class="cartlink" id="cartLink" href="checkout.html">Cart (<span data-cart-count>0</span>)</a></div>
<nav class="siteSwitch" aria-label="Restaurant or cafe"><a class="on" href="index.html" aria-current="true">Fried Deek</a><a href="cafe.html">Fredez Cafe</a></nav></header>
<main>{body}</main>
<footer><div class="wrap cols"><div><a class="logo" href="index.html">Fri<b>e</b>d <span>Deek</span></a><p>Premium Quality Foods. Flavor on your terms.</p><p>{ADDRESS}</p>{socials('restaurant')}</div>
<div><h3>Menu</h3><a href="menu.html">Full Menu</a><a href="deals.html">Meals &amp; Combos</a><a href="cafe.html">Fredez Cafe</a><a href="about.html">About</a><a href="reviews.html">Reviews</a><a href="checkout.html">Order Online</a></div>
<div><h3>Order</h3><a href="{WA}" target="_blank" rel="noopener">WhatsApp: 0308-1112238</a><a href="tel:+923081112238">Call mobile: 0308-1112238</a><a href="tel:+924237244411">Landline: 042-37244411</a><a href="{DIRECTIONS}" target="_blank" rel="noopener">Google Maps directions</a><a href="contact.html">Contact us</a><p class="footerHours">{HOURS}</p><p>Payment pehle online — COD nahi. Account WhatsApp par milega, screenshot ke baad order confirm hoga.</p><p>{GOOGLE_LINE}</p></div></div>
<div class="wrap"><p>© Fried Deek. Prices restaurant menu se hain; order se pehle WhatsApp par confirm kar lein. Website by Adil.</p><p><small>Khane ki tasveerein numaishi hain.</small></p></div></footer>
{BOT}<script src="assets/menu-data.js"></script><script src="assets/app.js"></script></body></html>'''
    if fn == '404.html':
        # served at any nested path (/foo/bar), so every local link/asset must be root-absolute
        doc = re.sub(r'(href|src)="(?!https?:|#|tel:|mailto:|/|data:)', r'\1="/', doc)
    (R / fn).write_text(doc)

allitems = [i for c in cats for i in c['items']]
find = lambda n: next(i for i in allitems if i['name'] == n)
featured = ''.join(card(find(n)) for n in ['Zinger Burger','Crown Crust','Tower Burger','Bihari Kabab Pratha','Loaded Fries','Korean Wings','Chicken Tikka','WOW Meal'])
meals_strip = ''.join(card(i) for c in cats if c['id'] == 'meals' for i in c['items'])
# round category tiles (clean, KFC-inspired) — tap opens the menu filtered to that category
tiles = ''.join(
    f'<a class="catTile" href="menu.html#{c["id"]}"><span class="catTileImg">'
    f'<img src="{c["items"][0]["image"]}" alt="{E(c["name"])}" loading="lazy"></span>'
    f'<span>{E(c["name"])}</span></a>'
    for c in cats if c['id'] != 'coming-soon')
home_menu = ''
for c in cats:
    home_menu += (f'<div data-cat data-cat-section="{c["id"]}" id="{c["id"]}"><div class="catHead"><span>\u25cf</span><h2>{E(c["name"])}</h2></div>'
                  '<div class="grid">' + ''.join(card(i) for i in c['items']) + '</div></div>')
cat_rail = ('<nav class="catRail" aria-label="Menu categories"><a href="#house-picks" data-spy="house-picks">House picks</a>'
            + ''.join(f'<a href="#{c["id"]}" data-spy="{c["id"]}">{E(c["name"])}</a>' for c in cats) + '</nav>')
page('index.html','Fried Deek Lahore | Burgers, Pizza & Home Delivery — Order Online',
 'Fried Deek Premium Quality Foods, Mall Road Lahore: Zinger and Tower burgers, Crown Crust pizza, Bihari Kabab Pratha, wings, pasta and home delivery 4pm-1am. Order on WhatsApp 0308-1112238.', f"""
<h1 class="visuallyHidden">Fried Deek Lahore — Burgers, Pizza and Home Delivery</h1>
{top5_slider()}
<section class="orderFirst"><div class="wrap">
<div class="orderControls">
<div class="orderToggle" role="group" aria-label="Delivery ya Pickup">
<button type="button" data-order-toggle="delivery">Home Delivery</button><button type="button" data-order-toggle="pickup">Pickup</button></div>
<p class="orderToggleNote" id="orderToggleNote"></p>
<p class="openStatus" data-open-status>{HOURS}</p>
<p class="googleRow">{GOOGLE_LINE} <small>(rating Google par badal sakti hai)</small></p>
<input class="search" id="menuSearch" type="search" placeholder="Search zinger, crown crust, wings, pratha…" aria-label="Search menu">
<div id="searchEmpty" class="notice" hidden>Is naam se koi item nahi mila. Spelling check karein, ya <button type="button" id="searchClear">search clear karein</button>.</div>
</div>
{cat_rail}
<div id="house-picks" data-spy-section><div class="sectionHead homeHead"><h2>House picks</h2><p class="lead">Menu wali prices hain. Item par tap karein, size aur quantity chun kar cart mein daal dein.</p></div><div class="grid">{featured}</div></div>
{home_menu}
</div></section>
{cafe_home_section()}
<section><div class="wrap grid2"><div class="heroImg"><img src="images/photos/v2-pizza-crown-crust.svg" alt="Fried Deek crown crust pizza" loading="lazy"></div>
<div><h2>Order kaise karein</h2><p class="lead">1. Jo khana hai cart mein daalein.<br>2. Checkout par naam, phone aur pata likhein.<br>3. Pura order WhatsApp mein likha hua khulega, bas Send dabayein.<br>4. Hum account bhejenge — online payment karke screenshot bhejein, phir order confirm hoga.</p><p class="lead">Payment pehle online hai, COD nahi — delivery ho ya pickup. Home Delivery 4pm – raat 1am, charges WhatsApp par confirm honge. Kuch poochna ho to Deeky ko tap karein, ya seedha restaurant ko likhein.</p><div class="btns"><a class="btn" href="checkout.html">Checkout par jayein</a><a class="btn green" href="{WA}?text=Assalam-o-Alaikum%20Fried%20Deek!%20Order%20karna%20hai." target="_blank" rel="noopener">WhatsApp Order</a></div></div></div></section>""", 'index.html')

menu_body = '''<section><div class="wrap"><h1 style="font-size:clamp(1.95rem,5vw,3rem)">Pura <em>menu</em></h1><p class="lead">Burgers, pizza, pratha, wings, fries, pasta aur drinks. Prices printed menu wali hain.</p><input class="search" id="menuSearch" type="search" placeholder="Search zinger, crown crust, wings, pratha…" aria-label="Search menu"><div id="searchEmpty" class="notice" hidden>Is naam se koi item nahi mila. Spelling check karein, ya <button type="button" id="searchClear">search clear karein</button>.</div>'''
menu_body += '<div class="cats" role="tablist"><button class="tab active" data-filter="all">All</button>' + ''.join(
    f'<button class="tab" data-filter="{c["id"]}">{E(c["name"])}</button>' for c in cats) + '</div>'
for c in cats:
    menu_body += (f'<div data-cat data-cat-section="{c["id"]}" id="{c["id"]}"><div class="catHead"><span>●</span><h2>{E(c["name"])}</h2></div>'
                  '<div class="grid">' + ''.join(card(i) for i in c['items']) + '</div></div>')
page('menu.html','Fried Deek Menu with Prices | Burgers, Pizza, Wings & Pasta — Lahore',
 'Full Fried Deek menu with prices: Zinger Burger Rs. 390, Crown Crust pizza, Family Meal Rs. 2,900, Bihari Kabab Pratha, wings, pasta, sandwiches and drinks. Order on WhatsApp.',
 menu_body + '</div></section>', 'menu.html')

b = '<section><div class="wrap"><h1 style="font-size:clamp(1.95rem,5vw,3rem)">Meals & <em>combos</em></h1><p class="lead">Family Meal, WOW Meal aur combos, jaisay menu par likhe hain.</p>'
for c in [c for c in cats if c['id'] in ('meals','coming-soon')]:
    b += f'<div class="catHead"><span>●</span><h2>{E(c["name"])}</h2></div><div class="grid">' + ''.join(card(i) for i in c['items']) + '</div>'
page('deals.html','Fried Deek Meals & Combos | Family Meal Rs. 2,900, WOW Meal, Combos',
 'Fried Deek Family Meal Rs. 2,900, WOW Meal, Combo-1 and Combo-2 in Lahore. Home delivery 4pm-1am, order on WhatsApp.', b + '</div></section>', 'deals.html')

page('about.html','About Fried Deek | Premium Quality Foods, Mall Road Lahore',
 'About Fried Deek — Premium Quality Foods at Mall Road, Near Anarkali, Lahore. Flavor on your terms: burgers, pizza, pratha wraps and wings.', f'''
<section><div class="wrap grid2"><div><h1 style="font-size:clamp(1.95rem,5vw,3rem)">Fried Deek, <em>Mall Road</em></h1>
<p class="lead">Fried Deek Mall Road par hai, Anarkali ke qareeb. Menu mein zinger aur chapli burgers, Bihari Kabab Pratha, wings, 14 pizzas, pasta, sandwiches aur family meals hain — aur saath hi Fredez Cafe, jahan coffee aur desserts milte hain.</p>
<p class="lead">Prices website par wohi hain jo printed menu par hain. Home delivery 4pm – raat 1am hai, charges aur area WhatsApp par confirm kar lein. Order website se cart bana kar WhatsApp par bheja ja sakta hai. Payment pehle online hai, COD nahi — delivery ho ya pickup; account WhatsApp par bheja jayega aur payment ke screenshot ke baad order confirm hoga.</p>
<div class="notice"><b>Find us:</b> {ADDRESS}<br>{HOURS}<br>WhatsApp 0308-1112238 · Call 042-37244411<br>{GOOGLE_LINE}</div></div>
<div class="heroImg tilt"><img src="images/photos/v5-zinger-burger.svg" alt="Fried Deek crispy chicken burger" loading="lazy"></div></div></section>''', 'about.html')

page('reviews.html','Fried Deek Reviews | Share Your Experience',
 'Fried Deek Mall Road Lahore: 4.0 stars and 248 Google reviews. Read the real reviews on Google, or share your own on WhatsApp.', f'''
<section><div class="wrap"><h1 style="font-size:clamp(1.95rem,5vw,3rem)"><em>Reviews</em></h1>
<p class="lead">Hum jhoote reviews nahi likhte. Asal reviews Google par hain — wahin parh lein, jaisay customers ne likhe hain.</p>
<p class="googleBig">{GOOGLE_LINE}</p>
<p class="lead"><small>Ye rating December 2026 mein Google par thi; naye reviews se badal sakti hai.</small></p>
<div class="grid infoGrid"><div class="card tilt reveal"><div class="cardBody"><h3>WhatsApp par review</h3><p>Bata dein kya order kiya tha aur kaisa laga. Aap ki ijazat se naam aur review yahan laga denge.</p><a class="btn green" href="{WA}?text=Assalam-o-Alaikum!%20Mera%20Fried%20Deek%20review%3A%20" target="_blank" rel="noopener">Review bhejein</a></div></div>
<div class="card tilt reveal"><div class="cardBody"><h3>Google reviews</h3><p>Fried Deek, 45-Commercial Building, Mall Road — 4.0 stars, 248 reviews. Reviews Google par khulte hain, aap apna review bhi wahin de sakte hain.</p><a class="btn" href="{MAPS}" target="_blank" rel="noopener">Google par reviews parhein</a> <a class="btn ghost" href="{DIRECTIONS}" target="_blank" rel="noopener">Directions</a></div></div>
<div class="card tilt reveal"><div class="cardBody"><h3>Kuch ghalat ho gaya?</h3><p>Fries thandi thin ya drink reh gayi? Seedha likh dein, hum theek karne ki koshish karenge.</p><a class="btn ghost" href="contact.html">Contact us</a></div></div></div></div></section>''', 'reviews.html')

page('contact.html','Contact Fried Deek Lahore | WhatsApp 0308-1112238, Home Delivery',
 'Contact Fried Deek, Mall Road Near Anarkali Lahore: WhatsApp 0308-1112238 or call 042-37244411 for home delivery 4pm-1am.', f'''
<section><div class="wrap"><h1 style="font-size:clamp(1.95rem,5vw,3rem)">Rabta <em>karein</em></h1>
<div class="grid infoGrid"><div class="card tilt reveal"><div class="cardBody"><h3>WhatsApp par order</h3><p>Order aur delivery area confirm karne ke liye sab se asan raasta.</p><p><b>Payment pehle online hai, COD nahi</b> — delivery ho ya pickup. Order WhatsApp par bhejein, hum account bhejenge; payment aur screenshot ke baad order confirm hoga.</p><h3>0308-1112238</h3><a class="btn green" href="{WA}?text=Assalam-o-Alaikum%20Fried%20Deek!" target="_blank" rel="noopener">WhatsApp karein</a> <a class="btn ghost" href="tel:+923081112238">Call mobile</a></div></div>
<div class="card tilt reveal"><div class="cardBody"><h3>Restaurant ko call</h3><p>Landline par bhi order ho jata hai.</p><h3>042-37244411</h3><a class="btn" href="tel:+924237244411">Call karein</a></div></div>
<div class="card tilt reveal"><div class="cardBody"><h3>Pata</h3><p>{ADDRESS}</p><p>Home Delivery 4pm – raat 1am — charges aur area WhatsApp par confirm kar lein.</p><p>{GOOGLE_LINE}</p><a class="btn" href="{DIRECTIONS}" target="_blank" rel="noopener">Google Maps directions</a></div></div>
<div class="card tilt reveal"><div class="cardBody"><h3>Timings</h3><p>Restaurant: <b>11am – raat 1am</b><br>Home Delivery: <b>4pm – raat 1am</b></p><p class="openStatus" data-open-status>{HOURS}</p><p><small>Fredez Cafe ki timings alag hain — cafe WhatsApp 0301-4112444 par confirm kar lein.</small></p></div></div>
<div class="card tilt reveal"><div class="cardBody"><h3>Instagram aur Facebook</h3><p>Naye items aur offers yahan milenge.</p>{socials('restaurant')}
<p style="margin-top:14px"><b>Fredez Cafe</b> — coffee, matcha &amp; desserts. Cafe WhatsApp 0301-4112444.</p>{socials('cafe')}
<a class="btn ghost" href="cafe.html" style="margin-top:14px">Fredez Cafe kholein</a></div></div></div></div></section>''', 'contact.html')

page('checkout.html','Order Online | Fried Deek Checkout',
 'Complete your Fried Deek order and send it directly on WhatsApp. Online payment first for delivery and pickup; account details are shared on WhatsApp.', '''
<section><div class="wrap grid2" style="align-items:start"><div><h1 style="font-size:clamp(1.85rem,5vw,2.6rem)">Aapka <em>order</em></h1><div id="cartItems"></div>
<div class="total"><span>Total</span><span id="cartTotal">Rs. 0</span></div><p class="lead">Cafe aur restaurant dono ek hi cart mein hain. Home Delivery 4pm – raat 1am, charges aur area WhatsApp par confirm honge.</p></div>
<form id="orderForm" class="card"><div class="cardBody"><h2>Tafseel</h2>
<fieldset class="orderTypeBox"><legend>Order kaise lena hai?</legend><div class="orderTypeGrid">
<label class="orderTypeOpt picked"><input type="radio" name="orderType" value="delivery" checked><span><b>Home Delivery</b><small>Ghar par bhejein</small></span></label>
<label class="orderTypeOpt"><input type="radio" name="orderType" value="pickup"><span><b>Pickup</b><small>Khud aa kar lein</small></span></label>
</div></fieldset>
<label for="name">Your name</label><input id="name" name="name" required maxlength="60" autocomplete="name">
<label for="phone">Phone number</label><input id="phone" name="phone" required type="tel" maxlength="20" inputmode="tel" autocomplete="tel" placeholder="03xx-xxxxxxx">
<div id="deliveryFields"><label for="address">Full delivery address</label><textarea id="address" name="address" required rows="3" maxlength="300" autocomplete="street-address" placeholder="House, street, area, landmark…"></textarea>
<p class="orderTypeNote">Restaurant: <b>Home Delivery, 4pm – raat 1am</b> — charges aur area WhatsApp par confirm honge. Cafe items hon to delivery aur charges WhatsApp par confirm honge. COD nahi hai — pehle online payment, phir order confirm hoga.</p></div>
<div id="pickupFields" hidden><div class="pickupCard"><div><b>Pickup address</b><p>45-Commercial Building, Mall Road, Near Anarkali, Lahore</p><p><a href="https://www.google.com/maps/dir/?api=1&destination=Fried%20Deek%2C%2045-Commercial%20Building%2C%20Mall%20Road%2C%20Near%20Anarkali%2C%20Lahore" target="_blank" rel="noopener"><b>Google Maps directions →</b></a></p></div></div>
<label for="pickupTime">Pickup time (optional)</label><input id="pickupTime" name="pickupTime" maxlength="60" placeholder="e.g. 8:30 PM, ya 30 minute baad">
<p class="orderTypeNote">Restaurant <b>11am – raat 1am</b> khula hai. Pickup par bhi pehle online payment hai; payment ke screenshot ke baad order confirm hoga, aur ready hone ka time restaurant / cafe WhatsApp par batayega.</p></div>
<label for="notes">Notes (optional)</label><textarea id="notes" name="notes" rows="2" maxlength="300" placeholder="Masalan: cheese slice Zinger mein, spicy kam, drink flavour…"></textarea>
<fieldset class="destBox"><legend>Order kahan bhejein?</legend>
<label class="destOpt"><input type="radio" name="dest" value="restaurant" checked><span><b>Fried Deek</b><small>Restaurant WhatsApp · 0308-1112238</small></span></label>
<label class="destOpt cafe"><input type="radio" name="dest" value="cafe"><span><b>Fredez Cafe</b><small>Cafe WhatsApp · 0301-4112444</small></span></label>
<p class="destNote" id="destNote"></p></fieldset>
<p class="openStatus" data-open-status>Restaurant <b>11am – 1am</b> · Home Delivery <b>4pm – 1am</b></p>
<div id="formError" class="notice" role="alert" hidden></div><p id="paymentNote"><b>Payment:</b> COD nahi hai. Order WhatsApp par bhejein — hum account bhejenge, online payment aur screenshot ke baad order confirm hoga.</p><button class="btn green" id="orderBtn" type="submit" style="justify-content:center">WhatsApp par order bhejein</button>
<p><small>Is se WhatsApp khulega, pura order likha hua hoga. Account number website par nahi hai — restaurant / cafe WhatsApp par hi bhejege.</small></p></div></form></div></section>
<div id="success" aria-hidden="true"><div class="successCard"><div class="successTick">✓</div><h2>Order tayyar hai</h2><p>WhatsApp khul raha hai — bas <b>Send</b> dabayein.</p></div></div>''')

page('404.html','Page Not Found | Fried Deek','This Fried Deek page could not be found. Browse the menu or order on WhatsApp.',
 '<section><div class="wrap"><h1>Ye page <em>nahi mila</em></h1><p class="lead">Link ghalat ho sakta hai. Menu se order kar lein.</p><div class="btns"><a class="btn" href="menu.html">Menu dekhein</a><a class="btn ghost" href="index.html">Home</a></div></div></section>')

cafe_count = build_cafe(R, cafe)
pages = ['','menu.html','deals.html','cafe.html','about.html','reviews.html','contact.html']  # checkout is noindex
(R/'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + '\n'.join(f'<url><loc>{BASE}/{p}</loc></url>' for p in pages) + '\n</urlset>\n')
(R/'robots.txt').write_text(f'User-agent: *\nAllow: /\nSitemap: {BASE}/sitemap.xml\n')
print(len(allitems), 'items', [(c['name'], len(c['items'])) for c in cats])
print(cafe_count, 'cafe items', [(c['name'], len(c['items'])) for c in cafe_cats])
