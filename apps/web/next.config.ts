import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@negu/ui', '@negu/shared-types', '@negu/validation'],
};

export default nextConfig;
