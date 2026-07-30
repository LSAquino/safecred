-- ==============================================================================
-- PROJETO: App de Gerenciamento de Empréstimos (Empresa X)
-- MÓDULO: Script de Políticas RLS (Row Level Security) e Função RPC Trava Anti-Inadimplência
-- DATA: 29/07/2026
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. FUNÇÕES AUXILIARES DE AUTENTICAÇÃO E PERFIL
-- ------------------------------------------------------------------------------
-- Retorna o role do usuário logado (ADMIN ou OPERADOR) da tabela public.perfis
CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.perfis WHERE id = auth.uid();
$$;

-- Retorna a filial_id vinculada ao usuário logado
CREATE OR REPLACE FUNCTION public.get_user_filial_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT filial_id FROM public.perfis WHERE id = auth.uid();
$$;

-- ------------------------------------------------------------------------------
-- 2. HABILITAR ROW LEVEL SECURITY (RLS) NAS TABELAS
-- ------------------------------------------------------------------------------
ALTER TABLE public.perfis ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.filiais ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clientes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.emprestimos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.parcelas ENABLE ROW LEVEL SECURITY;

-- ------------------------------------------------------------------------------
-- 3. POLÍTICAS RLS POR TABELA
-- ------------------------------------------------------------------------------

-- ---------------------------------------------------
-- 3.1 TABELA: perfis
-- ---------------------------------------------------
DROP POLICY IF EXISTS "Usuário lê próprio perfil ou Admin lê todos" ON public.perfis;
CREATE POLICY "Usuário lê próprio perfil ou Admin lê todos"
ON public.perfis FOR SELECT
USING (id = auth.uid() OR public.get_user_role() = 'ADMIN');

DROP POLICY IF EXISTS "Admin gerencia todos os perfis" ON public.perfis;
CREATE POLICY "Admin gerencia todos os perfis"
ON public.perfis FOR ALL
USING (public.get_user_role() = 'ADMIN');

-- ---------------------------------------------------
-- 3.2 TABELA: filiais
-- ---------------------------------------------------
DROP POLICY IF EXISTS "Operador vê sua filial e Admin vê todas" ON public.filiais;
CREATE POLICY "Operador vê sua filial e Admin vê todas"
ON public.filiais FOR SELECT
USING (id = public.get_user_filial_id() OR public.get_user_role() = 'ADMIN');

DROP POLICY IF EXISTS "Admin gerencia filiais" ON public.filiais;
CREATE POLICY "Admin gerencia filiais"
ON public.filiais FOR ALL
USING (public.get_user_role() = 'ADMIN');

-- ---------------------------------------------------
-- 3.3 TABELA: clientes
-- ---------------------------------------------------
-- Clientes podem ser consultados por qualquer operador autenticado (necessário para consulta preventiva por CPF)
DROP POLICY IF EXISTS "Usuários autenticados leem clientes" ON public.clientes;
CREATE POLICY "Usuários autenticados leem clientes"
ON public.clientes FOR SELECT
TO authenticated
USING (true);

DROP POLICY IF EXISTS "Usuários autenticados cadastram clientes" ON public.clientes;
CREATE POLICY "Usuários autenticados cadastram clientes"
ON public.clientes FOR INSERT
TO authenticated
WITH CHECK (true);

DROP POLICY IF EXISTS "Admin gerencia clientes completas" ON public.clientes;
CREATE POLICY "Admin gerencia clientes completas"
ON public.clientes FOR ALL
USING (public.get_user_role() = 'ADMIN');

-- ---------------------------------------------------
-- 3.4 TABELA: emprestimos
-- ---------------------------------------------------
DROP POLICY IF EXISTS "Operador lê empréstimos da sua filial" ON public.emprestimos;
CREATE POLICY "Operador lê empréstimos da sua filial"
ON public.emprestimos FOR SELECT
USING (
  filial_id = public.get_user_filial_id() 
  OR public.get_user_role() = 'ADMIN'
);

DROP POLICY IF EXISTS "Operador insere empréstimos na sua filial" ON public.emprestimos;
CREATE POLICY "Operador insere empréstimos na sua filial"
ON public.emprestimos FOR INSERT
WITH CHECK (
  filial_id = public.get_user_filial_id() 
  OR public.get_user_role() = 'ADMIN'
);

DROP POLICY IF EXISTS "Operador atualiza empréstimos da sua filial" ON public.emprestimos;
CREATE POLICY "Operador atualiza empréstimos da sua filial"
ON public.emprestimos FOR UPDATE
USING (
  filial_id = public.get_user_filial_id() 
  OR public.get_user_role() = 'ADMIN'
);

DROP POLICY IF EXISTS "Admin acesso total a empréstimos" ON public.emprestimos;
CREATE POLICY "Admin acesso total a empréstimos"
ON public.emprestimos FOR ALL
USING (public.get_user_role() = 'ADMIN');

