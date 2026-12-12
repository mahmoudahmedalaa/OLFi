import type { NextConfig } from "next";
import deploymentConfig from "./vercel.json";

const nextConfig: NextConfig = {
  // Raw-source deployments do not apply vercel.json environment settings.
  // Only this nonsecret, owner-approved demo flag is included in the build.
  env: {
    OLFI_ADMIN_DEMO_ACCESS:
      process.env.OLFI_ADMIN_DEMO_ACCESS ?? deploymentConfig.env.OLFI_ADMIN_DEMO_ACCESS,
  },
};

export default nextConfig;
