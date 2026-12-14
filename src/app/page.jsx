import HomeClient from "@/components/HomeClient";

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: "How far in advance should we book our wedding dates?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Reach out as soon as your dates are confirmed. While we don't enforce artificial booking windows, early conversations help us understand your vision and ensure we can craft the story your wedding deserves.",
      },
    },
    {
      "@type": "Question",
      name: "Do you travel outside Ahmedabad for destination weddings?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Yes, absolutely. While Ahmedabad is our creative home base, we frequently shoot celebrations across Udaipur, Jaipur, Goa, Mumbai, and internationally. Travel and accommodation are handled transparently.",
      },
    },
    {
      "@type": "Question",
      name: "When do we receive our wedding reels and clips?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Your first cinematic teaser and highlight reels are delivered within 24 to 48 hours while the celebration energy is still electric. Complete curated reels and organized archives of all footage are finalized within 5 to 7 days.",
      },
    },
    {
      "@type": "Question",
      name: "How do you coordinate with our main photo and video team?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Seamlessly and respectfully. We specialize in agile, mobile-first wedding content creation, capturing unscripted behind-the-scenes intimacies and cinematic micro-moments. We coordinate with your primary photographers ahead of time.",
      },
    },
    {
      "@type": "Question",
      name: "Can we curate our music choices and aesthetic preferences?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Absolutely. Before the wedding, we conduct a pre-event creative session to map your aesthetic preferences, whether vintage Bollywood, soulful classical, or modern acoustic, ensuring your films reflect your authentic vibe.",
      },
    },
  ],
};

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <HomeClient />
    </>
  );
}
