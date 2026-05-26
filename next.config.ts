import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ['pdf-parse', 'playwright', 'playwright-extra', 'puppeteer-extra-plugin-stealth'],
};

export default nextConfig;
