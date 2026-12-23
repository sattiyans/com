import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const blog = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/blog" }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    draft: z.boolean().optional(),
    /** Optional project slug (e.g. "gsendr") to link this post to a case study */
    project: z.string().optional(),
    /** Optional tool slug (e.g. "lhdn-tax-relief") to link this post to a free tool */
    tool: z.string().optional(),
  }),
});

const work = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/work" }),
  schema: z.object({
    company: z.string(),
    role: z.string(),
    dateStart: z.coerce.date(),
    dateEnd: z.union([z.coerce.date(), z.string()]),
    location: z.string().optional(),
    summary: z.string().optional(),
    logo: z.string().optional(),
  }),
});

const projects = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/projects" }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    draft: z.boolean().optional(),
    role: z.string().optional(), // Your role in the project (e.g., "Backend Developer", "Full-Stack Developer", "Frontend Developer")
    password: z.string().optional(), // Password to protect/lock this project page
    client: z.string().optional(), // Client name (if project was done for a client)
    projectOwner: z.string().optional(), // Project owner/employer (if project is owned by employer)
    projectURL: z.string().url().optional(), // Live project URL (new field)
    demoURL: z.string().url().optional(), // Live project URL (legacy field, kept for backward compatibility)
    repoURL: z.string().url().optional(), // GitHub repository URL
    techStack: z.array(z.string()).optional(), // Array of technologies used
    problem: z.string().optional(), // Optional case-study problem summary
    solution: z.string().optional(), // Optional case-study solution summary
    results: z.union([z.string(), z.array(z.string())]).optional(), // Optional case-study outcomes
    metrics: z.array(z.string()).optional(), // Short headline stats for cards (e.g. "+145% views", "99.9% uptime")
    screenshots: z.array(z.string()).optional(), // Array of screenshot image paths/URLs
    thumbnail: z.string().optional(), // Thumbnail image for project listing (path or URL) - legacy, use featuredImage instead
    featuredImage: z.string().optional(), // Featured image for project listing page (path or URL)
  }),
});

export const collections = { blog, work, projects };
