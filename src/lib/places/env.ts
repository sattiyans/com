// Private settings are read when the site runs. import.meta.env would write them into the built files.
// In development Astro only loads .env into import.meta.env, so that's the fallback there.
export function env(name: string): string | undefined {
  if (process.env[name]) return process.env[name];
  return import.meta.env.DEV ? (import.meta.env as Record<string, string | undefined>)[name] || undefined : undefined;
}
