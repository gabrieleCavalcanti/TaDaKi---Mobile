import {Text} from "../../components/MobileAccessibility";
import { ScrollView, View, StyleSheet, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../../../App"; // ajuste o caminho se a pasta for diferente

const equipe = [
  ["Gabriele Cavalcanti", "Scrum Master e Back-end"],
  ["Manoela Campos", "Front-End"],
  ["Helen Souza", "Mobile"],
  ["Isabella Florentino", "DBA e QA"],
];

const st = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#f5f8fc" },
  content: { padding: 20, paddingBottom: 50, gap: 16 },
  back: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    alignSelf: "flex-start",
    paddingVertical: 4,
  },
  backText: { color: "#b50917", fontWeight: "700", fontSize: 14 },
  hero: { padding: 26, backgroundColor: "#fff", borderRadius: 22 },
  eyebrow: { color: "#b50917", fontWeight: "800", letterSpacing: 2 },
  title: {
    fontSize: 30,
    color: "#14253b",
    fontWeight: "800",
    marginTop: 15,
    marginBottom: 10,
  },
  body: { fontSize: 15, color: "#53687e", lineHeight: 24 },
  card: {
    backgroundColor: "#fff",
    padding: 22,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#e4eaf2",
  },
  heading: {
    fontSize: 19,
    fontWeight: "800",
    color: "#14253b",
    marginBottom: 9,
  },
  badge: {
    backgroundColor: "#fcebed",
    color: "#b50917",
    fontWeight: "900",
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    marginBottom: 10,
  },
  subheading: {
    fontSize: 23,
    color: "#14253b",
    fontWeight: "900",
    marginBottom: 5,
  },
});

const itens = [
  [
    "location-outline",
    "Descubra perto de você",
    "Encontre organizações e publicações conforme sua região e interesses, mesmo que o negócio ainda não tenha publicado.",
  ],
  [
    "storefront-outline",
    "Uma vitrine para quem empreende",
    "Organizações compartilham seus produtos, serviços e novidades.",
  ],
  [
    "heart-outline",
    "Valorize o comércio local",
    "Curta publicações e favorite organizações para acompanhar novidades.",
  ],
];

export default function Sobre({
  navigation,
}: NativeStackScreenProps<RootStackParamList, "Sobre">) {
  return (
    <SafeAreaView style={st.page} edges={["top"]}>
      <ScrollView contentContainerStyle={st.content}>
        <TouchableOpacity
          style={st.back}
          onPress={() => navigation.popTo("Home", { favoritos: false })}
          accessibilityLabel="Voltar para o feed"
        >
          <Ionicons name="arrow-back" size={20} color="#b50917" />
          <Text style={st.backText}>Voltar para o feed</Text>
        </TouchableOpacity>

        <View style={st.hero}>
          <Text style={st.eyebrow}>CONHEÇA O TADAKI</Text>
          <Text style={st.title}>Conectando clientes e microempresas</Text>
          <Text style={st.body}>
            Uma plataforma criada para aproximar clientes e pequenos
            empreendedores da mesma região, valorizando o comércio local.
          </Text>
        </View>

        <View style={st.card}>
          <Ionicons name="school-outline" size={29} color="#b50917" />
          <Text style={st.heading}>Nosso Trabalho de Conclusão de Curso</Text>
          <Text style={st.body}>
            O TaDaKi é um projeto de TCC do curso de Desenvolvimento de Sistemas
            da Escola SENAI “Dr. Celso Charuri”, com orientação de Izaias Maia.
            Desenvolvemos a proposta para ampliar a visibilidade de
            microempresas e facilitar a descoberta de negócios locais.
          </Text>
        </View>

        <View style={st.card}>
          <Ionicons name="bulb-outline" size={29} color="#b50917" />
          <Text style={st.heading}>Por que criamos o TaDaKi?</Text>
          <Text style={st.body}>
            Queremos usar tecnologia para fortalecer empreendedores próximos da
            comunidade e ajudar pessoas a encontrar produtos, serviços e
            novidades na própria região.
          </Text>
        </View>

        {itens.map(([icon, h, b]) => (
          <View style={st.card} key={h}>
            <Ionicons name={icon as any} size={27} color="#b50917" />
            <Text style={st.heading}>{h}</Text>
            <Text style={st.body}>{b}</Text>
          </View>
        ))}

        <View style={st.card}>
          <Text style={st.subheading}>As criadoras do TaDaKi</Text>
          <Text style={[st.body, { marginBottom: 16 }]}>
            Conheça as integrantes responsáveis por desenvolver este projeto de
            TCC.
          </Text>
          {equipe.map(([nome, funcao], i) => (
            <View
              key={nome}
              style={{
                paddingVertical: 14,
                borderTopWidth: 1,
                borderTopColor: "#e4eaf2",
              }}
            >
              <Text style={st.badge}>{String(i + 1).padStart(2, "0")}</Text>
              <Text style={st.heading}>{nome}</Text>
              <Text style={st.body}>{funcao}</Text>
            </View>
          ))}
        </View>

        <Text style={[st.body, { textAlign: "center", marginTop: 8 }]}>
          TaDaKi — Conectando clientes e microempresas.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}