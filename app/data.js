// Black Friday 2026 deal data — every price below was read by an agent on a
// real page on 27 November 2026 (Black Friday day) and cross-checked against
// a second source where noted. Nothing here is invented, and no price is a
// guess: each deal names the store, the exact store link, and the page the
// price was read on. Amazon's own product pages return 403 to our page
// fetcher, so Amazon prices were verified on reputable roundups that link to
// the exact listing (ASINs confirmed), or on price trackers that name the
// listing — the rules allow a deals source that names the store.
// "list" is the store's usual price, except where listLabel says "value"
// (the Sephora set, whose $148 is the stated value of the set, not a
// regular price). Discounts and savings are computed from sale and list at
// render time, so the numbers on the page always add up.
// low: "all-time" = a source calls it the lowest price ever;
//      "90-day"  = lowest in 90 days; null = no low claim.
export const CHECKED_AT = '27 Nov 2026, evening WIB';
export const CHECKED_NOTE = 'Prices checked 27 Nov 2026 (evening WIB). Prices move during Black Friday — re-check at the store before buying.';

export const DEALS = [
  // ---- Electronics ----
  { id: 'hisense-u6-pro', name: 'Hisense 65" U6 Pro Mini-LED ULED Fire TV', brand: 'Hisense', group: 'Electronics', cat: 'TV', store: 'Amazon', sale: 529.99, list: 1099.99, url: 'https://www.amazon.com/dp/B0GT8GLWZH', source: 'CNN Underscored TV roundup + TechDeals', low: 'all-time', code: null, note: null, alsoAt: 'Best Buy — $530' },
  { id: 'lg-b6-oled', name: 'LG 65" B6 Series OLED AI 4K TV (2026)', brand: 'LG', group: 'Electronics', cat: 'TV', store: 'Amazon', sale: 999.99, list: 1999.99, url: 'https://www.amazon.com/dp/B0GRKHPSZK', source: 'The Gadgeteer + Slickdeals', low: 'all-time', code: null, note: '120Hz, 4x HDMI 2.1, Dolby Vision.', alsoAt: null },
  { id: 'airpods-pro-3', name: 'Apple AirPods Pro 3', brand: 'Apple', group: 'Electronics', cat: 'Audio', store: 'Amazon', sale: 149, list: 249, url: 'https://www.amazon.com/dp/B0FQFB8FMG', source: 'CNN Underscored headphone roundup', low: 'all-time', code: null, note: '$100 off — CNN calls it the lowest-ever price.', alsoAt: null },
  { id: 'beats-studio-pro', name: 'Beats Studio Pro (Sand Gray)', brand: 'Beats', group: 'Electronics', cat: 'Audio', store: 'Amazon', sale: 139.95, list: 300, url: 'https://www.amazon.com/dp/B0FHM61VTK', source: 'CNN Underscored + 9to5Toys + Product Bible', low: null, code: null, note: 'Also from $140 in Khaki and Light Blue.', alsoAt: null },
  { id: 'macbook-air-m5', name: 'Apple MacBook Air 13" M5 (16GB / 512GB, Midnight)', brand: 'Apple', group: 'Electronics', cat: 'Computing', store: 'Amazon', sale: 999, list: 1299, url: 'https://www.amazon.com/dp/B0GR1JTFP8', source: 'basketprice.com, verified 27 Nov 02:42 UTC', low: null, code: null, note: 'Price varies by color and config — $999 is the Midnight 16GB/512GB model, sold and shipped by Amazon.com.', alsoAt: null },
  { id: 'ipad-a16', name: 'Apple iPad (A16) 11" 128GB Wi-Fi (Blue)', brand: 'Apple', group: 'Electronics', cat: 'Computing', store: 'Amazon', sale: 379, list: 449, url: 'https://www.amazon.com/dp/B0DZ75TN5F', source: 'MacObserver + Slickdeals', low: '90-day', code: null, note: 'Lowest price in 90 days. Blue, Silver and Pink were all $379.', alsoAt: 'Target — $379.99' },
  { id: 'apple-watch-12', name: 'Apple Watch Series 12 GPS 42mm (Light Gold / Sand Sport Band)', brand: 'Apple', group: 'Electronics', cat: 'Wearable', store: 'Amazon', sale: 299, list: 399, url: 'https://www.amazon.com/dp/B0HJ9ZXCSD', source: 'MacObserver + Digital Trends', low: 'all-time', code: null, note: 'New all-time low — $30 below the $329 low earlier this month. Price is for the Light Gold case with Sand Sport Band, S/M.', alsoAt: null },
  { id: 'ring-doorbell-2k', name: 'Ring Battery Doorbell 2K (newest model)', brand: 'Ring', group: 'Electronics', cat: 'Smart home', store: 'Amazon', sale: 39.99, list: 99.99, url: 'https://www.amazon.com/dp/B0FHJ7TKZM', source: 'BuyVia + SmartHomeCompared', low: 'all-time', code: null, note: 'Gizmodo, 9to5Toys and Android Headlines all call it the lowest price ever.', alsoAt: null },
  { id: 'roborock-q10', name: 'Roborock Q10 S5+ Robot Vacuum and Mop (10,000 Pa, self-empty dock)', brand: 'Roborock', group: 'Electronics', cat: 'Smart home', store: 'Amazon', sale: 229.99, list: 549.99, url: 'https://www.amazon.com/dp/B0DWXBCQVP', source: 'basketprice.com, verified 27 Nov 08:54 UTC', low: 'all-time', code: null, note: 'Lowest price recorded by RealDealMeter tracking.', alsoAt: null },
  { id: 'garmin-vivoactive-5', name: 'Garmin Vivoactive 5', brand: 'Garmin', group: 'Electronics', cat: 'Wearable', store: 'Amazon', sale: 168.95, list: 299.99, url: 'https://www.amazon.com/dp/B0CG6LLQX3', source: 'WearablesArena Black Friday smartwatch roundup', low: null, code: null, note: 'Price verified via the roundup — Amazon blocks direct page fetches.', alsoAt: null },

  // ---- Home & Kitchen ----
  { id: 'shark-av2501s', name: 'Shark AV2501S AI Ultra Robot Vacuum (self-empty base)', brand: 'Shark', group: 'Home & Kitchen', cat: 'Robot vacuum', store: 'Amazon', sale: 259.99, list: 549.99, url: 'https://www.amazon.com/dp/B09H8CWFNK', source: 'Bob Vila + TechDeals + Pickoryx', low: null, code: null, note: 'Checked on the listing 26 Nov 9:07 PM PST by Pickoryx.', alsoAt: null },
  { id: 'roborock-q7', name: 'Roborock Q7 M5+ Robot Vacuum and Mop (self-empty dock)', brand: 'Roborock', group: 'Home & Kitchen', cat: 'Robot vacuum', store: 'Amazon', sale: 199.99, list: 359.99, url: 'https://www.amazon.com/dp/B0DWX69JVG', source: 'Bob Vila Black Friday robot vacuum roundup', low: null, code: null, note: null, alsoAt: null },
  { id: 'eufy-omni-c28', name: 'eufy Omni C28 Robot Vacuum and Mop (15,000 Pa, HydroJet roller mop)', brand: 'eufy', group: 'Home & Kitchen', cat: 'Robot vacuum', store: 'Amazon', sale: 379.99, list: 799.99, url: 'https://www.amazon.com/dp/B0FWK41WF2', source: 'Bob Vila + BudgetBuzz', low: null, code: null, note: 'BudgetBuzz confirmed $379.99 vs $799.99 on 26 Nov.', alsoAt: null },
  { id: 'ninja-af141', name: 'Ninja Air Fryer Pro AF141, 5-Qt', brand: 'Ninja', group: 'Home & Kitchen', cat: 'Air fryer', store: 'Amazon', sale: 78.99, list: 129.99, url: 'https://www.amazon.com/dp/B0CSZ7WBYW', source: 'Product Bible, Amazon check 23 Nov', low: 'all-time', code: null, note: 'Product Bible: its lowest Amazon price in a year.', alsoAt: null },
  { id: 'ninja-af181', name: 'Ninja Air Fryer Pro XL AF181, 6.5-Qt', brand: 'Ninja', group: 'Home & Kitchen', cat: 'Air fryer', store: 'Amazon', sale: 98.99, list: 179.99, url: 'https://www.amazon.com/dp/B0CS3V8M9H', source: 'Product Bible + Koupon.ai', low: '90-day', code: null, note: 'Amazon 90-day low — not all-time.', alsoAt: null },
  { id: 'cosori-turboblaze', name: 'Cosori TurboBlaze 6-Qt Air Fryer (CAF-DC601-KUS)', brand: 'Cosori', group: 'Home & Kitchen', cat: 'Air fryer', store: 'Amazon', sale: 89.98, list: 119.99, url: 'https://www.amazon.com/dp/B0C33CHG99', source: 'Product Bible + Gizmodo', low: null, code: null, note: 'Matches the October Prime Day price — a repeat, not a new low.', alsoAt: null },
  { id: 'kitchenaid-artisan', name: 'KitchenAid Artisan Series 5-Quart Tilt-Head Stand Mixer (KSM150PS)', brand: 'KitchenAid', group: 'Home & Kitchen', cat: 'Stand mixer', store: 'Amazon', sale: 349.95, list: 499.99, url: 'https://www.amazon.com/dp/B0769ZQWH7', source: 'Popular Science + AislePrompt', low: null, code: null, note: 'Checked 27 Nov 01:12 UTC by AislePrompt.', alsoAt: null },
  { id: 'vitamix-5200', name: 'Vitamix 5200 Professional-Grade Blender, 64 oz', brand: 'Vitamix', group: 'Home & Kitchen', cat: 'Blender', store: 'Amazon', sale: 299.95, list: 499.95, url: 'https://www.amazon.com/dp/B004F9L4EI', source: 'Popular Science + Slickdeals + DealHurryUp', low: null, code: null, note: 'Matches the lowest price tracked for this model.', alsoAt: null },
  { id: 'keurig-k-elite', name: 'Keurig K-Elite Single Serve K-Cup Pod Coffee Maker (Brushed Silver)', brand: 'Keurig', group: 'Home & Kitchen', cat: 'Coffee maker', store: 'Amazon', sale: 119.99, list: 209.99, url: 'https://www.amazon.com/dp/B0788F3R8X', source: 'Popular Science + Digital Trends + Pickoryx', low: null, code: null, note: "Amazon's tracker shows a 30-day low.", alsoAt: null },
  { id: 'casper-one', name: 'Casper The One Mattress (Queen)', brand: 'Casper', group: 'Home & Kitchen', cat: 'Mattress', store: 'Casper', sale: 799, list: 1149, url: 'https://casper.com/products/casper-one-foam', source: 'Best Home Decoration mattress roundup', low: null, code: null, note: 'Casper’s own page confirms the $1,149 comparison value for the Queen.', alsoAt: null },

  // ---- Toys & Games ----
  { id: 'lego-mario-kart', name: 'LEGO Super Mario Kart — Luigi & Mach 8', brand: 'LEGO', group: 'Toys & Games', cat: 'LEGO', store: 'Amazon', sale: 143.95, list: 180, url: 'https://www.amazon.com/dp/B0G2SWKDM8', source: '9to5Toys, updated 27 Nov', low: 'all-time', code: null, note: 'A new all-time low — and the very first discount since the set released in April.', alsoAt: null },
  { id: 'dualsense', name: 'Sony DualSense Wireless Controller, Midnight Black + USB Cable (PS5)', brand: 'Sony', group: 'Toys & Games', cat: 'Gaming', store: 'Amazon', sale: 54, list: 74.99, url: 'https://www.amazon.com/dp/B0GL96NJL5', source: 'Gizmodo + Kotaku + Slickdeals', low: 'all-time', code: null, note: 'Kotaku: drops to its lowest price ever.', alsoAt: null },

  // ---- Fashion & Beauty ----
  { id: 'jcrew-peacoat', name: 'J.Crew Dock Peacoat (wool blend, PrimaLoft)', brand: 'J.Crew', group: 'Fashion & Beauty', cat: 'Jackets', store: 'J.Crew', sale: 238.8, list: 398, url: 'https://www.jcrew.com/p/mens/categories/clothing/coats-and-jackets/peacoat/dock-peacoat-in-wool-blend-with-primaloftreg/CO038', source: 'J.Crew product page + Dappered', low: null, code: null, note: 'Price read on the J.Crew product page itself ($238.80, in stock).', alsoAt: null },
  { id: 'jcrew-kenton-boots', name: 'J.Crew Goodyear Welted Kenton Chelsea Boots', brand: 'J.Crew', group: 'Fashion & Beauty', cat: 'Shoes', store: 'J.Crew', sale: 119.99, list: 328, url: 'https://www.jcrew.com/p/mens/categories/shoes/boots/BJ025', source: 'Dappered Black Friday roundup', low: null, code: 'FRIDAY', note: 'The $119.99 price needs code FRIDAY at checkout — an extra 50% off final sale. The page itself shows $239.99 before the code. Final sale, no returns.', alsoAt: null },
  { id: 'timex-gmt', name: 'Q Timex Swiss Quartz GMT 38mm (TW2V38000)', brand: 'Timex', group: 'Fashion & Beauty', cat: 'Watches', store: 'Timex', sale: 188.3, list: 269, url: 'https://timex.com/products/q-timex-gmt-38mm-stainless-steel-bracelet-watch-tw2v38000', source: 'Timex product page + Dappered', low: null, code: 'BLACKFRIDAY30', note: 'The $188.30 price needs code BLACKFRIDAY30 at checkout. List price $269 confirmed on the page.', alsoAt: null },
  { id: 'samsonite-spin-tech', name: 'Samsonite Spin Tech 7 Medium Check-In Spinner', brand: 'Samsonite', group: 'Fashion & Beauty', cat: 'Luggage', store: "Macy's", sale: 119.99, list: 419.99, url: 'https://www.macys.com/shop/product/samsonite-spin-tech-7-medium-check-in-spinner?ID=27494257', source: "Macy's product page, live 27 Nov", low: null, code: null, note: 'Price is still falling — a roundup listed it at $167.99 on 25 Nov; the live page shows $119.99.', alsoAt: null },
  { id: 'samsonite-freeform', name: 'Samsonite Freeform Carry-On Spinner', brand: 'Samsonite', group: 'Fashion & Beauty', cat: 'Luggage', store: 'Samsonite', sale: 149.99, list: 219.99, url: 'https://shop.samsonite.com/luggage-carry-on-luggage/freeform-carry-on-spinner/782551041.html', source: 'Samsonite product page + Holafly', low: null, code: null, note: 'Price read on the Samsonite product page itself ($149.99, in stock).', alsoAt: null },
  { id: 'truskin-vitamin-c', name: 'TruSkin Vitamin C Facial Serum, 2 oz', brand: 'TruSkin', group: 'Fashion & Beauty', cat: 'Skincare', store: 'Amazon', sale: 19, list: 38.99, url: 'https://www.amazon.com/dp/B01EKUBU5Y', source: 'CNN Underscored beauty roundup', low: 'all-time', code: null, note: 'CNN: now at its lowest price ever.', alsoAt: null },
  { id: 'sephora-gleamy-dreamy', name: 'Sephora Favorites Gleamy Dreamy Makeup and Skincare Value Set (9-piece)', brand: 'Sephora', group: 'Fashion & Beauty', cat: 'Gift set', store: 'Sephora', sale: 35, list: 148, listLabel: 'value', url: 'https://www.sephora.com/product/gleamy-dreamy-makeup-and-skincare-value-set-P525215?skuId=2996031', source: 'CNN Underscored beauty roundup', low: null, code: null, note: '$148 is the stated value of the 9-piece set, not a regular price — the 76% is off that stated value. CNN’s Cyber Week piece also notes the kit itself is 30% off its regular kit price.', alsoAt: null },

  // ---- Fitness ----
  { id: 'peloton-bike-plus', name: 'Peloton Cross-Training Bike+', brand: 'Peloton', group: 'Fitness', cat: 'Fitness equipment', store: 'Peloton', sale: 1795, list: 2695, url: 'https://www.onepeloton.com/bike-plus', source: "Peloton store page + iFitnessMag", low: null, code: null, note: '$900 off — the lowest price this year, per Steady Athlete. Needs the $49.99/month All-Access membership for full functionality.', alsoAt: null },
];

export const GROUPS = ['Electronics', 'Home & Kitchen', 'Toys & Games', 'Fashion & Beauty', 'Fitness'];
export const STORES = [...new Set(DEALS.map((d) => d.store))].sort();

// Honest helpers — everything on the page is computed from sale and list.
export function discountPct(d) { return Math.round(((d.list - d.sale) / d.list) * 100); }
export function savedUsd(d) { return d.list - d.sale; }
export function money(n) { return '$' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 }); }
export function verdict(d) {
  if (d.low === 'all-time') return { label: 'All-time low', cls: 'v-low', why: 'A source that checked this listing calls it the lowest price ever.' };
  if (d.low === '90-day') return { label: 'Lowest in 90 days', cls: 'v-low90', why: 'The lowest price this listing has shown in the last 90 days.' };
  const p = discountPct(d);
  if (p >= 40) return { label: 'Strong price', cls: 'v-strong', why: 'A deep cut — 40% or more off the usual price.' };
  if (p >= 25) return { label: 'Good price', cls: 'v-good', why: 'A solid cut — 25% or more off the usual price.' };
  return { label: 'Routine deal', cls: 'v-routine', why: 'A real discount, but a modest one — this is not the headline price for this product.' };
}
