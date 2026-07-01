import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Increase body size limit for video uploads
  experimental: {
    serverActions: {
      bodySizeLimit: "50mb",
    },
  },
  // Vercel handles this natively; Netlify uses @netlify/plugin-nextjs
  // No special output config needed — both platforms auto-detect Next.js
};

export default nextConfig;
