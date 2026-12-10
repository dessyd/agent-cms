import { createCMSHandler } from "./src/index.js";

let cachedHandler: ReturnType<typeof createCMSHandler> | null = null;

function getHandler(env: Env) {
  if (!cachedHandler) {
    cachedHandler = createCMSHandler({
      bindings: {
        db: env.DB,
        assets: env.ASSETS,
        ai: env.AI,
        vectorize: env.VECTORIZE,
        writeKey: env.CMS_WRITE_SECRET,
        environment: env.ENVIRONMENT,
        assetBaseUrl: env.ASSET_BASE_URL,
        siteUrl: env.SITE_URL,
      },
      hooks: {
        onPublish: ({ modelApiKey, recordId }) => {
          console.log(`[CMS] Published ${modelApiKey}:${recordId}`);
        },
      },
    });
  }
  return cachedHandler;
}

export default {
  fetch(request: Request, env: Env): Promise<Response> {
    return getHandler(env).fetch(request);
  },
  scheduled(_controller: ScheduledController, env: Env) {
    return getHandler(env).runScheduledTransitions();
  },
};

interface Env {
  DB: D1Database;
  ASSETS: R2Bucket;
  AI: {
    run(
      model: string,
      input: { text: string[] }
    ): Promise<{ data: number[][] }>;
  };
  VECTORIZE: {
    upsert(
      vectors: Array<{
        id: string;
        values: number[];
        metadata?: Record<string, string>;
      }>
    ): Promise<unknown>;
    deleteByIds(ids: string[]): Promise<unknown>;
    query(
      vector: number[],
      options: { topK: number; returnMetadata?: "all" | "none" }
    ): Promise<{
      matches: Array<{ id: string; score: number; metadata?: Record<string, string> }>;
    }>;
  };
  ENVIRONMENT: string;
  CMS_WRITE_SECRET: string;
  ASSET_BASE_URL: string;
  SITE_URL: string;
}
