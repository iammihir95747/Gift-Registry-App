import { FetchCreateContextFnOptions } from "@trpc/server/adapters/fetch";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// Context creation function
export const createContext = async (opts: FetchCreateContextFnOptions) => {
  return {
    req: opts.req,
    resHeaders: opts.resHeaders,
    info: opts.info,
    db: prisma, // <-- add your DB here
    user: null, // <-- add auth info if needed
  };
};

export type Context = Awaited<ReturnType<typeof createContext>>;
