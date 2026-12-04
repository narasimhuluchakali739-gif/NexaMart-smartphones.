import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const photoSources = JSON.parse(await readFile(path.join(root, 'scripts', 'product-photo-sources.json'), 'utf8'));
const asset = (file) => file.endsWith('.jpg') ? `/images/products/${file}` : `/images/products/catalog/${file}`;

const categoryRows = [
  ['mobile-smartphones','Mobiles & Smartphones','Everyday phones, thoughtfully chosen.','#b94638','phones'],
  ['laptops-computers','Laptops & Computers','Tools for focused work and creative time.','#586b85','laptops'],
  ['electronics-audio','Electronics & Audio','Clear sound and useful tech for every day.','#4f46e5','audio'],
  ['smart-wearables','Smartwatches & Wearables','Small details. Big possibilities.','#0891b2','wearables'],
  ['sneakers-fashion','Sneakers & Fashion','Fresh fits for wherever you are headed.','#ea580c','fashion'],
  ['bags-backpacks','Bags & Backpacks','Carry the things that take you further.','#059669','bags'],
  ['home-kitchen','Home & Kitchen','Warm, useful pieces for everyday rituals.','#c47c52','kitchen'],
  ['home-desk-tech','Home & Desk Tech','Make room for a better routine.','#7c3aed','desk'],
  ['gaming-accessories','Gaming Accessories','Small upgrades for long sessions.','#7c3aed','gaming'],
  ['accessories','Accessories','The finishing touches that make tech yours.','#7a695d','accessories'],
];

