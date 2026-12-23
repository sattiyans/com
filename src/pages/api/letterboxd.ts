import type { APIRoute } from "astro";
import { env } from "@lib/places/env";
import type { WatchedItem } from "@types";
import {
  cleanLetterboxdTitle,
  extractLetterboxdRating,
  stripLetterboxdTitleSuffixes,
} from "@lib/letterboxd-rss";

// Ensure this route is never prerendered or cached
export const prerender = false;

export const GET: APIRoute = async () => {
  try {
    // Letterboxd RSS feed URL for user activity with aggressive cache busting
    const username = "sattiyans"; // Your Letterboxd username
    const timestamp = Date.now();
    const randomId = Math.random().toString(36).substring(2, 15);
    const cacheBuster = `?t=${timestamp}&r=${randomId}&v=${Math.floor(Math.random() * 10000)}`;
    const rssUrl = `https://letterboxd.com/${username}/rss/${cacheBuster}`;
    
    console.log("🔄 Fetching Letterboxd RSS with cache busting:", rssUrl);
    console.log("⏰ Request timestamp:", new Date(timestamp).toISOString());
    
    const response = await fetch(rssUrl, {
      method: "GET",
      cache: "no-store", // Force no caching
      headers: {
        "Cache-Control": "no-cache, no-store, must-revalidate, max-age=0",
        "Pragma": "no-cache",
        "Expires": "0",
        "If-Modified-Since": "Thu, 01 Jan 1970 00:00:00 GMT",
        "If-None-Match": `"${timestamp}-${randomId}"`,
        "User-Agent": `Mozilla/5.0 (compatible; PortfolioBot/1.0; ${timestamp})`,
        "Accept": "application/rss+xml, application/xml, text/xml, */*",
        "Accept-Encoding": "gzip, deflate, br",
        "Connection": "keep-alive"
      }
    });
    
    if (!response.ok) {
      throw new Error(`Failed to fetch RSS feed: ${response.status}`);
    }
    
    const xmlText = await response.text();
    console.log("RSS feed fetched successfully, length:", xmlText.length);
    
    // Parse the RSS XML to extract watched films
    const watchedItems = await parseLetterboxdRSS(xmlText);
    console.log("Parsed items:", watchedItems.length);
    
    const responseTimestamp = Date.now();
    const responseETag = `"${responseTimestamp}-${Math.random().toString(36).substring(2, 15)}"`;
    
    // Add timestamp to response data to help with cache debugging
    const responseData = {
      items: watchedItems,
      timestamp: responseTimestamp,
      fetchedAt: new Date(responseTimestamp).toISOString()
    };
    
    return new Response(JSON.stringify(responseData), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-cache, no-store, must-revalidate, max-age=0, private",
        "Pragma": "no-cache",
        "Expires": "Thu, 01 Jan 1970 00:00:00 GMT",
        "Last-Modified": new Date(responseTimestamp).toUTCString(),
        "ETag": responseETag,
        "Vary": "Accept-Encoding, User-Agent",
        "X-Cache-Status": "MISS",
        "X-Response-Time": `${Date.now() - timestamp}ms`,
        "X-Timestamp": responseTimestamp.toString(),
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET",
        "Access-Control-Allow-Headers": "Content-Type, Cache-Control, Pragma"
      }
    });
    
  } catch (error) {
    console.error("Error fetching Letterboxd data:", error);
    
    return new Response(JSON.stringify({ 
      error: "Failed to fetch Letterboxd data",
      items: [],
      timestamp: Date.now()
    }), {
      status: 500,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-cache, no-store, must-revalidate, max-age=0, private",
        "Pragma": "no-cache",
        "Expires": "Thu, 01 Jan 1970 00:00:00 GMT",
        "X-Cache-Status": "ERROR"
      }
    });
  }
};

