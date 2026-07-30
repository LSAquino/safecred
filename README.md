# Emprestimo App

App mobile (React Native + Expo + TypeScript) para gestão de empréstimos — Matriz + Filiais.

## Como rodar

Este projeto já vem com a estrutura, `package.json` e código-fonte prontos.
Como o ambiente que gerou este projeto não tem acesso à internet, você precisa
instalar as dependências localmente:

```bash
cd emprestimo-app
npm install
```

Depois, configure as variáveis de ambiente:

```bash
cp .env.example .env
# edite .env com a URL e a anon key do seu projeto Supabase (Settings > API)
```

E rode:

```bash
npx expo start
```

## Estrutura de pastas

```
emprestimo-app/
├── App.tsx
├── app.json
├── babel.config.js
├── tsconfig.json
├── package.json
├── .env.example
└── src/
    ├── components/        # componentes reutilizáveis (vazio por enquanto)
    ├── screens/
    │   ├── Auth/
    │   │   └── LoginScreen.tsx
    │   ├── Dashboard/
    │   │   └── DashboardScreen.tsx
    │   ├── Clientes/
    │   │   └── ClientesScreen.tsx
    │   ├── Emprestimos/
    │   │   └── EmprestimosScreen.tsx
    │   └── Parcelas/
    │       └── ParcelasScreen.tsx
    ├── navigation/
    │   ├── AuthStack.tsx
    │   ├── AppStack.tsx
    │   └── RootNavigator.tsx
    ├── services/
    │   └── supabase.ts
    ├── hooks/
    │   └── useAuth.tsx
    ├── types/
    │   └── database.ts
    └── utils/              # helpers (vazio por enquanto)
```

## Pendências conhecidas (discutidas no design)

- Login é por e-mail (Supabase Auth nativo). Login por CPF precisa de uma resolução
  CPF → e-mail antes do `signInWithPassword` (ver comentário em `LoginScreen.tsx`).
- A função RPC `verificar_status_cliente` usada em `ClientesScreen.tsx` ainda
  precisa ser criada no Supabase (SECURITY DEFINER, faz a checagem cross-filial).
- RLS (row-level security) ainda não foi definido nas tabelas.
- Tabela `pagamentos` (histórico de baixas parciais/renegociação) ainda não existe no schema.
