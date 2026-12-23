import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import tailwind from "@astrojs/tailwind";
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
  output: "hybrid", // Enable server-side rendering for API routes
  adapter: node({ mode: "standalone" }),
  integrations: [
    mdx(),
    // global.css already has @tailwind directives — avoid a second base stylesheet
    // (was causing ask.css + bio.css to both load on every page)
    tailwind({ applyBaseStyles: false }),
  ],
});

