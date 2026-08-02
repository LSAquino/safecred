import React, { useState, useEffect, useMemo } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from "react-native";
import { supabase } from "@/services/supabase";
import { useAuth } from "@/hooks/useAuth";
import type { StatusEmprestimo } from "@/types/database";

export type FiltroStatus = "TODOS" | StatusEmprestimo | "EM_ATRASO";

export interface EmprestimoItem {
  id: string;
  codigoContrato: string;
  clienteNome: string;
  clienteCpf: string;
  filialNome: string;
  valorPrincipal: number;
  valorTotalComJuros: number;
  parcelasPagamentoInfo: string; // Ex: "4/10 pagas"
  statusDisplay: "ATIVO" | "EM_ATRASO" | "QUITADO" | "CANCELADO";
  proximoVencimento: string;
}

function mapearEmprestimoDoBanco(item: any): EmprestimoItem {
  const clienteNome = item.clientes?.nome || "Cliente Não Identificado";
  const clienteCpf = item.clientes?.cpf_cnpj || "-";
  const parcelas: any[] = Array.isArray(item.parcelas) ? item.parcelas : [];

  // Ordena as parcelas pelo número ou data
  parcelas.sort((a, b) => (a.numero_parcela || 0) - (b.numero_parcela || 0));

  const totalParcelas = parcelas.length;
  const pagasCount = parcelas.filter(
    (p) => p.status_pagamento === "PAGA" || p.status_pagamento === "PAGO"
  ).length;

  const parcelasPagamentoInfo = `${pagasCount}/${totalParcelas} pagas`;

  const valorPrincipal = Number(item.valor_principal) || 0;
  const valorTotalComJuros = parcelas.reduce(
    (acc, p) => acc + (Number(p.valor_parcela) || 0),
    0
  ) || valorPrincipal;

  const pendentes = parcelas.filter(
    (p) => p.status_pagamento !== "PAGA" && p.status_pagamento !== "PAGO"
  );

  const hojeZero = new Date();
  hojeZero.setHours(0, 0, 0, 0);

  const temAtrasada = parcelas.some((p) => {
    if (p.status_pagamento === "PAGA" || p.status_pagamento === "PAGO") return false;
    if (p.status_pagamento === "ATRASADA") return true;
    if (p.data_vencimento) {
      const dataVenc = new Date(p.data_vencimento);
      return dataVenc < hojeZero;
    }
    return false;
  });

  let statusDisplay: "ATIVO" | "EM_ATRASO" | "QUITADO" | "CANCELADO" = "ATIVO";
  if (item.status === "CANCELADO") {
    statusDisplay = "CANCELADO";
  } else if (item.status === "QUITADO" || (totalParcelas > 0 && pagasCount === totalParcelas)) {
    statusDisplay = "QUITADO";
  } else if (temAtrasada) {
    statusDisplay = "EM_ATRASO";
  } else {
    statusDisplay = "ATIVO";
  }

  let proximoVencimento = "-";
  if (statusDisplay === "CANCELADO") {
    proximoVencimento = "Contrato Cancelado";
  } else if (statusDisplay === "QUITADO") {
    proximoVencimento = "Quitado";
  } else if (pendentes.length > 0) {
    const prox = pendentes[0];
    if (prox.data_vencimento) {
      const partesData = prox.data_vencimento.split("T")[0].split("-");
      if (partesData.length === 3) {
        const [ano, mes, dia] = partesData;
        proximoVencimento = `${dia}/${mes}/${ano}`;
      } else {
        proximoVencimento = prox.data_vencimento;
      }

      const dataVenc = new Date(prox.data_vencimento);
      if (prox.status_pagamento === "ATRASADA" || dataVenc < hojeZero) {
        proximoVencimento += " (Atrasada)";
      }
    }
  }

  const codigoContrato = `#EMP-${item.id.substring(0, 8).toUpperCase()}`;

  return {
    id: item.id,
    codigoContrato,
    clienteNome,
    clienteCpf,
    filialNome: "Geral",
    valorPrincipal,
    valorTotalComJuros,
    parcelasPagamentoInfo,
    statusDisplay,
    proximoVencimento,
  };
}

