// Minimal declaration of the Deno globals the Edge Functions use, so that
// `npm run typecheck` (tsconfig.functions.json) can check index.ts with tsc.
// Supabase runs the functions on Deno, which provides the real ones.

declare namespace Deno {
  function serve(
    handler: (request: Request) => Response | Promise<Response>,
  ): unknown
  const env: {
    get(key: string): string | undefined
  }
  /**
   * The A or AAAA records of a name. Declared as optional: the runtime of
   * Supabase may not have it, and glucose-latest goes on without it.
   */
  const resolveDns:
    | ((
        query: string,
        recordType: 'A' | 'AAAA',
        options?: { signal?: AbortSignal },
      ) => Promise<string[]>)
    | undefined
}

/** Supabase's runtime: keeps the function alive until the promise ends. */
declare const EdgeRuntime: {
  waitUntil(promise: Promise<unknown>): void
}
