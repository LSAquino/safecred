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

type TipoJuros = "SIMPLES" | "COMPOSTO" | "PRICE";
type Periodicidade = "SEMANAL" | "QUINZENAL" | "MENSAL";

interface ParcelaCronograma {
  numero: number;
  dataVencimento: string;
  valorParcela: number;
}

export function SimuladorScreen({ navigation }: any) {
  // Inputs do Formulário
  const [valorPrincipalStr, setValorPrincipalStr] = useState("1000");
  const [taxaJurosStr, setTaxaJurosStr] = useState("10"); // 10%
  const [qtdParcelasStr, setQtdParcelasStr] = useState("4");
  const [tipoJuros, setTipoJuros] = useState<TipoJuros>("SIMPLES");
  const [periodicidade, setPeriodicidade] = useState<Periodicidade>("MENSAL");
  const [salvando, setSalvando] = useState(false);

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
      // Amortização Fixa (Tabela Price)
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

      cronograma.push({
        numero: index,
        dataVencimento: dataVenc.toLocaleDateString("pt-BR"),
        valorParcela: valorParcela,
      });
    }

    return {
      valorParcela,
      valorTotalComJuros,
      totalJuros: valorTotalComJuros - valorPrincipal,
      cronograma,
    };
  }, [valorPrincipalStr, taxaJurosStr, qtdParcelasStr, tipoJuros, periodicidade]);

  async function handleEfetivarEmprestimo() {
    if (resultadoSimulacao.valorTotalComJuros <= 0) {
      Alert.alert("Erro", "Forneça valores válidos para efetivar o empréstimo.");
      return;
    }

    setSalvando(true);
    try {
      // TODO: Integrar Supabase (Inserção na tabela emprestimos e parcelas)
      Alert.alert(
        "Empréstimo Concedido!",
        `Contrato de R$ ${resultadoSimulacao.valorTotalComJuros.toFixed(
          2
        )} em ${qtdParcelasStr}x de R$ ${resultadoSimulacao.valorParcela.toFixed(
          2
        )} gerado com sucesso!`,
        [
          {
            text: "OK",
            onPress: () => navigation?.goBack?.(),
          },
        ]
      );
    } catch (err: any) {
      Alert.alert("Erro", "Falha ao gravar contrato no banco.");
    } finally {
      setSalvando(false);
    }
  }

  function handleExportarPDF() {
    Alert.alert(
      "Exportação PDF",
      "Gerando contrato formatado com cronograma e cláusulas da Empresa X em PDF..."
    );
  }

  function handleEnviarWhatsApp() {
    Alert.alert(
      "WhatsApp",
      `Enviando resumo do empréstimo:\n\n*Empresa X — Proposta*\nValor: R$ ${valorPrincipalStr}\nParcelas: ${qtdParcelasStr}x de R$ ${resultadoSimulacao.valorParcela.toFixed(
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
            Calcule parcelas, taxas e gere o cronograma de cobrança
          </Text>
        </View>

        {/* CARD DE PARÂMETROS */}
        <View style={styles.cardForm}>
          <Text style={styles.cardFormTitle}>Parâmetros do Contrato</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Valor do Empréstimo (R$)</Text>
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

          <TouchableOpacity
            style={styles.btnEfetivar}
            onPress={handleEfetivarEmprestimo}
            disabled={salvando}
            activeOpacity={0.8}
          >
            {salvando ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.btnEfetivarTexto}>CONCEDER EMPRÉSTIMO</Text>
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
  btnEfetivarTexto: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
});