-- ---------------------------------------------------
-- 3.5 TABELA: parcelas
-- ---------------------------------------------------
DROP POLICY IF EXISTS "Operador lê parcelas da sua filial" ON public.parcelas;
CREATE POLICY "Operador lê parcelas da sua filial"
ON public.parcelas FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.emprestimos e
    WHERE e.id = parcelas.emprestimo_id
      AND (e.filial_id = public.get_user_filial_id() OR public.get_user_role() = 'ADMIN')
  )
);

DROP POLICY IF EXISTS "Operador insere parcelas da sua filial" ON public.parcelas;
CREATE POLICY "Operador insere parcelas da sua filial"
ON public.parcelas FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.emprestimos e
    WHERE e.id = parcelas.emprestimo_id
      AND (e.filial_id = public.get_user_filial_id() OR public.get_user_role() = 'ADMIN')
  )
);

DROP POLICY IF EXISTS "Operador atualiza/baixa parcelas da sua filial" ON public.parcelas;
CREATE POLICY "Operador atualiza/baixa parcelas da sua filial"
ON public.parcelas FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.emprestimos e
    WHERE e.id = parcelas.emprestimo_id
      AND (e.filial_id = public.get_user_filial_id() OR public.get_user_role() = 'ADMIN')
  )
);

DROP POLICY IF EXISTS "Admin acesso total a parcelas" ON public.parcelas;
CREATE POLICY "Admin acesso total a parcelas"
ON public.parcelas FOR ALL
USING (public.get_user_role() = 'ADMIN');

-- ------------------------------------------------------------------------------
-- 4. FUNÇÃO RPC: verificar_status_cliente (TRAVA ANTI-INADIMPLÊNCIA GLOBAL)
-- ------------------------------------------------------------------------------
-- Esta função verifica se um CPF possui alguma parcela com status 'ATRASADA'
-- em QUALQUER filial do grupo Empresa X.
-- Usa SECURITY DEFINER para ultrapassar a restrição do RLS da filial do operador.
CREATE OR REPLACE FUNCTION public.verificar_status_cliente(p_cpf_cnpj TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_bloqueado BOOLEAN;
BEGIN
  SELECT EXISTS (
    SELECT 1
    FROM public.clientes c
    INNER JOIN public.emprestimos e ON e.cliente_id = c.id
    INNER JOIN public.parcelas p ON p.emprestimo_id = e.id
    WHERE regexp_replace(c.cpf_cnpj, '\D', '', 'g') = regexp_replace(p_cpf_cnpj, '\D', '', 'g')
      AND p.status_pagamento = 'ATRASADA'
  ) INTO v_bloqueado;

  RETURN v_bloqueado; -- Retorna TRUE se bloqueado por inadimplência, FALSE se limpo.
END;
$$;

-- ------------------------------------------------------------------------------
-- 5. FUNÇÃO RPC COMPLEMENTAR: obter_status_detalhado_cliente
-- ------------------------------------------------------------------------------
-- Retorna os três status descritos no planejamento (BLOQUEADO, ATENCAO, LIBERADO)
CREATE OR REPLACE FUNCTION public.obter_status_detalhado_cliente(p_cpf_cnpj TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_possui_atrasada BOOLEAN;
  v_possui_ativo BOOLEAN;
BEGIN
  -- 1. Verifica se há parcelas atrasadas em qualquer filial
  SELECT EXISTS (
    SELECT 1
    FROM public.clientes c
    INNER JOIN public.emprestimos e ON e.cliente_id = c.id
    INNER JOIN public.parcelas p ON p.emprestimo_id = e.id
    WHERE regexp_replace(c.cpf_cnpj, '\D', '', 'g') = regexp_replace(p_cpf_cnpj, '\D', '', 'g')
      AND p.status_pagamento = 'ATRASADA'
  ) INTO v_possui_atrasada;

  IF v_possui_atrasada THEN
    RETURN 'BLOQUEADO';
  END IF;

  -- 2. Verifica se há empréstimos ativos em dia em qualquer filial
  SELECT EXISTS (
    SELECT 1
    FROM public.clientes c
    INNER JOIN public.emprestimos e ON e.cliente_id = c.id
    WHERE regexp_replace(c.cpf_cnpj, '\D', '', 'g') = regexp_replace(p_cpf_cnpj, '\D', '', 'g')
      AND e.status = 'ATIVO'
  ) INTO v_possui_ativo;

  IF v_possui_ativo THEN
    RETURN 'ATENCAO';
  END IF;

  -- 3. Sem parcelas em atraso nem empréstimos ativos pendentes
  RETURN 'LIBERADO';
END;
$$;
