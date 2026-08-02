import React, { useState, useMemo } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Alert,
  ActivityIndicator,
} from "react-native";
import { supabase } from "@/services/supabase";
import { useAuth } from "@/hooks/useAuth";
import type { StatusClienteGrupo } from "@/types/database";

type TipoJuros = "SIMPLES" | "COMPOSTO" | "PRICE";
type Periodicidade = "SEMANAL" | "QUINZENAL" | "MENSAL";

interface ClienteVinculado {
  id: string;
  nome: string;
  cpf: string;
  status: StatusClienteGrupo;
  detalheStatus: string;
}

interface ParcelaCronograma {
  numero: number;
  dataVencimento: string;
  dataVencimentoIso: string;
  valorParcela: number;
}

export function SimuladorScreen({ navigation }: any) {
  const { session } = useAuth();

  // Estado do Vínculo de Cliente & Trava CPF
  const [cpfBusca, setCpfBusca] = useState("");
  const [buscandoCpf, setBuscandoCpf] = useState(false);
  const [clienteVinculado, setClienteVinculado] = useState<ClienteVinculado | null>(null);

  // Inputs do Formulário da Simulação
  const [valorPrincipalStr, setValorPrincipalStr] = useState("1000");
  const [taxaJurosStr, setTaxaJurosStr] = useState("10"); // 10%
  const [qtdParcelasStr, setQtdParcelasStr] = useState("4");
  const [tipoJuros, setTipoJuros] = useState<TipoJuros>("SIMPLES");
  const [periodicidade, setPeriodicidade] = useState<Periodicidade>("MENSAL");
  const [salvando, setSalvando] = useState(false);

  // Função para Vincular Cliente por CPF chamando Supabase
  async function handleBuscarEVincularCliente() {
    if (!cpfBusca.trim()) {
      Alert.alert("Atenção", "Digite um CPF/CNPJ para buscar e vincular.");
      return;
    }

    setBuscandoCpf(true);
    setClienteVinculado(null);

    try {
      const cpfLimpo = cpfBusca.replace(/\D/g, "");

      // 1. RPC real para checar status (LIBERADO, ATENCAO, BLOQUEADO)
      const { data: statusRpc, error: errorRpc } = await supabase.rpc("obter_status_detalhado_cliente", {
        p_cpf_cnpj: cpfBusca,
      });

      if (errorRpc) {
        Alert.alert("Erro na Busca", errorRpc.message);
        return;
      }

      const statusReal = (statusRpc as StatusClienteGrupo) || "LIBERADO";

      // 2. SELECT id, nome FROM clientes WHERE cpf_cnpj = busca (ou cpf_cnpj.eq.cpfLimpo)
      const { data: clienteBanco, error: errorCliente } = await supabase
        .from("clientes")
        .select("id, nome, cpf_cnpj")
        .or(`cpf_cnpj.eq.${cpfBusca},cpf_cnpj.eq.${cpfLimpo}`)
        .maybeSingle();

      if (errorCliente) {
        Alert.alert("Erro ao Consultar Cliente", errorCliente.message);
        return;
      }

      if (!clienteBanco) {
        Alert.alert(
          "Cliente Não Encontrado",
          "Nenhum cliente cadastrado foi encontrado com este CPF/CNPJ. Cadastre o cliente primeiro."
        );
        return;
      }

      let detalhe = "";
      if (statusReal === "LIBERADO") {
        detalhe = "CPF sem registros de inadimplência. Liberado para concessão de crédito.";
      } else if (statusReal === "ATENCAO") {
        detalhe = "Possui contrato ativo em andamento no sistema.";
      } else if (statusReal === "BLOQUEADO") {
        detalhe = "ALERTA: Parcela em atraso / inadimplente. Empréstimo bloqueado.";
      }

      setClienteVinculado({
        id: clienteBanco.id,
        nome: clienteBanco.nome,
        cpf: clienteBanco.cpf_cnpj,
        status: statusReal,
        detalheStatus: detalhe,
      });
    } catch (err: any) {
      Alert.alert("Erro", err.message || "Falha ao consultar CPF do cliente.");
    } finally {
      setBuscandoCpf(false);
    }
  }

  function handleDesvincularCliente() {
    setClienteVinculado(null);
    setCpfBusca("");
  }

  // Cálculo Automático da Parcela e Cronograma de Cobrança
  const resultadoSimulacao = useMemo(() => {
    const valorPrincipal = parseFloat(valorPrincipalStr.replace(",", ".")) || 0;
    const taxaJuros = parseFloat(taxaJurosStr.replace(",", ".")) || 0;
    const qtdParcelas = parseInt(qtdParcelasStr, 10) || 1;

    if (valorPrincipal <= 0 || qtdParcelas <= 0) {
      return {
        valorParcela: 0,
        valorTotalComJuros: 0,
        totalJuros: 0,
        cronograma: [],
      };
    }

    let valorTotalComJuros = 0;
    let valorParcela = 0;

    const i = taxaJuros / 100;

    if (tipoJuros === "SIMPLES") {
      const totalJuros = valorPrincipal * i * (qtdParcelas / (periodicidade === "MENSAL" ? 1 : 2));
      valorTotalComJuros = valorPrincipal + totalJuros;
      valorParcela = valorTotalComJuros / qtdParcelas;
    } else if (tipoJuros === "COMPOSTO") {
      valorTotalComJuros = valorPrincipal * Math.pow(1 + i, qtdParcelas);
      valorParcela = valorTotalComJuros / qtdParcelas;
    } else {
      if (i > 0) {
        valorParcela = (valorPrincipal * (i * Math.pow(1 + i, qtdParcelas))) / (Math.pow(1 + i, qtdParcelas) - 1);
      } else {
        valorParcela = valorPrincipal / qtdParcelas;
      }
      valorTotalComJuros = valorParcela * qtdParcelas;
    }

    // Geração do Cronograma de Vencimentos
    const cronograma: ParcelaCronograma[] = [];
    const hoje = new Date();

    for (let index = 1; index <= qtdParcelas; index++) {
      const dataVenc = new Date(hoje);
      if (periodicidade === "SEMANAL") {
        dataVenc.setDate(hoje.getDate() + index * 7);
      } else if (periodicidade === "QUINZENAL") {
        dataVenc.setDate(hoje.getDate() + index * 15);
      } else {
        dataVenc.setMonth(hoje.getMonth() + index);
      }

      const ano = dataVenc.getFullYear();
      const mes = String(dataVenc.getMonth() + 1).padStart(2, "0");
      const dia = String(dataVenc.getDate()).padStart(2, "0");
      const dataVencimentoIso = `${ano}-${mes}-${dia}`;
      const dataVencimentoStr = `${dia}/${mes}/${ano}`;

      cronograma.push({
        numero: index,
        dataVencimento: dataVencimentoStr,
        dataVencimentoIso,
        valorParcela,
      });
    }

    return {
      valorParcela,
      valorTotalComJuros,
      totalJuros: valorTotalComJuros - valorPrincipal,
      cronograma,
    };
  }, [valorPrincipalStr, taxaJurosStr, qtdParcelasStr, tipoJuros, periodicidade]);

  // Validação estrita para concessão do empréstimo:
  const podeConceder =
    clienteVinculado !== null &&
    clienteVinculado.status !== "BLOQUEADO" &&
    resultadoSimulacao.valorTotalComJuros > 0;

  async function handleEfetivarEmprestimo() {
    if (!podeConceder) {
      if (!clienteVinculado) {
        Alert.alert("Vínculo Obrigatório", "Busque e vincule um cliente cadastrado antes de conceder o empréstimo.");
      } else if (clienteVinculado.status === "BLOQUEADO") {
        Alert.alert("Empréstimo Bloqueado", "Este cliente está com a trava de inadimplência ativa.");
      }
      return;
    }

    setSalvando(true);
    try {
      const valorPrincipal = parseFloat(valorPrincipalStr.replace(",", ".")) || 0;
      const taxaJuros = parseFloat(taxaJurosStr.replace(",", ".")) || 0;

      // a) INSERT na tabela emprestimos incluindo usuario_id
      const { data: novoEmprestimo, error: errEmprestimo } = await (supabase.from("emprestimos") as any)
        .insert({
          cliente_id: clienteVinculado.id,
          usuario_id: session?.user?.id,
          valor_principal: valorPrincipal,
          taxa_juros_mensal: taxaJuros,
          status: "ATIVO",
        })
        .select("id")
        .single();

      if (errEmprestimo) {
        Alert.alert("Erro ao Conceder Empréstimo", errEmprestimo.message);
        return;
      }

      const emprestimoId = novoEmprestimo.id;

      // b) Laço for para inserção em cascata na tabela parcelas
      for (const p of resultadoSimulacao.cronograma) {
        const { error: errParcela } = await (supabase.from("parcelas") as any).insert({
          emprestimo_id: emprestimoId,
          numero_parcela: p.numero,
          data_vencimento: p.dataVencimentoIso,
          valor_parcela: p.valorParcela,
          status_pagamento: "PENDENTE",
        });

        if (errParcela) {
          console.error(`Erro ao inserir parcela ${p.numero}:`, errParcela);
          throw new Error(`Erro ao gerar parcela ${p.numero}: ${errParcela.message}`);
        }
      }

      // Alerta de Sucesso e Redirecionamento para o Dashboard
      Alert.alert(
        "Sucesso!",
        `Empréstimo concedido com sucesso para ${clienteVinculado.nome}!\nContrato de R$ ${resultadoSimulacao.valorTotalComJuros.toFixed(
          2
        )} gerado com ${resultadoSimulacao.cronograma.length} parcelas.`,
        [
          {
            text: "OK",
            onPress: () => {
              if (navigation && typeof navigation.navigate === "function") {
                navigation.navigate("Dashboard");
              } else if (navigation && typeof navigation.goBack === "function") {
                navigation.goBack();
              }
            },
          },
        ]
      );
    } catch (err: any) {
      Alert.alert("Erro ao Gravar Contrato", err.message || "Falha ao gravar contrato no banco.");
    } finally {
      setSalvando(false);
    }
  }

  function handleExportarPDF() {
    Alert.alert(
      "Exportar PDF",
      `Gerando proposta em PDF para ${clienteVinculado ? clienteVinculado.nome : "Cliente não informado"}...`
    );
  }

  function handleEnviarWhatsApp() {
    const nomeCliente = clienteVinculado ? clienteVinculado.nome : "Cliente";
    Alert.alert(
      "Enviar WhatsApp",
      `Enviando resumo da proposta para ${nomeCliente}:\n\nValor: R$ ${valorPrincipalStr}\nParcelas: ${qtdParcelasStr}x de R$ ${resultadoSimulacao.valorParcela.toFixed(
        2
      )} (${periodicidade})`
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.titulo}>Simulador de Empréstimo</Text>
          <Text style={styles.subtitulo}>
            Vincule o cliente, calcule parcelas e emita a proposta
          </Text>
        </View>

        {/* MÓDULO: VINCULAR CLIENTE & TRAVA DE INADIMPLÊNCIA (SUPABASE REAL) */}
        <View style={styles.cardVincularCliente}>
          <Text style={styles.cardVincularTitle}>👤 Vincular Cliente (Trava CPF)</Text>

          {!clienteVinculado ? (
            <View style={styles.vincularInputRow}>
              <TextInput
                style={styles.inputCpfBusca}
                placeholder="Digite o CPF do Cliente..."
                placeholderTextColor="#94A3B8"
                keyboardType="numeric"
                value={cpfBusca}
                onChangeText={setCpfBusca}
              />
              <TouchableOpacity
                style={styles.btnBuscarCpf}
                onPress={handleBuscarEVincularCliente}
                disabled={buscandoCpf}
                activeOpacity={0.8}
              >
                {buscandoCpf ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.btnBuscarCpfTexto}>Vincular</Text>
                )}
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.clienteInfoCard}>
              <View style={styles.clienteInfoTop}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.clienteNomeText}>{clienteVinculado.nome}</Text>
                  <Text style={styles.clienteCpfText}>CPF: {clienteVinculado.cpf}</Text>
                </View>

                {/* VISUALIZAÇÃO DO STATUS DA TRAVA ANTI-INADIMPLÊNCIA */}
                <View
                  style={[
                    styles.badgeStatusTrava,
                    clienteVinculado.status === "LIBERADO" && styles.badgeStatusLiberado,
                    clienteVinculado.status === "ATENCAO" && styles.badgeStatusAtenção,
                    clienteVinculado.status === "BLOQUEADO" && styles.badgeStatusBloqueado,
                  ]}
                >
                  <Text
                    style={[
                      styles.badgeStatusTravaText,
                      clienteVinculado.status === "LIBERADO" && styles.textLiberado,
                      clienteVinculado.status === "ATENCAO" && styles.textAtenção,
                      clienteVinculado.status === "BLOQUEADO" && styles.textBloqueado,
                    ]}
                  >
                    {clienteVinculado.status === "LIBERADO" && "🟢 Liberado"}
                    {clienteVinculado.status === "ATENCAO" && "🟡 Atenção"}
                    {clienteVinculado.status === "BLOQUEADO" && "🔴 Bloqueado"}
                  </Text>
                </View>
              </View>

              <Text style={styles.clienteDetalheText}>{clienteVinculado.detalheStatus}</Text>

              {clienteVinculado.status === "BLOQUEADO" && (
                <View style={styles.alertaTravaAtiva}>
                  <Text style={styles.alertaTravaAtivaTexto}>
                    ⚠️ Trava Anti-Inadimplência Ativa: A concessão deste empréstimo está bloqueada.
                  </Text>
                </View>
              )}

              <TouchableOpacity style={styles.btnTrocarCliente} onPress={handleDesvincularCliente}>
                <Text style={styles.btnTrocarClienteTexto}>Alterar Cliente Vinculado</Text>
              </TouchableOpacity>
            </View>
          )}

          {!clienteVinculado && (
            <Text style={styles.avisoVinculoPendente}>
              ⚠️ Vincule um cliente cadastrado com CPF liberado para habilitar a emissão do empréstimo.
            </Text>
          )}
        </View>

        {/* PARÂMETROS DA SIMULAÇÃO */}
        <View style={styles.cardForm}>
          <Text style={styles.cardFormTitle}>Parâmetros do Empréstimo</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Valor Solicitado (R$)</Text>
            <TextInput
              style={styles.inputDestaque}
              placeholder="1.000,00"
              placeholderTextColor="#94A3B8"
              keyboardType="numeric"
              value={valorPrincipalStr}
              onChangeText={setValorPrincipalStr}
            />
          </View>

          <View style={styles.inputRow}>
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.inputLabel}>Taxa de Juros (%)</Text>
              <TextInput
                style={styles.input}
                placeholder="10"
                placeholderTextColor="#94A3B8"
                keyboardType="numeric"
                value={taxaJurosStr}
                onChangeText={setTaxaJurosStr}
              />
            </View>

            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.inputLabel}>Nº de Parcelas</Text>
              <TextInput
                style={styles.input}
                placeholder="4"
                placeholderTextColor="#94A3B8"
                keyboardType="numeric"
                value={qtdParcelasStr}
                onChangeText={setQtdParcelasStr}
              />
            </View>
          </View>

          {/* Seleção do Tipo de Juros */}
          <Text style={styles.inputLabel}>Regime de Juros</Text>
          <View style={styles.pillsGroup}>
            <TouchableOpacity
              style={[styles.pillBtn, tipoJuros === "SIMPLES" && styles.pillBtnAtiva]}
              onPress={() => setTipoJuros("SIMPLES")}
            >
              <Text style={[styles.pillText, tipoJuros === "SIMPLES" && styles.pillTextAtiva]}>
                Simples
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.pillBtn, tipoJuros === "COMPOSTO" && styles.pillBtnAtiva]}
              onPress={() => setTipoJuros("COMPOSTO")}
            >
              <Text style={[styles.pillText, tipoJuros === "COMPOSTO" && styles.pillTextAtiva]}>
                Composto
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.pillBtn, tipoJuros === "PRICE" && styles.pillBtnAtiva]}
              onPress={() => setTipoJuros("PRICE")}
            >
              <Text style={[styles.pillText, tipoJuros === "PRICE" && styles.pillTextAtiva]}>
                Fixed / Price
              </Text>
            </TouchableOpacity>
          </View>

          {/* Seleção de Periodicidade */}
          <Text style={[styles.inputLabel, { marginTop: 12 }]}>Periodicidade</Text>
          <View style={styles.pillsGroup}>
            <TouchableOpacity
              style={[styles.pillBtn, periodicidade === "SEMANAL" && styles.pillBtnAtiva]}
              onPress={() => setPeriodicidade("SEMANAL")}
            >
              <Text style={[styles.pillText, periodicidade === "SEMANAL" && styles.pillTextAtiva]}>
                Semanal
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.pillBtn, periodicidade === "QUINZENAL" && styles.pillBtnAtiva]}
              onPress={() => setPeriodicidade("QUINZENAL")}
            >
              <Text style={[styles.pillText, periodicidade === "QUINZENAL" && styles.pillTextAtiva]}>
                Quinzena
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.pillBtn, periodicidade === "MENSAL" && styles.pillBtnAtiva]}
              onPress={() => setPeriodicidade("MENSAL")}
            >
              <Text style={[styles.pillText, periodicidade === "MENSAL" && styles.pillTextAtiva]}>
                Mensal
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* RESUMO DOS CÁLCULOS EM TEMPO REAL */}
        <View style={styles.cardResumo}>
          <Text style={styles.cardResumoLabel}>VALOR CALCULADO DA PARCELA</Text>
          <Text style={styles.cardResumoValorDestaque}>
            R$ {resultadoSimulacao.valorParcela.toFixed(2)}
            <Text style={styles.subTextUnidade}> / {periodicidade.toLowerCase()}</Text>
          </Text>

          <View style={styles.divisorResumo} />

          <View style={styles.rowResumoStats}>
            <View>
              <Text style={styles.statLabel}>Total Principal:</Text>
              <Text style={styles.statValor}>R$ {parseFloat(valorPrincipalStr || "0").toFixed(2)}</Text>
            </View>

            <View>
              <Text style={styles.statLabel}>Total de Juros:</Text>
              <Text style={styles.statValorJuros}>+ R$ {resultadoSimulacao.totalJuros.toFixed(2)}</Text>
            </View>

            <View>
              <Text style={styles.statLabel}>Total Final:</Text>
              <Text style={styles.statValorTotal}>R$ {resultadoSimulacao.valorTotalComJuros.toFixed(2)}</Text>
            </View>
          </View>
        </View>

        {/* CRONOGRAMA DE COBRANÇA */}
        <View style={styles.cardCronograma}>
          <Text style={styles.cardCronogramaTitle}>Cronograma de Cobrança Projetado</Text>

          {resultadoSimulacao.cronograma.map((p) => (
            <View key={p.numero} style={styles.rowParcelaItem}>
              <View style={styles.rowParcelaNum}>
                <Text style={styles.numParcelaTexto}>Parcela {p.numero}</Text>
                <Text style={styles.dataVencTexto}>Vencimento: {p.dataVencimento}</Text>
              </View>
              <Text style={styles.valorParcelaTexto}>R$ {p.valorParcela.toFixed(2)}</Text>
            </View>
          ))}
        </View>

        {/* AÇÕES E EMISSÃO DE CONTRATO */}
        <View style={styles.botoesAcaoGroup}>
          <View style={styles.rowBotoesExport}>
            <TouchableOpacity style={styles.btnExportarPdf} onPress={handleExportarPDF}>
              <Text style={styles.btnExportarTexto}>📄 Gerar PDF</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.btnWhatsApp} onPress={handleEnviarWhatsApp}>
              <Text style={styles.btnWhatsAppTexto}>💬 WhatsApp</Text>
            </TouchableOpacity>
          </View>

          {/* BOTÃO FINAL DE CONCEDER EMPRÉSTIMO COM ESTADO DISABLED QUANDO INCOMPÁTIVEL */}
          <TouchableOpacity
            style={[styles.btnEfetivar, !podeConceder && styles.btnEfetivarDisabled]}
            onPress={handleEfetivarEmprestimo}
            disabled={!podeConceder || salvando}
            activeOpacity={0.8}
          >
            {salvando ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text
                style={[
                  styles.btnEfetivarTexto,
                  !podeConceder && styles.btnEfetivarTextoDisabled,
                ]}
              >
                {!clienteVinculado
                  ? "VINCULE UM CLIENTE PARA CONCEDER"
                  : clienteVinculado.status === "BLOQUEADO"
                  ? "EMPRÉSTIMO BLOQUEADO (CLIENTE EM ATRASO)"
                  : "CONCEDER EMPRÉSTIMO"}
              </Text>
            )}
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
    paddingBottom: 40,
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
  cardVincularCliente: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1.5,
    borderColor: "#3B82F6",
    marginBottom: 16,
    elevation: 2,
  },
  cardVincularTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1E293B",
    marginBottom: 12,
  },
  vincularInputRow: {
    flexDirection: "row",
    gap: 8,
  },
  inputCpfBusca: {
    flex: 1,
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: "#0F172A",
  },
  btnBuscarCpf: {
    backgroundColor: "#2563EB",
    borderRadius: 10,
    paddingHorizontal: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  btnBuscarCpfTexto: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  avisoVinculoPendente: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 10,
  },
  clienteInfoCard: {
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  clienteInfoTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 6,
  },
  clienteNomeText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#0F172A",
  },
  clienteCpfText: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 2,
  },
  badgeStatusTrava: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  badgeStatusLiberado: {
    backgroundColor: "#DCFCE7",
    borderColor: "#86EFAC",
  },
  badgeStatusAtenção: {
    backgroundColor: "#FEF3C7",
    borderColor: "#FDE047",
  },
  badgeStatusBloqueado: {
    backgroundColor: "#FEE2E2",
    borderColor: "#FCA5A5",
  },
  badgeStatusTravaText: {
    fontSize: 11,
    fontWeight: "700",
  },
  textLiberado: { color: "#15803D" },
  textAtenção: { color: "#B45309" },
  textBloqueado: { color: "#B91C1C" },
  clienteDetalheText: {
    fontSize: 12,
    color: "#334155",
    marginTop: 4,
  },
  alertaTravaAtiva: {
    backgroundColor: "#FEE2E2",
    borderRadius: 8,
    padding: 8,
    marginTop: 8,
  },
  alertaTravaAtivaTexto: {
    fontSize: 11,
    fontWeight: "700",
    color: "#991B1B",
  },
  btnTrocarCliente: {
    marginTop: 10,
    alignSelf: "flex-start",
  },
  btnTrocarClienteTexto: {
    fontSize: 12,
    fontWeight: "600",
    color: "#2563EB",
    textDecorationLine: "underline",
  },
  cardForm: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginBottom: 16,
    elevation: 2,
  },
  cardFormTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1E293B",
    marginBottom: 14,
  },
  inputGroup: {
    marginBottom: 12,
  },
  inputRow: {
    flexDirection: "row",
    gap: 10,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#334155",
    marginBottom: 4,
  },
  input: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: "#0F172A",
  },
  inputDestaque: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1.5,
    borderColor: "#2563EB",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 18,
    fontWeight: "800",
    color: "#1E3A8A",
  },
  pillsGroup: {
    flexDirection: "row",
    gap: 8,
  },
  pillBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: "#FFFFFF",
    alignItems: "center",
  },
  pillBtnAtiva: {
    backgroundColor: "#1E3A8A",
    borderColor: "#1E3A8A",
  },
  pillText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#475569",
  },
  pillTextAtiva: {
    color: "#FFFFFF",
  },
  cardResumo: {
    backgroundColor: "#1E3A8A",
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 5,
  },
  cardResumoLabel: {
    fontSize: 11,
    fontWeight: "800",
    color: "#93C5FD",
    letterSpacing: 1,
  },
  cardResumoValorDestaque: {
    fontSize: 32,
    fontWeight: "900",
    color: "#FFFFFF",
    marginTop: 4,
  },
  subTextUnidade: {
    fontSize: 14,
    fontWeight: "500",
    color: "#BFDBFE",
  },
  divisorResumo: {
    height: 1,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    marginVertical: 14,
  },
  rowResumoStats: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  statLabel: {
    fontSize: 11,
    color: "#93C5FD",
  },
  statValor: {
    fontSize: 14,
    fontWeight: "700",
    color: "#FFFFFF",
    marginTop: 2,
  },
  statValorJuros: {
    fontSize: 14,
    fontWeight: "700",
    color: "#FDE047",
    marginTop: 2,
  },
  statValorTotal: {
    fontSize: 14,
    fontWeight: "800",
    color: "#4ADE80",
    marginTop: 2,
  },
  cardCronograma: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginBottom: 16,
  },
  cardCronogramaTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1E293B",
    marginBottom: 12,
  },
  rowParcelaItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  rowParcelaNum: {
    gap: 2,
  },
  numParcelaTexto: {
    fontSize: 14,
    fontWeight: "700",
    color: "#0F172A",
  },
  dataVencTexto: {
    fontSize: 12,
    color: "#64748B",
  },
  valorParcelaTexto: {
    fontSize: 15,
    fontWeight: "700",
    color: "#16A34A",
  },
  botoesAcaoGroup: {
    gap: 10,
  },
  rowBotoesExport: {
    flexDirection: "row",
    gap: 10,
  },
  btnExportarPdf: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
  },
  btnExportarTexto: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1E293B",
  },
  btnWhatsApp: {
    flex: 1,
    backgroundColor: "#16A34A",
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
  },
  btnWhatsAppTexto: {
    fontSize: 13,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  btnEfetivar: {
    backgroundColor: "#2563EB",
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: "center",
    elevation: 3,
  },
  btnEfetivarDisabled: {
    backgroundColor: "#94A3B8",
    elevation: 0,
  },
  btnEfetivarTexto: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  btnEfetivarTextoDisabled: {
    color: "#F1F5F9",
  },
});
