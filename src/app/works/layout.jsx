import { reelData } from "@/lib/reelData";

export const metadata = {
  title: "Our Works & Wedding Reel Showcase — Shaadi Pitara | Ahmedabad",
  description:
    "Explore the complete wedding reel portfolio by Shaadi Pitara. Browse editorial films, emotional vows, joyful dances, decor aesthetics, and unscripted wedding stories across Ahmedabad, Udaipur, Jaipur, and Goa.",
  alternates: {
    canonical: "https://www.shaadipitara.in/works",
  },
  openGraph: {
    title: "Our Works & Wedding Reel Showcase — Shaadi Pitara",
    description:
      "Explore the complete wedding reel portfolio by Shaadi Pitara. Browse editorial films, emotional vows, joyful dances, and unscripted wedding stories across Ahmedabad, Udaipur, Jaipur, and Goa.",
    url: "https://www.shaadipitara.in/works",
    type: "website",
    locale: "en_IN",
    siteName: "Shaadi Pitara",
    images: [
      {
        url: "/logo.jpg",
        width: 1024,
        height: 1024,
        alt: "Shaadi Pitara Wedding Works Showcase",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Our Works & Wedding Reel Showcase — Shaadi Pitara",
    description:
      "Explore the complete wedding reel portfolio by Shaadi Pitara. Browse editorial films, emotional vows, and unscripted wedding stories.",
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
      name: "Our Works",
      item: "https://www.shaadipitara.in/works",
    },
  ],
};

const videoListSchema = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  itemListElement: reelData.slice(0, 12).map((reel, index) => {
    const cleanDesc = (reel.description || "")
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]+/gu, "")
      .replace(/\s+/g, " ")
      .trim();
    const displayName =
      reel.couple && reel.couple !== reel.title
        ? `${reel.title} — ${reel.couple} | Shaadi Pitara`
        : `${reel.title} — Wedding Reel | Shaadi Pitara`;
    const thumb = reel.poster?.startsWith("http")
      ? reel.poster
      : `https://www.shaadipitara.in${reel.poster}`;
    const content = reel.videoUrl?.startsWith("http")
      ? reel.videoUrl
      : `https://www.shaadipitara.in${reel.videoUrl}`;

    return {
      "@type": "VideoObject",
      position: index + 1,
      name: displayName,
      description:
        cleanDesc ||
        `Cinematic wedding reel (${reel.title}) filmed and edited by Shaadi Pitara in ${reel.location || "India"}.`,
      thumbnailUrl: thumb,
      contentUrl: content,
      uploadDate: "2026-01-01T00:00:00+05:30",
      embedUrl: reel.embedUrl,
      creator: {
        "@type": "Person",
        name: "Devarsh Jain",
        url: "https://www.shaadipitara.in",
      },
    };
  }),
};

export default function WorksLayout({ children }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(videoListSchema) }}
      />
      {children}
    </>
  );
}
