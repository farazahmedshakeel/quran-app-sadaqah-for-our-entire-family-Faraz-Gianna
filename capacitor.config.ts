import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.deen.app",
  appName: "Deen",
  webDir: "out",
  backgroundColor: "#F5EFE3",
  server: {
    androidScheme: "https",
  },
  plugins: {
    LocalNotifications: {
      iconColor: "#0E3B32",
    },
  },
};

export default config;
