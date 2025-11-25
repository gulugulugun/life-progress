import { createClient } from '@supabase/supabase-js';

// 这些环境变量需要在 .env.local 文件中设置，或者在部署平台（如 Vercel）的环境变量中设置
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

