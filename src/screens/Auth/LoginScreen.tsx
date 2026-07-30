import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Alert,
  Modal,
  ActivityIndicator,
} from "react-native";
import { supabase } from "@/services/supabase";

export function LoginScreen() {
  const [emailOuCpf, setEmailOuCpf] = useState("");
  const [senha, setSenha] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [carregando, setCarregando] = useState(false);

  // Perfil simulado para demonstração de fluxo (Matriz vs Filial)
  const [perfilSimulado, setPerfilSimulado] = useState<"ADMIN" | "OPERADOR">("OPERADOR");

  // Modal de Recuperação de Senha
  const [modalEsqueciSenhaVisible, setModalEsqueciSenhaVisible] = useState(false);
  const [emailRecuperacao, setEmailRecuperacao] = useState("");
  const [enviandoRecuperacao, setEnviandoRecuperacao] = useState(false);

  async function handleLogin() {
    if (!emailOuCpf || !senha) {
      Alert.alert("Atenção", "Por favor, preencha o e-mail/CPF e a senha.");
      return;
    }

    setCarregando(true);
    try {
      // TODO: Integrar Supabase (Caso seja CPF, resolver CPF -> E-mail antes do signInWithPassword)
      const { error } = await supabase.auth.signInWithPassword({
        email: emailOuCpf,
        password: senha,
      });

      if (error) {
        Alert.alert("Erro ao entrar", error.message);
      }
    } catch (err: any) {
      Alert.alert("Erro de Conexão", err.message || "Não foi possível conectar ao servidor.");
    } finally {
      setCarregando(false);
    }
  }

  async function handleRecuperarSenha() {
    if (!emailRecuperacao) {
      Alert.alert("Atenção", "Informe seu e-mail para receber as instruções.");
      return;
    }

    setEnviandoRecuperacao(true);
    try {
      // TODO: Integrar Supabase resetPasswordForEmail
      const { error } = await supabase.auth.resetPasswordForEmail(emailRecuperacao);
      if (error) {
        Alert.alert("Erro", error.message);
      } else {
        Alert.alert("Sucesso", "Link de redefinição de senha enviado para o e-mail informado!");
        setModalEsqueciSenhaVisible(false);
        setEmailRecuperacao("");
      }
    } catch (err: any) {
      Alert.alert("Erro", "Falha ao enviar e-mail de redefinição.");
    } finally {
      setEnviandoRecuperacao(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {/* Header Corporativo */}
        <View style={styles.headerContainer}>
          <View style={styles.logoBadge}>
            <Text style={styles.logoTexto}>EX</Text>
          </View>
          <Text style={styles.empresaTitulo}>EMPRESA X</Text>
          <Text style={styles.empresaSubtitulo}>Sistema Integrado de Gestão de Empréstimos</Text>
        </View>

        {/* Card Principal de Login */}
        <View style={styles.cardLogin}>
          <Text style={styles.cardHeaderTitle}>Acessar Conta</Text>
          <Text style={styles.cardHeaderSub}>Informe suas credenciais para continuar</Text>

          {/* Seleção rápida de Perfil para testes de UI/UX */}
          <View style={styles.selectorPerfilContainer}>
            <Text style={styles.labelContexto}>Contexto de Login (Simulação):</Text>
            <View style={styles.botoesPerfilGroup}>
              <TouchableOpacity
                style={[
                  styles.btnPerfilOpcao,
                  perfilSimulado === "OPERADOR" && styles.btnPerfilOpcaoAtivo,
                ]}
                onPress={() => setPerfilSimulado("OPERADOR")}
              >
                <Text
                  style={[
                    styles.textPerfilOpcao,
                    perfilSimulado === "OPERADOR" && styles.textPerfilOpcaoAtivo,
                  ]}
                >
                  Filial Y (Vendedor)
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.btnPerfilOpcao,
                  perfilSimulado === "ADMIN" && styles.btnPerfilOpcaoAtivo,
                ]}
                onPress={() => setPerfilSimulado("ADMIN")}
              >
                <Text
                  style={[
                    styles.textPerfilOpcao,
                    perfilSimulado === "ADMIN" && styles.textPerfilOpcaoAtivo,
                  ]}
                >
                  Matriz X (Admin)
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Form Inputs */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>E-mail ou CPF</Text>
            <TextInput
              style={styles.input}
              placeholder="Digite seu e-mail ou CPF"
              placeholderTextColor="#94A3B8"
              autoCapitalize="none"
              keyboardType="email-address"
              value={emailOuCpf}
              onChangeText={setEmailOuCpf}
            />
          </View>

          <View style={styles.inputGroup}>
            <View style={styles.labelSenhaRow}>
              <Text style={styles.inputLabel}>Senha de Acesso</Text>
              <TouchableOpacity onPress={() => setModalEsqueciSenhaVisible(true)}>
                <Text style={styles.textEsqueciSenha}>Esqueceu a senha?</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.inputSenhaWrapper}>
              <TextInput
                style={styles.inputSenha}
                placeholder="••••••••"
                placeholderTextColor="#94A3B8"
                secureTextEntry={!mostrarSenha}
                value={senha}
                onChangeText={setSenha}
              />
              <TouchableOpacity
                style={styles.btnMostrarSenha}
                onPress={() => setMostrarSenha(!mostrarSenha)}
              >
                <Text style={styles.btnMostrarSenhaTexto}>{mostrarSenha ? "Ocultar" : "Ver"}</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Botão de Entrar */}
          <TouchableOpacity
            style={[styles.btnEntrar, carregando && styles.btnEntrarDesabilitado]}
            onPress={handleLogin}
            disabled={carregando}
            activeOpacity={0.8}
          >
            {carregando ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.btnEntrarTexto}>ENTRAR NO SISTEMA</Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Footer Institucional */}
        <View style={styles.footerInfo}>
          <Text style={styles.footerText}>Conexão Criptografada SSL / RLS Ativo</Text>
          <Text style={styles.footerVersion}>v1.0.0 — Matriz Empresa X</Text>
        </View>
      </ScrollView>

      {/* Modal de Recuperação de Senha */}
      <Modal
        visible={modalEsqueciSenhaVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalEsqueciSenhaVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitulo}>Recuperação de Senha</Text>
            <Text style={styles.modalSub}>
              Insira o e-mail cadastrado na Empresa X para receber o link de redefinição.
            </Text>

            <TextInput
              style={styles.inputModal}
              placeholder="seu.email@empresax.com.br"
              placeholderTextColor="#94A3B8"
              keyboardType="email-address"
              autoCapitalize="none"
              value={emailRecuperacao}
              onChangeText={setEmailRecuperacao}
            />

            <View style={styles.modalBotoesRow}>
              <TouchableOpacity
                style={styles.btnModalCancelar}
                onPress={() => setModalEsqueciSenhaVisible(false)}
              >
                <Text style={styles.btnModalCancelarTexto}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.btnModalEnviar}
                onPress={handleRecuperarSenha}
                disabled={enviandoRecuperacao}
              >
                {enviandoRecuperacao ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.btnModalEnviarTexto}>Enviar E-mail</Text>
                )}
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
    backgroundColor: "#0F172A", // Dark Slate Blue corporativo
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingVertical: 32,
  },
  headerContainer: {
    alignItems: "center",
    marginBottom: 32,
  },
  logoBadge: {
    width: 64,
    height: 64,
    borderRadius: 16,
    backgroundColor: "#2563EB",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  logoTexto: {
    color: "#FFFFFF",
    fontSize: 26,
    fontWeight: "900",
    letterSpacing: 1,
  },
  empresaTitulo: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "800",
    letterSpacing: 1.5,
  },
  empresaSubtitulo: {
    color: "#94A3B8",
    fontSize: 13,
    marginTop: 4,
    textAlign: "center",
  },
  cardLogin: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 24,
    elevation: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
  },
  cardHeaderTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#1E293B",
  },
  cardHeaderSub: {
    fontSize: 13,
    color: "#64748B",
    marginTop: 2,
    marginBottom: 20,
  },
  selectorPerfilContainer: {
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
    padding: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  labelContexto: {
    fontSize: 12,
    fontWeight: "600",
    color: "#475569",
    marginBottom: 8,
  },
  botoesPerfilGroup: {
    flexDirection: "row",
    gap: 8,
  },
  btnPerfilOpcao: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: "#FFFFFF",
    alignItems: "center",
  },
  btnPerfilOpcaoAtivo: {
    backgroundColor: "#1E3A8A",
    borderColor: "#1E3A8A",
  },
  textPerfilOpcao: {
    fontSize: 12,
    fontWeight: "600",
    color: "#475569",
  },
  textPerfilOpcaoAtivo: {
    color: "#FFFFFF",
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#334155",
    marginBottom: 6,
  },
  input: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: "#0F172A",
  },
  labelSenhaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  textEsqueciSenha: {
    fontSize: 12,
    color: "#2563EB",
    fontWeight: "600",
  },
  inputSenhaWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 10,
  },
  inputSenha: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: "#0F172A",
  },
  btnMostrarSenha: {
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  btnMostrarSenhaTexto: {
    fontSize: 12,
    color: "#64748B",
    fontWeight: "600",
  },
  btnEntrar: {
    backgroundColor: "#1E3A8A",
    borderRadius: 10,
    paddingVertical: 15,
    alignItems: "center",
    marginTop: 8,
    elevation: 2,
  },
  btnEntrarDesabilitado: {
    backgroundColor: "#94A3B8",
  },
  btnEntrarTexto: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
    letterSpacing: 0.8,
  },
  footerInfo: {
    marginTop: 28,
    alignItems: "center",
  },
  footerText: {
    color: "#64748B",
    fontSize: 12,
  },
  footerVersion: {
    color: "#475569",
    fontSize: 11,
    marginTop: 2,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.75)",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  modalContent: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 24,
    elevation: 10,
  },
  modalTitulo: {
    fontSize: 18,
    fontWeight: "700",
    color: "#0F172A",
    marginBottom: 6,
  },
  modalSub: {
    fontSize: 13,
    color: "#64748B",
    marginBottom: 16,
    lineHeight: 18,
  },
  inputModal: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: "#0F172A",
    marginBottom: 20,
  },
  modalBotoesRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 12,
  },
  btnModalCancelar: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  btnModalCancelarTexto: {
    color: "#64748B",
    fontSize: 14,
    fontWeight: "600",
  },
  btnModalEnviar: {
    backgroundColor: "#1E3A8A",
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 8,
  },
  btnModalEnviarTexto: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
  },
});
