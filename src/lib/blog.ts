import { type CollectionEntry, getCollection } from "astro:content";
import { createSatteriMarkdownProcessor } from "@astrojs/markdown-satteri";

/**
 * Blog posts: the files in src/content/blog, plus the ones written and scheduled in Varys
 * (varys.dotkod.com). Varys only lists posts whose time has come. It opens the new post's page to
 * check that it is up, and looks for the post's id there (the varys-post meta tag).
 */
export type BlogPost = {
  id: string;
  title: string;
  description: string;
  date: Date;
  /** Markdown */
  body: string;
  project?: string;
  tool?: string;
  updated?: Date;
  image?: string;
  language?: string;
  /** Set for posts from files. */
  entry?: CollectionEntry<"blog">;
  /** Set for posts from Varys. */
  varysId?: string;
};

const SOURCE = process.env.VARYS_BLOG_URL || "https://varys.dotkod.com/api/blog/sattiyans.com";
const MAX_AGE_MS = 60_000;

type VarysPost = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  language: string;
  image?: string;
  publishedAt: string;
  updatedAt?: string;
};

let varysPosts: BlogPost[] = [];
let checkedAt = 0;
let loading: Promise<void> | null = null;

async function load() {
  try {
    const res = await fetch(SOURCE, { signal: AbortSignal.timeout(5_000) });
    if (!res.ok) throw new Error(`Varys answered ${res.status}`);
    const data = (await res.json()) as { posts: VarysPost[] };
    varysPosts = data.posts.map((p) => ({
      id: p.slug,
      title: p.title,
      description: p.excerpt,
      date: new Date(p.publishedAt),
      body: p.body,
      updated: p.updatedAt ? new Date(p.updatedAt) : undefined,
      image: p.image,
      language: p.language,
      varysId: p.id,
    }));
  } catch (error) {
    // Keep showing the last posts we got.
    console.error("[varys posts]", error);
  }
  checkedAt = Date.now();
}

async function fromVarys(): Promise<BlogPost[]> {
  if (Date.now() - checkedAt > MAX_AGE_MS) {
    loading ??= load().finally(() => {
      loading = null;
    });
    await loading;
  }
  return varysPosts;
}

/** Every published post, newest first. A file wins over a Varys post with the same address. */
export async function getBlogPosts(): Promise<BlogPost[]> {
  const files: BlogPost[] = (await getCollection("blog"))
    .filter((entry) => !entry.data.draft)
    .map((entry) => ({
      id: entry.id,
      title: entry.data.title,
      description: entry.data.description,
      date: entry.data.date,
      body: entry.body ?? "",
      project: entry.data.project,
      tool: entry.data.tool,
      entry,
    }));
  const taken = new Set(files.map((post) => post.id));
  return [...files, ...(await fromVarys()).filter((post) => !taken.has(post.id))].sort(
    (a, b) => b.date.valueOf() - a.date.valueOf(),
  );
}

export async function getBlogPost(id: string): Promise<BlogPost | undefined> {
  return (await getBlogPosts()).find((post) => post.id === id);
}

let markdown: ReturnType<typeof createSatteriMarkdownProcessor> | undefined;

/** Markdown to HTML, the same way Astro does it for the files. */
export async function renderMarkdown(source: string): Promise<string> {
  markdown ??= createSatteriMarkdownProcessor();
  return (await (await markdown).render(source)).code;
}
