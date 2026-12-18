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
      smallIcon: "ic_stat_deen",
      iconColor: "#0E3B32",
      sound: "deen_notification.wav",
    },
  },
};

export default config;
