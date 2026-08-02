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
  const [isLogin, setIsLogin] = useState(true);

  const [nome, setNome] = useState("");
  const [emailOuCpf, setEmailOuCpf] = useState("");
  const [senha, setSenha] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [carregando, setCarregando] = useState(false);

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
      const { error } = await supabase.auth.signInWithPassword({
        email: emailOuCpf.trim(),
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

  async function handleCriarConta() {
    if (!nome || !emailOuCpf || !senha) {
      Alert.alert("Atenção", "Por favor, preencha todos os campos para criar a conta.");
      return;
    }

    if (senha.length < 6) {
      Alert.alert("Atenção", "A senha deve conter no mínimo 6 caracteres.");
      return;
    }

    setCarregando(true);
    try {
      const { error } = await supabase.auth.signUp({
        email: emailOuCpf.trim(),
        password: senha,
        options: {
          data: {
            nome: nome.trim(),
          },
        },
      });

      if (error) {
        Alert.alert("Erro ao criar conta", error.message);
      } else {
        Alert.alert(
          "Sucesso!",
          "Sua conta SafeCred foi criada com sucesso! Faça login para continuar."
        );
        setIsLogin(true);
      }
    } catch (err: any) {
      Alert.alert("Erro de Conexão", err.message || "Não foi possível criar a conta.");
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
      const { error } = await supabase.auth.resetPasswordForEmail(emailRecuperacao.trim());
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
            <Text style={styles.logoTexto}>SC</Text>
          </View>
          <Text style={styles.empresaTitulo}>SafeCred</Text>
          <Text style={styles.empresaSubtitulo}>Gestão Inteligente de Carteiras e Empréstimos</Text>
        </View>

        {/* Card Principal de Login / Cadastro */}
        <View style={styles.cardLogin}>
          <Text style={styles.cardHeaderTitle}>
            {isLogin ? "Acessar Conta" : "Criar Nova Conta"}
          </Text>
          <Text style={styles.cardHeaderSub}>
            {isLogin
              ? "Informe suas credenciais para continuar"
              : "Preencha seus dados para se cadastrar no SafeCred"}
          </Text>

          {/* Campo Nome Completo (Apenas no Cadastro) */}
          {!isLogin && (
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Nome Completo</Text>
              <TextInput
                style={styles.input}
                placeholder="Digite seu nome completo"
                placeholderTextColor="#94A3B8"
                autoCapitalize="words"
                value={nome}
                onChangeText={setNome}
              />
            </View>
          )}

          {/* Form Inputs */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>E-mail</Text>
            <TextInput
              style={styles.input}
              placeholder="Digite seu e-mail"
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
              {isLogin && (
                <TouchableOpacity onPress={() => setModalEsqueciSenhaVisible(true)}>
                  <Text style={styles.textEsqueciSenha}>Esqueceu a senha?</Text>
                </TouchableOpacity>
              )}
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

          {/* Botão Principal (Entrar / Criar Conta) */}
          <TouchableOpacity
            style={[styles.btnEntrar, carregando && styles.btnEntrarDesabilitado]}
            onPress={isLogin ? handleLogin : handleCriarConta}
            disabled={carregando}
            activeOpacity={0.8}
          >
            {carregando ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.btnEntrarTexto}>
                {isLogin ? "ENTRAR NO SISTEMA" : "CRIAR CONTA"}
              </Text>
            )}
          </TouchableOpacity>

          {/* Alternar entre Login e Cadastro */}
          <TouchableOpacity
            style={styles.toggleModeBtn}
            onPress={() => setIsLogin(!isLogin)}
            activeOpacity={0.7}
          >
            <Text style={styles.toggleModeText}>
              {isLogin ? "Não tem uma conta? Cadastre-se" : "Já possui conta? Faça login"}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Footer Institucional */}
        <View style={styles.footerInfo}>
          <Text style={styles.footerText}>Conexão Criptografada SSL / SafeCred SaaS</Text>
          <Text style={styles.footerVersion}>v1.0.0 — SafeCred Platform</Text>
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
              Insira o e-mail cadastrado no SafeCred para receber o link de redefinição.
            </Text>

            <TextInput
              style={styles.inputModal}
              placeholder="seu.email@safecred.com.br"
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
    backgroundColor: "#0F172A",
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
    fontSize: 26,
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
  toggleModeBtn: {
    marginTop: 18,
    alignItems: "center",
    paddingVertical: 6,
  },
  toggleModeText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#2563EB",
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
