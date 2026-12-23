import type { APIRoute } from "astro";
import { env } from "@lib/places/env";
import { Resend } from "resend";
import { clientIp, escapeHtml, isSameOrigin, rateLimit } from "@lib/rate-limit";

// Ensure this route is never prerendered
export const prerender = false;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LIMITS = { name: 100, email: 200, subject: 150, message: 5000 };
const RATE_LIMIT = 5; // messages per IP
const RATE_WINDOW_MS = 60 * 60 * 1000; // per hour
const JSON_HEADERS = { "Content-Type": "application/json" };

function jsonResponse(payload: Record<string, unknown>, status: number) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: JSON_HEADERS
  });
}

export const POST: APIRoute = async ({ request, clientAddress }) => {
  try {
    if (!isSameOrigin(request)) {
      return jsonResponse({ success: false, error: "Forbidden" }, 403);
    }

    const ip = clientIp(request, clientAddress);
    if (!rateLimit(`contact:${ip}`, RATE_LIMIT, RATE_WINDOW_MS)) {
      return jsonResponse({
        success: false,
        error: "Too many messages. Please try again later."
      }, 429);
    }

    const contentType = `${request.headers.get("content-type") || ""}`.toLowerCase();

    let name = "";
    let email = "";
    let subject = "";
    let message = "";

    if (
      contentType.includes("multipart/form-data") ||
      contentType.includes("application/x-www-form-urlencoded")
    ) {
      const formData = await request.formData();
      name = `${formData.get("name") || ""}`.trim();
      email = `${formData.get("email") || ""}`.trim();
      subject = `${formData.get("subject") || ""}`.trim();
      message = `${formData.get("message") || ""}`.trim();
    } else if (contentType.includes("application/json")) {
      let body: Record<string, unknown> = {};
      try {
        body = await request.json();
      } catch {
        return jsonResponse({
          success: false,
          error: "Invalid JSON payload"
        }, 400);
      }
      name = `${body.name || ""}`.trim();
      email = `${body.email || ""}`.trim();
      subject = `${body.subject || ""}`.trim();
      message = `${body.message || ""}`.trim();
    } else {
      return jsonResponse({
        success: false,
        error: "Unsupported content type. Use multipart/form-data or application/json"
      }, 415);
    }

    // Validate required fields
    if (!name || !email || !message) {
      return jsonResponse({
        success: false,
        error: "Missing required fields"
      }, 400);
    }

    if (
      name.length > LIMITS.name ||
      email.length > LIMITS.email ||
      subject.length > LIMITS.subject ||
      message.length > LIMITS.message
    ) {
      return jsonResponse({
        success: false,
        error: "One of the fields is too long"
      }, 400);
    }

    if (!EMAIL_REGEX.test(email)) {
      return jsonResponse({
        success: false,
        error: "Invalid email address"
      }, 400);
    }

    const apiKey = env("RESEND_API_KEY");
    if (!apiKey) {
      console.error("RESEND_API_KEY is not configured");
      return jsonResponse({
        success: false,
        error: "Email service is not configured"
      }, 500);
    }

    const resend = new Resend(apiKey);
    const toEnv = `${env("CONTACT_TO_EMAILS") || env("CONTACT_TO_EMAIL") || "hey@sattiyans.com"}`;
    const to = toEnv
      .split(",")
      .map((addr) => addr.trim())
      .filter(Boolean);
    const from = `${env("CONTACT_FROM_EMAIL") || "Portfolio Contact <onboarding@resend.dev>"}`;

    const oneLine = (v: string) => v.replace(/[\r\n]+/g, " ");
    const emailSubject = subject ? `[${oneLine(subject)}] Contact from ${oneLine(name)}` : `Contact from ${oneLine(name)}`;
    const emailBodyText = `
New contact form submission:

Name: ${name}
Email: ${email}
Subject: ${subject || "No subject specified"}

Message:
${message}

---
Sent from sattiyans.com contact form
    `.trim();

    const safe = {
      name: escapeHtml(name),
      email: escapeHtml(email),
      subject: escapeHtml(subject || "No subject specified"),
      message: escapeHtml(message).replace(/\n/g, "<br/>")
    };
    const emailBodyHtml = `
      <h2>New contact form submission</h2>
      <p><strong>Name:</strong> ${safe.name}</p>
      <p><strong>Email:</strong> ${safe.email}</p>
      <p><strong>Subject:</strong> ${safe.subject}</p>
      <p><strong>Message:</strong></p>
      <p>${safe.message}</p>
      <hr />
      <p>Sent from sattiyans.com contact form</p>
    `;

    const { data, error } = await resend.emails.send({
      from,
      to,
      subject: emailSubject,
      text: emailBodyText,
      html: emailBodyHtml,
      replyTo: email
    });

    if (error) {
      console.error("Resend error:", error);
      return jsonResponse({
        success: false,
        error: "Failed to send message"
      }, 502);
    }

    return jsonResponse({
      success: true,
      message: "Message sent successfully!",
      id: data?.id
    }, 200);

  } catch (error) {
    console.error("Contact form error:", error);

    return jsonResponse({
      success: false,
      error: "Internal server error"
    }, 500);
  }
};