// Amounts are rupees. Seed data and the API convert to paise for integer-safe math.
// Existing slugs are retained so current NexaMart product routes remain valid.
const rows = [
  ['sonic-pro-headphones','Sonic Pro Wireless Headphones','Soundcore','electronics-audio',12990,15990,'55-hour playback, comfortable memory-foam cushions, and fold-flat travel storage.'],
  ['studio-buds','Studio Buds ANC','Nothing','electronics-audio',8999,10999,'Adaptive noise reduction, balanced audio, and a pocket-sized charging case.'],
  ['boom-mini-speaker','Boom Mini Bluetooth Speaker','JBL','electronics-audio',6499,7999,'A compact waterproof speaker with clear vocals and punchy low notes.'],
  ['pixel-smartwatch','Pixel Fit Smartwatch','Fitbit','smart-wearables',14999,18999,'A bright touchscreen, daily movement insights, and week-long battery life.'],
  ['active-band-2','Active Band 2','Amazfit','smart-wearables',2499,3499,'Lightweight all-day activity tracking with a clear, easy-to-read display.'],
  ['loop-wireless','Loop Wireless Earbuds','Soundcore','electronics-audio',3799,4999,'A secure everyday fit, quick pairing, and clean hands-free calls.'],
  ['court-low-sneakers','Court Low Sneakers','New Balance','sneakers-fashion',4999,6499,'A timeless court silhouette with a cushioned footbed for daily wear.'],
  ['runner-knit','Cloud Runner Knit','On','sneakers-fashion',7499,9499,'Breathable knit comfort and a flexible sole for an easy daily run.'],
  ['metro-crossbody','Metro Crossbody Bag','Bellroy','bags-backpacks',2999,3999,'A compact crossbody with quick-access pockets and an adjustable strap.'],
  ['weekender-duffel','Everywhere Weekender','Herschel','bags-backpacks',4499,5999,'A roomy, organised duffel sized for short trips and everyday carry.'],
  ['desk-lamp-pro','Halo Desk Lamp Pro','BenQ','home-desk-tech',3499,4499,'Even, adjustable light with a warm setting for longer work sessions.'],
  ['mechanical-keyboard','Keys Mechanical Keyboard','Keychron','home-desk-tech',5999,7499,'A tactile, hot-swappable keyboard with a compact aluminium frame.'],
  ['mag-charge-stand','Mag Charge Desk Stand','Anker','home-desk-tech',1499,1999,'A stable magnetic stand that keeps a phone visible while it charges.'],
  ['studio-backpack','Transit Studio Backpack','Bellroy','bags-backpacks',6999,8999,'A polished everyday pack with a padded laptop sleeve and quick-access pockets.'],
  ['portable-ssd','Pocket SSD 1TB','Samsung','electronics-audio',5999,7999,'Pocket-sized solid-state storage with a durable metal shell.'],

  ['galaxy-a36-5g','Galaxy A36 5G','Samsung','mobile-smartphones',29999,32999,'A vivid AMOLED display, versatile triple camera, and dependable 5G battery life.'],
  ['nord-ce5','Nord CE5','OnePlus','mobile-smartphones',24999,27999,'A smooth high-refresh display and fast charging in a slim everyday phone.'],
  ['edge-60-fusion','Edge 60 Fusion','Motorola','mobile-smartphones',22999,25999,'A bright curved display, clean software, and an optically stabilised main camera.'],
  ['redmi-note-14-pro','Redmi Note 14 Pro','Xiaomi','mobile-smartphones',27999,31999,'A detailed AMOLED screen, high-resolution camera, and all-day battery.'],
  ['phone-3a','Phone (3a)','Nothing','mobile-smartphones',24999,27999,'Distinctive transparent styling with a crisp screen and capable dual cameras.'],
  ['realme-p3-pro','P3 Pro 5G','realme','mobile-smartphones',23999,26999,'Fast 5G performance, a bright display, and rapid charging for busy days.'],

  ['ideapad-slim-5','IdeaPad Slim 5','Lenovo','laptops-computers',62990,72990,'A lightweight aluminium laptop with a sharp display and comfortable keyboard.'],
  ['vivobook-15-oled','Vivobook 15 OLED','ASUS','laptops-computers',67990,79990,'Rich OLED contrast, a full-size keyboard, and a practical everyday footprint.'],
  ['aspire-5','Aspire 5','Acer','laptops-computers',52990,61990,'A well-rounded laptop with a fast SSD, clear display, and useful port selection.'],
  ['pavilion-aero-13','Pavilion Aero 13','HP','laptops-computers',78990,89990,'A light travel-ready laptop with a detailed screen and all-day productivity.'],
  ['inspiron-14','Inspiron 14','Dell','laptops-computers',64990,74990,'A sturdy 14-inch laptop with a responsive keyboard and reliable video calls.'],
  ['modern-14','Modern 14','MSI','laptops-computers',57990,66990,'A slim notebook with a roomy touchpad and quiet performance for study or work.'],

  ['jbl-flip-6','Flip 6 Portable Speaker','JBL','electronics-audio',9999,11999,'A durable portable speaker with room-filling sound and a carry-ready shape.'],
  ['amazfit-bip-5','Bip 5 Smartwatch','Amazfit','smart-wearables',5999,7999,'A large bright display, built-in GPS, and simple health tracking.'],
  ['colorfit-pro-5','ColorFit Pro 5','Noise','smart-wearables',3499,4999,'A sharp AMOLED screen and useful activity tracking in a light daily watch.'],
  ['galaxy-fit-3','Galaxy Fit3','Samsung','smart-wearables',4999,5999,'A slim fitness band with clear workout summaries and long battery life.'],
  ['watch-2r','Watch 2R','OnePlus','smart-wearables',13999,16999,'A polished round watch face with quick health readings and GPS workouts.'],

  ['nike-court-vision-low','Court Vision Low','Nike','sneakers-fashion',5499,6999,'A clean low-top profile with a padded collar and grippy everyday outsole.'],
  ['adidas-runfalcon-5','Runfalcon 5','adidas','sneakers-fashion',3999,4999,'A breathable running shoe with responsive cushioning for daily training.'],
  ['puma-caven-2','Caven 2.0','Puma','sneakers-fashion',4599,5999,'A retro court-inspired sneaker with a comfortable, cushioned insole.'],
  ['campus-oxyfit-walk','Oxyfit Walk','Campus','sneakers-fashion',1799,2499,'An easy-on walking shoe with a lightweight upper and flexible sole.'],

  ['urban-groove-backpack','Urban Groove Backpack','American Tourister','bags-backpacks',2299,3299,'A daily backpack with a padded laptop sleeve and separated bottle pockets.'],
  ['trailblazer-backpack','Trailblazer 25L Backpack','Wildcraft','bags-backpacks',3299,4499,'A trail-ready pack with breathable back padding and water-resistant fabric.'],
  ['transit-backpack','Transit Backpack','Mokobara','bags-backpacks',7999,9999,'A structured travel pack with thoughtful compartments and a luggage sleeve.'],

  ['stoneware-mug-set','Stoneware Mug Set','Home Centre','home-kitchen',899,1299,'Hand-finished stoneware mugs with a comfortable handle and dishwasher-safe glaze.'],
  ['clear-glass-tumbler-set','Clear Glass Tumbler Set','Borosil','home-kitchen',699,999,'Everyday tempered-glass tumblers with a balanced base and clean silhouette.'],
  ['thermosteel-bottle','Thermosteel Bottle','Milton','home-kitchen',1099,1499,'A leak-resistant insulated bottle sized for commutes, desk days, and short trips.'],
  ['bamboo-serving-board','Bamboo Serving Board','Urban Platter','home-kitchen',799,1199,'A smooth-grain serving board with a raised edge and easy-care finish.'],
  ['ceramic-breakfast-tray','Ceramic Breakfast Tray','Clay Craft','home-kitchen',1299,1799,'A glazed stoneware tray for coffee, breakfast, and a calm desk-side ritual.'],
  ['stackable-spice-jars','Stackable Spice Jar Set','Cello','home-kitchen',599,899,'Clear, stackable pantry jars with secure lids and a compact countertop footprint.'],

  ['k380-bluetooth-keyboard','K380 Bluetooth Keyboard','Logitech','home-desk-tech',2999,3999,'A compact multi-device keyboard with quiet round keys and a tidy footprint.'],
  ['mx-master-3s-mouse','MX Master 3S Mouse','Logitech','home-desk-tech',8999,10999,'An ergonomic wireless mouse with precise scrolling and quiet click switches.'],
  ['screenbar-halo','ScreenBar Halo Desk Light','BenQ','home-desk-tech',9999,12999,'Space-saving monitor lighting with balanced front illumination and low glare.'],

  ['dualsense-wireless-controller','DualSense Wireless Controller','Sony','gaming-accessories',5999,6999,'A responsive wireless controller with tactile triggers and a comfortable grip.'],
  ['xbox-wireless-controller','Xbox Wireless Controller','Microsoft','gaming-accessories',5499,6499,'A familiar, textured controller with low-latency wireless play.'],
  ['g502-hero-mouse','G502 HERO Gaming Mouse','Logitech G','gaming-accessories',3999,4999,'A configurable gaming mouse with responsive switches and adjustable weights.'],
  ['k552-mechanical-keyboard','K552 Mechanical Keyboard','Redragon','gaming-accessories',3499,4499,'A compact mechanical board with tactile switches and adjustable lighting.'],
  ['cloud-stinger-2-headset','Cloud Stinger 2 Headset','HyperX','gaming-accessories',4999,5999,'A light closed-back headset with soft ear cushions and a flip-to-mute mic.'],
  ['aether-gaming-headset','Aether Gaming Headset','Cosmic Byte','gaming-accessories',2499,3499,'A comfortable over-ear headset with clear voice pickup for team play.'],

  ['anker-20w-charger','20W USB-C Wall Charger','Anker','accessories',1199,1599,'A compact USB-C fast charger with thermal protection for everyday carry.'],
  ['boostcharge-powerbank','BoostCharge 10K Power Bank','Belkin','accessories',2499,3299,'A pocketable 10,000 mAh backup battery with USB-C input and output.'],
  ['armor-phone-case','Rugged Armor Phone Case','Spigen','accessories',999,1499,'A slim shock-absorbing case with raised bezels and a secure edge grip.'],
  ['usbc-braided-cable','USB-C Braided Cable','Portronics','accessories',399,699,'A durable braided charging cable with reinforced connectors.'],
  ['dual-drive-128gb','Dual Drive 128GB','SanDisk','accessories',1299,1799,'A compact dual-connector flash drive for moving files between devices.'],
  ['gan-prime-65w','GaN Prime 65W Charger','Anker','accessories',4499,5499,'A travel-friendly multi-port GaN charger for laptops, tablets, and phones.'],
];

