import type { NextConfig } from "next";

/**
 * Sent with every response. The CSP covers what works without per-request
 * nonces: no plugins, no <base> tag tricks, and no framing by other sites
 * (frame-ancestors 'self' because the notes viewer frames our own PDFs).
 * A nonce-based script-src would make every page dynamic; add it in
 * report-only mode first if you want it.
 */
const securityHeaders = [
  { key: "Content-Security-Policy", value: "object-src 'none'; base-uri 'none'; frame-ancestors 'self'" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  // HTTPS only in production; development runs on http://localhost.
  ...(process.env.NODE_ENV === "production"
    ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }]
    : []),
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  cacheComponents: true,
  partialPrefetching: true,
  async redirects() {
    // There is one screen for both: "Log in or sign up". Query strings
    // (e.g. ?exams=jamb,waec from the landing page) are passed through.
    return [
      { source: "/signup", destination: "/login", permanent: false },
      // There is one subscription now (All-in-One); old package links go to it.
      { source: "/packages", destination: "/subscribe", permanent: true },
      { source: "/packages/:id/pay", destination: "/subscribe/pay", permanent: true },
      { source: "/admin/packages", destination: "/admin/subscription", permanent: true },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
