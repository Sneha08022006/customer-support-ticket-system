import { createClient } from '@supabase/supabase-js';

// Credentials are injected at build time by Vite (see vite.config.ts define).
// They are the public anon-key pair, safe to embed in the browser bundle.
export const supabase = createClient(__SUPABASE_URL__, __SUPABASE_ANON_KEY__);