const categoryBySlug = new Map(categoryRows.map((row) => [row[0], row]));
const categoryProducts = new Map();
for (const p of rows) categoryProducts.set(p[3], [...(categoryProducts.get(p[3]) || []), p]);
if (rows.length < 60 || rows.length > 100) throw new Error(`Expected 60–100 products; found ${rows.length}`);
if (new Set(rows.map((p) => p[0])).size !== rows.length) throw new Error('Product slugs must be unique.');
for (const [slug] of categoryRows) if ((categoryProducts.get(slug) || []).length < 6) throw new Error(`Category ${slug} needs at least six products.`);

const colors = [
  ['Graphite','#30343b'],['Cloud Silver','#c6c9ce'],['Ocean Blue','#41729f'],['Sage Green','#7d9580'],['Warm Sand','#ccb99d'],
];
const reviewNames = ['Aarav S.','Priya M.','Diya K.','Kabir R.','Anaya P.','Rohan V.','Isha N.','Vihaan D.','Meera T.','Arjun B.','Sana J.','Kavya G.','Neil C.','Tara W.','Ayaan L.','Mira F.'];
const reviewTitles = ['A solid everyday pick','Thoughtful details','Good value for the price','Just what I needed','Easy to recommend','Nicely made','Works well day to day','A pleasant surprise'];
const reviewBodies = [
  'The finish feels considered and it has been easy to use through a normal week.',
  'Setup was simple and the main details match what I was looking for.',
  'A useful everyday upgrade. It fits nicely into my routine.',
  'The materials and small design choices feel better than expected at this price.',
  'Comfortable to use, straightforward to maintain, and thoughtfully packaged.',
  'I like the balance of practical features and clean styling.',
  'It has worked reliably so far and feels like a good value.',
  'A nice fit for daily use. The description helped set the right expectations.',
];

