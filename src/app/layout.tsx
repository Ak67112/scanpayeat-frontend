import type { Metadata } from 'next';
import Script from 'next/script';
import './globals.css';
import AppProviders from '../components/providers/AppProviders';

export const metadata: Metadata = {
  metadataBase: new URL('https://www.hotelkada.com'),
  title: {
    default: 'Hotel Kada | Pre-Order Pickup, Table Booking & QR Dining in Tamil Nadu',
    template: '%s | Hotel Kada',
  },
  description:
    'Order food directly from hotels & cafes across Tamil Nadu at exact counter prices. Pre-order for zero-wait pickup, book tables, or scan QR at your table and pay after your meal.',
  keywords: [
    'Hotel Kada',
    'Tamil Nadu food pre-order',
    'zero commission food ordering Tamil Nadu',
    'direct hotel price food pickup',
    'QR menu ordering Madurai',
    'Chennai hotel pre-order pickup',
    'Coimbatore restaurant table booking',
    'Trichy Salem Tirunelveli food pickup',
    'dine in QR scan pay after meal',
  ],
  alternates: {
    canonical: 'https://www.hotelkada.com',
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: 'https://www.hotelkada.com',
    siteName: 'Hotel Kada',
    title: 'Hotel Kada | Pre-Order Pickup & QR Dining at Direct Hotel Prices',
    description:
      'Skip delivery markups and waiting queues across Tamil Nadu. Order ahead for pickup, reserve a table, or scan & dine-in at exact hotel prices.',
    images: [
      {
        url: '/logo-full-bg.png',
        width: 1200,
        height: 630,
        alt: 'Hotel Kada - Direct Hotel Price Food Ordering & QR Dining in Tamil Nadu',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Hotel Kada | Pre-Order Pickup & QR Dining in Tamil Nadu',
    description:
      'Order ahead for pickup, book tables, or scan at your table across Tamil Nadu hotels at 0% app markup.',
    images: ['/logo-full-bg.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  icons: {
    icon: '/icon.png?v=2',
    apple: '/icon.png?v=2',
    shortcut: '/favicon.ico?v=2',
  },
  verification: {
    google: 'rH-XJRIuJYK5XRb-9AVcWo6H2E5PCiSEbw3K86t-VDk',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning className="h-full antialiased">
      <head>
        <meta name="google-site-verification" content="rH-XJRIuJYK5XRb-9AVcWo6H2E5PCiSEbw3K86t-VDk" />
        <link rel="icon" type="image/png" href="/icon.png?v=2" />
        <link rel="apple-touch-icon" href="/icon.png?v=2" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800;900&family=Plus+Jakarta+Sans:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400;1,600&display=swap"
          rel="stylesheet"
        />
        <Script
          src="https://checkout.razorpay.com/v1/checkout.js"
          strategy="beforeInteractive"
        />
      </head>
      <body suppressHydrationWarning className="min-h-full flex flex-col bg-[#FAF7F2] text-[#18181B] font-sans antialiased selection:bg-emerald-600 selection:text-white">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@graph': [
                {
                  '@type': 'Organization',
                  '@id': 'https://www.hotelkada.com/#organization',
                  name: 'Hotel Kada',
                  url: 'https://www.hotelkada.com',
                  logo: 'https://www.hotelkada.com/icon.png?v=2',
                  email: 'contact@hotelkada.com',
                  areaServed: {
                    '@type': 'State',
                    name: 'Tamil Nadu',
                    containedInPlace: {
                      '@type': 'Country',
                      name: 'India',
                    },
                  },
                },
                {
                  '@type': 'WebSite',
                  '@id': 'https://www.hotelkada.com/#website',
                  url: 'https://www.hotelkada.com',
                  name: 'Hotel Kada',
                  publisher: { '@id': 'https://www.hotelkada.com/#organization' },
                  potentialAction: {
                    '@type': 'SearchAction',
                    target: {
                      '@type': 'EntryPoint',
                      urlTemplate: 'https://www.hotelkada.com/search?q={search_term_string}',
                    },
                    'query-input': 'required name=search_term_string',
                  },
                },
              ],
            }),
          }}
        />
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
