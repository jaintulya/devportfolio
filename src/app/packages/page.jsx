import PackagesClient from "@/components/PackagesClient";

export const metadata = {
  title: "Wedding Packages — Shaadi Pitara | Classic, Luxe & Royal",
  description:
    "Explore Shaadi Pitara's wedding content packages — Classic, Luxe, and Royal — across 2-day, 3-day, and 4-day weddings. Cinematic reels, live stories, page management and more in Ahmedabad.",
  alternates: {
    canonical: "https://www.shaadipitara.in/packages",
  },
  openGraph: {
    title: "Wedding Packages — Shaadi Pitara | Classic, Luxe & Royal",
    description:
      "Explore Shaadi Pitara's three wedding collections: Classic, Luxe, and Royal across 2, 3, and 4-day weddings. Cinematic reels, live stories, and dedicated page management.",
    url: "https://www.shaadipitara.in/packages",
    type: "website",
    locale: "en_IN",
    siteName: "Shaadi Pitara",
    images: [
      {
        url: "/logo.jpg",
        width: 1024,
        height: 1024,
        alt: "Shaadi Pitara Wedding Packages",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Wedding Packages — Shaadi Pitara | Classic, Luxe & Royal",
    description:
      "Explore Shaadi Pitara's three wedding collections: Classic, Luxe, and Royal for 2, 3, and 4-day weddings.",
    images: ["/logo.jpg"],
  },
};

const breadcrumbSchema = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    {
      "@type": "ListItem",
      position: 1,
      name: "Home",
      item: "https://www.shaadipitara.in",
    },
    {
      "@type": "ListItem",
      position: 2,
      name: "Packages",
      item: "https://www.shaadipitara.in/packages",
    },
  ],
};

const offersSchema = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: "Shaadi Pitara Wedding Packages",
  description: "Wedding content creation packages by Shaadi Pitara for 2, 3, and 4-day celebrations",
  itemListElement: [
    {
      "@type": "ListItem",
      position: 1,
      item: {
        "@type": "AggregateOffer",
        name: "Classic Wedding Package (2–4 Days)",
        lowPrice: "40000",
        highPrice: "80000",
        offerCount: 3,
        priceCurrency: "INR",
        url: "https://www.shaadipitara.in/packages",
        description: "10–12 Edited Reels, 2–3 Stories per event, 1 Content Creator, Page management during wedding only, Post-event content delivery.",
      },
    },
    {
      "@type": "ListItem",
      position: 2,
      item: {
        "@type": "AggregateOffer",
        name: "Luxe Wedding Package (2–4 Days)",
        lowPrice: "70000",
        highPrice: "110000",
        offerCount: 3,
        priceCurrency: "INR",
        url: "https://www.shaadipitara.in/packages",
        description: "20 Edited Reels, 6–8 Stories per event + Live coverage, Team of 2 Content Creators, Page management during & post-wedding, Post-event content delivery.",
      },
    },
    {
      "@type": "ListItem",
      position: 3,
      item: {
        "@type": "AggregateOffer",
        name: "Royal Wedding Package (2–4 Days)",
        lowPrice: "100000",
        highPrice: "140000",
        offerCount: 3,
        priceCurrency: "INR",
        url: "https://www.shaadipitara.in/packages",
        description: "30 Edited Reels, Unlimited Stories & Live Stories, Team of 2–3 Creators (Founder Included), Full page management pre/during/post-wedding, Drone Coverage Included.",
      },
    },
  ],
};

export default function PackagesPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(offersSchema) }}
      />
      <PackagesClient />
    </>
  );
}

