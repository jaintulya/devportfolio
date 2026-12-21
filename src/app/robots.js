export default function robots() {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/_next/static/"],
      disallow: ["/api/"],
    },
    sitemap: "https://www.shaadipitara.in/sitemap.xml",
  };
}
