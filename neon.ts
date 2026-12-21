import { defineConfig } from "@neon/config/v1";

export default defineConfig({
  auth: true,
  buckets: {
    media: {
      access: "public_read",
    },
  },
  functions: {
    portfolio: {
      name: "Portfolio Projects API",
      source: "functions/api.ts",
      env: {
        ADMIN_EMAILS: {
          value: process.env.ADMIN_EMAILS,
          required: true,
        },
        SITE_URL: {
          value: process.env.VITE_SITE_URL ?? "https://afedikou.dev",
          required: false,
        },
      },
    },
  },
  // Branch policy: per-branch tuning
  branch: (branch) => {
    if (branch.isDefault) {
      // Default branch: no overrides, uses project defaults
      return {};
    }
    if (!branch.exists) {
      // New non-default branches: auto-expire
      // Run `neon checkout <name>` to create a new branch with these settings
      return { ttl: "7d" };
    }
    // Existing branch: no changes
    return {};
  },
});
