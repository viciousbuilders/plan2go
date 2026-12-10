/** What a deployment is told about itself, which is the environment it runs in. */
type Surroundings = Readonly<Record<string, string | undefined>>;

/**
 * Where this server answers, for the browser of ours that prints the export.
 *
 * Not read off the request. A request says which host it was sent to, and
 * whoever sends one can say anything, so a browser sent there would open
 * whatever page it was pointed at, from inside our own server.
 *
 * On Vercel the live site is its own domain, and a preview the address it was
 * given. Anywhere else, in development or on a machine of one's own, the
 * browser and the server are on the same machine, and the server is on the port
 * Next says it took. `askedAt` is left for a Vercel project that keeps these
 * from its functions: Vercel only hands a deployment what was sent to an
 * address of its own, so there the request can be believed.
 */
export function ownOrigin(env: Surroundings, askedAt: string): string {
  const given =
    env.VERCEL_ENV === "production" ? env.VERCEL_PROJECT_PRODUCTION_URL : env.VERCEL_URL;
  if (given !== undefined && given !== "") {
    return `https://${given}`;
  }
  if (env.PORT !== undefined && env.PORT !== "") {
    return `http://localhost:${env.PORT}`;
  }
  return askedAt;
}
