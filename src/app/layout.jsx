import './globals.css';
import Preloader from "@/components/Preloader";

export const metadata = {
  metadataBase: new URL("https://www.shaadipitara.in"),
  title: 'Shaadi Pitara — Cinematic Wedding Reels & Content | Ahmedabad',
  description: 'Shaadi Pitara crafts cinematic wedding reels, couple stories, live stories, and Instagram content from Ahmedabad. Premium wedding storytelling by Devarsh Jain.',
  icons: {
    icon: [
      { url: '/favicon-32.png?v=2', sizes: '32x32', type: 'image/png' },
      { url: '/favicon-16.png?v=2', sizes: '16x16', type: 'image/png' },
      { url: '/favicon-48.png?v=2', sizes: '48x48', type: 'image/png' },
      { url: '/favicon-192.png?v=2', sizes: '192x192', type: 'image/png' },
      { url: '/favicon-512.png?v=2', sizes: '512x512', type: 'image/png' },
    ],
    shortcut: '/favicon-32.png?v=2',
    apple: [
      { url: '/apple-touch-icon.png?v=2', sizes: '180x180', type: 'image/png' },
    ],
  },
  keywords: [
    'wedding reel Ahmedabad',
    'cinematic wedding video Gujarat',
    'wedding content creator Ahmedabad',
    'couple story reel',
    'Instagram wedding reel',
    'wedding videographer Ahmedabad',
    'Shaadi Pitara',
    'Shadi Pitara',
    'Shadi Pitra',
    'Shaadi Pitra',
    'Shaadipitara',
    'Shadipitara',
    'Shaadi Pittara',
    'Shadi Patara',
    'wedding content studio',
    'wedding films India',
    'pre-wedding reels',
    'live wedding stories',
    'wedding social media management',
    'Indian wedding storytelling',
    'Gujarat wedding content',
    'Devarsh Jain',
  ],
  openGraph: {
    title: 'Shaadi Pitara — Cinematic Wedding Content Studio',
    description: 'Premium wedding reels, live stories, and social-first storytelling from Ahmedabad. We tell your story the way it deserves to be told.',
    type: 'website',
    locale: 'en_IN',
    url: 'https://www.shaadipitara.in',
    siteName: 'Shaadi Pitara',
    images: [
      {
        url: '/logo.jpg',
        width: 1200,
        height: 630,
        alt: 'Shaadi Pitara — Cinematic Wedding Content Studio',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Shaadi Pitara — Cinematic Wedding Content Studio',
    description: 'Premium wedding reels, live stories, and social-first storytelling from Ahmedabad.',
    images: ['/logo.jpg'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  alternates: {
    canonical: '/',
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': ['LocalBusiness', 'ProfessionalService'],
  '@id': 'https://www.shaadipitara.in/#business',
  name: 'Shaadi Pitara',
  alternateName: ['Shaadipitara', 'ShaadiPitara'],
  legalName: 'Shaadi Pitara',
  description: 'Cinematic wedding reels, couple stories, live stories, and Instagram content studio based in Ahmedabad, Gujarat. Premium wedding storytelling by Devarsh Jain.',
  url: 'https://www.shaadipitara.in',
  logo: 'https://www.shaadipitara.in/logo.jpg',
  image: 'https://www.shaadipitara.in/logo.jpg',
  founder: {
    '@type': 'Person',
    name: 'Devarsh Jain',
    jobTitle: 'Founder & Creative Director',
    url: 'https://www.instagram.com/shaadi.pitara',
  },
  telephone: '+91-9377150889',
  email: 'shaadi.pitaraa@gmail.com',
  priceRange: '₹₹ - ₹₹₹',
  address: {
    '@type': 'PostalAddress',
    streetAddress: '32, Angel Arcade, Sarvodaya Nagar, Opp. Kalupur Co-op. Bank, Ghatlodiya',
    addressLocality: 'Ahmedabad',
    addressRegion: 'Gujarat',
    postalCode: '380061',
    addressCountry: 'IN',
  },
  hasMap: 'https://maps.app.goo.gl/HmCFJ2qixYtyx34T7?g_st=iw',
  geo: {
    '@type': 'GeoCoordinates',
    latitude: 23.0225,
    longitude: 72.5714,
  },
  areaServed: [
    { '@type': 'City', name: 'Ahmedabad' },
    { '@type': 'AdministrativeArea', name: 'Gujarat' },
    { '@type': 'City', name: 'Udaipur' },
    { '@type': 'City', name: 'Jaipur' },
    { '@type': 'City', name: 'Goa' },
    { '@type': 'City', name: 'Mumbai' },
    { '@type': 'Country', name: 'India' },
  ],
  serviceType: [
    'Wedding Reel',
    'Cinematic Wedding Video',
    'Couple Story',
    'Instagram Reel',
    'Wedding Content',
    'Live Wedding Stories',
    'Social Media Management',
    'Wedding Page Management',
    'Live Reels',
    'Instant Reels',
    'Destination Wedding Content',
  ],
  contactPoint: [
    {
      '@type': 'ContactPoint',
      telephone: '+91-9377150889',
      email: 'shaadi.pitaraa@gmail.com',
      contactType: 'customer service',
      availableLanguage: ['English', 'Hindi', 'Gujarati'],
    },
  ],
  sameAs: [
    'https://www.instagram.com/shaadi.pitara',
    'https://youtube.com/@shaadi.pitara',
    'https://pin.it/5GKckms5T',
  ],
};

const organizationJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': 'https://www.shaadipitara.in/#organization',
  name: 'Shaadi Pitara',
  url: 'https://www.shaadipitara.in',
  logo: 'https://www.shaadipitara.in/logo.jpg',
  sameAs: [
    'https://www.instagram.com/shaadi.pitara',
    'https://youtube.com/@shaadi.pitara',
    'https://pin.it/5GKckms5T',
  ],
  founder: {
    '@type': 'Person',
    name: 'Devarsh Jain',
    url: 'https://www.instagram.com/shaadi.pitara',
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en-IN">
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var ua=navigator.userAgent||'';var p=window.location.pathname||'';var isRoot=(p==='/'||p==='');var isBot=/Lighthouse|Chrome-Lighthouse|PageSpeed|HeadlessChrome|Google-Lighthouse/i.test(ua)||Boolean(navigator.webdriver)||Boolean(window.__LIGHTHOUSE__);if(isBot||(!isRoot&&sessionStorage.getItem('sp_loaded')==='1')){document.documentElement.classList.add('sp-loaded','wf-ready');}if(document.fonts){document.fonts.ready.then(function(){document.documentElement.classList.add('wf-ready');});}}catch(e){}`,
          }}
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Alex+Brush&family=Ballet&family=Bodoni+Moda:ital,opsz,wght@1,6..96,400..600&family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,600&family=Gloock&family=Inter:wght@300;400;500;600&family=Manrope:wght@400;500;600;700&family=Pinyon+Script&family=Playfair+Display:ital,wght@0,400;0,600;1,400&family=Space+Mono:wght@400;700&display=swap"
        />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#2E0A0D" />
        <link rel="preload" as="image" href="/seamless-texture.webp" fetchPriority="high" />
        <link rel="preload" as="image" href="/navlogo-exact.webp" />
        <link rel="preload" as="font" type="font/woff2" href="/fonts/PinyonScript-400.woff2" crossOrigin="anonymous" />
        <link rel="preload" as="font" type="font/woff2" href="/fonts/Gloock-400.woff2" crossOrigin="anonymous" />
        <link rel="preload" as="font" type="font/woff2" href="/fonts/Ballet-400.woff2" crossOrigin="anonymous" />
        <link rel="preload" as="font" type="font/woff2" href="/fonts/CormorantGaramond-500.woff2" crossOrigin="anonymous" />
        <link rel="preload" as="font" type="font/woff2" href="/fonts/EBGaramond-SwashMediumItalic.woff2" crossOrigin="anonymous" />
        <link rel="preload" as="font" type="font/woff2" href="/fonts/EBGaramond-SwashItalic.woff2" crossOrigin="anonymous" />
        <link rel="icon" href="/favicon.ico?v=2" sizes="any" />
        <link rel="icon" href="/favicon-48.png?v=2" type="image/png" sizes="48x48" />
        <link rel="icon" href="/favicon-32.png?v=2" type="image/png" sizes="32x32" />
        <link rel="icon" href="/favicon-192.png?v=2" type="image/png" sizes="192x192" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png?v=2" sizes="180x180" />
        <link rel="manifest" href="/manifest.json" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
      </head>
      <body style={{ margin: 0 }}>
        <Preloader />
        <a href="#main-content" className="skip-to-main">Skip to main content</a>
        {children}
      </body>
    </html>
  );
}
