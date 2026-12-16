import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/partner', '/search', '/shop/', '/tamil-nadu/'],
        disallow: [
          '/admin',
          '/admin/',
          '/shopkeeper',
          '/shopkeeper/',
          '/login',
          '/register',
          '/my-orders',
          '/order/',
          '/auth/',
          '/api/',
        ],
      },
    ],
    sitemap: 'https://www.hotelkada.com/sitemap.xml',
  };
}
