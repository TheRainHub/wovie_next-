import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Every next/image picture comes from TMDB, which serves ready-made sizes;
    // see app/lib/tmdb-image.ts.
    loader: "custom",
    loaderFile: "./app/lib/tmdb-image.ts",
  },
};

export default nextConfig;
