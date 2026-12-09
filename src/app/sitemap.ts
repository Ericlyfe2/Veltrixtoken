import type { MetadataRoute } from "next";
const base = "https://veltrixtoken.vercel.app";
export default function sitemap(): MetadataRoute.Sitemap {
  // Member and admin screens need a signed-in browser session, so they are left out.
  const routes = ["", "/about", "/faq", "/contact", "/auth/login", "/auth/register"];
  return routes.map((r) => ({ url: `${base}${r}`, lastModified: new Date(), changeFrequency: "weekly", priority: r === "" ? 1 : 0.7 }));
}