export function ListaEmprestimosScreen({ navigation }: any) {
  const { session, perfil } = useAuth();
  const [filtroStatus, setFiltroStatus] = useState<FiltroStatus>("TODOS");
  const [busca, setBusca] = useState("");
  const [contratos, setContratos] = useState<EmprestimoItem[]>([]);
  const [carregando, setCarregando] = useState(false);

  async function carregarEmprestimos() {
    setCarregando(true);
    try {
      let query = supabase
        .from("emprestimos")
        .select("*, clientes(nome, cpf_cnpj), parcelas(status_pagamento, data_vencimento, valor_parcela, numero_parcela)")
        .order("data_criacao", { ascending: false });

      // Regra de Isolamento: Se não for ADMIN, filtra pelos empréstimos criados pelo operador logado
      if (perfil?.role !== "ADMIN") {
        if (session?.user?.id) {
          query = query.eq("usuario_id", session.user.id);
        }
      }

      const { data, error } = await query;

      if (error) {
        Alert.alert("Erro ao carregar empréstimos", error.message);
        console.error("Erro Supabase Emprestimos:", error);
      } else if (data) {
        const mapeados = data.map(mapearEmprestimoDoBanco);
        setContratos(mapeados);
      }
    } catch (err: any) {
      console.error("Erro ao buscar empréstimos:", err);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregarEmprestimos();
  }, [session, perfil]);

  const contratosFiltrados = useMemo(() => {
    return contratos.filter((item: EmprestimoItem) => {
      // Filtro por Status
      if (filtroStatus !== "TODOS" && item.statusDisplay !== filtroStatus) {
        return false;
      }
      // Filtro por Texto (Nome, CPF ou Código)
      if (busca.trim()) {
        const termo = busca.toLowerCase();
        const matchNome = item.clienteNome.toLowerCase().includes(termo);
        const matchCpf = item.clienteCpf.includes(termo);
        const matchCodigo = item.codigoContrato.toLowerCase().includes(termo);
        return matchNome || matchCpf || matchCodigo;
      }
      return true;
    });
  }, [contratos, filtroStatus, busca]);

  function handleAbrirSimulador() {
    if (navigation && typeof navigation.navigate === "function") {
      navigation.navigate("SimuladorEmprestimo");
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Header com Botão de Novo Empréstimo */}
        <View style={styles.headerRow}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <Text style={styles.tituloPagina}>Contratos de Empréstimo</Text>
            <Text style={styles.subtituloPagina}>Gerencie a carteira de contratos do grupo</Text>
          </View>
          <TouchableOpacity style={styles.btnNovoEmprestimo} onPress={handleAbrirSimulador}>
            <Text style={styles.btnNovoTexto}>+ Novo / Simular</Text>
          </TouchableOpacity>
        </View>

        {/* Input de Busca */}
        <View style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar por cliente, CPF ou código (#EMP)..."
            placeholderTextColor="#94A3B8"
            value={busca}
            onChangeText={setBusca}
          />
        </View>

        {/* FILTROS POR STATUS (PILLS) */}
        <View style={styles.pillsFilterContainer}>
          <TouchableOpacity
            style={[styles.pillFilter, filtroStatus === "TODOS" && styles.pillFilterAtivo]}
            onPress={() => setFiltroStatus("TODOS")}
          >
            <Text style={[styles.pillFilterText, filtroStatus === "TODOS" && styles.pillFilterTextAtivo]}>
              Todos
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.pillFilter, filtroStatus === "ATIVO" && styles.pillFilterAtivo]}
            onPress={() => setFiltroStatus("ATIVO")}
          >
            <Text style={[styles.pillFilterText, filtroStatus === "ATIVO" && styles.pillFilterTextAtivo]}>
              Ativo
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.pillFilter, filtroStatus === "EM_ATRASO" && styles.pillFilterAtivo]}
            onPress={() => setFiltroStatus("EM_ATRASO")}
          >
            <Text style={[styles.pillFilterText, filtroStatus === "EM_ATRASO" && styles.pillFilterTextAtivo]}>
              Em Atraso 🔴
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.pillFilter, filtroStatus === "QUITADO" && styles.pillFilterAtivo]}
            onPress={() => setFiltroStatus("QUITADO")}
          >
            <Text style={[styles.pillFilterText, filtroStatus === "QUITADO" && styles.pillFilterTextAtivo]}>
              Quitado 🟢
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.pillFilter, filtroStatus === "CANCELADO" && styles.pillFilterAtivo]}
            onPress={() => setFiltroStatus("CANCELADO")}
          >
            <Text style={[styles.pillFilterText, filtroStatus === "CANCELADO" && styles.pillFilterTextAtivo]}>
              Cancelado
            </Text>
          </TouchableOpacity>
        </View>

        {/* LISTA DE CONTRATOS */}
        {carregando && contratos.length === 0 ? (
          <ActivityIndicator size="large" color="#1E3A8A" style={{ marginTop: 20 }} />
        ) : (
          <FlatList
            data={contratosFiltrados}
            keyExtractor={(item: EmprestimoItem) => item.id}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl refreshing={carregando} onRefresh={carregarEmprestimos} />
            }
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>Nenhum contrato de empréstimo encontrado.</Text>
              </View>
            }
            renderItem={({ item }: { item: EmprestimoItem }) => (
              <View style={styles.cardContrato}>
                <View style={styles.cardContratoHeader}>
                  <View>
                    <Text style={styles.codigoContrato}>{item.codigoContrato}</Text>
                    <Text style={styles.nomeCliente}>{item.clienteNome}</Text>
                  </View>

                  {/* Badge de Status */}
                  <View
                    style={[
                      styles.badgeStatus,
                      item.statusDisplay === "ATIVO" && styles.badgeAtivo,
                      item.statusDisplay === "EM_ATRASO" && styles.badgeAtraso,
                      item.statusDisplay === "QUITADO" && styles.badgeQuitado,
                      item.statusDisplay === "CANCELADO" && styles.badgeCancelado,
                    ]}
                  >
                    <Text
                      style={[
                        styles.badgeText,
                        item.statusDisplay === "ATIVO" && styles.textAtivo,
                        item.statusDisplay === "EM_ATRASO" && styles.textAtraso,
                        item.statusDisplay === "QUITADO" && styles.textQuitado,
                        item.statusDisplay === "CANCELADO" && styles.textCancelado,
                      ]}
                    >
                      {item.statusDisplay === "ATIVO" && "ATIVO"}
                      {item.statusDisplay === "EM_ATRASO" && "EM ATRASO"}
                      {item.statusDisplay === "QUITADO" && "QUITADO"}
                      {item.statusDisplay === "CANCELADO" && "CANCELADO"}
                    </Text>
                  </View>
                </View>

                <View style={styles.divisorCard} />

                <View style={styles.cardContratoBody}>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Unidade / Filial:</Text>
                    <Text style={styles.infoValor}>{item.filialNome}</Text>
                  </View>

                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Valor Concedido:</Text>
                    <Text style={styles.infoValor}>R$ {item.valorPrincipal.toFixed(2)}</Text>
                  </View>

                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Total com Juros:</Text>
                    <Text style={styles.infoValorDestaque}>R$ {item.valorTotalComJuros.toFixed(2)}</Text>
                  </View>

                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Progresso das Parcelas:</Text>
                    <Text style={styles.infoValorPagas}>{item.parcelasPagamentoInfo}</Text>
                  </View>

                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Próximo Vencimento:</Text>
                    <Text
                      style={[
                        styles.infoValorVenc,
                        item.statusDisplay === "EM_ATRASO" && styles.textAtraso,
                      ]}
                    >
                      {item.proximoVencimento}
                    </Text>
                  </View>
                </View>

                <View style={styles.cardContratoFooter}>
                  <TouchableOpacity
                    style={styles.btnAcaoSecundario}
                    onPress={() => handleAbrirSimulador()}
                  >
                    <Text style={styles.btnAcaoSecundarioTexto}>Ver Cronograma</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.btnAcaoPrincipal}
                    onPress={() => {
                      if (navigation && typeof navigation.navigate === "function") {
                        navigation.navigate("Cobranca");
                      }
                    }}
                  >
                    <Text style={styles.btnAcaoPrincipalTexto}>Ir para Cobrança</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  container: {
    flex: 1,
    padding: 16,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    marginBottom: 16,
  },
  tituloPagina: {
    fontSize: 22,
    fontWeight: "800",
    color: "#0F172A",
  },
  subtituloPagina: {
    fontSize: 13,
    color: "#64748B",
  },
  btnNovoEmprestimo: {
    backgroundColor: "#1E3A8A",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
  },
  btnNovoTexto: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
  searchContainer: {
    marginBottom: 12,
  },
  searchInput: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: "#0F172A",
  },
  pillsFilterContainer: {
    flexDirection: "row",
    gap: 6,
    marginBottom: 16,
  },
  pillFilter: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: "#E2E8F0",
  },
  pillFilterAtivo: {
    backgroundColor: "#1E3A8A",
  },
  pillFilterText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#475569",
  },
  pillFilterTextAtivo: {
    color: "#FFFFFF",
  },
  listContent: {
    gap: 12,
    paddingBottom: 24,
  },
  emptyContainer: {
    padding: 24,
    alignItems: "center",
  },
  emptyText: {
    color: "#64748B",
    fontSize: 14,
  },
  cardContrato: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    elevation: 2,
  },
  cardContratoHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  codigoContrato: {
    fontSize: 12,
    fontWeight: "700",
    color: "#2563EB",
  },
  nomeCliente: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0F172A",
    marginTop: 2,
  },
  badgeStatus: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  badgeAtivo: {
    backgroundColor: "#DBEAFE",
    borderColor: "#93C5FD",
  },
  badgeAtraso: {
    backgroundColor: "#FEE2E2",
    borderColor: "#FCA5A5",
  },
  badgeQuitado: {
    backgroundColor: "#DCFCE7",
    borderColor: "#86EFAC",
  },
  badgeCancelado: {
    backgroundColor: "#F1F5F9",
    borderColor: "#CBD5E1",
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "800",
  },
  textAtivo: { color: "#1E40AF" },
  textAtraso: { color: "#DC2626" },
  textQuitado: { color: "#15803D" },
  textCancelado: { color: "#64748B" },

  divisorCard: {
    height: 1,
    backgroundColor: "#F1F5F9",
    marginVertical: 12,
  },
  cardContratoBody: {
    gap: 6,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  infoLabel: {
    fontSize: 12,
    color: "#64748B",
  },
  infoValor: {
    fontSize: 13,
    fontWeight: "600",
    color: "#1E293B",
  },
  infoValorDestaque: {
    fontSize: 14,
    fontWeight: "800",
    color: "#1E3A8A",
  },
  infoValorPagas: {
    fontSize: 13,
    fontWeight: "700",
    color: "#16A34A",
  },
  infoValorVenc: {
    fontSize: 13,
    fontWeight: "600",
    color: "#475569",
  },
  cardContratoFooter: {
    flexDirection: "row",
    gap: 10,
    marginTop: 14,
  },
  btnAcaoSecundario: {
    flex: 1,
    backgroundColor: "#F1F5F9",
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: "center",
  },
  btnAcaoSecundarioTexto: {
    fontSize: 12,
    fontWeight: "700",
    color: "#475569",
  },
  btnAcaoPrincipal: {
    flex: 1,
    backgroundColor: "#1E3A8A",
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: "center",
  },
  btnAcaoPrincipalTexto: {
    fontSize: 12,
    fontWeight: "700",
    color: "#FFFFFF",
  },
});
