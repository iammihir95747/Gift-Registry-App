import { ExpoConfig, ConfigContext } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Event Gift Registry Manager Clone',
  slug: 'giftregistry',
  version: '1.0.0',
  orientation: 'portrait',
  platforms: ['ios', 'android', 'web'],
  icon: './assets/images/icon.png',
  scheme: 'giftregistry',
  userInterfaceStyle: 'automatic',
  newArchEnabled: true,
  splash: {
    image: './assets/images/splash-icon.png',
    resizeMode: 'contain',
    backgroundColor: '#ffffff',
  },
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'app.rork.event-gift-registry-manager-dxzrqwpt',
    associatedDomains: ['applinks:giftregistry.app'],
    runtimeVersion: '1.0.0',
  },
  android: {
    adaptiveIcon: {
      foregroundImage: './assets/images/adaptive-icon.png',
      backgroundColor: '#ffffff',
    },
    package: 'com.pratikgiri.eventgiftregistrymanagerdxzrqwpt',
    runtimeVersion: '1.0.0',
    intentFilters: [
      {
        action: 'VIEW',
        data: [
          {
            scheme: 'https',
            host: 'giftregistry.app',
            pathPrefix: '/',
          },
        ],
        category: ['BROWSABLE', 'DEFAULT'],
      },
    ],
  },
  web: {
    favicon: './assets/images/favicon.png',
  },
  plugins: [
    [
      'expo-router',
      {
        origin: 'https://giftregistry.app',
      },
    ],
    'expo-font',
    'expo-web-browser',
    [
      'expo-image-picker',
      {
        photosPermission: 'The app accesses your photos to let you share them.',
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    router: {
      origin: 'https://giftregistry.app',
    },
    eas: {
      projectId: 'd531677e-b752-4a98-a237-4ffd99c141db',
    },
  },
  owner: 'taskgiftregistryappcollbration',
  updates: {
    url: 'https://u.expo.dev/d531677e-b752-4a98-a237-4ffd99c141db',
    enabled: false,
  },
});