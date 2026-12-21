import type { NextConfig } from "next";
const config: NextConfig = {
  devIndicators: false,
  webpack(config, { dev }) {
    if (dev && !process.env.VERCEL && process.env.BOXBANDE_LOCAL_E2E === "1") {
      config.resolve.alias["@vercel/blob"] = process.cwd() + "/tests/blob.ts";
    }
    return config;
  },
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "same-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          {
            key: "Content-Security-Policy",
            value:
              "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'",
          },
        ],
      },
    ];
  },
};
export default config;
