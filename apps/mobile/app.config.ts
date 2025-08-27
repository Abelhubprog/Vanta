import type { ExpoConfig } from "expo/config";

const scheme = "betvanta";

const config: ExpoConfig = {
  name: "BetVanta",
  slug: "betvanta",
  scheme,
  version: "0.1.0",
  orientation: "portrait",
  userInterfaceStyle: "automatic",
  runtimeVersion: {
    policy: "appVersion"
  },
  updates: {
    url: "https://u.expo.dev/00000000-0000-0000-0000-000000000000"
  },
  ios: {
    supportsTablet: false,
    bundleIdentifier: "com.betvanta.app",
    associatedDomains: [
      "applinks:betvanta.app",
      "applinks:beta.betvanta.app"
    ]
  },
  android: {
    package: "com.betvanta.app",
    intentFilters: [
      {
        action: "VIEW",
        data: [
          { scheme },
          { scheme: "https", host: "betvanta.app" },
          { scheme: "https", host: "beta.betvanta.app" }
        ],
        category: ["BROWSABLE", "DEFAULT"]
      }
    ]
  },
  experiments: {
    typedRoutes: true
  },
  extra: {
    router: {
      origin: "https://betvanta.app"
    }
  }
};

export default config;
