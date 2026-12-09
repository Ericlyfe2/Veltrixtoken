import type { MetadataRoute } from "next";
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/user/", "/admin"] },
    sitemap: "https://veltrixtoken.vercel.app/sitemap.xml",
  };
}
