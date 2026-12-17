# Fried Deek Website
Static HTML/CSS/JS, no build step needed by Vercel. Intended domain: www.frieddeek.pk (packaging prints www.frieddeek.com - confirm with owner).

## Update menu/prices (owner)
1. Edit `data/menu.json` (one file: categories, items, variants, prices in PKR; `null` = Confirm on WhatsApp).
2. Run `python3 tools/build.py` - regenerates all HTML (menu text stays in HTML for Google) and `assets/menu-data.js`.
3. Commit/push; Vercel redeploys automatically.

## Publish (not done yet)
1. Create GitHub repo, push this folder.
2. Vercel: Add New Project -> import repo -> Framework: Other, no build command, output = root. Deploy.
3. Domain: frieddeek.pk must first be REGISTERED/OWNED (.pk via PKNIC or a .pk registrar) - not done, ownership unconfirmed. Then Vercel Project > Settings > Domains > add www.frieddeek.pk and frieddeek.pk, add the DNS records Vercel shows at the registrar.
4. After live: Google Search Console (verify + submit sitemap.xml), Google Business Profile with real address/hours/photos.

## Notes
- Orders/cart go to WhatsApp 923081112238; Cash on Delivery. No payments, no passwords, no customer data stored (cart only in browser localStorage).
- Chatbot "Deeky" is menu-trained JS, no external AI API/key/cost. A real LLM bot would need an API account, key, backend and ongoing cost.
- Missing: address/city, hours, delivery areas, Family Meal price (glare), Hot Wings piece counts, real reviews, social links, logo file, pizza standalone menu.
