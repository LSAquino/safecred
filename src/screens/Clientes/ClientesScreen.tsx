import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
  Alert,
} from "react-native";
import { supabase } from "@/services/supabase";

export type StatusClienteGrupo = "LIBERADO" | "ATENCAO" | "BLOQUEADO";

export interface ClienteMock {
  id: string;
  cpf_cnpj: string;
  nome: string;
  telefone: string;
  filial_origem: string;
  status: StatusClienteGrupo;
  detalhe_status?: string;
}

const CLIENTES_EXEMPLO: ClienteMock[] = [
  {
    id: "1",
    nome: "João da Silva Sauro",
    cpf_cnpj: "123.456.789-00",
    telefone: "(11) 98765-4321",
    filial_origem: "Filial Y",
    status: "LIBERADO",
    detalhe_status: "Sem histórico negativo em nenhuma unidade do grupo.",
  },
  {
    id: "2",
    nome: "Maria Oliveira Santos",
    cpf_cnpj: "987.654.321-11",
    telefone: "(11) 99988-7766",
    filial_origem: "Filial Z",
    status: "ATENCAO",
    detalhe_status: "Possui 1 contrato ativo em dia na Filial Z (Restam R$ 1.200).",
  },
  {
    id: "3",
    nome: "Carlos Eduardo Costa",
    cpf_cnpj: "456.789.012-22",
    telefone: "(21) 97111-2233",
    filial_origem: "Filial W",
    status: "BLOQUEADO",
    detalhe_status: "ALERTA: Parcela vencida há 14 dias na Filial W (Valor R$ 450,00).",
  },
];

