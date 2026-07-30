import "react-native-url-polyfill/auto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

// As variáveis EXPO_PUBLIC_* são lidas do arquivo .env na raiz do projeto
// (copie o .env.example para .env e preencha com os dados do seu projeto Supabase:
// Settings > API > Project URL / anon public key).
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "";
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "";

if (!supabaseUrl || !supabaseAnonKey) {
  // Não lançamos erro fatal aqui para não quebrar o bundler em dev,
  // mas isso indica que o .env não foi configurado.
  console.warn(
    "[supabase] EXPO_PUBLIC_SUPABASE_URL ou EXPO_PUBLIC_SUPABASE_ANON_KEY não configurados. " +
      "Verifique o arquivo .env na raiz do projeto."
  );
}

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    // AsyncStorage é obrigatório em React Native: sem isso, a sessão
    // não persiste entre reaberturas do app.
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    // Em apps mobile não há URL de callback de navegador para detectar sessão.
    detectSessionInUrl: false,
  },
});
