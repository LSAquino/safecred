import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/services/supabase";
import type { Perfil } from "@/types/database";

interface AuthContextValue {
  session: Session | null;
  perfil: Perfil | null;
  carregando: boolean;
  sair: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  session: null,
  perfil: null,
  carregando: true,
  sair: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_evento, novaSessao) => {
      setSession(novaSessao);
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    // Busca o perfil (role + filial_id) sempre que a sessão mudar.
    // É esse perfil que decide se o usuário cai na visão Admin ou Operador.
    async function buscarPerfil() {
      if (!session?.user?.id) {
        setPerfil(null);
        setCarregando(false);
        return;
      }
      const { data, error } = await supabase
        .from("perfis")
        .select("*")
        .eq("id", session.user.id)
        .single();

      if (error) {
        console.warn("[useAuth] erro ao buscar perfil:", error.message);
      }
      setPerfil(data ?? null);
      setCarregando(false);
    }
    buscarPerfil();
  }, [session]);

  async function sair() {
    await supabase.auth.signOut();
  }

  return (
    <AuthContext.Provider value={{ session, perfil, carregando, sair }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
