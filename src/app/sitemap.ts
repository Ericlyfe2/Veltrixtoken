import type { MetadataRoute } from "next";
const base = "https://veltrixtoken.vercel.app";
export default function sitemap(): MetadataRoute.Sitemap {
  const routes = ["", "/wallet", "/transactions", "/about", "/services", "/pricing", "/faq", "/contact", "/auth/login", "/auth/register"];
  return routes.map((r) => ({ url: `${base}${r}`, lastModified: new Date(), changeFrequency: "weekly", priority: r === "" ? 1 : 0.7 }));
}
