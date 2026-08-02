import React, { useState, useEffect, useMemo } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  SafeAreaView,
  Modal,
  Alert,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { supabase } from "@/services/supabase";
import { useAuth } from "@/hooks/useAuth";

export type StatusParcelaVisual = "PAGA" | "PENDENTE" | "ATRASADA";

export interface ParcelaItem {
  id: string;
  contratoCodigo: string;
  clienteNome: string;
  clienteCpf: string;
  numeroParcela: number;
  totalParcelas: number;
  dataVencimento: string;
  dataVencimentoRaw: string;
  valorOriginal: number;
  diasAtraso: number;
  status: StatusParcelaVisual;
}

export function BaixaParcelasScreen() {
  const { session, perfil } = useAuth();
  const [filtroTab, setFiltroTab] = useState<"ATRASADAS" | "HOJE" | "TODAS">("ATRASADAS");

  const [listaParcelas, setListaParcelas] = useState<ParcelaItem[]>([]);
  const [carregando, setCarregando] = useState(false);

  // Modal de Baixa de Pagamento
  const [modalBaixaVisible, setModalBaixaVisible] = useState(false);
  const [parcelaSelecionada, setParcelaSelecionada] = useState<ParcelaItem | null>(null);

  // Formulário de Baixa
  const [tipoBaixa, setTipoBaixa] = useState<"TOTAL" | "PARCIAL" | "RENEGOCIACAO">("TOTAL");
  const [multaPorcentagem, setMultaPorcentagem] = useState("2"); // 2%
  const [jurosMoraPorDia, setJurosMoraPorDia] = useState("0.1"); // 0.1% ao dia
  const [valorPagoInput, setValorPagoInput] = useState("");
  const [formaPagamento, setFormaPagamento] = useState("PIX");
  const [salvando, setSalvando] = useState(false);

  // Modal de Recibo Digital Instantâneo
  const [modalReciboVisible, setModalReciboVisible] = useState(false);
  const [dadosRecibo, setDadosRecibo] = useState<any>(null);

  async function carregarParcelas() {
    setCarregando(true);
    try {
      let query = supabase
        .from("parcelas")
        .select("*, emprestimos!inner(id, usuario_id, clientes(nome, cpf_cnpj))")
        .order("data_vencimento", { ascending: true });

      // Regra de Isolamento: Se não for ADMIN, filtra pelas parcelas dos empréstimos do operador logado
      if (perfil?.role !== "ADMIN") {
        if (session?.user?.id) {
          query = query.eq("emprestimos.usuario_id", session.user.id);
        }
      }

      const { data, error } = await query;

      if (error) {
        Alert.alert("Erro ao carregar parcelas", error.message);
        console.error("Erro Supabase Parcelas:", error);
      } else if (data) {
        const hojeIso = new Date().toISOString().split("T")[0];

        const mapeadas: ParcelaItem[] = data.map((item: any) => {
          let diasAtraso = 0;
          const statusPag = item.status_pagamento || "PENDENTE";
          const dataVencIso = item.data_vencimento ? item.data_vencimento.split("T")[0] : "";

          if (statusPag !== "PAGA" && statusPag !== "PAGO" && dataVencIso) {
            if (dataVencIso < hojeIso) {
              const vencDate = new Date(dataVencIso + "T00:00:00");
              const hojeDate = new Date(hojeIso + "T00:00:00");
              const diffMs = hojeDate.getTime() - vencDate.getTime();
              if (diffMs > 0) {
                diasAtraso = Math.floor(diffMs / (1000 * 60 * 60 * 24));
              }
            }
          }

          let statusVisual: StatusParcelaVisual = "PENDENTE";
          if (statusPag === "PAGA" || statusPag === "PAGO") {
            statusVisual = "PAGA";
            diasAtraso = 0;
          } else if (diasAtraso > 0 || statusPag === "ATRASADA") {
            statusVisual = "ATRASADA";
          } else {
            statusVisual = "PENDENTE";
          }

          let dataVencFormatada = dataVencIso;
          if (dataVencIso) {
            const parts = dataVencIso.split("-");
            if (parts.length === 3) {
              dataVencFormatada = `${parts[2]}/${parts[1]}/${parts[0]}`;
            }
          }

          const contratoId = item.emprestimos?.id || "";
          const contratoCodigo = contratoId
            ? `#EMP-${contratoId.substring(0, 8).toUpperCase()}`
            : "#EMP-000";

          return {
            id: item.id,
            contratoCodigo,
            clienteNome: item.emprestimos?.clientes?.nome || "Cliente Não Identificado",
            clienteCpf: item.emprestimos?.clientes?.cpf_cnpj || "-",
            numeroParcela: item.numero_parcela || 1,
            totalParcelas: item.numero_parcela || 1,
            dataVencimento: dataVencFormatada,
            dataVencimentoRaw: dataVencIso,
            valorOriginal: Number(item.valor_parcela) || 0,
            diasAtraso,
            status: statusVisual,
          };
        });

        setListaParcelas(mapeadas);
      }
    } catch (err: any) {
      console.error("Erro ao buscar parcelas:", err);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregarParcelas();
  }, [session, perfil]);

  const hojeIso = new Date().toISOString().split("T")[0];

  const metricas = useMemo(() => {
    let valorAtrasado = 0;
    let countAtrasado = 0;

    let valorHoje = 0;
    let countHoje = 0;

    let valorPagas = 0;
    let countPagas = 0;

    listaParcelas.forEach((p) => {
      if (p.status === "ATRASADA") {
        valorAtrasado += p.valorOriginal;
        countAtrasado += 1;
      } else if (p.status !== "PAGA" && p.dataVencimentoRaw === hojeIso) {
        valorHoje += p.valorOriginal;
        countHoje += 1;
      } else if (p.status === "PAGA") {
        valorPagas += p.valorOriginal;
        countPagas += 1;
      }
    });

    return {
      valorAtrasado,
      countAtrasado,
      valorHoje,
      countHoje,
      valorPagas,
      countPagas,
    };
  }, [listaParcelas, hojeIso]);

  const parcelasFiltradas = useMemo(() => {
    return listaParcelas.filter((item) => {
      if (filtroTab === "ATRASADAS") {
        return item.status === "ATRASADA";
      }
      if (filtroTab === "HOJE") {
        return item.status !== "PAGA" && item.dataVencimentoRaw === hojeIso;
      }
      return true; // "TODAS"
    });
  }, [listaParcelas, filtroTab, hojeIso]);

  function abrirModalBaixa(parcela: ParcelaItem) {
    setParcelaSelecionada(parcela);

    // Calcular valor sugerido com juros/multa se houver atraso
    let valorSugerido = parcela.valorOriginal;
    if (parcela.diasAtraso > 0) {
      const valorMulta = parcela.valorOriginal * (parseFloat(multaPorcentagem) / 100);
      const valorJuros =
        parcela.valorOriginal * (parseFloat(jurosMoraPorDia) / 100) * parcela.diasAtraso;
      valorSugerido += valorMulta + valorJuros;
    }

    setValorPagoInput(valorSugerido.toFixed(2));
    setModalBaixaVisible(true);
  }

  async function handleConfirmarBaixa() {
    if (!parcelaSelecionada || !valorPagoInput) {
      Alert.alert("Atenção", "Preencha o valor pago para efetivar a baixa.");
      return;
    }

    setSalvando(true);

    try {
      const { error } = await supabase
        .from("parcelas")
        .update({
          status_pagamento: "PAGA",
        })
        .eq("id", parcelaSelecionada.id);

      if (error) {
        Alert.alert("Erro", error.message || "Não foi possível registrar a baixa da parcela.");
        return;
      }

      const recibo = {
        codigoRecibo: `REC-2026-${Math.floor(1000 + Math.random() * 9000)}`,
        cliente: parcelaSelecionada.clienteNome,
        cpf: parcelaSelecionada.clienteCpf,
        contrato: parcelaSelecionada.contratoCodigo,
        parcelaNum: `Parcela ${parcelaSelecionada.numeroParcela}`,
        valorRecebido: parseFloat(valorPagoInput.replace(",", ".")),
        formaPagamento: formaPagamento,
        dataHora: new Date().toLocaleString("pt-BR"),
      };

      setDadosRecibo(recibo);
      setModalBaixaVisible(false);
      setModalReciboVisible(true);

      // Recarrega a lista do banco após a baixa
      await carregarParcelas();
    } catch (err: any) {
      Alert.alert("Erro", "Não foi possível registrar a baixa da parcela.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.titulo}>Painel de Cobrança & Baixa</Text>
          <Text style={styles.subtitulo}>
            Dê baixa total, parcial ou renegocie parcelas em atraso
          </Text>
        </View>

        {/* METRICAS DE STATUS DAS PARCELAS */}
        <View style={styles.metricsRow}>
          <View style={[styles.metricCard, styles.metricCardDanger]}>
            <Text style={styles.metricLabelDanger}>EM ATRASO</Text>
            <Text style={styles.metricValueDanger}>
              R$ {metricas.valorAtrasado.toFixed(2)}
            </Text>
            <Text style={styles.metricSubDanger}>🔴 {metricas.countAtrasado} parcelas</Text>
          </View>

          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>VENCEM HOJE</Text>
            <Text style={styles.metricValueWarning}>
              R$ {metricas.valorHoje.toFixed(2)}
            </Text>
            <Text style={styles.metricSub}>🟡 {metricas.countHoje} parcelas</Text>
          </View>

          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>PAGAS NO MÊS</Text>
            <Text style={styles.metricValueSuccess}>
              R$ {metricas.valorPagas.toFixed(2)}
            </Text>
            <Text style={styles.metricSubSuccess}>🟢 {metricas.countPagas} parcelas</Text>
          </View>
        </View>

        {/* TABS DE FILTRO */}
        <View style={styles.filterTabsGroup}>
          <TouchableOpacity
            style={[styles.filterTab, filtroTab === "ATRASADAS" && styles.filterTabAtiva]}
            onPress={() => setFiltroTab("ATRASADAS")}
          >
            <Text
              style={[styles.filterTabText, filtroTab === "ATRASADAS" && styles.filterTabTextAtivo]}
            >
              Em Atraso ({metricas.countAtrasado})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterTab, filtroTab === "HOJE" && styles.filterTabAtiva]}
            onPress={() => setFiltroTab("HOJE")}
          >
            <Text style={[styles.filterTabText, filtroTab === "HOJE" && styles.filterTabTextAtivo]}>
              Hoje ({metricas.countHoje})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterTab, filtroTab === "TODAS" && styles.filterTabAtiva]}
            onPress={() => setFiltroTab("TODAS")}
          >
            <Text
              style={[styles.filterTabText, filtroTab === "TODAS" && styles.filterTabTextAtivo]}
            >
              Todas ({listaParcelas.length})
            </Text>
          </TouchableOpacity>
        </View>

        {/* LISTA DE PARCELAS */}
        {carregando && listaParcelas.length === 0 ? (
          <ActivityIndicator size="large" color="#1E3A8A" style={{ marginTop: 20 }} />
        ) : (
          <FlatList
            data={parcelasFiltradas}
            keyExtractor={(item: ParcelaItem) => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl refreshing={carregando} onRefresh={carregarParcelas} />
            }
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>Nenhuma parcela encontrada nesta categoria.</Text>
              </View>
            }
            renderItem={({ item }: { item: ParcelaItem }) => (
              <View style={styles.cardParcela}>
                <View style={styles.cardParcelaHeader}>
                  <View>
                    <Text style={styles.clienteNome}>{item.clienteNome}</Text>
                    <Text style={styles.contratoSub}>
                      {item.contratoCodigo} • Parcela {item.numeroParcela}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.statusBadge,
                      item.status === "ATRASADA" && styles.badgeAtrasada,
                      item.status === "PENDENTE" && styles.badgePendente,
                      item.status === "PAGA" && styles.badgePaga,
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusBadgeText,
                        item.status === "ATRASADA" && styles.textAtrasada,
                        item.status === "PENDENTE" && styles.textPendente,
                        item.status === "PAGA" && styles.textPaga,
                      ]}
                    >
                      {item.status === "ATRASADA" && `🔴 ${item.diasAtraso} dias em atraso`}
                      {item.status === "PENDENTE" && "🟡 Vence em breve"}
                      {item.status === "PAGA" && "🟢 Quitada"}
                    </Text>
                  </View>
                </View>

                <View style={styles.divisor} />

                <View style={styles.rowValores}>
                  <View>
                    <Text style={styles.valLabel}>Vencimento:</Text>
                    <Text style={styles.valData}>{item.dataVencimento}</Text>
                  </View>

                  <View style={{ alignItems: "flex-end" }}>
                    <Text style={styles.valLabel}>Valor Original:</Text>
                    <Text style={styles.valOriginal}>R$ {item.valorOriginal.toFixed(2)}</Text>
                  </View>
                </View>

                {item.status !== "PAGA" && (
                  <TouchableOpacity
                    style={styles.btnDarBaixa}
                    onPress={() => abrirModalBaixa(item)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.btnDarBaixaTexto}>REGISTRAR BAIXA / PAGAMENTO</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
          />
        )}
      </View>

      {/* MODAL DE REGISTRO DE PAGAMENTO */}
      <Modal
        visible={modalBaixaVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalBaixaVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalBaixaContent}>
            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={styles.modalBaixaTitulo}>Registrar Baixa de Parcela</Text>
              <Text style={styles.modalBaixaSub}>
                {parcelaSelecionada?.clienteNome} ({parcelaSelecionada?.contratoCodigo})
              </Text>

              {/* Opções de Tipo de Baixa */}
              <Text style={styles.inputLabelModal}>Tipo de Liquidação</Text>
              <View style={styles.pillsGroupModal}>
                <TouchableOpacity
                  style={[styles.pillModal, tipoBaixa === "TOTAL" && styles.pillModalAtiva]}
                  onPress={() => setTipoBaixa("TOTAL")}
                >
                  <Text
                    style={[styles.pillModalText, tipoBaixa === "TOTAL" && styles.pillModalTextAtiva]}
                  >
                    Baixa Total
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.pillModal, tipoBaixa === "PARCIAL" && styles.pillModalAtiva]}
                  onPress={() => setTipoBaixa("PARCIAL")}
                >
                  <Text
                    style={[
                      styles.pillModalText,
                      tipoBaixa === "PARCIAL" && styles.pillModalTextAtiva,
                    ]}
                  >
                    Parcial
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.pillModal,
                    tipoBaixa === "RENEGOCIACAO" && styles.pillModalAtiva,
                  ]}
                  onPress={() => setTipoBaixa("RENEGOCIACAO")}
                >
                  <Text
                    style={[
                      styles.pillModalText,
                      tipoBaixa === "RENEGOCIACAO" && styles.pillModalTextAtiva,
                    ]}
                  >
                    Renegociar
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Cálculo de Multa / Juros se atrasado */}
              {parcelaSelecionada && parcelaSelecionada.diasAtraso > 0 && (
                <View style={styles.boxCalculoJuros}>
                  <Text style={styles.boxCalculoTitle}>
                    ⚠️ Atraso detectado ({parcelaSelecionada.diasAtraso} dias)
                  </Text>

                  <View style={styles.rowJurosInput}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.labelSubJuros}>Multa por Atraso (%)</Text>
                      <TextInput
                        style={styles.inputJuros}
                        keyboardType="numeric"
                        value={multaPorcentagem}
                        onChangeText={setMultaPorcentagem}
                      />
                    </View>

                    <View style={{ flex: 1 }}>
                      <Text style={styles.labelSubJuros}>Juros/Dia (%)</Text>
                      <TextInput
                        style={styles.inputJuros}
                        keyboardType="numeric"
                        value={jurosMoraPorDia}
                        onChangeText={setJurosMoraPorDia}
                      />
                    </View>
                  </View>
                </View>
              )}

              {/* Valor Efetivamente Pago */}
              <View style={styles.inputGroupModal}>
                <Text style={styles.inputLabelModal}>Valor Efetivamente Recebido (R$)</Text>
                <TextInput
                  style={styles.inputValorPago}
                  keyboardType="numeric"
                  value={valorPagoInput}
                  onChangeText={setValorPagoInput}
                />
              </View>

              {/* Forma de Pagamento */}
              <Text style={styles.inputLabelModal}>Forma de Recebimento</Text>
              <View style={styles.pillsGroupModal}>
                {["PIX", "DINHEIRO", "TRANSFERENCIA"].map((forma) => (
                  <TouchableOpacity
                    key={forma}
                    style={[
                      styles.pillModal,
                      formaPagamento === forma && styles.pillModalAtiva,
                    ]}
                    onPress={() => setFormaPagamento(forma)}
                  >
                    <Text
                      style={[
                        styles.pillModalText,
                        formaPagamento === forma && styles.pillModalTextAtiva,
                      ]}
                    >
                      {forma}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Botões do Modal */}
              <View style={styles.modalBotoesRow}>
                <TouchableOpacity
                  style={styles.btnModalCancelar}
                  onPress={() => setModalBaixaVisible(false)}
                >
                  <Text style={styles.btnModalCancelarTexto}>Cancelar</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.btnModalConfirmar}
                  onPress={handleConfirmarBaixa}
                  disabled={salvando}
                >
                  {salvando ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <Text style={styles.btnModalConfirmarTexto}>Confirmar & Gerar Recibo</Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* MODAL DE RECIBO DIGITAL INSTANTÂNEO */}
      <Modal
        visible={modalReciboVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalReciboVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalReciboContent}>
            <View style={styles.reciboHeaderBadge}>
              <Text style={styles.reciboHeaderBadgeText}>EMPRESA X • COMPROVANTE</Text>
            </View>

            <Text style={styles.reciboTitulo}>Recibo de Quitação Digital</Text>
            <Text style={styles.reciboNum}>{dadosRecibo?.codigoRecibo}</Text>

            <View style={styles.reciboBoxValores}>
              <Text style={styles.reciboValorTexto}>
                R$ {dadosRecibo?.valorRecebido?.toFixed(2)}
              </Text>
              <Text style={styles.reciboFormaTexto}>Forma: {dadosRecibo?.formaPagamento}</Text>
            </View>

            <View style={styles.reciboDetalhesList}>
              <Text style={styles.reciboLinha}>
                <Text style={styles.bold}>Cliente:</Text> {dadosRecibo?.cliente}
              </Text>
              <Text style={styles.reciboLinha}>
                <Text style={styles.bold}>CPF:</Text> {dadosRecibo?.cpf}
              </Text>
              <Text style={styles.reciboLinha}>
                <Text style={styles.bold}>Contrato:</Text> {dadosRecibo?.contrato}
              </Text>
              <Text style={styles.reciboLinha}>
                <Text style={styles.bold}>Parcela:</Text> {dadosRecibo?.parcelaNum}
              </Text>
              <Text style={styles.reciboLinha}>
                <Text style={styles.bold}>Data/Hora:</Text> {dadosRecibo?.dataHora}
              </Text>
            </View>

            <View style={styles.reciboAcoesRow}>
              <TouchableOpacity
                style={styles.btnReciboShare}
                onPress={() => {
                  Alert.alert("WhatsApp", "Enviando recibo digital para o cliente via WhatsApp...");
                  setModalReciboVisible(false);
                }}
              >
                <Text style={styles.btnReciboShareTexto}>💬 Enviar por WhatsApp</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.btnReciboFechar}
                onPress={() => setModalReciboVisible(false)}
              >
                <Text style={styles.btnReciboFecharTexto}>Concluir</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  header: {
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
  titulo: {
    fontSize: 22,
    fontWeight: "800",
    color: "#0F172A",
  },
  subtitulo: {
    fontSize: 13,
    color: "#64748B",
    marginTop: 2,
  },
  metricsRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 16,
  },
  metricCard: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  metricCardDanger: {
    backgroundColor: "#FEE2E2",
    borderColor: "#FCA5A5",
  },
  metricLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: "#64748B",
  },
  metricLabelDanger: {
    fontSize: 10,
    fontWeight: "800",
    color: "#991B1B",
  },
  metricValueDanger: {
    fontSize: 14,
    fontWeight: "800",
    color: "#DC2626",
    marginTop: 4,
  },
  metricValueWarning: {
    fontSize: 14,
    fontWeight: "800",
    color: "#D97706",
    marginTop: 4,
  },
  metricValueSuccess: {
    fontSize: 14,
    fontWeight: "800",
    color: "#16A34A",
    marginTop: 4,
  },
  metricSub: {
    fontSize: 11,
    color: "#64748B",
    marginTop: 2,
  },
  metricSubDanger: {
    fontSize: 11,
    color: "#991B1B",
    fontWeight: "700",
    marginTop: 2,
  },
  metricSubSuccess: {
    fontSize: 11,
    color: "#15803D",
    fontWeight: "700",
    marginTop: 2,
  },
  filterTabsGroup: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 14,
  },
  filterTab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: "#E2E8F0",
    alignItems: "center",
  },
  filterTabAtiva: {
    backgroundColor: "#1E3A8A",
  },
  filterTabText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#475569",
  },
  filterTabTextAtivo: {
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
  cardParcela: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    elevation: 2,
  },
  cardParcelaHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  clienteNome: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0F172A",
  },
  contratoSub: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeAtrasada: {
    backgroundColor: "#FEE2E2",
  },
  badgePendente: {
    backgroundColor: "#FEF3C7",
  },
  badgePaga: {
    backgroundColor: "#DCFCE7",
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: "700",
  },
  textAtrasada: { color: "#DC2626" },
  textPendente: { color: "#B45309" },
  textPaga: { color: "#15803D" },

  divisor: {
    height: 1,
    backgroundColor: "#F1F5F9",
    marginVertical: 12,
  },
  rowValores: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  valLabel: {
    fontSize: 12,
    color: "#64748B",
  },
  valData: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1E293B",
  },
  valOriginal: {
    fontSize: 15,
    fontWeight: "800",
    color: "#1E3A8A",
  },
  btnDarBaixa: {
    backgroundColor: "#16A34A",
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
    elevation: 2,
  },
  btnDarBaixaTexto: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.75)",
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  modalBaixaContent: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 20,
    maxHeight: "90%",
  },
  modalBaixaTitulo: {
    fontSize: 18,
    fontWeight: "800",
    color: "#0F172A",
  },
  modalBaixaSub: {
    fontSize: 13,
    color: "#64748B",
    marginBottom: 16,
  },
  inputLabelModal: {
    fontSize: 12,
    fontWeight: "700",
    color: "#334155",
    marginTop: 10,
    marginBottom: 6,
  },
  pillsGroupModal: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 10,
  },
  pillModal: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: "#FFFFFF",
    alignItems: "center",
  },
  pillModalAtiva: {
    backgroundColor: "#1E3A8A",
    borderColor: "#1E3A8A",
  },
  pillModalText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#475569",
  },
  pillModalTextAtiva: {
    color: "#FFFFFF",
  },
  boxCalculoJuros: {
    backgroundColor: "#FEF3C7",
    borderRadius: 12,
    padding: 12,
    marginVertical: 10,
    borderWidth: 1,
    borderColor: "#FDE047",
  },
  boxCalculoTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: "#B45309",
    marginBottom: 8,
  },
  rowJurosInput: {
    flexDirection: "row",
    gap: 10,
  },
  labelSubJuros: {
    fontSize: 11,
    color: "#78350F",
    marginBottom: 4,
  },
  inputJuros: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#FCD34D",
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
    fontSize: 14,
    fontWeight: "700",
    color: "#78350F",
  },
  inputGroupModal: {
    marginVertical: 6,
  },
  inputValorPago: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1.5,
    borderColor: "#16A34A",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 20,
    fontWeight: "800",
    color: "#15803D",
  },
  modalBotoesRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
    marginTop: 20,
  },
  btnModalCancelar: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
  },
  btnModalCancelarTexto: {
    color: "#64748B",
    fontSize: 14,
    fontWeight: "600",
  },
  btnModalConfirmar: {
    backgroundColor: "#16A34A",
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 10,
  },
  btnModalConfirmarTexto: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  modalReciboContent: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 24,
    alignItems: "center",
  },
  reciboHeaderBadge: {
    backgroundColor: "#1E3A8A",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 10,
  },
  reciboHeaderBadgeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "800",
  },
  reciboTitulo: {
    fontSize: 18,
    fontWeight: "800",
    color: "#0F172A",
  },
  reciboNum: {
    fontSize: 12,
    color: "#64748B",
    marginBottom: 16,
  },
  reciboBoxValores: {
    backgroundColor: "#DCFCE7",
    borderWidth: 1,
    borderColor: "#86EFAC",
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 24,
    alignItems: "center",
    marginBottom: 16,
    width: "100%",
  },
  reciboValorTexto: {
    fontSize: 26,
    fontWeight: "900",
    color: "#15803D",
  },
  reciboFormaTexto: {
    fontSize: 12,
    fontWeight: "700",
    color: "#166534",
    marginTop: 2,
  },
  reciboDetalhesList: {
    width: "100%",
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
    padding: 12,
    gap: 6,
    marginBottom: 20,
  },
  reciboLinha: {
    fontSize: 13,
    color: "#334155",
  },
  bold: {
    fontWeight: "700",
    color: "#0F172A",
  },
  reciboAcoesRow: {
    width: "100%",
    gap: 10,
  },
  btnReciboShare: {
    backgroundColor: "#16A34A",
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
  },
  btnReciboShareTexto: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  btnReciboFechar: {
    backgroundColor: "#F1F5F9",
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: "center",
  },
  btnReciboFecharTexto: {
    color: "#475569",
    fontSize: 13,
    fontWeight: "700",
  },
});
