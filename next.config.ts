import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const nextConfig: NextConfig = {
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  serverExternalPackages: ["pino", "@node-rs/argon2"],
};

export default createNextIntlPlugin("./lib/server/i18n/request.ts")(nextConfig);
