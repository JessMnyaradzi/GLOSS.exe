
/* =====================================
   GLOSS.exe — SUPABASE CONNECTION
===================================== */

// Supabase project URL
const SUPABASE_URL = "https://zwybhiiulaqwlstwudnj.supabase.co";

// Supabase publishable key
const SUPABASE_KEY = "sb_publishable_ImTPkxmQaHfxsZRFPj9I6A_IU9pD5Hj";

// Create Supabase connection
const glossSupabase = supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);
