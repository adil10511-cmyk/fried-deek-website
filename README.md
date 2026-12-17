# Fried Deek Website — v2 (Adil's portfolio project)
Live: https://fried-deek-website.vercel.app · GitHub `main` auto-deploys to Vercel.
Static HTML/CSS/JS, no build step needed by Vercel. No domain purchase; canonical/SEO point at the Vercel URL.
Restaurant: Branch No.1, 45-Commercial Building, Mall Road, Near Anarkali, Lahore · WhatsApp 0308-1112238 · 042-37244411.

## Where to edit (Adil)
- **Names, prices, sizes, descriptions, categories, image paths:** ONE file — `data/menu.json`
  (each item: name, desc, variants [[label, price], ...], image, placeholder). Then run `python3 tools/build.py`.
- **Real food photos:** see `IMAGE-PROMPTS.md` — one AI prompt + exact file name per item.
  Drop `images/items/<item-id>.webp` in and it replaces the illustrated placeholder automatically.
- **Design / animations:** `assets/style.css` (v2 section at the bottom) · **Cart, tabs, tilt, Deeky chatbot:** `assets/app.js`
- **Pages text:** `tools/build.py`, then re-run it. Do not hand-edit the generated .html files.

## v2 changes
New 56-item menu from the latest menu photos (14 pizzas, pasta, sandwiches, Double Trouble Beef,
Family Meal Rs. 2,900; old Deals 1-8 removed, page is now Meals & Combos; Stuff Chicken + Chinese
Rice = Coming Soon, not orderable; Drinks 1 Litre Rs.160 / 1.5 Litre Rs.220). Animated fast-food
background (drifting SVG burger/pizza/fries/soda/chicken, red-orange gradient, sparkles), 3D tilt +
floating cards, category tabs, size selectors, loader, scroll reveal, ripple buttons, fly-to-cart,
badge bounce, order success animation, Google Fonts. Uploaded menu/box photos are NOT used on the site.
Deeky updated to the new menu. Reduced-motion and mobile performance respected.

## Notes
- Orders go to WhatsApp 923081112238; Cash on Delivery. No payments/passwords; cart only in localStorage.
- Deeky is menu-trained JS, no external AI API/cost. Item photos are designed SVG placeholders until
  real .webp files are added (prompts provided for all 56).
