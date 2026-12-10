import * as SupabaseJs from '../node_modules/@supabase/supabase-js/dist/index.mjs';

export * from '../node_modules/@supabase/supabase-js/dist/index.mjs';

const createClientForEpr: typeof SupabaseJs.createClient = ((
  url: string,
  key: string,
  options?: unknown,
) => {
  const schema = process.env.NEXT_PUBLIC_SUPABASE_SCHEMA || 'epr_compass';
  const clientOptions = (options || {}) as Record<string, any>;

  return SupabaseJs.createClient(url, key, {
    ...clientOptions,
    db: {
      ...(clientOptions.db || {}),
      schema,
    },
  } as any);
}) as typeof SupabaseJs.createClient;

export { createClientForEpr as createClient };
