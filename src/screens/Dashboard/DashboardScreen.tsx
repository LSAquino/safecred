import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from "react-native";
import { useAuth } from "@/hooks/useAuth";

export function DashboardScreen() {
  const { perfil } = useAuth();
  
  // Para fins de demonstração visual completa de ambos os contextos,
  // permitimos alternar a role caso perfil seja indefinido ou no preview.
  const [roleSimulada, setRoleSimulada] = useState<"ADMIN" | "OPERADOR">(
    perfil?.role ?? "ADMIN"
  );

  const [refreshing, setRefreshing] = useState(false);

  const isAdmin = roleSimulada === "ADMIN";

  function onRefresh() {
    setRefreshing(true);
    // TODO: Integrar Supabase (Recarregar KPIs do banco)
    setTimeout(() => setRefreshing(false), 1000);
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#1E3A8A"]} />}
      >
        {/* Banner de Alternância Rápida de Visão (Admin x Operador) */}
        <View style={styles.toggleContextoContainer}>
          <Text style={styles.toggleContextoLabel}>Alternar Visão de Perfil:</Text>
          <View style={styles.toggleButtonsGroup}>
            <TouchableOpacity
              style={[styles.toggleBtn, isAdmin && styles.toggleBtnAtivo]}
              onPress={() => setRoleSimulada("ADMIN")}
            >
              <Text style={[styles.toggleBtnText, isAdmin && styles.toggleBtnTextAtivo]}>
                Visão Admin (Matriz)
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.toggleBtn, !isAdmin && styles.toggleBtnAtivo]}
              onPress={() => setRoleSimulada("OPERADOR")}
            >
              <Text style={[styles.toggleBtnText, !isAdmin && styles.toggleBtnTextAtivo]}>
                Visão Vendedor (Filial)
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* User Greeting & Context Badge */}
        <View style={styles.headerUser}>
          <View>
            <Text style={styles.greetingTitle}>
              Olá, {perfil?.nome ?? (isAdmin ? "Adriano (Admin)" : "Vendedor Carlos")}
            </Text>
            <Text style={styles.greetingSub}>
              {isAdmin
                ? "Empresa X — Gestão Geral da Matriz"
                : "Filial Y — Sua Carteira de Clientes"}
            </Text>
          </View>
          <View style={[styles.badgeRole, isAdmin ? styles.badgeAdmin : styles.badgeOperador]}>
            <Text style={[styles.badgeRoleText, isAdmin ? styles.badgeAdminText : styles.badgeOperadorText]}>
              {isAdmin ? "MATRIZ (ADMIN)" : "FILIAL Y (OPERADOR)"}
            </Text>
          </View>
        </View>

        {/* RENDERIZAÇÃO CONDICIONAL COM BASE NA ROLE */}
        {isAdmin ? <DashboardAdminView /> : <DashboardOperadorView />}
      </ScrollView>
    </SafeAreaView>
  );
}

/* ==============================================================================
   1. VISÃO ADMIN (EMPRESA X — MATRIZ)
   ============================================================================== */
