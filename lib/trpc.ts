import { createTRPCReact } from '@trpc/react-query';
import { createTRPCClient, httpBatchLink } from '@trpc/client';
import { AppRouter } from '@/backend/hono';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import superjson from 'superjson';

// Get the base URL for the API
function getBaseUrl() {
  // In development, use the localhost URL
  if (__DEV__) {
    // For mobile devices in development, use the IP address
    const localhost = Platform.OS === 'android' ? '10.0.2.2' : 'localhost';
    
    // Use the correct port for the development server
    // For Expo, we need to use the same port as the dev server
    return Platform.OS === 'web' 
      ? '' // Empty string for web uses the current origin
      : `http://${localhost}:8081`;
  }
  
  // In production, use the deployed URL
  if (Constants.expoConfig?.extra?.apiUrl) {
    return Constants.expoConfig.extra.apiUrl;
  }
  
  // Fallback to the current origin
  return '';
}

// Create a TRPC client
export const trpcClient = createTRPCClient<AppRouter>({
  links: [
    httpBatchLink({
      url: `${getBaseUrl()}/api/trpc`,
      // Optional: Add headers here if needed
      headers: () => {
        return {
          'Content-Type': 'application/json',
        };
      },
      transformer: superjson,
    }),
  ],
});

// Create a TRPC React client
export const trpc = createTRPCReact<AppRouter>();