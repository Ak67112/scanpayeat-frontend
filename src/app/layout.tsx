import type { Metadata } from 'next';
import Script from 'next/script';
import './globals.css';
import AppProviders from '../components/providers/AppProviders';

export const metadata: Metadata = {
  title: 'Hotel Kada | Seamless QR Dining & Instant Checkout',
  description: 'Contactless table QR ordering, instant UPI checkout, live kitchen token tracking, and rewards with Hotel Kada.',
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
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