function DashboardAdminView() {
  return (
    <View style={styles.viewContainer}>
      <Text style={styles.sectionHeaderTitle}>Painel Consolidado do Grupo</Text>

      {/* Grid de KPIs Principais */}
      <View style={styles.kpiGrid}>
        <View style={[styles.kpiCard, styles.kpiCardPrimary]}>
          <Text style={styles.kpiCardLabelLight}>TOTAL EMPRESTADO (GERAL)</Text>
          <Text style={styles.kpiCardValueLight}>R$ 485.000,00</Text>
          <Text style={styles.kpiCardSubLight}>+12.4% este mês</Text>
        </View>

        <View style={styles.kpiCard}>
          <Text style={styles.kpiCardLabel}>RECEBIDO NO MÊS</Text>
          <Text style={styles.kpiCardValueSuccess}>R$ 62.400,00</Text>
          <Text style={styles.kpiCardSub}>Meta: R$ 75.000,00 (83%)</Text>
        </View>

        <View style={styles.kpiCard}>
          <Text style={styles.kpiCardLabel}>TAXA INADIMPLÊNCIA</Text>
          <Text style={styles.kpiCardValueDanger}>4.2%</Text>
          <Text style={styles.kpiCardSubDanger}>🔴 18 parcelas em atraso</Text>
        </View>
      </View>

      {/* Projeção de Recebimentos Futuros */}
      <View style={styles.cardBox}>
        <Text style={styles.cardBoxTitle}>Projeção de Recebimentos Futuros</Text>
        <Text style={styles.cardBoxSub}>Estimativa de entradas nos próximos 90 dias</Text>

        <View style={styles.projecaoRow}>
          <View style={styles.projecaoItem}>
            <Text style={styles.projecaoDias}>30 Dias</Text>
            <Text style={styles.projecaoValor}>R$ 48.500</Text>
            <View style={[styles.projecaoBar, { width: "100%", backgroundColor: "#2563EB" }]} />
          </View>

          <View style={styles.projecaoItem}>
            <Text style={styles.projecaoDias}>60 Dias</Text>
            <Text style={styles.projecaoValor}>R$ 42.100</Text>
            <View style={[styles.projecaoBar, { width: "85%", backgroundColor: "#3B82F6" }]} />
          </View>

          <View style={styles.projecaoItem}>
            <Text style={styles.projecaoDias}>90 Dias</Text>
            <Text style={styles.projecaoValor}>R$ 38.900</Text>
            <View style={[styles.projecaoBar, { width: "75%", backgroundColor: "#60A5FA" }]} />
          </View>
        </View>
      </View>

      {/* Comparativo de Desempenho por Filial */}
      <View style={styles.cardBox}>
        <Text style={styles.cardBoxTitle}>Comparativo por Filial / Unidade</Text>
        <Text style={styles.cardBoxSub}>Desempenho da carteira ativa por vendedor</Text>

        {/* Filial Y */}
        <View style={styles.filialRowItem}>
          <View style={styles.filialInfo}>
            <Text style={styles.filialNome}>Filial Y — Vendedor Carlos</Text>
            <Text style={styles.filialMeta}>Emprestado: R$ 180.000 • 42 Contratos</Text>
          </View>
          <View style={styles.filialStat}>
            <Text style={styles.filialStatValor}>R$ 24.500/mês</Text>
            <Text style={styles.badgeStatusOk}>2.1% inad. 🟢</Text>
          </View>
        </View>

        {/* Filial Z */}
        <View style={styles.filialRowItem}>
          <View style={styles.filialInfo}>
            <Text style={styles.filialNome}>Filial Z — Vendedor Marcos</Text>
            <Text style={styles.filialMeta}>Emprestado: R$ 145.000 • 31 Contratos</Text>
          </View>
          <View style={styles.filialStat}>
            <Text style={styles.filialStatValor}>R$ 19.200/mês</Text>
            <Text style={styles.badgeStatusWarn}>4.8% inad. 🟡</Text>
          </View>
        </View>

        {/* Filial W */}
        <View style={[styles.filialRowItem, { borderBottomWidth: 0 }]}>
          <View style={styles.filialInfo}>
            <Text style={styles.filialNome}>Filial W — Vendedora Ana</Text>
            <Text style={styles.filialMeta}>Emprestado: R$ 160.000 • 35 Contratos</Text>
          </View>
          <View style={styles.filialStat}>
            <Text style={styles.filialStatValor}>R$ 18.700/mês</Text>
            <Text style={styles.badgeStatusDanger}>6.5% inad. 🔴</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

/* ==============================================================================
   2. VISÃO VENDEDOR / OPERADOR (FILIAL Y)
   ============================================================================== */
function DashboardOperadorView() {
  return (
    <View style={styles.viewContainer}>
      <Text style={styles.sectionHeaderTitle}>Resumo da Minha Carteira</Text>

      {/* Meta Individual */}
      <View style={styles.metaCard}>
        <View style={styles.metaHeader}>
          <Text style={styles.metaTitle}>Sua Meta Mensal (Filial Y)</Text>
          <Text style={styles.metaPorcentagem}>75% Concluído</Text>
        </View>
        <View style={styles.progressTrack}>
          <View style={[styles.progressBarFill, { width: "75%" }]} />
        </View>
        <View style={styles.metaValuesRow}>
          <Text style={styles.metaRealizado}>Realizado: R$ 45.000,00</Text>
          <Text style={styles.metaTotal}>Meta: R$ 60.000,00</Text>
        </View>
      </View>

      {/* Cards da Carteira do Operador */}
      <View style={styles.kpiGrid}>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiCardLabel}>EMPRÉSTIMOS ATIVOS</Text>
          <Text style={styles.kpiCardValuePrimary}>28</Text>
          <Text style={styles.kpiCardSub}>Clientes em dia</Text>
        </View>

        <View style={styles.kpiCard}>
          <Text style={styles.kpiCardLabel}>VENCEM HOJE</Text>
          <Text style={styles.kpiCardValueDanger}>3 Parcelas</Text>
          <Text style={styles.kpiCardSubDanger}>🔴 R$ 1.450,00 pendentes</Text>
        </View>

        <View style={styles.kpiCard}>
          <Text style={styles.kpiCardLabel}>VENCEM NA SEMANA</Text>
          <Text style={styles.kpiCardValueWarning}>12 Parcelas</Text>
          <Text style={styles.kpiCardSub}>R$ 5.800,00 previstos</Text>
        </View>
      </View>

      {/* Ações Rápidas do Operador */}
      <Text style={styles.cardBoxTitle}>Ações Rápidas</Text>
      <View style={styles.acoesGrid}>
        <TouchableOpacity style={styles.btnAcaoRapida} activeOpacity={0.7}>
          <Text style={styles.btnAcaoIcone}>⚡</Text>
          <Text style={styles.btnAcaoTexto}>Simular Empréstimo</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.btnAcaoRapida} activeOpacity={0.7}>
          <Text style={styles.btnAcaoIcone}>🔍</Text>
          <Text style={styles.btnAcaoTexto}>Consultar CPF / Trava</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.btnAcaoRapida} activeOpacity={0.7}>
          <Text style={styles.btnAcaoIcone}>💵</Text>
          <Text style={styles.btnAcaoTexto}>Baixar Parcelas</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.btnAcaoRapida} activeOpacity={0.7}>
          <Text style={styles.btnAcaoIcone}>👤</Text>
          <Text style={styles.btnAcaoTexto}>Novo Cliente</Text>
        </TouchableOpacity>
      </View>
    </View>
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
  },
  toggleContextoContainer: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  toggleContextoLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#64748B",
    marginBottom: 8,
  },
  toggleButtonsGroup: {
    flexDirection: "row",
    gap: 8,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
  },
  toggleBtnAtivo: {
    backgroundColor: "#1E3A8A",
  },
  toggleBtnText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#475569",
  },
  toggleBtnTextAtivo: {
    color: "#FFFFFF",
  },
  headerUser: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  greetingTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#0F172A",
  },
  greetingSub: {
    fontSize: 13,
    color: "#64748B",
    marginTop: 2,
  },
  badgeRole: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
  badgeAdmin: {
    backgroundColor: "#DBEAFE",
  },
  badgeOperador: {
    backgroundColor: "#E0E7FF",
  },
  badgeRoleText: {
    fontSize: 11,
    fontWeight: "800",
  },
  badgeAdminText: {
    color: "#1E40AF",
  },
  badgeOperadorText: {
    color: "#3730A3",
  },
  viewContainer: {
    gap: 16,
  },
  sectionHeaderTitle: {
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
  kpiCardValuePrimary: {
    fontSize: 24,
    fontWeight: "800",
    color: "#1E3A8A",
    marginTop: 6,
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
  kpiCardValueWarning: {
    fontSize: 24,
    fontWeight: "800",
    color: "#D97706",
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
    marginBottom: 16,
  },
  projecaoRow: {
    gap: 12,
  },
  projecaoItem: {
    gap: 4,
  },
  projecaoDias: {
    fontSize: 12,
    fontWeight: "600",
    color: "#475569",
  },
  projecaoValor: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1E293B",
  },
  projecaoBar: {
    height: 8,
    borderRadius: 4,
    marginTop: 2,
  },
  filialRowItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  filialInfo: {
    flex: 1,
  },
  filialNome: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1E293B",
  },
  filialMeta: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 2,
  },
  filialStat: {
    alignItems: "flex-end",
  },
  filialStatValor: {
    fontSize: 14,
    fontWeight: "700",
    color: "#0F172A",
  },
  badgeStatusOk: {
    fontSize: 11,
    color: "#16A34A",
    fontWeight: "700",
    marginTop: 2,
  },
  badgeStatusWarn: {
    fontSize: 11,
    color: "#D97706",
    fontWeight: "700",
    marginTop: 2,
  },
  badgeStatusDanger: {
    fontSize: 11,
    color: "#DC2626",
    fontWeight: "700",
    marginTop: 2,
  },
  metaCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  metaHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  metaTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1E293B",
  },
  metaPorcentagem: {
    fontSize: 13,
    fontWeight: "800",
    color: "#2563EB",
  },
  progressTrack: {
    height: 10,
    backgroundColor: "#E2E8F0",
    borderRadius: 5,
    overflow: "hidden",
    marginBottom: 8,
  },
  progressBarFill: {
    height: "100%",
    backgroundColor: "#2563EB",
    borderRadius: 5,
  },
  metaValuesRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  metaRealizado: {
    fontSize: 12,
    color: "#16A34A",
    fontWeight: "700",
  },
  metaTotal: {
    fontSize: 12,
    color: "#64748B",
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
