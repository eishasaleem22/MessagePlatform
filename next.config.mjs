/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  output: 'standalone',
  distDir: '.next',
  turbopack: {
    resolveAlias: {
      '@': './src',
    },
  },
  webpack: (config, { isServer }) => {
    return {
      ...config,
      optimization: {
        minimize: true,
      },
      performance: {
        maxEntrypointSize: 512000,
        maxAssetSize: 512000,
      },
    };
  },
};

export default nextConfig;
