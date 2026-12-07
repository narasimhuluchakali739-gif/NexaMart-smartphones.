import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = resolve(root, 'backend/prisma/catalog-data.json');
const catalog = JSON.parse(readFileSync(source, 'utf8'));

const definitions = {
  'mobile-smartphones': {
    families: [['Samsung','Galaxy A'],['OnePlus','Nord'],['Xiaomi','Redmi Note'],['Google','Pixel A'],['Motorola','Edge'],['Nothing','Phone'],['Realme','Number'],['OPPO','Reno'],['vivo','V'],['iQOO','Neo']],
    editions: ['Core 128GB','Plus 256GB','Pro 512GB'], kind: '5G Smartphone', range: [8999, 84999],
    images: ['smartphone-01.webp','smartphone-02.webp','smartphone-03.webp','smartphone-04.webp'],
    specs: (i) => ({ Display: `${6.1 + (i % 4) * 0.2}-inch AMOLED`, Storage: `${128 * (1 + i % 4)}GB`, Connectivity: '5G, Wi-Fi, Bluetooth', Warranty: '1-year manufacturer warranty' }),
  },
  'laptops-computers': {
    families: [['Lenovo','IdeaPad Slim'],['HP','Pavilion'],['Dell','Inspiron'],['ASUS','Vivobook'],['Acer','Aspire'],['Apple','MacBook Air'],['Samsung','Galaxy Book'],['MSI','Modern'],['Microsoft','Surface Laptop'],['Lenovo','ThinkPad']],
    editions: ['14-inch Core i5 / 16GB / 512GB','15-inch Core i7 / 16GB / 1TB','13-inch Ryzen 5 / 8GB / 512GB'], kind: 'Laptop', range: [32999, 159999],
    images: ['laptop-01.webp','laptop-02.webp','laptop-03.webp','laptop-04.webp','desk-01.webp','desk-02.webp'],
    specs: (i) => ({ Display: `${13 + (i % 3)}-inch anti-glare display`, Memory: `${8 * (2 + i % 3)}GB`, Storage: `${512 * (1 + i % 2)}GB SSD`, Connectivity: 'Wi-Fi 6, Bluetooth, USB-C' }),
  },
  'electronics-audio': {
    families: [['Sony','Sound Series'],['JBL','Tune Series'],['Bose','Quiet Series'],['Soundcore','Life Series'],['Sennheiser','Accentum Series'],['Nothing','Ear Series'],['boAt','Rock Series'],['Marshall','Major Series'],['Samsung','Buds Series'],['Philips','Audio Series']],
    editions: ['Everyday Wireless Headphones','Noise-cancelling Earbuds','Portable Bluetooth Speaker'], kind: '', range: [999, 24999],
    images: ['headphones-02.webp','headphones-03.webp','earbuds-01.webp','earbuds-02.webp','earbuds-03.webp','earbuds-04.webp'],
    specs: (i) => ({ Connectivity: 'Bluetooth 5.3', Battery: `Up to ${24 + (i % 4) * 8} hours, varies by mode`, Charging: 'USB-C', Warranty: '1-year manufacturer warranty' }),
  },
  'smart-wearables': {
    families: [['Apple','Watch SE'],['Samsung','Galaxy Watch'],['Google','Pixel Watch'],['Fitbit','Charge'],['Garmin','Vivoactive'],['Amazfit','Active'],['Noise','ColorFit'],['boAt','Wave'],['OnePlus','Watch'],['Huawei','Band']],
    editions: ['Everyday AMOLED Smartwatch','GPS Fitness Watch','Health & Activity Band'], kind: '', range: [1499, 39999],
    images: ['wearable-01.webp','wearable-02.webp','wearable-03.webp','wearable-04.webp','/images/products/watch-photo.jpg','/images/products/watches-photo.jpg'],
    specs: (i) => ({ Display: `${1.6 + (i % 3) * 0.1}-inch AMOLED`, Sensors: 'Heart rate, sleep and activity', Battery: `Up to ${5 + i % 5} days, varies by use`, Resistance: 'Designed for everyday splashes' }),
  },
  'sneakers-fashion': {
    families: [['Nike','Court'],['Adidas','Run'],['Puma','Caven'],['New Balance','574'],['Reebok','Classic'],['Asics','Gel'],['Skechers','Go Walk'],['Campus','Oxyfit'],['Converse','Chuck'],['Vans','Ward']],
    editions: ['Everyday Low-Top Sneaker','Lightweight Running Shoe','Cushioned Walking Shoe'], kind: '', range: [1599, 14999],
    images: ['sneaker-02.webp','sneaker-03.webp','sneaker-04.webp','sneaker-05.webp','denim-jacket.webp'],
    specs: (i) => ({ Upper: ['Mesh and synthetic','Canvas blend','Engineered knit'][i % 3], Sole: 'Rubber grip outsole', Fit: 'Regular fit; check size guide', Care: 'Wipe clean with a soft cloth' }),
  },
  'bags-backpacks': {
    families: [['American Tourister','Urban'],['Skybags','Trail'],['Wildcraft','Transit'],['F Gear','Metro'],['Safari','Route'],['Samsonite','Lite'],['Puma','Active'],['Nike','Utility'],['Adidas','Classic'],['Fastrack','Move']],
    editions: ['Daily Carry Backpack','Padded Laptop Backpack','Weekend Travel Duffel'], kind: '', range: [799, 11999],
    images: ['bag-01.webp','bag-02.webp','bag-03.webp','bag-04.webp','bag-05.webp','/images/products/backpack-photo.jpg'],
    specs: (i) => ({ Capacity: `${18 + (i % 5) * 3}L`, 'Laptop sleeve': 'Fits up to 15.6-inch device', Material: 'Durable everyday fabric', Warranty: 'Manufacturer warranty where applicable' }),
  },
  'home-kitchen': {
    families: [['Milton','Thermosteel'],['Borosil','Glassware'],['Cello','Duro'],['Wonderchef','Essential'],['Prestige','Kitchen Pro'],['Amazon Basics','Home'],['Pigeon','Smart Cook'],['IKEA','Everyday'],['Solimo','Serve'],['Crompton','Home']],
    editions: ['Ceramic Serveware Set','Insulated Drinkware Set','Non-stick Cookware Set'], kind: '', range: [299, 9999],
    images: ['kitchen-01.webp','kitchen-02.webp','kitchen-03.webp','kitchen-04.webp','kitchen-05.webp','kitchen-06.webp'],
    specs: (i) => ({ Pieces: `${2 + i % 6}-piece set`, Material: ['Stoneware','Borosilicate glass','Food-grade steel'][i % 3], Care: 'See product care instructions', Use: 'Designed for everyday home use' }),
  },
  'home-desk-tech': {
    families: [['Logitech','Workspace'],['Dell','UltraSharp'],['BenQ','ScreenBar'],['Keychron','K Series'],['Lenovo','ThinkVision'],['HP','M Series'],['Anker','PowerExpand'],['Portronics','MODESK'],['Amazon Basics','Office'],['Philips','Monitor']],
    editions: ['Ergonomic Wireless Keyboard','Precision Wireless Mouse','Adjustable Desk Light'], kind: '', range: [699, 49999],
    images: ['desk-01.webp','desk-02.webp','desk-03.webp','desk-04.webp','desk-05.webp','desk-06.webp'],
    specs: (i) => ({ Connectivity: i % 2 ? 'Bluetooth and USB receiver' : 'USB-C, plug and play', Power: i % 2 ? 'USB-C rechargeable' : 'Energy-efficient LED', Compatibility: 'Windows and macOS', Warranty: '1-year manufacturer warranty' }),
  },
  'gaming-accessories': {
    families: [['Sony','DualSense'],['Microsoft','Xbox Wireless'],['Logitech','G Series'],['Razer','BlackShark'],['HyperX','Cloud'],['SteelSeries','Arctis'],['Corsair','K Series'],['8BitDo','Ultimate'],['Redragon','Kumara'],['PowerA','Fusion']],
    editions: ['Wireless Gaming Controller','Comfort Gaming Headset','Mechanical Gaming Keyboard'], kind: '', range: [999, 24999],
    images: ['gaming-01.webp','gaming-02.webp','gaming-03.webp','gaming-04.webp','gaming-05.webp'],
    specs: (i) => ({ Compatibility: ['PC, PlayStation and Android','PC, Xbox and mobile','PC and Mac'][i % 3], Connectivity: 'Wired USB or 2.4GHz wireless, varies by model', Lighting: 'Model-dependent RGB lighting', Warranty: '1-year manufacturer warranty' }),
  },
  accessories: {
    families: [['Anker','Nano'],['Belkin','BoostCharge'],['Portronics','Konnect'],['Spigen','Armor'],['SanDisk','Ultra'],['boAt','EnergyShroom'],['UGREEN','Nexode'],['Stuffcool','Centurion'],['Amazon Basics','Essentials'],['Ambrane','PowerMini']],
    editions: ['65W USB-C Wall Charger','Braided USB-C Cable 2m','10,000mAh Power Bank'], kind: '', range: [199, 7999],
    images: ['accessory-01.webp','accessory-02.webp','accessory-03.webp','desk-03.webp','smartphone-01.webp','smartphone-02.webp'],
    specs: (i) => ({ Connector: i % 3 === 1 ? 'USB-C' : 'USB-C and USB-A', Compatibility: 'Check connector and device support before purchase', Safety: 'Over-current and thermal protection where applicable', Warranty: '1-year manufacturer warranty' }),
  },
};

