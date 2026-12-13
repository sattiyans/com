import type { APIRoute } from "astro";
import { getEntry } from "astro:content";
import { renderPostOg } from "@lib/places/og";

export const prerender = false;

export const GET: APIRoute = async ({ params, url }) => {
  const post = await getEntry("blog", params.slug ?? "");
  if (!post || post.data.draft) return new Response("Not found", { status: 404 });

  try {
    const png = await renderPostOg(
      { title: post.data.title, description: post.data.description, date: post.data.date },
      url.origin,
    );
    return new Response(png, {
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400",
      },
    });
  } catch (error) {
    console.error("[blog og]", error);
    return Response.redirect(new URL("/og-image.png", url), 302);
  }
};
