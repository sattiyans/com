import rss from "@astrojs/rss";
import { getCollection } from "astro:content";
import { getBlogPosts } from "@lib/blog";
import { HOME } from "@consts";

// Rendered on request so posts from Varys appear on time.
export const prerender = false;

type Context = {
  site: string
}

export async function GET(context: Context) {
  const blog = (await getBlogPosts())
    .map((post) => ({ id: post.id, collection: "blog", data: post }));

  const projects = (await getCollection("projects"))
    .filter(project => !project.data.draft);

  const items = [...blog, ...projects]
    .sort((a, b) => new Date(b.data.date).valueOf() - new Date(a.data.date).valueOf());

  return rss({
    title: HOME.TITLE,
    description: HOME.DESCRIPTION,
    site: context.site,
    items: items.map((item) => ({
      title: item.data.title,
      description: item.data.description,
      pubDate: item.data.date,
      link: `/${item.collection}/${item.id}/`,
    })),
  });
}