const products = rows.map((r, productIndex) => {
  const [slug,name,brand,categorySlug,priceRupees,mrpRupees,description] = r;
  const categoryIndex = (categoryProducts.get(categorySlug) || []).indexOf(r);
  const category = categoryBySlug.get(categorySlug);
  const photoKey = category[4];
  let files = (photoSources[photoKey] || []).map((x) => x.file);
  if (photoKey === 'audio') files = ['headphones-photo.jpg', ...files];
  if (photoKey === 'wearables') files = ['watch-photo.jpg','watches-photo.jpg', ...files];
  if (photoKey === 'fashion') files = ['sneaker-photo.jpg', ...files];
  if (photoKey === 'bags') files = ['backpack-photo.jpg', ...files];
  if (photoKey === 'accessories') files = [...files,'smartphone-01.webp','smartphone-02.webp','desk-03.webp'];
  const uniqueFiles = [...new Set(files)];
  const rotate = categoryIndex % uniqueFiles.length;
  const galleryFiles = [...uniqueFiles.slice(rotate), ...uniqueFiles.slice(0, rotate)].slice(0, 6);
  const isShoes = categorySlug === 'sneakers-fashion';
  const variants = isShoes
    ? [6,7,8,9,10].flatMap((size, colorIndex) => [
        { name:`UK ${size} · ${colors[0][0]}`, size:`UK ${size}`, color:colors[0][0], colorHex:colors[0][1], stock:5+((productIndex+size)%14) },
        { name:`UK ${size} · ${colors[2][0]}`, size:`UK ${size}`, color:colors[2][0], colorHex:colors[2][1], stock:4+((productIndex+size+colorIndex)%11) },
      ])
    : colors.map(([name,colorHex], i) => ({ name, color:name, colorHex, size:null, stock:i===4&&productIndex%7===0?0:5+((productIndex*7+i*11)%38) }));
  const specs = {
    'mobile-smartphones': {'Display':'6.7-inch AMOLED, 120 Hz','Connectivity':'5G, Wi-Fi 6, Bluetooth','Charging':'USB-C fast charge','Warranty':'1-year manufacturer warranty'},
    'laptops-computers': {'Display':'15.6-inch FHD IPS','Memory':'16 GB RAM','Storage':'512 GB SSD','Warranty':'1-year manufacturer warranty'},
    'electronics-audio': {'Connectivity':'Bluetooth 5.3','Battery':'Up to 40 hours, varies by mode','Charging':'USB-C','Warranty':'1-year manufacturer warranty'},
    'smart-wearables': {'Display':'1.8-inch AMOLED touchscreen','Sensors':'Heart rate, sleep, activity','Battery':'Up to 7 days, varies by use','Water resistance':'Designed for everyday splashes'},
    'sneakers-fashion': {'Upper':'Breathable textile and synthetic overlays','Fit':'Regular fit','Sizes':'UK 6–10','Care':'Wipe clean with a soft cloth'},
    'bags-backpacks': {'Capacity':'22 L','Material':'Durable recycled polyester blend','Laptop sleeve':'Fits up to 15.6 inches','Care':'Spot clean'},
    'home-kitchen': {'Material':'Food-safe, everyday materials','Care':'Follow care instructions included with the item','Use':'Designed for daily home use','Packaging':'Protective recyclable packaging'},
    'home-desk-tech': {'Connectivity':'USB-C / Bluetooth, varies by item','Design':'Compact desk-friendly footprint','Compatibility':'Windows, macOS, and ChromeOS where supported','Warranty':'1-year manufacturer warranty'},
    'gaming-accessories': {'Connectivity':'Wired USB or low-latency wireless','Compatibility':'PC and supported consoles; varies by item','Controls':'Configurable inputs','Warranty':'1-year manufacturer warranty'},
    'accessories': {'Connector':'USB-C / USB-A, varies by item','Compatibility':'Check connector and device support before purchase','Safety':'Over-current and thermal protection where applicable','Warranty':'1-year manufacturer warranty'},
  }[categorySlug];
  const discountPercent = Math.max(1, Math.round((1-priceRupees/mrpRupees)*100));
  return {
    slug,name,brand,description,categorySlug,
    priceRupees,mrpRupees,priceCents:priceRupees*100,mrpCents:mrpRupees*100,discountPercent,
    images:galleryFiles.map(asset),
    highlights:[description,`${category[1]} pick · ${brand}`,`Free delivery and easy 10-day returns`],
    specifications:specs,
    deliveryEstimate:'Delivery in 2–4 days',returnPolicy:'10-day easy returns',returnDays:10,
    isFeatured:categoryIndex<2,isBestseller:categoryIndex===0,isTrending:categoryIndex===1,isNew:categoryIndex===5,
    sizes:isShoes?['UK 6','UK 7','UK 8','UK 9','UK 10']:[],
    variants,
  };
});

