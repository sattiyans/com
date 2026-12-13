# sattiyans.com

Personal site of Sattiyan Selvarajah: work, projects, blog, free tools (Malaysian finance calculators and developer utilities), a film and music corner, Places check-ins, and Luna, an AI assistant that answers questions about my work.

Live at [sattiyans.com](https://sattiyans.com).

## Stack

- [Astro](https://astro.build) 4 in hybrid mode (static pages, server routes for APIs) on Vercel
- Tailwind CSS, MDX content collections for blog posts, projects and work history
- Neon Postgres for Places
- OpenAI (gpt-4o-mini) for Luna, Resend for the contact form
- Letterboxd, stats.fm and TMDB for the film and music sections

## Run it locally

```bash
npm install
cp .env.example .env   # fill in the keys you need
npm run dev
```

Pages that need a key (Luna, contact, Places, posters) fail gracefully without it.

## Commands

| Command            | What it does                                        |
| ------------------ | --------------------------------------------------- |
| `npm run dev`      | Start the dev server at `localhost:4321`            |
| `npm run build`    | Build the knowledge base, then the site for Vercel  |
| `npm run preview`  | Preview the production build                        |
| `npm run lint`     | Run ESLint                                          |
| `npm run lint:fix` | Fix what ESLint can fix                             |

## Content

- Blog posts: `src/content/blog`
- Projects: `src/content/projects`
- Work history: `src/content/work`
- Free tools: `src/pages/tools`, listed in `src/data/tools.ts`

## Credits

Started from the [Astro Nano](https://github.com/markhorn-dev/astro-nano) theme by Mark Horn (MIT).

## License

MIT
