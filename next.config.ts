import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Amplify sets these two at build time now that the app has a backend.
  // Listing them here makes them available to browser code (Next.js hides
  // env vars from the browser unless they're listed here or prefixed NEXT_PUBLIC_).
  // Both are safe in the browser: the publishable key only grants the "anon"
  // role until a user signs in, and row-level security does the rest.
  // Never add ANTHROPIC_API_KEY or OPENWEATHERMAP_API_KEY here.
  env: {
    AMPLIFY_BACKEND_URL: process.env.AMPLIFY_BACKEND_URL ?? "",
    AMPLIFY_BACKEND_PUBLISHABLE_KEY: process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY ?? "",
  },
};

export default nextConfig;