const demoReviews = products.flatMap((product, productIndex) => reviewTitles.map((title, i) => ({
  key:`${product.slug}-sample-${String(i+1).padStart(2,'0')}`,
  productSlug:product.slug,
  authorName:reviewNames[(productIndex*3+i)%reviewNames.length],
  rating:[5,5,4,5,4,5,4,3][i],
  title,
  body:`${product.name}: ${reviewBodies[(i+productIndex)%reviewBodies.length]}`,
  createdAt:new Date(Date.UTC(2026,10,20-i*9-(productIndex%12),12,0,0)).toISOString(),
  isDemo:true,
  isVerifiedPurchase:false,
})));

const categories = categoryRows.map(([slug,name,description,accentColor,key]) => {
  const photo = photoSources[key]?.[0]?.file || 'headphones-photo.jpg';
  return { slug,name,description,accentColor,imageUrl:asset(photo) };
});
const result = { categories, products, demoReviews };
for (const file of ['frontend/src/lib/catalog-data.json','backend/prisma/catalog-data.json']) {
  const dest = path.join(root, file);
  await mkdir(path.dirname(dest), { recursive:true });
  await writeFile(dest, `${JSON.stringify(result,null,2)}\n`, 'utf8');
}
process.stdout.write(`Catalog data generated: ${categories.length} categories, ${products.length} products, ${demoReviews.length} clearly labelled sample reviews.\n`);
