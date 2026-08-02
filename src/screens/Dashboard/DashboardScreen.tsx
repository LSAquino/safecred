import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
  Platform,
} from "react-native";
import { supabase } from "@/services/supabase";
import { useAuth } from "@/hooks/useAuth";

export function DashboardScreen({ navigation }: any) {
  const { session, perfil, sair } = useAuth();
  const [refreshing, setRefreshing] = useState(false);

  const [totalEmprestado, setTotalEmprestado] = useState(0);
  const [recebimentosHoje, setRecebimentosHoje] = useState(0);
  const [qtdVencemHoje, setQtdVencemHoje] = useState(0);
  const [qtdAtrasadas, setQtdAtrasadas] = useState(0);

  const [totalVencimentoSemana, setTotalVencimentoSemana] = useState(0);
  const [qtdVencimentoSemana, setQtdVencimentoSemana] = useState(0);

  async function handleSair() {
    if (Platform.OS === "web") {
      if (window.confirm("Deseja realmente desconectar?")) {
        await sair();
      }
    } else {
      Alert.alert("Sair", "Deseja desconectar?", [
        { text: "Cancelar", style: "cancel" },
        { text: "Sair", style: "destructive", onPress: sair },
      ]);
    }
  }

  async function carregarDashboard() {
    try {
      const hojeIso = new Date().toISOString().split("T")[0];

      const hojeDate = new Date();
      const daquiA7Dias = new Date();
      daquiA7Dias.setDate(hojeDate.getDate() + 7);
      const semanaIso = daquiA7Dias.toISOString().split("T")[0];

      // a) SELECT valor_principal FROM emprestimos
      let queryEmprestimos = supabase.from("emprestimos").select("valor_principal");
      if (perfil?.role !== "ADMIN" && session?.user?.id) {
        queryEmprestimos = queryEmprestimos.eq("usuario_id", session.user.id);
      }

      const { data: emprestimosData, error: errEmprestimos } = await queryEmprestimos;
      if (!errEmprestimos && emprestimosData) {
        const sumEmprestado = emprestimosData.reduce(
          (acc, item) => acc + (Number(item.valor_principal) || 0),
          0
        );
        setTotalEmprestado(sumEmprestado);
      }

      // b) SELECT *, emprestimos!inner(usuario_id) FROM parcelas
      let queryParcelas = supabase
        .from("parcelas")
        .select("*, emprestimos!inner(usuario_id)");

      if (perfil?.role !== "ADMIN" && session?.user?.id) {
        queryParcelas = queryParcelas.eq("emprestimos.usuario_id", session.user.id);
      }

      const { data: parcelasData, error: errParcelas } = await queryParcelas;

      if (!errParcelas && parcelasData) {
        let sumRecebimentosHoje = 0;
        let countVencemHoje = 0;
        let countAtrasadas = 0;
        let sumVencSemana = 0;
        let countVencSemana = 0;

        parcelasData.forEach((p: any) => {
          const status = p.status_pagamento || "PENDENTE";
          const dataVencStr = p.data_vencimento ? p.data_vencimento.split("T")[0] : "";
          const valor = Number(p.valor_parcela) || 0;

          // recebimentosHoje: Soma do valor_parcela onde status_pagamento === 'PAGA' ou 'PAGO'
          if (status === "PAGA" || status === "PAGO") {
            sumRecebimentosHoje += valor;
          }

          // qtdVencemHoje: Contagem onde status_pagamento === 'PENDENTE' e data_vencimento for exatamente a data de hoje
          if (status === "PENDENTE" && dataVencStr === hojeIso) {
            countVencemHoje += 1;
          }

          // qtdAtrasadas: Contagem onde status_pagamento === 'ATRASADA' ou (pendente com vencimento < hojeIso)
          if (
            status === "ATRASADA" ||
            (status !== "PAGA" && status !== "PAGO" && dataVencStr && dataVencStr < hojeIso)
          ) {
            countAtrasadas += 1;
          }

          // Projeção Vencimentos da Semana
          if (status !== "PAGA" && status !== "PAGO" && dataVencStr >= hojeIso && dataVencStr <= semanaIso) {
            sumVencSemana += valor;
            countVencSemana += 1;
          }
        });

        setRecebimentosHoje(sumRecebimentosHoje);
        setQtdVencemHoje(countVencemHoje);
        setQtdAtrasadas(countAtrasadas);
        setTotalVencimentoSemana(sumVencSemana);
        setQtdVencimentoSemana(countVencSemana);
      }
    } catch (err: any) {
      console.error("Erro ao carregar Dashboard:", err);
    }
  }

  useEffect(() => {
    carregarDashboard();
  }, [session, perfil]);

  async function onRefresh() {
    setRefreshing(true);
    await carregarDashboard();
    setRefreshing(false);
  }

  function navegarPara(tela: string) {
    if (navigation && typeof navigation.navigate === "function") {
      navigation.navigate(tela);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#1E3A8A"]} />}
      >
        {/* Header Card de Saudação */}
        <View style={styles.headerUser}>
          <View style={styles.headerUserLeft}>
            <Text style={styles.greetingTitle}>
              Olá, {perfil?.nome ?? "Usuário"}
            </Text>
            <Text style={styles.greetingSub}>
              Painel Geral de Controle
            </Text>
            <View style={styles.badgeSingleUser}>
              <Text style={styles.badgeSingleUserText}>
                {perfil?.role === "ADMIN" ? "ADMINISTRADOR" : "GESTAO DIRETA"}
              </Text>
            </View>
          </View>
          <View style={styles.headerUserRight}>
            <TouchableOpacity
              style={styles.btnLogout}
              onPress={handleSair}
              activeOpacity={0.8}
            >
              <Text style={styles.btnLogoutText}>Sair 🚪</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* CARDS DE RESUMO DA OPERAÇÃO */}
        <Text style={styles.sectionTitle}>Resumo da Operação</Text>
        <View style={styles.kpiGrid}>
          {/* Card Total Emprestado */}
          <View style={[styles.kpiCard, styles.kpiCardPrimary]}>
            <Text style={styles.kpiCardLabelLight}>TOTAL EMPRESTADO</Text>
            <Text style={styles.kpiCardValueLight}>
              R$ {totalEmprestado.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </Text>
            <Text style={styles.kpiCardSubLight}>Carteira ativa no banco</Text>
          </View>

          {/* Card Recebimentos de Hoje */}
          <View style={styles.kpiCard}>
            <Text style={styles.kpiCardLabel}>RECEBIMENTOS DE HOJE</Text>
            <Text style={styles.kpiCardValueSuccess}>
              R$ {recebimentosHoje.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </Text>
            <Text style={styles.kpiCardSub}>
              {qtdVencemHoje} {qtdVencemHoje === 1 ? "parcela a vencer hoje" : "parcelas a vencer hoje"}
            </Text>
          </View>

          {/* Card Inadimplência */}
          <View style={styles.kpiCard}>
            <Text style={styles.kpiCardLabel}>INADIMPLÊNCIA</Text>
            <Text style={styles.kpiCardValueDanger}>
              {qtdAtrasadas} {qtdAtrasadas === 1 ? "título" : "títulos"}
            </Text>
            <Text style={styles.kpiCardSubDanger}>
              🔴 {qtdAtrasadas} {qtdAtrasadas === 1 ? "parcela em atraso" : "parcelas em atraso"}
            </Text>
          </View>
        </View>

        {/* PROJEÇÃO DE VENCIMENTOS DA SEMANA */}
        <View style={styles.cardBox}>
          <Text style={styles.cardBoxTitle}>Vencimentos da Semana</Text>
          <Text style={styles.cardBoxSub}>Previsão de entradas nos próximos 7 dias</Text>

          <View style={styles.vencimentoRowGroup}>
            <View style={styles.vencimentoStatBox}>
              <Text style={styles.vencimentoStatLabel}>Total Previsto</Text>
              <Text style={styles.vencimentoStatValor}>
                R$ {totalVencimentoSemana.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </Text>
            </View>
            <View style={styles.vencimentoStatBox}>
              <Text style={styles.vencimentoStatLabel}>Parcelas</Text>
              <Text style={styles.vencimentoStatValor}>
                {qtdVencimentoSemana} {qtdVencimentoSemana === 1 ? "Título" : "Títulos"}
              </Text>
            </View>
          </View>
        </View>

        {/* GRID DE AÇÕES RÁPIDAS */}
        <Text style={[styles.sectionTitle, { marginTop: 8 }]}>Ações Rápidas</Text>
        <View style={styles.acoesGrid}>
          <TouchableOpacity
            style={styles.btnAcaoRapida}
            activeOpacity={0.7}
            onPress={() => navegarPara("EmprestimosStack")}
          >
            <Text style={styles.btnAcaoIcone}>⚡</Text>
            <Text style={styles.btnAcaoTexto}>Simular Empréstimo</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.btnAcaoRapida}
            activeOpacity={0.7}
            onPress={() => navegarPara("ClientesStack")}
          >
            <Text style={styles.btnAcaoIcone}>🔍</Text>
            <Text style={styles.btnAcaoTexto}>Consultar CPF / Trava</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.btnAcaoRapida}
            activeOpacity={0.7}
            onPress={() => navegarPara("Cobranca")}
          >
            <Text style={styles.btnAcaoIcone}>💵</Text>
            <Text style={styles.btnAcaoTexto}>Baixar Parcelas</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.btnAcaoRapida}
            activeOpacity={0.7}
            onPress={() => navegarPara("ClientesStack")}
          >
            <Text style={styles.btnAcaoIcone}>👤</Text>
            <Text style={styles.btnAcaoTexto}>Novo Cliente</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
    gap: 16,
  },
  headerUser: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    marginBottom: 4,
  },
  headerUserLeft: {
    flex: 1,
    gap: 4,
  },
  headerUserRight: {
    justifyContent: "center",
    alignItems: "flex-end",
  },
  greetingTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#0F172A",
  },
  greetingSub: {
    fontSize: 12,
    color: "#64748B",
  },
  badgeSingleUser: {
    backgroundColor: "#DBEAFE",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    alignSelf: "flex-start",
    marginTop: 4,
  },
  badgeSingleUserText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#1E40AF",
  },
  btnLogout: {
    backgroundColor: "#FEE2E2",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#FCA5A5",
  },
  btnLogoutText: {
    fontSize: 13,
    fontWeight: "800",
    color: "#DC2626",
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1E293B",
  },
  kpiGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  kpiCard: {
    flex: 1,
    minWidth: "45%",
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
  },
  kpiCardPrimary: {
    backgroundColor: "#1E3A8A",
    borderColor: "#1E3A8A",
    minWidth: "100%",
  },
  kpiCardLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#64748B",
    letterSpacing: 0.5,
  },
  kpiCardLabelLight: {
    fontSize: 11,
    fontWeight: "700",
    color: "#93C5FD",
    letterSpacing: 0.5,
  },
  kpiCardValueLight: {
    fontSize: 26,
    fontWeight: "800",
    color: "#FFFFFF",
    marginTop: 6,
  },
  kpiCardSubLight: {
    fontSize: 12,
    color: "#BFDBFE",
    marginTop: 4,
  },
  kpiCardValueSuccess: {
    fontSize: 22,
    fontWeight: "800",
    color: "#16A34A",
    marginTop: 6,
  },
  kpiCardValueDanger: {
    fontSize: 24,
    fontWeight: "800",
    color: "#DC2626",
    marginTop: 6,
  },
  kpiCardSub: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 4,
  },
  kpiCardSubDanger: {
    fontSize: 12,
    color: "#DC2626",
    fontWeight: "600",
    marginTop: 4,
  },
  cardBox: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    elevation: 2,
  },
  cardBoxTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#0F172A",
  },
  cardBoxSub: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 2,
    marginBottom: 14,
  },
  vencimentoRowGroup: {
    flexDirection: "row",
    gap: 12,
  },
  vencimentoStatBox: {
    flex: 1,
    backgroundColor: "#F8FAFC",
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  vencimentoStatLabel: {
    fontSize: 11,
    color: "#64748B",
    fontWeight: "600",
  },
  vencimentoStatValor: {
    fontSize: 16,
    fontWeight: "800",
    color: "#1E293B",
    marginTop: 4,
  },
  acoesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  btnAcaoRapida: {
    width: "48%",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 8,
    elevation: 1,
  },
  btnAcaoIcone: {
    fontSize: 24,
  },
  btnAcaoTexto: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1E293B",
    textAlign: "center",
  },
});
