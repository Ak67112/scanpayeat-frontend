import type { MetadataRoute } from 'next';
import { TN_CITIES } from '../lib/tnCities';

const SITE_URL = 'https://www.hotelkada.com';

async function fetchLiveShopSlugs(): Promise<Array<{ slug: string; updatedAt?: string }>> {
  const apiBase =
    process.env.BACKEND_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    'https://api.hotelkada.com';

  try {
    const res = await fetch(`${apiBase}/api/public/shops`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const shops = json?.data?.shops || json?.shops || [];
    if (Array.isArray(shops) && shops.length > 0) {
      return shops
        .filter((s: any) => s?.slug)
        .map((s: any) => ({
          slug: String(s.slug),
          updatedAt: s.updatedAt || s.createdAt,
        }));
    }
  } catch {
    // Fallback to known flagship outlets if API is unreachable during build
  }

  return [{ slug: 'zorro' }, { slug: 'noshtacafe' }];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const shops = await fetchLiveShopSlugs();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${SITE_URL}/partner`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/search`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.85,
    },
  ];

  const cityRoutes: MetadataRoute.Sitemap = TN_CITIES.map((city) => ({
    url: `${SITE_URL}/tamil-nadu/${city.slug}`,
    lastModified: now,
    changeFrequency: 'weekly',
    priority: 0.85,
  }));

  const shopRoutes: MetadataRoute.Sitemap = shops.map((shop) => ({
    url: `${SITE_URL}/shop/${shop.slug}`,
    lastModified: shop.updatedAt ? new Date(shop.updatedAt) : now,
    changeFrequency: 'daily',
    priority: 0.9,
  }));

  return [...staticRoutes, ...cityRoutes, ...shopRoutes];
}
