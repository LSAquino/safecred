// Tipos espelhando exatamente as tabelas criadas no Supabase.
// Quando você gerar os tipos automaticamente (supabase gen types typescript),
// pode substituir este arquivo pelo gerado — a estrutura abaixo é o ponto de partida manual.

export type TipoFilial = "MATRIZ" | "FILIAL";
export type RolePerfil = "ADMIN" | "OPERADOR";
export type StatusEmprestimo = "ATIVO" | "QUITADO" | "CANCELADO";
export type StatusParcela = "PENDENTE" | "PAGA" | "ATRASADA";

export interface Filial {
  id: string;
  nome: string;
  cnpj: string;
  tipo: TipoFilial;
  matriz_id: string | null;
}

export interface Perfil {
  id: string; // mesmo UUID do auth.users
  nome: string;
  role: RolePerfil;
  filial_id: string | null;
}

export interface Cliente {
  id: string;
  cpf_cnpj: string;
  nome: string;
  telefone: string | null;
  criado_em: string;
}

export interface Emprestimo {
  id: string;
  cliente_id: string;
  filial_id: string;
  usuario_id: string;
  valor_principal: number;
  taxa_juros_mensal: number;
  status: StatusEmprestimo;
  data_criacao: string;
}

export interface Parcela {
  id: string;
  emprestimo_id: string;
  numero_parcela: number;
  data_vencimento: string;
  valor_parcela: number;
  status_pagamento: StatusParcela;
}

// Retorno da função RPC verificar_status_cliente (ver conversa sobre a trava anti-inadimplência)
export type StatusClienteGrupo = "LIBERADO" | "ATENCAO" | "BLOQUEADO";

export interface Database {
  public: {
    Tables: {
      filiais: { Row: Filial; Insert: Partial<Filial>; Update: Partial<Filial>; Relationships: [] };
      perfis: { Row: Perfil; Insert: Partial<Perfil>; Update: Partial<Perfil>; Relationships: [] };
      clientes: { Row: Cliente; Insert: Partial<Cliente>; Update: Partial<Cliente>; Relationships: [] };
      emprestimos: { Row: Emprestimo; Insert: Partial<Emprestimo>; Update: Partial<Emprestimo>; Relationships: [] };
      parcelas: { Row: Parcela; Insert: Partial<Parcela>; Update: Partial<Parcela>; Relationships: [] };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      obter_status_detalhado_cliente: {
        Args: { p_cpf_cnpj: string };
        Returns: unknown;
      };
      verificar_status_cliente: {
        Args: { p_cpf_cnpj: string };
        Returns: string;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
}
