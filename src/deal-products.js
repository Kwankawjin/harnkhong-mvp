// Server-only: finds products with the Shopee Affiliate Open API (GraphQL).
// SHOPEE_AFFILIATE_APP_ID and SHOPEE_AFFILIATE_SECRET are read from the environment only.
// Shopee has no "buy 1 get 1" filter, so only products whose own name says so are kept.
// Returns null when the API is not set up or did not answer, and [] when nothing matched.
import { createHash } from "node:crypto";
import { cleanProducts, saysBogo, storeSearchText } from "./deal-search.js";

const ENDPOINT = "https://open-api.affiliate.shopee.co.th/graphql";
const TIMEOUT_MS = 6000;
const CACHE_MS = 30 * 60_000;
const MAX_CACHE = 300;
const defaultCache = new Map();

const QUERY =
  "query Deals($keyword: String, $limit: Int) { productOfferV2(keyword: $keyword, sortType: 1, page: 1, limit: $limit) { nodes { productName priceMin priceMax imageUrl shopName productLink offerLink } } }";

// Signature: SHA-256 of app id + timestamp + exact request body + secret.
export function shopeeAuthorization(appId, secret, body, timestamp) {
  const signature = createHash("sha256").update(`${appId}${timestamp}${body}${secret}`).digest("hex");
  return `SHA256 Credential=${appId}, Timestamp=${timestamp}, Signature=${signature}`;
}

export async function findProducts({
  deal,
  appId = process.env.SHOPEE_AFFILIATE_APP_ID,
  secret = process.env.SHOPEE_AFFILIATE_SECRET,
  fetchImpl = globalThis.fetch,
  allow = () => true,
  cache = defaultCache,
  now = Date.now(),
}) {
  if (!appId || !secret || !deal.keywords) return null;
  const keyword = storeSearchText(deal);
  const cacheKey = keyword.toLocaleLowerCase();
  const saved = cache.get(cacheKey);
  if (saved && now - saved.at < CACHE_MS) return saved.products;
  if (!allow()) return null;
  try {
    const body = JSON.stringify({ query: QUERY, variables: { keyword, limit: 50 } });
    const response = await fetchImpl(ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: shopeeAuthorization(appId, secret, body, Math.floor(now / 1000)),
      },
      body,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const data = await response.json();
    const nodes = data?.data?.productOfferV2?.nodes;
    if (!response.ok || !Array.isArray(nodes)) {
      console.warn(`deal-products: Shopee answered ${response.status} ${data?.errors?.[0]?.extensions?.code ?? ""}`);
      return null;
    }
    const products = cleanProducts(
      nodes
        .filter((node) => deal.promo !== "bogo" || saysBogo(node?.productName))
        .map((node) => ({
          name: node?.productName,
          price: Number(node?.priceMin),
          image: node?.imageUrl,
          shop: node?.shopName,
          link: node?.productLink,
          offerLink: node?.offerLink,
        })),
      deal,
    );
    if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value);
    cache.set(cacheKey, { at: now, products });
    return products;
  } catch (error) {
    console.warn(`deal-products: ${error?.name || "error"}`);
    return null;
  }
}