const palette = [
  { name: 'Graphite', colorHex: '#30343b' },
  { name: 'Cloud Silver', colorHex: '#c6c9ce' },
  { name: 'Ocean Blue', colorHex: '#41729f' },
];
const existingSlugs = new Set(catalog.products.map((product) => product.slug));
const existingNames = new Set(catalog.products.map((product) => product.name.toLowerCase()));
const existingReviewKeys = new Set(catalog.demoReviews.map((review) => review.key));
const reviewAuthors = ['Maya R.','Aarav K.','Priya S.','Dev M.','Ananya P.','Kiran V.','Rohan D.','Nisha T.'];
const reviewTitles = ['A useful everyday pick','Good value for the price','Just what I needed','A thoughtful design','Happy with this find','Works well day to day','A solid choice','Nicely made'];
const reviewBodies = [
  'A practical choice for everyday use. The finish and overall feel are better than I expected at this price.',
  'Arrived in good condition and has been easy to use. The design is simple, and it fits my daily routine well.',
  'A good value pick with useful details. I have been using it regularly and it has worked as expected so far.',
  'The size and finish are just right for what I needed. A dependable option for daily use.',
  'Thoughtful details and a clean look. It feels like a sensible purchase for the price.',
  'Easy to set up and use. The product matches the category photos and the description well.',
  'A nice everyday upgrade. It is comfortable to use and does what I bought it for.',
  'Good first impression, useful features, and a fair price. I would consider it again.',
];

