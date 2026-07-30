import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useAuth } from "@/hooks/useAuth";

import { DashboardScreen } from "@/screens/Dashboard/DashboardScreen";
import { ClientesScreen } from "@/screens/Clientes/ClientesScreen";
import { CadastroClienteScreen } from "@/screens/Clientes/CadastroClienteScreen";
import { ListaEmprestimosScreen } from "@/screens/Emprestimos/ListaEmprestimosScreen";
import { SimuladorScreen } from "@/screens/Emprestimos/SimuladorScreen";
import { BaixaParcelasScreen } from "@/screens/Parcelas/BaixaParcelasScreen";

export type AppTabParamList = {
  Dashboard: undefined;
  ClientesStack: undefined;
  EmprestimosStack: undefined;
  Cobranca: undefined;
};

export type ClientesStackParamList = {
  ClientesLista: undefined;
  CadastroCliente: undefined;
};

export type EmprestimosStackParamList = {
  ListaEmprestimos: undefined;
  SimuladorEmprestimo: undefined;
};

const Tab = createBottomTabNavigator<AppTabParamList>();
const ClientesNav = createNativeStackNavigator<ClientesStackParamList>();
const EmprestimosNav = createNativeStackNavigator<EmprestimosStackParamList>();

function ClientesStackNavigator() {
  return (
    <ClientesNav.Navigator screenOptions={{ headerShown: false }}>
      <ClientesNav.Screen name="ClientesLista" component={ClientesScreen} />
      <ClientesNav.Screen
        name="CadastroCliente"
        component={CadastroClienteScreen}
        options={{ headerShown: true, title: "Novo Cliente" }}
      />
    </ClientesNav.Navigator>
  );
}

function EmprestimosStackNavigator() {
  return (
    <EmprestimosNav.Navigator screenOptions={{ headerShown: false }}>
      <EmprestimosNav.Screen name="ListaEmprestimos" component={ListaEmprestimosScreen} />
      <EmprestimosNav.Screen
        name="SimuladorEmprestimo"
        component={SimuladorScreen}
        options={{ headerShown: true, title: "Simulador & Novo Contrato" }}
      />
    </EmprestimosNav.Navigator>
  );
}

export function AppStack() {
  const { perfil } = useAuth();
  const isAdmin = perfil?.role === "ADMIN";

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: true,
        tabBarActiveTintColor: "#1E3A8A",
        tabBarInactiveTintColor: "#64748B",
        tabBarStyle: {
          paddingBottom: 6,
          paddingTop: 6,
          height: 60,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: "600",
        },
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{ title: "Dashboard" }}
      />
      <Tab.Screen
        name="ClientesStack"
        component={ClientesStackNavigator}
        options={{ title: "Clientes", headerShown: false }}
      />
      <Tab.Screen
        name="EmprestimosStack"
        component={EmprestimosStackNavigator}
        options={{ title: "Empréstimos", headerShown: false }}
      />
      <Tab.Screen
        name="Cobranca"
        component={BaixaParcelasScreen}
        options={{ title: "Cobrança" }}
      />
    </Tab.Navigator>
  );
}
