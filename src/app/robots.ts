import type { MetadataRoute } from "next";
import env from "@/env";

export default function robots(): MetadataRoute.Robots {
  const isProduction = env.NEXT_PUBLIC_ENV === "production";

  return {
    rules: {
      userAgent: "*",
      allow: isProduction ? "/" : undefined,
      disallow: isProduction ? undefined : "/",
    },
    sitemap: isProduction
      ? `${env.NEXT_PUBLIC_APP_URL}/sitemap.xml`
      : undefined,
  };
}
