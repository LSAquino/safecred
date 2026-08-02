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
  ActivityIndicator,
} from "react-native";
import { supabase } from "@/services/supabase";

export function CadastroClienteScreen({ navigation }: any) {
  const [salvando, setSalvando] = useState(false);

  // Form State - Dados Pessoais
  const [nome, setNome] = useState("");
  const [cpfCnpj, setCpfCnpj] = useState("");
  const [rg, setRg] = useState("");
  const [dataNascimento, setDataNascimento] = useState("");
  const [rendaMensal, setRendaMensal] = useState("");

  // Form State - Contato & Endereço
  const [telefone, setTelefone] = useState("");
  const [email, setEmail] = useState("");
  const [cep, setCep] = useState("");
  const [endereco, setEndereco] = useState("");
  const [numero, setNumero] = useState("");
  const [bairro, setBairro] = useState("");
  const [cidade, setCidade] = useState("");

  // Form State - Referências Pessoais
  const [refNome, setRefNome] = useState("");
  const [refParentesco, setRefParentesco] = useState("");
  const [refTelefone, setRefTelefone] = useState("");

  // Upload Simulado Status
  const [fotoDocAnexada, setFotoDocAnexada] = useState(false);
  const [comprovanteResAnexado, setComprovanteResAnexado] = useState(false);

  async function handleSalvarCliente() {
    if (!nome || !cpfCnpj || !telefone) {
      Alert.alert("Campos Obrigatórios", "Preencha ao menos Nome, CPF/CNPJ e Telefone.");
      return;
    }

    setSalvando(true);
    try {
      // Limpa a formatação do CPF/CNPJ (removendo pontos e traços)
      const cpfCnpjLimpo = cpfCnpj.replace(/\D/g, "");

      const { error } = await supabase.from("clientes").insert({
        nome: nome.trim(),
        cpf_cnpj: cpfCnpjLimpo,
        telefone: telefone.trim(),
      });

      if (error) {
        if (
          error.code === "23505" ||
          (error as any).status === 409 ||
          error.message?.toLowerCase().includes("duplicate") ||
          error.message?.toLowerCase().includes("unique constraint")
        ) {
          Alert.alert("Erro", "Este CPF/CNPJ já está cadastrado no sistema.");
        } else {
          Alert.alert("Erro ao Cadastrar", error.message);
        }
      } else {
        Alert.alert("Sucesso!", "Cliente cadastrado com sucesso.", [
          {
            text: "OK",
            onPress: () => {
              if (navigation && typeof navigation.goBack === "function") {
                navigation.goBack();
              }
            },
          },
        ]);
        if (navigation && typeof navigation.goBack === "function") {
          navigation.goBack();
        }
      }
    } catch (err: any) {
      Alert.alert("Erro", err.message || "Não foi possível salvar o cliente.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.titulo}>Cadastro de Cliente</Text>
          <Text style={styles.subtitulo}>Insira os dados completos para vinculação de empréstimos</Text>
        </View>

        {/* SEÇÃO 1: DADOS PESSOAIS */}
        <View style={styles.cardSecao}>
          <Text style={styles.secaoTitulo}>1. Dados Pessoais</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Nome Completo *</Text>
            <TextInput
              style={styles.input}
              placeholder="Ex: João da Silva Sauro"
              placeholderTextColor="#94A3B8"
              value={nome}
              onChangeText={setNome}
            />
          </View>

          <View style={styles.inputRow}>
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.inputLabel}>CPF / CNPJ *</Text>
              <TextInput
                style={styles.input}
                placeholder="000.000.000-00"
                placeholderTextColor="#94A3B8"
                keyboardType="numeric"
                value={cpfCnpj}
                onChangeText={setCpfCnpj}
              />
            </View>

            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.inputLabel}>RG</Text>
              <TextInput
                style={styles.input}
                placeholder="00.000.000-0"
                placeholderTextColor="#94A3B8"
                value={rg}
                onChangeText={setRg}
              />
            </View>
          </View>

          <View style={styles.inputRow}>
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.inputLabel}>Data de Nascimento</Text>
              <TextInput
                style={styles.input}
                placeholder="DD/MM/AAAA"
                placeholderTextColor="#94A3B8"
                value={dataNascimento}
                onChangeText={setDataNascimento}
              />
            </View>

            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.inputLabel}>Renda Mensal (R$)</Text>
              <TextInput
                style={styles.input}
                placeholder="3.500,00"
                placeholderTextColor="#94A3B8"
                keyboardType="numeric"
                value={rendaMensal}
                onChangeText={setRendaMensal}
              />
            </View>
          </View>
        </View>

        {/* SEÇÃO 2: CONTATO E ENDEREÇO */}
        <View style={styles.cardSecao}>
          <Text style={styles.secaoTitulo}>2. Contato & Endereço</Text>

          <View style={styles.inputRow}>
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.inputLabel}>Telefone / WhatsApp *</Text>
              <TextInput
                style={styles.input}
                placeholder="(00) 90000-0000"
                placeholderTextColor="#94A3B8"
                keyboardType="phone-pad"
                value={telefone}
                onChangeText={setTelefone}
              />
            </View>

            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.inputLabel}>E-mail</Text>
              <TextInput
                style={styles.input}
                placeholder="cliente@email.com"
                placeholderTextColor="#94A3B8"
                keyboardType="email-address"
                autoCapitalize="none"
                value={email}
                onChangeText={setEmail}
              />
            </View>
          </View>

          <View style={styles.inputRow}>
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.inputLabel}>CEP</Text>
              <TextInput
                style={styles.input}
                placeholder="00000-000"
                placeholderTextColor="#94A3B8"
                keyboardType="numeric"
                value={cep}
                onChangeText={setCep}
              />
            </View>

            <View style={[styles.inputGroup, { flex: 2 }]}>
              <Text style={styles.inputLabel}>Logradouro / Endereço</Text>
              <TextInput
                style={styles.input}
                placeholder="Rua, Av..."
                placeholderTextColor="#94A3B8"
                value={endereco}
                onChangeText={setEndereco}
              />
            </View>
          </View>

          <View style={styles.inputRow}>
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.inputLabel}>Número / Comp.</Text>
              <TextInput
                style={styles.input}
                placeholder="123 Apt 4"
                placeholderTextColor="#94A3B8"
                value={numero}
                onChangeText={setNumero}
              />
            </View>

            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.inputLabel}>Bairro</Text>
              <TextInput
                style={styles.input}
                placeholder="Centro"
                placeholderTextColor="#94A3B8"
                value={bairro}
                onChangeText={setBairro}
              />
            </View>

            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.inputLabel}>Cidade / UF</Text>
              <TextInput
                style={styles.input}
                placeholder="São Paulo/SP"
                placeholderTextColor="#94A3B8"
                value={cidade}
                onChangeText={setCidade}
              />
            </View>
          </View>
        </View>

        {/* SEÇÃO 3: COMPROVANTES E DOCUMENTOS (UPLOAD SIMULADO) */}
        <View style={styles.cardSecao}>
          <Text style={styles.secaoTitulo}>3. Documentos (Upload de Imagem)</Text>

          <View style={styles.uploadRow}>
            <TouchableOpacity
              style={[styles.btnUpload, fotoDocAnexada && styles.btnUploadSucesso]}
              onPress={() => {
                setFotoDocAnexada(!fotoDocAnexada);
                Alert.alert("Upload", fotoDocAnexada ? "Documento removido" : "Foto do documento anexada!");
              }}
            >
              <Text style={styles.btnUploadIcone}>{fotoDocAnexada ? "✅" : "📷"}</Text>
              <Text style={[styles.btnUploadTexto, fotoDocAnexada && styles.btnUploadTextoSucesso]}>
                {fotoDocAnexada ? "Doc Anexado (Alterar)" : "Anexar Foto Doc (RG/CNH)"}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.btnUpload, comprovanteResAnexado && styles.btnUploadSucesso]}
              onPress={() => {
                setComprovanteResAnexado(!comprovanteResAnexado);
                Alert.alert("Upload", comprovanteResAnexado ? "Comprovante removido" : "Comprovante anexado!");
              }}
            >
              <Text style={styles.btnUploadIcone}>{comprovanteResAnexado ? "✅" : "📄"}</Text>
              <Text style={[styles.btnUploadTexto, comprovanteResAnexado && styles.btnUploadTextoSucesso]}>
                {comprovanteResAnexado ? "Comprovante Anexado" : "Anexar Compr. Residência"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* SEÇÃO 4: REFERÊNCIAS PESSOAIS */}
        <View style={styles.cardSecao}>
          <Text style={styles.secaoTitulo}>4. Referência Pessoal</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Nome do Contato de Referência</Text>
            <TextInput
              style={styles.input}
              placeholder="Ex: Carlos (Irmão)"
              placeholderTextColor="#94A3B8"
              value={refNome}
              onChangeText={setRefNome}
            />
          </View>

          <View style={styles.inputRow}>
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.inputLabel}>Grau de Parentesco</Text>
              <TextInput
                style={styles.input}
                placeholder="Irmão, Amigo, etc."
                placeholderTextColor="#94A3B8"
                value={refParentesco}
                onChangeText={setRefParentesco}
              />
            </View>

            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.inputLabel}>Telefone de Contato</Text>
              <TextInput
                style={styles.input}
                placeholder="(00) 90000-0000"
                placeholderTextColor="#94A3B8"
                keyboardType="phone-pad"
                value={refTelefone}
                onChangeText={setRefTelefone}
              />
            </View>
          </View>
        </View>

        {/* BOTÕES DE AÇÃO */}
        <View style={styles.botoesContainer}>
          <TouchableOpacity
            style={styles.btnSalvar}
            onPress={handleSalvarCliente}
            disabled={salvando}
            activeOpacity={0.8}
          >
            {salvando ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.btnSalvarTexto}>SALVAR CADASTRO DO CLIENTE</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.btnCancelar}
            onPress={() => navigation?.goBack?.()}
          >
            <Text style={styles.btnCancelarTexto}>Cancelar</Text>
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
    marginBottom: 20,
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
  cardSecao: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginBottom: 16,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
  },
  secaoTitulo: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1E3A8A",
    marginBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
    paddingBottom: 8,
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
  uploadRow: {
    gap: 10,
  },
  btnUpload: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderStyle: "dashed",
    borderRadius: 12,
    paddingVertical: 14,
  },
  btnUploadSucesso: {
    backgroundColor: "#DCFCE7",
    borderColor: "#16A34A",
    borderStyle: "solid",
  },
  btnUploadIcone: {
    fontSize: 18,
  },
  btnUploadTexto: {
    fontSize: 13,
    fontWeight: "600",
    color: "#475569",
  },
  btnUploadTextoSucesso: {
    color: "#15803D",
  },
  botoesContainer: {
    marginTop: 8,
    gap: 10,
  },
  btnSalvar: {
    backgroundColor: "#1E3A8A",
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: "center",
    elevation: 3,
  },
  btnSalvarTexto: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  btnCancelar: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: "center",
  },
  btnCancelarTexto: {
    color: "#64748B",
    fontSize: 14,
    fontWeight: "600",
  },
});
