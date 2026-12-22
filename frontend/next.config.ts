import type { NextConfig } from "next";

const isMobileExport = process.env.NEXT_OUTPUT_EXPORT === "true";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  ...(isMobileExport
    ? {
        output: "export",
        images: {
          unoptimized: true,
        },
      }
    : {
        async rewrites() {
          const target = (process.env.INTERNAL_API_URL || "http://127.0.0.1:8000").replace(/\/$/, "");
          return [
            {
              source: "/api/:path*",
              destination: `${target}/api/:path*`,
            },
          ];
        },
      }),
};

export default nextConfig;