async function parseLetterboxdRSS(xmlText: string): Promise<WatchedItem[]> {
  const items: WatchedItem[] = [];
  
  try {
    // Simple XML parsing using regex (for now)
    // In production, you might want to use a proper XML parser
    
    // Extract item entries
    const itemRegex = /<item>([\s\S]*?)<\/item>/g;
    const itemsMatch = xmlText.match(itemRegex);
    
    if (!itemsMatch) {
      return items;
    }
    
    for (const itemXml of itemsMatch) {
      try {
        // Extract title
        const titleMatch = itemXml.match(/<title>(.*?)<\/title>/);
        const title = titleMatch ? stripLetterboxdTitleSuffixes(titleMatch[1].trim()) : "";
        console.log("Raw RSS title:", title);
        
        // Extract link
        const linkMatch = itemXml.match(/<link>(.*?)<\/link>/);
        const link = linkMatch ? linkMatch[1].trim() : "";
        
        // Extract pubDate (watched date)
        const dateMatch = itemXml.match(/<pubDate>(.*?)<\/pubDate>/);
        const pubDate = dateMatch ? new Date(dateMatch[1].trim()) : new Date();
        
        // Extract description to check if it's a review
        const descMatch = itemXml.match(/<description>([\s\S]*?)<\/description>/);
        const description = descMatch ? descMatch[1].trim() : "";
        
        // Only include films (not lists or other activity)
        if (title && link && link.includes("/film/") && !link.includes("/list/")) {
          const { title: cleanTitle, year } = cleanLetterboxdTitle(title, link);
          
          // Only fetch poster for first 12 items to keep it fast
          let posterUrl: string | undefined = undefined;
          if (items.length < 12) {
            posterUrl = await getPosterUrl(cleanTitle, year);
          }
          
          items.push({
            id: `letterboxd-${Date.now()}-${Math.random()}`,
            title: cleanTitle,
            year,
            type: "film",
            platform: "letterboxd",
            watchedDate: pubDate,
            url: link,
            posterUrl,
            // Extract rating if available
            rating: extractLetterboxdRating(title),
            reviewText: extractReviewText(description)
          });
        }
      } catch (itemError) {
        console.error("Error parsing item:", itemError);
        continue;
      }
    }
    
  } catch (parseError) {
    console.error("Error parsing RSS:", parseError);
  }
  
  // Return only the latest 12 items
  return items.slice(0, 12);
}

async function getPosterUrl(title: string, year: number): Promise<string | undefined> {
  try {
    // TMDB API search. The key must come from the environment, never from the repo.
    const tmdbApiKey = env("TMDB_API_KEY");
    if (!tmdbApiKey) return undefined;

    const searchUrl = `https://api.themoviedb.org/3/search/movie?api_key=${tmdbApiKey}&query=${encodeURIComponent(title)}&year=${year}`;
    const response = await fetch(searchUrl);
    
    if (response.ok) {
      const data = await response.json();
      
      if (data.results && data.results.length > 0) {
        const posterPath = data.results[0].poster_path;
        if (posterPath) {
          return `https://image.tmdb.org/t/p/w500${posterPath}`;
        }
      }
    }
  } catch (error) {
    console.error("Error fetching poster:", error);
  }
  
  return undefined;
}

function extractReviewText(description: string): string | undefined {
  if (!description) return undefined;

  // RSS description can be wrapped in CDATA and include HTML paragraphs.
  const raw = description
    .replace(/^\s*<!\[CDATA\[/i, "")
    .replace(/\]\]>\s*$/i, "")
    .trim();

  const withParagraphBreaks = raw
    .replace(/<\/p>\s*<p[^>]*>/gi, "\n\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/?p[^>]*>/gi, "")
    .replace(/<[^>]*>/g, "");

  const decoded = decodeHtmlEntities(withParagraphBreaks);
  const normalized = decoded
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return normalized || undefined;
}

function decodeHtmlEntities(input: string): string {
  const namedDecoded = input
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, "\"")
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");

  return namedDecoded
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = Number(dec);
      return Number.isFinite(code) ? String.fromCharCode(code) : _;
    })
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCharCode(code) : _;
    });
}