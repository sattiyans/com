import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { TOOLS } from "../data/tools";
import { getBlogPosts } from "@lib/blog";
import { listPlaces } from "@lib/places/db";

// Rendered on request so place pages added after a deploy show up.
export const prerender = false;

const SITE = "https://sattiyans.com";

type Entry = { loc: string; changefreq: string; priority: string; lastmod?: string };

export const GET: APIRoute = async () => {
  // No lastmod for static pages: a build timestamp tells search engines nothing.
  const staticUrls: Entry[] = [
    { loc: `${SITE}/`, changefreq: "weekly", priority: "1.0" },
    { loc: `${SITE}/hire`, changefreq: "monthly", priority: "0.9" },
    { loc: `${SITE}/work`, changefreq: "monthly", priority: "0.8" },
    { loc: `${SITE}/projects`, changefreq: "monthly", priority: "0.8" },
    { loc: `${SITE}/portfolio`, changefreq: "monthly", priority: "0.6" },
    { loc: `${SITE}/blog`, changefreq: "weekly", priority: "0.75" },
    { loc: `${SITE}/tools`, changefreq: "weekly", priority: "0.95" },
    { loc: `${SITE}/cv`, changefreq: "monthly", priority: "0.7" },
    { loc: `${SITE}/bio`, changefreq: "monthly", priority: "0.5" },
    { loc: `${SITE}/uses`, changefreq: "monthly", priority: "0.4" },
    { loc: `${SITE}/places`, changefreq: "weekly", priority: "0.5" },
    { loc: `${SITE}/ask`, changefreq: "monthly", priority: "0.5" },
  ];

  const toolUrls: Entry[] = TOOLS.map((tool) => ({
    loc: `${SITE}${tool.href}`,
    changefreq: "monthly",
    priority: "0.9",
  }));

  const blogPosts = await getBlogPosts();
  const blogUrls: Entry[] = blogPosts.map((post) => ({
    loc: `${SITE}/blog/${post.id}`,
    changefreq: "monthly",
    priority: "0.7",
    lastmod: (post.updated ?? post.date).toISOString(),
  }));

  const projects = (await getCollection("projects")).filter((p) => !p.data.draft);
  const projectUrls: Entry[] = projects.map((project) => ({
    loc: `${SITE}/projects/${project.id}`,
    changefreq: "monthly",
    priority: "0.75",
    lastmod: project.data.date.toISOString(),
  }));

  // Places live in the database; if it can't be reached, still serve the rest.
  let placeUrls: Entry[] = [];
  try {
    placeUrls = (await listPlaces())
      .filter((place) => place.visit_count > 0)
      .map((place) => ({
        loc: `${SITE}/places/${place.slug}`,
        changefreq: "monthly",
        priority: "0.4",
        lastmod: place.last_visit ? new Date(place.last_visit).toISOString() : undefined,
      }));
  } catch (error) {
    console.error("[sitemap] places skipped:", error);
  }

  const urls = [...staticUrls, ...toolUrls, ...blogUrls, ...projectUrls, ...placeUrls];

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${u.loc}</loc>${u.lastmod ? `\n    <lastmod>${u.lastmod}</lastmod>` : ""}
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`,
  )
  .join("\n")}
</urlset>`;

  return new Response(body, {
    headers: {
      "Content-Type": "application/xml",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
};
