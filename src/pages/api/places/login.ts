import type { APIRoute } from "astro";
import { checkPassword, endSession, startSession } from "@lib/places/auth";
import { clientIp, isSameOrigin, rateLimit } from "@lib/rate-limit";

// 5 wrong passwords per IP per 15 minutes; also a global cap so parallel guessing
// from many IPs stays slow.
const PER_IP_LIMIT = 5;
const GLOBAL_LIMIT = 30;
const WINDOW_MS = 15 * 60 * 1000;

export const prerender = false;

export const POST: APIRoute = async ({ request, cookies, redirect, url, clientAddress }) => {
  if (!isSameOrigin(request)) return new Response("Forbidden", { status: 403 });

  const form = await request.formData();

  if (form.get("intent") === "logout") {
    endSession(cookies);
    return redirect("/places", 303);
  }

  const ip = clientIp(request, clientAddress);
  const blocked =
    !rateLimit(`places-login:${ip}`, PER_IP_LIMIT, WINDOW_MS) ||
    !rateLimit("places-login:all", GLOBAL_LIMIT, WINDOW_MS);
  if (blocked) {
    return redirect("/places/check-in?error=locked", 303);
  }

  const password = `${form.get("password") || ""}`;
  if (!checkPassword(password)) {
    // Slow down guessing.
    await new Promise((resolve) => setTimeout(resolve, 800));
    return redirect("/places/check-in?error=1", 303);
  }

  startSession(cookies, url.protocol === "https:");
  return redirect("/places/check-in", 303);
};
