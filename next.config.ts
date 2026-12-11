import type { NextConfig } from "next";

/**
 * The part of the security policy that is enforced: nobody shows our pages
 * inside theirs, where a reader could be had to press what they cannot see, no
 * page is given another address to work its links out from, nothing is
 * embedded, and no form is sent anywhere but here. None of it is about what a
 * page loads, so none of it can keep the map from being drawn.
 */
const ENFORCED = [
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "object-src 'none'",
  "form-action 'self'",
];

/**
 * The rest, tried out before it is enforced: what a page may load, and from
 * where. Everything of ours comes from here, and everything else is the map's,
 * from the hosts Google lists for it at
 * https://developers.google.com/maps/documentation/javascript/content-security-policy.
 * Google loads from many and changes them, and a host missed here, enforced,
 * would be a map with holes in it. So a browser blocks nothing for now and
 * says what it would have, which is reported like any failure (see
 * src/app/api/csp-report). Once that has been quiet for a couple of weeks,
 * these can go in with the ones above.
 *
 * Scripts and styles written in the page are let through. A page built ahead of
 * time, as the front page is, cannot carry the number used once that would tell
 * ours from anybody's.
 */
const TRIED_OUT = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' blob: https://*.googleapis.com https://*.gstatic.com https://*.google.com https://*.ggpht.com https://*.googleusercontent.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "img-src 'self' data: blob: https://*.googleapis.com https://*.gstatic.com https://*.google.com https://*.googleusercontent.com https://*.ggpht.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "connect-src 'self' data: blob: https://*.googleapis.com https://*.google.com https://*.gstatic.com",
  "frame-src https://*.google.com",
  "worker-src 'self' blob:",
  "report-uri /api/csp-report",
];

const nextConfig: NextConfig = {
  devIndicators: false,

  headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: ENFORCED.join("; ") },
          // Only on a built site: the development server runs code from text
          // and talks to its own socket, and would report itself all day.
          ...(process.env.NODE_ENV === "production"
            ? [{ key: "Content-Security-Policy-Report-Only", value: TRIED_OUT.join("; ") }]
            : []),
          // The same as frame-ancestors, for a browser too old to know it.
          { key: "X-Frame-Options", value: "DENY" },
          // A file is what we say it is, and is never guessed at and run.
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Another site is told that a reader came from here and not from
          // which page, since an editor's page is addressed by the key to the
          // trip. Most browsers do this unasked, and the older ones did not.
          // Our origin has to be told: Google checks the map's key against it.
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },

  /*
   * Memoises every component and hook at build time, so a render reaches only
   * the parts whose inputs changed. The planner holds what the pointer is
   * over at the top of the page, because the map and the list both answer to
   * it, and without this every card, leg and marker crossed rendered the
   * whole page again: the search, the settings and the sheets kept for the
   * printer included. The code already keeps the compiler's rules, which the
   * lint checks, so this changes what is rendered again and nothing else.
   */
  reactCompiler: true,

  experimental: {
    /*
     * A change sent with the connection down is held, not failed, and sent
     * again once the connection is back, checked for every few seconds in the
     * meantime; and the planner can tell the connection is down, to say so.
     * Without it, a place added on a train going into a tunnel was taken back
     * off the day, and the traveller was told to add it again. Every change
     * the planner sends comes to the same thing sent twice, so one that did
     * reach the server before the connection went is not made twice.
     */
    useOffline: true,
  },

  /*
   * Prisma's runtime folder is traced whole into every server function, and
   * most of it is for other databases and other runtimes: a query engine and
   * a query compiler for each of five databases, each as a base64 module, and
   * a source map for every file. Around 55 MB, none of it read by a Node
   * function talking to Postgres, which loads the compiler that `prisma
   * generate` wrote beside the client and nothing else. A function is
   * unpacked before it runs, so what is shipped is what a cold start waits
   * for.
   */
  outputFileTracingExcludes: {
    "/*": [
      "./node_modules/.pnpm/**/@prisma/client/runtime/*.wasm-base64.*",
      "./node_modules/.pnpm/**/@prisma/client/runtime/*.map",
    ],
  },

  /*
   * The browser the export prints with. @sparticuz/chromium unpacks it from
   * brotli archives in its own bin folder, found from a path it works out as
   * it runs, and a path worked out at run time is one the trace cannot follow.
   * Left to the trace, the function had the package's code and no browser,
   * every export on Linux threw before a page was opened, and the route
   * answered 502. Development never noticed: on a Mac the export prints with
   * the Chrome that is installed. Named by where pnpm keeps the package,
   * which is where its code runs from and so where it looks, and only for
   * the one route that prints, since the browser is most of 70 MB.
   */
  outputFileTracingIncludes: {
    "/api/export": [
      "./node_modules/.pnpm/@sparticuz+chromium@*/node_modules/@sparticuz/chromium/bin/**",
    ],
  },
};

export default nextConfig;
