/**
 * Bokataa hosting entry.
 *
 * The storefront is a client-side Vite/React build, so the Worker only needs to
 * delegate to the static asset binding. `spa: true` in sites.manifest.json makes
 * unknown paths (e.g. /admin, /staff-access on a hard refresh) fall back to
 * index.html so the router can resolve them.
 */
export default {
  async fetch(request, env) {
    return env.ASSETS.fetch(request);
  },
};