export function ClientesScreen({ navigation }: any) {
  const [busca, setBusca] = useState("");
  const [buscando, setBuscando] = useState(false);
  const [resultadoPesquisaCpf, setResultadoPesquisaCpf] = useState<ClienteMock | null>(null);

  const [listaClientes, setListaClientes] = useState<ClienteMock[]>(CLIENTES_EXEMPLO);

  async function handleBuscarCpfGlobal() {
    if (!busca.trim()) {
      Alert.alert("Atenção", "Digite um CPF/CNPJ para realizar a checagem global.");
      return;
    }

    setBuscando(true);
    setResultadoPesquisaCpf(null);

    try {
      // TODO: Integrar Supabase RPC real (verificar_status_cliente / obter_status_detalhado_cliente)
      const { data: statusRpc, error } = await (supabase.rpc as any)("obter_status_detalhado_cliente", {
        p_cpf_cnpj: busca,
      });

      // Simulação para o estado local caso não haja banco conectado ainda
      const clienteEncontrado = listaClientes.find(
        (c: ClienteMock) => c.cpf_cnpj.replace(/\D/g, "") === busca.replace(/\D/g, "")
      );

      if (clienteEncontrado) {
        setResultadoPesquisaCpf(clienteEncontrado);
      } else {
        // Se for novo CPF sem cadastro, simula status LIBERADO
        setResultadoPesquisaCpf({
          id: "novo",
          nome: "Novo Cliente Não Cadastrado",
          cpf_cnpj: busca,
          telefone: "-",
          filial_origem: "Nenhuma",
          status: (statusRpc as unknown as StatusClienteGrupo) || "LIBERADO",
          detalhe_status: "CPF sem registros de inadimplência no grupo. Liberado para cadastro.",
        });
      }
    } catch (err) {
      console.warn("Erro ao buscar no Supabase, usando simulação:", err);
    } finally {
      setBuscando(false);
    }
  }

  function handleNovoCliente() {
    if (navigation && typeof navigation.navigate === "function") {
      navigation.navigate("CadastroCliente");
    } else {
      Alert.alert("Navegação", "Direcionando para a tela de Cadastro de Cliente...");
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Header com Ação Principal */}
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.tituloPagina}>Gestão de Clientes</Text>
            <Text style={styles.subtituloPagina}>Consulta preventiva & Trava global</Text>
          </View>
          <TouchableOpacity
            style={styles.btnNovoCliente}
            onPress={handleNovoCliente}
            activeOpacity={0.8}
          >
            <Text style={styles.btnNovoClienteTexto}>+ Cadastrar</Text>
          </TouchableOpacity>
        </View>

        {/* MÓDULO 1: TRAVA PREVENTIVA GLOBAL POR CPF/CNPJ */}
        <View style={styles.boxBuscaGlobal}>
          <Text style={styles.boxBuscaTitle}>🔍 Trava Anti-Inadimplência (Cruzada)</Text>
          <Text style={styles.boxBuscaSub}>
            Pesquise o CPF antes de conceder um novo empréstimo.
          </Text>

          <View style={styles.inputGroupRow}>
            <TextInput
              style={styles.inputBusca}
              placeholder="Digite o CPF ou CNPJ..."
              placeholderTextColor="#94A3B8"
              keyboardType="numeric"
              value={busca}
              onChangeText={setBusca}
            />
            <TouchableOpacity
              style={styles.btnPesquisar}
              onPress={handleBuscarCpfGlobal}
              disabled={buscando}
            >
              {buscando ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.btnPesquisarTexto}>Checar</Text>
              )}
            </TouchableOpacity>
          </View>

          {/* ALERTA VISUAL INSTANTÂNEO SEGUNDO AS REGRAS DO PROJETO */}
          {resultadoPesquisaCpf && (
            <View
              style={[
                styles.alertaStatusContainer,
                resultadoPesquisaCpf.status === "LIBERADO" && styles.alertaLiberado,
                resultadoPesquisaCpf.status === "ATENCAO" && styles.alertaAtenção,
                resultadoPesquisaCpf.status === "BLOQUEADO" && styles.alertaBloqueado,
              ]}
            >
              <View style={styles.alertaHeader}>
                <Text style={styles.alertaIcone}>
                  {resultadoPesquisaCpf.status === "LIBERADO" && "🟢"}
                  {resultadoPesquisaCpf.status === "ATENCAO" && "🟡"}
                  {resultadoPesquisaCpf.status === "BLOQUEADO" && "🔴"}
                </Text>
                <Text
                  style={[
                    styles.alertaStatusTitulo,
                    resultadoPesquisaCpf.status === "LIBERADO" && styles.textLiberado,
                    resultadoPesquisaCpf.status === "ATENCAO" && styles.textAtenção,
                    resultadoPesquisaCpf.status === "BLOQUEADO" && styles.textBloqueado,
                  ]}
                >
                  {resultadoPesquisaCpf.status === "LIBERADO" && "STATUS: LIBERADO PARA EMPRÉSTIMO"}
                  {resultadoPesquisaCpf.status === "ATENCAO" && "STATUS: ATENÇÃO — CONTRATO ATIVO"}
                  {resultadoPesquisaCpf.status === "BLOQUEADO" && "STATUS: BLOQUEADO (INADIMPLENTE)"}
                </Text>
              </View>

              <Text style={styles.alertaNomeCliente}>{resultadoPesquisaCpf.nome}</Text>
              <Text style={styles.alertaDetalhe}>{resultadoPesquisaCpf.detalhe_status}</Text>

              {resultadoPesquisaCpf.status === "BLOQUEADO" && (
                <View style={styles.boxTravaAviso}>
                  <Text style={styles.travaTexto}>
                    ⚠️ Trava Preventiva Ativada: Concessão de novo crédito bloqueada pelo sistema.
                  </Text>
                </View>
              )}
            </View>
          )}
        </View>

        {/* MÓDULO 2: LISTAGEM GERAL DE CLIENTES */}
        <Text style={styles.sectionTitle}>Carteira de Clientes</Text>

        <FlatList
          data={listaClientes}
          keyExtractor={(item: ClienteMock) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }: { item: ClienteMock }) => (
            <View style={styles.clienteCard}>
              <View style={styles.clienteCardHeader}>
                <View style={styles.clienteInfoMain}>
                  <Text style={styles.clienteNome}>{item.nome}</Text>
                  <Text style={styles.clienteSubInfo}>
                    CPF: {item.cpf_cnpj} • {item.filial_origem}
                  </Text>
                </View>

                {/* Badge Visual de Status */}
                <View
                  style={[
                    styles.badgeStatus,
                    item.status === "LIBERADO" && styles.badgeLiberado,
                    item.status === "ATENCAO" && styles.badgeAtenção,
                    item.status === "BLOQUEADO" && styles.badgeBloqueado,
                  ]}
                >
                  <Text
                    style={[
                      styles.badgeStatusText,
                      item.status === "LIBERADO" && styles.textLiberado,
                      item.status === "ATENCAO" && styles.textAtenção,
                      item.status === "BLOQUEADO" && styles.textBloqueado,
                    ]}
                  >
                    {item.status === "LIBERADO" && "🟢 Liberado"}
                    {item.status === "ATENCAO" && "🟡 Atenção"}
                    {item.status === "BLOQUEADO" && "🔴 Bloqueado"}
                  </Text>
                </View>
              </View>

              <View style={styles.clienteCardFooter}>
                <Text style={styles.clienteTelefone}>📞 {item.telefone}</Text>
                <TouchableOpacity
                  style={styles.btnFichaDetalhes}
                  onPress={() =>
                    Alert.alert(
                      "Ficha do Cliente",
                      `Exibindo histórico de ${item.nome}.\n\nTelefone: ${item.telefone}\nUnidade: ${item.filial_origem}\n\nHistorico: 03 Empréstimos quitados com sucesso.`
                    )
                  }
                >
                  <Text style={styles.btnFichaTexto}>Ver Ficha</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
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
  btnNovoCliente: {
    backgroundColor: "#1E3A8A",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    elevation: 2,
  },
  btnNovoClienteTexto: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
  boxBuscaGlobal: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    marginBottom: 20,
    elevation: 2,
  },
  boxBuscaTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1E293B",
  },
  boxBuscaSub: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 2,
    marginBottom: 12,
  },
  inputGroupRow: {
    flexDirection: "row",
    gap: 8,
  },
  inputBusca: {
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
  btnPesquisar: {
    backgroundColor: "#2563EB",
    borderRadius: 10,
    paddingHorizontal: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  btnPesquisarTexto: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  alertaStatusContainer: {
    borderRadius: 12,
    padding: 14,
    marginTop: 14,
    borderWidth: 1.5,
  },
  alertaLiberado: {
    backgroundColor: "#DCFCE7",
    borderColor: "#16A34A",
  },
  alertaAtenção: {
    backgroundColor: "#FEF3C7",
    borderColor: "#D97706",
  },
  alertaBloqueado: {
    backgroundColor: "#FEE2E2",
    borderColor: "#DC2626",
  },
  alertaHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 4,
  },
  alertaIcone: {
    fontSize: 16,
  },
  alertaStatusTitulo: {
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  textLiberado: { color: "#15803D" },
  textAtenção: { color: "#B45309" },
  textBloqueado: { color: "#B91C1C" },

  alertaNomeCliente: {
    fontSize: 15,
    fontWeight: "700",
    color: "#0F172A",
    marginTop: 2,
  },
  alertaDetalhe: {
    fontSize: 12,
    color: "#334155",
    marginTop: 2,
  },
  boxTravaAviso: {
    backgroundColor: "#FFFFFF",
    borderRadius: 8,
    padding: 8,
    marginTop: 8,
  },
  travaTexto: {
    fontSize: 11,
    fontWeight: "700",
    color: "#991B1B",
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1E293B",
    marginBottom: 10,
  },
  listContent: {
    gap: 12,
    paddingBottom: 24,
  },
  clienteCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    elevation: 1,
  },
  clienteCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  clienteInfoMain: {
    flex: 1,
  },
  clienteNome: {
    fontSize: 15,
    fontWeight: "700",
    color: "#0F172A",
  },
  clienteSubInfo: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 2,
  },
  badgeStatus: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  badgeLiberado: {
    backgroundColor: "#DCFCE7",
    borderColor: "#86EFAC",
  },
  badgeAtenção: {
    backgroundColor: "#FEF3C7",
    borderColor: "#FDE047",
  },
  badgeBloqueado: {
    backgroundColor: "#FEE2E2",
    borderColor: "#FCA5A5",
  },
  badgeStatusText: {
    fontSize: 11,
    fontWeight: "700",
  },
  clienteCardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
    paddingTop: 10,
  },
  clienteTelefone: {
    fontSize: 12,
    color: "#475569",
    fontWeight: "500",
  },
  btnFichaDetalhes: {
    backgroundColor: "#F1F5F9",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  btnFichaTexto: {
    fontSize: 12,
    fontWeight: "600",
    color: "#1E3A8A",
  },
});
