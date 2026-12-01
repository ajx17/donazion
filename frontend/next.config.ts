import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'export',
  basePath: '',
  /* config options here */
  reactCompiler: true,
  trailingSlash: true,
  images: { unoptimized: true }
};

export default nextConfig;
