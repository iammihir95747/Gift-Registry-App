import { Hono } from 'hono';
import { handle } from 'hono/vercel';
import { cors } from 'hono/cors';
import { createContext } from './trpc/create-context';
import { appRouter } from './trpc/app-router';
import { fetchRequestHandler } from '@trpc/server/adapters/fetch';

// Create Hono app
const app = new Hono().basePath('/api');

// Add CORS middleware
app.use('*', cors());

// Add health check endpoint
app.get('/health', (c) => c.json({ status: 'ok' }));

// Add tRPC endpoint
app.all('/trpc/*', async (c) => {
  // Handle tRPC requests
  return await fetchRequestHandler({
    endpoint: '/api/trpc',
    req: c.req.raw,
    router: appRouter,
    createContext: ({ req, resHeaders, info }) => createContext({ 
      req, 
      resHeaders,
      info,
    }),
    onError: ({ error }) => {
      console.error('tRPC error:', error);
    },
  });
});

// Export for Vercel
export default handle(app);

// Export type router for client
export type AppRouter = typeof appRouter;