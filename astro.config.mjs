import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import node from "@astrojs/node";

export default defineConfig({
  site: "https://sattiyans.com",
  // One URL per page: /blog/post/ redirects to /blog/post, matching canonicals and the sitemap.
  trailingSlash: "never",
  redirects: {
    "/project-portfolio": "/portfolio",
    "/sitemap-index.xml": "/sitemap.xml",
    "/sitemap-0.xml": "/sitemap.xml",
    "/watched": "/",
    "/tools/base64": "/tools",
    "/tools/color-converter": "/tools",
    "/tools/password-generator": "/tools",
    "/tools/letterboxd-analytics": "/tools",
  },
  // Pages are built ahead of time, except those with `prerender = false`.
  adapter: node({ mode: "standalone" }),
  // Behind Caddy: trust the address it passes on, for this domain only.
  security: { allowedDomains: [{ protocol: "https", hostname: "sattiyans.com" }] },
  integrations: [mdx()],
});

