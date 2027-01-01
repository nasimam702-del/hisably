import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.hisably.app",
  appName: "Hisably",
  webDir: "dist/public",
  server: {
    androidScheme: "https",
  },
};

export default config;
