const apiBase = process.env.API_BASE_URL;
const storefrontBase = process.env.STOREFRONT_URL;
const bearer = process.env.ADMIN_BEARER_TOKEN;

if (!apiBase) {
  console.error('Set API_BASE_URL to the deployed API origin with the /api suffix.');
  process.exit(2);
}

const api = apiBase.replace(/\/$/, '');
let headers = bearer ? { Authorization: `Bearer ${bearer}` } : {};
if (!bearer && process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
  const login = await fetch(`${api}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD }),
  });
  if (!login.ok) throw new Error(`Admin login failed with HTTP ${login.status}`);
  const cookies = login.headers.getSetCookie?.() || [login.headers.get('set-cookie') || ''];
  const session = cookies.map((cookie) => cookie.split(';')[0]).find((cookie) => cookie.startsWith('nexa_session='));
  if (!session) throw new Error('Admin login did not return a NexaMart session cookie.');
  headers = { Cookie: session };
}
const get = async (path) => {
  const response = await fetch(`${api}${path}`, { headers });
  if (!response.ok) throw new Error(`${path}: API returned HTTP ${response.status}`);
  return response.json();
};

const categories = await get('/categories');
const allProducts = [];
const categoryResults = [];
const expectedProductsByCategory = new Map([
  ['mobile-smartphones', 4],
  ['laptops-computers', 4],
  ['electronics-audio', 7],
  ['smart-wearables', 4],
  ['gaming-accessories', 5],
  ['home-desk-tech', 6],
  ['accessories', 3],
]);
for (const category of categories.categories || []) {
  let page = 1;
  let total = 0;
  let pages = 1;
  let products = [];
  do {
    const result = await get(`/products?category=${encodeURIComponent(category.slug)}&page=${page}&limit=48`);
    products = products.concat(result.products || []);
    total = result.pagination?.total || 0;
    pages = result.pagination?.pages || 1;
    page += 1;
  } while (page <= pages);
  allProducts.push(...products);
  const expected = expectedProductsByCategory.get(category.slug) || 0;
  categoryResults.push({ name: category.name, slug: category.slug, expected, total, returned: products.length, ok: total === expected && products.length === total });
}

const slugs = allProducts.map((product) => product.slug);
const skus = allProducts.flatMap((product) => product.variants.map((variant) => variant.sku));
const imageUrls = [...new Set(allProducts.flatMap((product) => product.images || []))];
const uniqueProductPhotoCount = new Set(allProducts.map((product) => product.imageUrl)).size;
const missingImageData = allProducts.filter((product) => !product.imageUrl || !Array.isArray(product.images) || !product.images.length).length;
const brokenImages = [];
if (storefrontBase) {
  await Promise.all(imageUrls.map(async (path) => {
    try {
      const response = await fetch(new URL(path, storefrontBase), { method: 'HEAD' });
      if (!response.ok) brokenImages.push({ path, status: response.status });
    } catch {
      brokenImages.push({ path, status: 'network error' });
    }
  }));
}

let adminHealth = null;
let adminHealthError = null;
if (bearer || headers.Cookie) {
  try {
    adminHealth = await get('/admin/catalog-health');
  } catch (error) {
    adminHealthError = error instanceof Error ? error.message : 'Admin catalog health request failed';
  }
}

const report = {
  api,
  storefront: storefrontBase || 'not checked (set STOREFRONT_URL to verify image responses)',
  categoryCount: categories.categories?.length || 0,
  uniqueProductCount: new Set(slugs).size,
  uniqueProductPhotoCount,
  productsReturned: allProducts.length,
  uniqueSkuCount: new Set(skus).size,
  categoryResults,
  missingImageData,
  brokenImages,
  adminHealth,
  adminHealthError,
  adminHealthAuthenticated: Boolean(bearer || headers.Cookie),
};
console.log(JSON.stringify(report, null, 2));

const passed = report.categoryCount === expectedProductsByCategory.size
  && categoryResults.every((category) => category.ok)
  && allProducts.length === 33
  && new Set(slugs).size === allProducts.length
  && uniqueProductPhotoCount === allProducts.length
  && new Set(skus).size === skus.length
  && missingImageData === 0
  && brokenImages.length === 0
  && (!report.adminHealthAuthenticated || adminHealth?.healthy === true);
if (!passed) process.exitCode = 1;
