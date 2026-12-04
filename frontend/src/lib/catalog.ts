import type { Product, Variant } from '@/types';
const colors = [{ name:'Midnight Blue',colorHex:'#243b67' },{ name:'Sunset Coral',colorHex:'#fb7185' },{ name:'Forest Sage',colorHex:'#71958a' },{ name:'Titanium Silver',colorHex:'#b9c1cf' },{ name:'Obsidian',colorHex:'#252630' }];
const rows = [
  ['sonic-pro-headphones','Sonic Pro Wireless Headphones','Soundcore','Electronics & Audio','Big, balanced sound and 55 hours of quiet comfort.',12900,17900,4.8,2140,'headphones',true],
  ['studio-buds','Studio Buds ANC','Nothing','Electronics & Audio','Pocket-sized sound with adaptive noise cancelling.',8900,11900,4.6,972,'earbuds',true],
  ['boom-mini-speaker','Boom Mini Bluetooth Speaker','JBL','Electronics & Audio','A little speaker with a surprisingly big weekend.',5900,7900,4.7,1430,'speaker',true],
  ['pixel-smartwatch','Pixel Fit Smartwatch','Fitbit','Smart Wearables','A brighter, simpler way to keep your day in rhythm.',14900,19900,4.5,786,'watch',true],
  ['active-band-2','Active Band 2','Amazfit','Smart Wearables','Your all-day training partner, down to the last mile.',4900,6900,4.4,1102,'band',false],
  ['loop-wireless','Loop Wireless Earbuds','Soundcore','Electronics & Audio','Stay in your flow with a snug fit and clear calls.',6900,8900,4.6,431,'earbuds',true],
  ['court-low-sneakers','Court Low Sneakers','New Balance','Sneakers & Fashion','A timeless court silhouette with everyday cushioning.',10900,13900,4.7,816,'sneaker',true],
  ['runner-knit','Cloud Runner Knit','On','Sneakers & Fashion','Lightweight movement, made for all-day comfort.',12500,15900,4.8,603,'sneaker',true],
  ['metro-crossbody','Metro Crossbody Bag','Bellroy','Bags & Carry','Your daily essentials, carried with a lighter touch.',7500,9900,4.5,382,'bag',false],
  ['weekender-duffel','Everywhere Weekender','Herschel','Bags & Carry','A roomy, considered companion for short escapes.',9900,12900,4.7,245,'bag',true],
  ['desk-lamp-pro','Halo Desk Lamp Pro','BenQ','Home & Desk Tech','Soft, even light for a longer stretch of good work.',8200,10900,4.6,310,'lamp',false],
  ['mechanical-keyboard','Keys Mechanical Keyboard','Keychron','Home & Desk Tech','A satisfying click, whether it is work or play.',11900,14900,4.8,722,'keyboard',true],
  ['mag-charge-stand','Mag Charge Desk Stand','Anker','Home & Desk Tech','A tidy, quick charge and a better spot for your phone.',3900,5500,4.3,190,'charger',false],
  ['studio-backpack','Transit Studio Backpack','Bellroy','Bags & Carry','A polished everyday pack with room for the good stuff.',13900,17900,4.7,167,'backpack',true],
  ['portable-ssd','Pocket SSD 1TB','Samsung','Electronics & Audio','Take your whole creative world along for the ride.',8900,11900,4.8,544,'drive',true],
] as const;
export const demoProducts: Product[] = rows.map(([slug,name,brand,category,description,priceCents,mrpCents,rating,reviewCount,art,isFeatured], i) => {
  const variants: Variant[] = colors.map((color,j) => ({ id:`${slug}-v${j+1}`, sku:`NX-${slug.slice(0,6).toUpperCase()}-${String(j+1).padStart(2,'0')}`, name:color.name, colorHex:color.colorHex, priceCents, stock:i===0&&j===0?1:i===1&&j===4?0:6+(i*7+j*13)%42 }));
  const photo:Record<string,string>={'sonic-pro-headphones':'headphones-photo.jpg','pixel-smartwatch':'watch-photo.jpg','active-band-2':'watches-photo.jpg','court-low-sneakers':'sneaker-photo.jpg','studio-backpack':'backpack-photo.jpg'};
  const primary=photo[slug]?`/images/products/${photo[slug]}`:`/images/products/${art}.svg`;
  return { name, slug, brand, description, category:{name:category,slug:category.toLowerCase().replaceAll(' ','-').replace('&-','')}, mrpCents, priceCents, rating, reviewCount, imageUrl:primary, images:[primary,`/images/products/${art}.svg`], isFeatured, variants };
});
export const categories = ['Electronics & Audio','Smart Wearables','Sneakers & Fashion','Bags & Carry','Home & Desk Tech'];
export const productBySlug = (slug: string) => demoProducts.find((product)=>product.slug===slug);