function slugify(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function roundPrice(value) {
  return Math.max(99, Math.round(value / 100) * 100);
}

for (const category of catalog.categories) {
  const definition = definitions[category.slug];
  if (!definition) throw new Error(`No generator definition for ${category.slug}`);
  const count = catalog.products.filter((product) => product.categorySlug === category.slug).length;
  let added = 0;
  for (let familyIndex = 0; familyIndex < definition.families.length && count + added < 30; familyIndex += 1) {
    const [brand, family] = definition.families[familyIndex];
    for (let editionIndex = 0; editionIndex < definition.editions.length && count + added < 30; editionIndex += 1) {
      const edition = definition.editions[editionIndex];
      const name = `${family} ${edition}${definition.kind ? ` ${definition.kind}` : ''}`;
      if (existingNames.has(name.toLowerCase())) continue;
      const slug = slugify(name);
      if (existingSlugs.has(slug)) continue;
      const index = catalog.products.length;
      const photoStart = (familyIndex + editionIndex) % definition.images.length;
      const images = [0,1,2].map((offset) => {
        const selected = definition.images[(photoStart + offset) % definition.images.length];
        return selected.startsWith('/') ? selected : `/images/products/catalog/${selected}`;
      });
      for (const image of images) {
        const localPath = resolve(root, 'frontend/public', image.slice(1));
        if (!existsSync(localPath)) throw new Error(`Missing credited local product photo: ${image}`);
      }
      const [minimum, maximum] = definition.range;
      const base = minimum + ((familyIndex * 7 + editionIndex * 13) % 19) / 18 * (maximum - minimum);
      const price = roundPrice(base);
      const discountPercent = 10 + ((familyIndex * 9 + editionIndex * 11) % 27);
      const mrp = roundPrice(price / (1 - discountPercent / 100));
      const indexInCategory = count + added;
      const product = {
        slug, name, brand,
        description: `${name} brings practical everyday performance and carefully considered details to the ${category.name.toLowerCase()} collection. The photographs are representative category images. Review compatibility and model specifications before purchase.`,
        priceCents: price * 100,
        mrpCents: mrp * 100,
        discountPercent,
        images,
        highlights: [
          `${edition} from ${brand}, selected for everyday use.`,
          `${category.name} collection · ${brand}`,
          'Free delivery and easy 10-day returns',
        ],
        specifications: definition.specs(index),
        deliveryEstimate: 'Delivery in 2–4 days',
        returnPolicy: '10-day easy returns',
        returnDays: 10,
        sizes: category.slug === 'sneakers-fashion' ? ['6','7','8','9','10','11'] : [],
        categorySlug: category.slug,
        isFeatured: indexInCategory % 3 === 0,
        isBestseller: indexInCategory % 4 === 0,
        isTrending: indexInCategory % 5 === 0,
        isNew: indexInCategory % 6 === 0,
        variants: palette.map((variant, variantIndex) => ({
          name: variant.name,
          color: variant.name,
          colorHex: variant.colorHex,
          size: category.slug === 'sneakers-fashion' ? ['8','9','10'][variantIndex] : null,
          stock: 8 + ((familyIndex * 5 + editionIndex * 3 + variantIndex * 7) % 34),
        })),
      };
      catalog.products.push(product);
      existingSlugs.add(slug);
      existingNames.add(name.toLowerCase());
      added += 1;

      for (let reviewIndex = 0; reviewIndex < 8; reviewIndex += 1) {
        const key = `catalog:${slug}:${reviewIndex + 1}`;
        if (existingReviewKeys.has(key)) continue;
        const stars = [5,4,5,4,4,5,3,5][(reviewIndex + familyIndex + editionIndex) % 8];
        catalog.demoReviews.push({
          key,
          productSlug: slug,
          authorName: reviewAuthors[(reviewIndex + familyIndex) % reviewAuthors.length],
          rating: stars,
          title: reviewTitles[(reviewIndex + editionIndex) % reviewTitles.length],
          body: reviewBodies[(reviewIndex + familyIndex) % reviewBodies.length],
          createdAt: new Date(Date.UTC(2025, (index + reviewIndex) % 12, 1 + ((index * 3 + reviewIndex) % 27))).toISOString(),
        });
        existingReviewKeys.add(key);
      }
    }
  }
  if (catalog.products.filter((product) => product.categorySlug === category.slug).length < 30) {
    throw new Error(`Could not create 30 unique products for ${category.slug}`);
  }
}

const counts = Object.fromEntries(catalog.categories.map((category) => [category.slug, catalog.products.filter((product) => product.categorySlug === category.slug).length]));
const slugs = catalog.products.map((product) => product.slug);
if (catalog.categories.length !== 10 || catalog.products.length < 300 || new Set(slugs).size !== slugs.length) {
  throw new Error('Catalog validation failed: expected 10 categories and 300 unique product slugs.');
}
writeFileSync(source, `${JSON.stringify(catalog, null, 2)}\n`);
console.log(JSON.stringify({ categories: catalog.categories.length, products: catalog.products.length, demoReviews: catalog.demoReviews.length, counts }, null, 2));
