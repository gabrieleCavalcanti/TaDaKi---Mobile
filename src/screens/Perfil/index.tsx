import React, { useEffect, useRef, useState } from "react";
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    ActivityIndicator,
    Image,
    Linking,
    Share,
    Alert,
    Animated,
    Easing,
    Modal,
    TextInput,
    Switch,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import api, { imageUrl } from "../../api/api";

import {
    buscarAvaliacoesPorOrganizacao,
    calcularMediaAvaliacoes,
    IAvaliacao,
} from "../Avaliacao";

const NA = "N/A";

/* =========================
   ÍCONES DE PERFIL DA ORGANIZAÇÃO
   (exportados para uso em outras telas: AvatarOrganizacao)
========================= */

export const ICONES_ORGANIZACAO: { chave: string; nome: string; icon: any }[] = [
    { chave: "loja", nome: "Loja", icon: "storefront-outline" },
    { chave: "beleza", nome: "Salão de beleza", icon: "content-cut" },
    { chave: "cabelo", nome: "Cabelo", icon: "hair-dryer-outline" },
    { chave: "costura", nome: "Costura", icon: "sewing-machine" }, // se aparecer "?", troque por "needle"
    { chave: "alimentacao", nome: "Alimentação", icon: "silverware-fork-knife" },
    { chave: "doces", nome: "Confeitaria", icon: "cake-variant-outline" },
    { chave: "mecanica", nome: "Mecânica", icon: "wrench-outline" },
    { chave: "construcao", nome: "Construção", icon: "hammer-wrench" },
    { chave: "moda", nome: "Moda", icon: "tshirt-crew-outline" },
    { chave: "saude", nome: "Saúde", icon: "medical-bag" },
    { chave: "estetica", nome: "Estética", icon: "spa-outline" },
    { chave: "educacao", nome: "Educação", icon: "school-outline" },
    { chave: "tecnologia", nome: "Tecnologia", icon: "laptop" },
    { chave: "pet", nome: "Pet", icon: "paw-outline" },
    { chave: "fitness", nome: "Fitness", icon: "dumbbell" },
    { chave: "limpeza", nome: "Limpeza", icon: "broom" },
    { chave: "transporte", nome: "Transporte", icon: "truck-delivery-outline" },
    { chave: "arte", nome: "Arte e design", icon: "palette-outline" },
];

const ICONE_PADRAO = "storefront-outline";
const normalizarTexto = (t?: string) => (t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// Palavras da descrição da área de atuação -> chave do ícone
const PALAVRAS_CATEGORIA: [string, string[]][] = [
    ["beleza", ["beleza", "salao", "cabelei", "barbea"]],
    ["estetica", ["estetic", "manicure", "depila", "massag"]],
    ["costura", ["costur", "confecc", "ajuste", "bordad"]],
    ["doces", ["confeit", "doce", "bolo", "padaria"]],
    ["alimentacao", ["aliment", "restaur", "lanch", "comida", "cafe"]],
    ["mecanica", ["mecanic", "automot", "oficina", "funilaria"]],
    ["construcao", ["constru", "reform", "pedreir", "eletric", "encanad", "pintur"]],
    ["moda", ["moda", "vestuar", "roupa", "calcad"]],
    ["saude", ["saude", "clinic", "farmac", "odonto"]],
    ["educacao", ["educa", "escola", "curso", "aula"]],
    ["tecnologia", ["tecnolog", "informat", "software", "celular"]],
    ["pet", ["pet", "animal", "veterin"]],
    ["fitness", ["academia", "fitness", "esporte"]],
    ["limpeza", ["limpeza", "diarista", "lavander"]],
    ["transporte", ["transport", "entrega", "frete", "logistic"]],
    ["arte", ["arte", "design", "foto", "artesan"]],
    ["loja", ["loja", "comercio", "varejo", "mercado"]],
];

export function chavePorCategoria(categoria?: string): string | null {
    const t = normalizarTexto(categoria);
    if (!t || t === "n/a") return null;
    return PALAVRAS_CATEGORIA.find(([, termos]) => termos.some(p => t.includes(p)))?.[0] ?? null;
}

// Escolha do usuário > ícone da categoria > lojinha (padrão)
export function resolverIcone(chave?: string | null, categoria?: string): any {
    const achado = ICONES_ORGANIZACAO.find(i => i.chave === (chave || chavePorCategoria(categoria)));
    return achado?.icon ?? ICONE_PADRAO;
}

const chaveIconeStorage = (id: number) => `tadaki-icone-org-${id}`;
export async function lerIconeLocal(id: number): Promise<string | null> {
    try { return id > 0 ? await AsyncStorage.getItem(chaveIconeStorage(id)) : null; } catch { return null; }
}
export async function salvarIconeLocal(id: number, chave: string | null) {
    if (chave) await AsyncStorage.setItem(chaveIconeStorage(id), chave);
    else await AsyncStorage.removeItem(chaveIconeStorage(id));
}

// Use em qualquer tela que exiba o avatar de uma organização:
// <AvatarOrganizacao idPessoa={org.id_pessoa} chave={org.icone_perfil} categoria={categoria} size={44} />
export function AvatarOrganizacao({ idPessoa, chave, categoria, size = 40 }: { idPessoa?: number; chave?: string | null; categoria?: string; size?: number }) {
    const [local, setLocal] = useState<string | null>(null);
    useEffect(() => {
        let ativo = true;
        if (!chave && idPessoa) lerIconeLocal(idPessoa).then(v => { if (ativo) setLocal(v); });
        return () => { ativo = false; };
    }, [idPessoa, chave]);
    return (
        <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: "#FFF0F2", alignItems: "center", justifyContent: "center" }}>
            <MaterialCommunityIcons name={resolverIcone(chave || local, categoria)} size={size * 0.52} color="#B01013" />
        </View>
    );
}

interface IPessoa {
    id_pessoa?: number;
    nome?: string;
    tipo?: string;
}

interface IOrganizacao extends IPessoa {
    id_organizacao?: number;
    cpf?: string;
    cnpj?: string;
    data_criacao?: string;
    email?: string;
    telefone?: string;
    endereco?: string;
    logradouro?: string;
    numero?: string | number;
    bairro?: string;
    cidade?: string;
    estado?: string;
    cep?: string;
    id_area_atuacao?: number;
    icone_perfil?: string | null;
}

interface IPost {
    id_post?: number;
    vincularImagem?: string;
    titulo?: string;
    descricao?: string;
    id_categoria?: number;
    status?: string;
    id_organizacao?: number;
}

interface ContatoPerfil { id_contato: number; email: string | null; telefone: string | null; principal?: number | boolean; }
interface EnderecoPerfil { id_endereco: number; rua: string; numero: string; bairro: string; municipio: string; cep: string; uf: string; complemento?: string | null; principal?: number | boolean; }
const enderecoVazio = { rua: "", numero: "", bairro: "", municipio: "", cep: "", uf: "", complemento: "" };
const formatarTelefone = (valor: string) => { const d = valor.replace(/\D/g, "").slice(0, 11); if (!d) return ""; if (d.length <= 2) return `(${d}`; if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`; return d.length <= 10 ? `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}` : `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`; };
const formatarCep = (valor: string) => { const d = valor.replace(/\D/g, "").slice(0, 8); return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d; };
const principalAtivo = (valor: any) => valor === true || valor === 1 || valor === "1" || valor === "true" || (!!valor && typeof valor === "object" && Array.isArray(valor.data) && valor.data[0] === 1);

// Extrai registros dos formatos de resposta usados pelas rotas /pessoas.
function extrairPessoas(valor: any, nivel = 0): any[] {
    if (!valor || nivel > 5) return [];
    if (Array.isArray(valor)) return valor.flatMap(item => extrairPessoas(item, nivel + 1));
    if (typeof valor !== "object") return [];
    const resultado = valor.id_pessoa != null || valor.id_cliente != null || valor.id_organizacao != null ? [valor] : [];
    for (const chave of ["pessoaId", "pessoas", "pessoa", "funcionarios", "dados", "data", "resultado", "cliente", "clientes", "organizacao", "organizacoes"]) {
        if (valor[chave] != null) resultado.push(...extrairPessoas(valor[chave], nivel + 1));
    }
    return resultado;
}

type Aba = "inicio" | "arquivados" | "posts" | "avaliacoes";

/* =========================
   COMPONENTES EXTERNOS
   (declarados fora da tela para não remontarem a cada render)
========================= */

// Bloco pulsante usado nos "esqueletos" de carregamento
function Esqueleto({ largura = "100%", altura = 14, raio = 8, style }: { largura?: number | string; altura?: number; raio?: number; style?: any }) {
    const anim = useRef(new Animated.Value(0)).current;
    useEffect(() => {
        const loop = Animated.loop(Animated.sequence([
            Animated.timing(anim, { toValue: 1, duration: 750, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
            Animated.timing(anim, { toValue: 0, duration: 750, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        ]));
        loop.start();
        return () => loop.stop();
    }, [anim]);
    return (
        <Animated.View
            style={[
                {
                    width: largura as any,
                    height: altura,
                    borderRadius: raio,
                    backgroundColor: "#EFE1E4",
                    opacity: anim.interpolate({ inputRange: [0, 1], outputRange: [0.45, 1] }),
                },
                style,
            ]}
        />
    );
}

function Loading({ texto, tipo = "geral" }: { texto: string; tipo?: "geral" | "posts" | "avaliacoes" }) {
    return (
        <View style={styles.carregando}>
            {tipo === "posts" && (
                <ScrollView horizontal scrollEnabled={false} showsHorizontalScrollIndicator={false} style={{ alignSelf: "stretch" }}>
                    {[0, 1, 2].map(i => (
                        <View key={i} style={styles.esqPostCard}>
                            <Esqueleto altura={140} raio={0} />
                            <View style={{ padding: 12, gap: 8 }}>
                                <Esqueleto largura="80%" altura={14} />
                                <Esqueleto largura="55%" altura={11} />
                            </View>
                        </View>
                    ))}
                </ScrollView>
            )}
            {tipo === "avaliacoes" && [0, 1].map(i => (
                <View key={i} style={styles.esqReview}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                        <Esqueleto largura={43} altura={43} raio={22} />
                        <View style={{ flex: 1, gap: 7 }}>
                            <Esqueleto largura="45%" altura={12} />
                            <Esqueleto largura="25%" altura={10} />
                        </View>
                    </View>
                    <Esqueleto largura="35%" altura={14} style={{ marginTop: 14 }} />
                    <Esqueleto altura={11} style={{ marginTop: 10 }} />
                    <Esqueleto largura="70%" altura={11} style={{ marginTop: 7 }} />
                </View>
            ))}
            <View style={styles.carregandoRodape}>
                <ActivityIndicator size="small" color="#B01013" />
                <Text style={styles.carregandoTexto}>{texto}</Text>
            </View>
        </View>
    );
}

function PerfilSkeleton() {
    const insets = useSafeAreaInsets();
    return (
        <View style={{ flex: 1 }}>
            <View style={[styles.capa, { height: 140 + insets.top }]} />
            <View style={{ paddingHorizontal: 18, marginTop: -48 }}>
                <Esqueleto largura={96} altura={96} raio={48} style={{ borderWidth: 4, borderColor: "#FFF" }} />
                <Esqueleto largura="60%" altura={24} style={{ marginTop: 14 }} />
                <Esqueleto largura={120} altura={22} raio={11} style={{ marginTop: 10 }} />
                <View style={{ flexDirection: "row", gap: 10, marginTop: 22 }}>
                    {[0, 1, 2].map(i => (
                        <View key={i} style={{ flex: 1 }}>
                            <Esqueleto altura={96} raio={16} />
                        </View>
                    ))}
                </View>
                <Esqueleto altura={64} raio={16} style={{ marginTop: 18 }} />
                <Esqueleto altura={160} raio={16} style={{ marginTop: 18 }} />
            </View>
            <View style={styles.carregandoRodape}>
                <ActivityIndicator size="small" color="#B01013" />
                <Text style={styles.carregandoTexto}>Preparando o perfil...</Text>
            </View>
        </View>
    );
}

// Entrada suave, com atraso por item
function Aparecer({ children, indice = 0, style }: { children: React.ReactNode; indice?: number; style?: any }) {
    const anim = useRef(new Animated.Value(0)).current;
    useEffect(() => {
        Animated.timing(anim, {
            toValue: 1,
            duration: 420,
            delay: Math.min(indice, 8) * 70,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
        }).start();
    }, [anim, indice]);
    return (
        <Animated.View
            style={[
                { opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }] },
                style,
            ]}
        >
            {children}
        </Animated.View>
    );
}

// Contador animado com estado próprio (não re-renderiza a tela inteira)
function Estatistica({ icon, numero, texto }: { icon: any; numero: string; texto: string }) {
    const [progresso, setProgresso] = useState(0);
    useEffect(() => {
        const anim = new Animated.Value(0);
        const id = anim.addListener(({ value }) => setProgresso(value));
        Animated.timing(anim, { toValue: 1, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
        return () => { anim.removeListener(id); anim.stopAnimation(); };
    }, [numero]);
    const valor = Number(String(numero).replace(",", "."));
    const exibido = !Number.isFinite(valor) ? numero : (
        String(numero).includes(",") || !Number.isInteger(valor)
            ? (valor * progresso).toFixed(1).replace(".", ",")
            : String(Math.round(valor * progresso))
    );
    return (
        <View style={styles.estatistica}>
            <View style={styles.estatisticaIconeNovo}><Ionicons name={icon} size={16} color="#B01013" /></View>
            <Text style={styles.numero} numberOfLines={1} adjustsFontSizeToFit>{exibido}</Text>
            <Text style={styles.label} numberOfLines={2}>{texto}</Text>
        </View>
    );
}

export default function PerfilScreen({ route, navigation }: any) {
    const idPessoa = Number(route?.params?.id_pessoa);
    const insets = useSafeAreaInsets();

    const idPessoaLogada = Number(route?.params?.id_pessoa_login ?? route?.params?.usuario?.id_pessoa_login ?? route?.params?.user?.id_pessoa_login);
    const [contaLogada, setContaLogada] = useState<{ id: number; tipo: string; idCliente: number } | null>(null);
    // A permissão é definida pela conta autenticada, nunca pelo perfil visitado.
    const dono = contaLogada?.tipo === "ORGANIZACAO" && contaLogada.id === idPessoa;
    const clienteLogado = contaLogada?.tipo === "CLIENTE";

    useEffect(() => {
        let ativo = true;
        async function identificarConta() {
            try {
                const { data } = await api.get("/auth/me");
                const usuario = data?.user ?? data;
                const id = Number(usuario?.id_pessoa ?? usuario?.id_pessoa_login);
                const tipo = String(usuario?.tipo ?? usuario?.tipo_usuario ?? usuario?.tipo_pessoa ?? "").trim().toUpperCase();
                if (!Number.isSafeInteger(id) || id <= 0 || !tipo) throw new Error("Resposta de autenticação incompleta");
                let idCliente = Number(usuario?.id_cliente ?? 0);
                if (tipo === "CLIENTE" && !idCliente) {
                    const { data: resposta } = await api.get("/pessoas", { params: { id } });
                    const pessoa = extrairPessoas(resposta).find((p: any) =>
                        Number(p.id_pessoa) === id && Number(p.id_cliente ?? p.cliente?.id_cliente) > 0);
                    idCliente = Number(pessoa?.id_cliente ?? pessoa?.cliente?.id_cliente ?? 0);
                }
                if (ativo) setContaLogada({ id, tipo, idCliente });
            } catch (erro) {
                console.error("Não foi possível identificar a conta autenticada:", erro);
                // Algumas versões do backend não expõem /auth/me. Recupera a identidade
                // do usuário da navegação, sem confundir com o perfil visitado.
                const usuario = route?.params?.usuarioLogado ?? route?.params?.usuario ?? route?.params?.user;
                const id = Number(usuario?.id_pessoa ?? usuario?.id_pessoa_login ?? idPessoaLogada);
                const tipo = String(usuario?.tipo ?? usuario?.tipo_usuario ?? route?.params?.tipo_usuario ?? "").toUpperCase();
                const idCliente = Number(usuario?.id_cliente ?? route?.params?.id_cliente ?? 0);
                if (ativo) setContaLogada(id > 0 && (tipo === "CLIENTE" || tipo === "ORGANIZACAO") ? { id, tipo, idCliente } : null);
            } finally {
                // A identificação pode ser refeita ao retornar à tela.
            }
        }
        identificarConta();
        return () => { ativo = false; };
    }, []);
    const [editando, setEditando] = useState(false);
    const [menuPerfilAberto, setMenuPerfilAberto] = useState(false);
    const [nomeEditado, setNomeEditado] = useState("");
    const [contatos, setContatos] = useState<ContatoPerfil[]>([]);
    const [enderecos, setEnderecos] = useState<EnderecoPerfil[]>([]);
    const [enderecoPreferidoId, setEnderecoPreferidoId] = useState<number | null>(null);
    const [modalNovoContato, setModalNovoContato] = useState<"email" | "telefone" | null>(null);
    const [novoContato, setNovoContato] = useState("");
    const [adicionandoEndereco, setAdicionandoEndereco] = useState(false);
    const [novoEndereco, setNovoEndereco] = useState({ ...enderecoVazio });
    const [buscandoCep, setBuscandoCep] = useState(false);
    const [erroEdicao, setErroEdicao] = useState("");
    const [carregandoInformacoes, setCarregandoInformacoes] = useState(false);
    const [principais, setPrincipais] = useState<{ email: number | null; telefone: number | null }>({ email: null, telefone: null });

    const [salvando, setSalvando] = useState(false);
    const [arquivados, setArquivados] = useState<IPost[]>([]);
    const [loadingArquivados, setLoadingArquivados] = useState(false);
    const [erroArquivados, setErroArquivados] = useState("");
    const [desarquivandoId, setDesarquivandoId] = useState<number | null>(null);
    const [organizacao, setOrganizacao] =
        useState<IOrganizacao | null>(null);

    const [categoria, setCategoria] = useState(NA);
    const [posts, setPosts] = useState<IPost[]>([]);
    const [avaliacoes, setAvaliacoes] = useState<IAvaliacao[]>([]);

    const [loading, setLoading] = useState(true);
    const [loadingPosts, setLoadingPosts] = useState(false);
    const [buscaPosts, setBuscaPosts] = useState("");
    const [menuPostId, setMenuPostId] = useState<number | null>(null);
    const [postEmEdicao, setPostEmEdicao] = useState<IPost | null>(null);
    const [tituloPostEditado, setTituloPostEditado] = useState("");
    const [descricaoPostEditada, setDescricaoPostEditada] = useState("");
    const [salvandoPost, setSalvandoPost] = useState(false);
    const [arquivandoPostId, setArquivandoPostId] = useState<number | null>(null);
    const [abaSelecionada, setAbaSelecionada] =
        useState<Aba>("inicio");

    const media = calcularMediaAvaliacoes(avaliacoes);
    const [favoritado, setFavoritado] = useState(false);
    const [likesPosts, setLikesPosts] = useState<Record<number, { curtiu: boolean; totalLikes: number }>>({});
    const [likesCarregando, setLikesCarregando] = useState<Record<number, boolean>>({});
    const [carregandoFavorito, setCarregandoFavorito] = useState(false);
    const [modalAvaliacaoAberto, setModalAvaliacaoAberto] = useState(false);
    const [notaSelecionada, setNotaSelecionada] = useState(0);
    const [tituloAvaliacao, setTituloAvaliacao] = useState("");
    const [comentarioAvaliacao, setComentarioAvaliacao] = useState("");
    const [avaliacaoAnonima, setAvaliacaoAnonima] = useState(false);
    const [enviandoAvaliacao, setEnviandoAvaliacao] = useState(false);
    const [erroAvaliacao, setErroAvaliacao] = useState("");
    const [mapaCarregando, setMapaCarregando] = useState(false);
    const animacaoEntrada = useRef(new Animated.Value(0)).current;
    const pulsoMapa = useRef(new Animated.Value(0)).current;

    // Aviso de sucesso (substitui o Alert)
    const [toast, setToast] = useState<{ titulo: string; texto: string } | null>(null);
    const toastAnim = useRef(new Animated.Value(0)).current;
    function mostrarToast(titulo: string, texto: string) {
        setToast({ titulo, texto });
        toastAnim.setValue(0);
        Animated.sequence([
            Animated.spring(toastAnim, { toValue: 1, friction: 7, useNativeDriver: true }),
            Animated.delay(2600),
            Animated.timing(toastAnim, { toValue: 0, duration: 250, useNativeDriver: true }),
        ]).start(({ finished }) => { if (finished) setToast(null); });
    }

    // Ícone do perfil da organização
    const [iconeEscolhido, setIconeEscolhido] = useState<string | null>(null);
    const [modalIconeAberto, setModalIconeAberto] = useState(false);
    const [iconeTemporario, setIconeTemporario] = useState<string | null>(null);
    const [salvandoIcone, setSalvandoIcone] = useState(false);
    const chaveIconeAtual = iconeEscolhido ?? organizacao?.icone_perfil ?? null;

    useEffect(() => {
        let ativo = true;
        if (idPessoa > 0) lerIconeLocal(idPessoa).then(v => { if (ativo) setIconeEscolhido(v); });
        return () => { ativo = false; };
    }, [idPessoa]);

    function abrirAlterarIcone() {
        setMenuPerfilAberto(false);
        setIconeTemporario(chaveIconeAtual);
        setModalIconeAberto(true);
    }

    async function salvarIcone() {
        if (!dono || salvandoIcone) return;
        setSalvandoIcone(true);
        try {
            await salvarIconeLocal(idPessoa, iconeTemporario);
            setIconeEscolhido(iconeTemporario);
            // Tenta gravar no servidor para que outros usuários vejam. Se o backend
            // ainda não tiver o campo icone_perfil, o ícone segue salvo neste aparelho.
            try {
                await api.patch(`/pessoas?id=${idPessoa}`, {
                    nome: organizacao?.nome, cpf: organizacao?.cpf, cnpj: organizacao?.cnpj,
                    data_criacao: organizacao?.data_criacao?.slice(0, 10),
                    id_area_atuacao: organizacao?.id_area_atuacao,
                    icone_perfil: iconeTemporario,
                });
            } catch (e) { console.warn("Ícone não sincronizado com o servidor:", e); }
            setModalIconeAberto(false);
            mostrarToast("Ícone atualizado", "Ele já aparece no perfil.");
        } catch { Alert.alert("Erro", "Não foi possível salvar o ícone."); }
        finally { setSalvandoIcone(false); }
    }

    const idCliente = clienteLogado ? contaLogada!.idCliente : 0;
    useEffect(() => {
        if (!clienteLogado || idCliente > 0 || !contaLogada?.id) return;
        let ativo = true;
        api.get("/pessoas", { params: { id: contaLogada.id } }).then(({ data }) => {
            const pessoa = extrairPessoas(data).find((x: any) =>
                Number(x.id_pessoa) === contaLogada.id && Number(x.id_cliente ?? x.cliente?.id_cliente) > 0);
            const id = Number(pessoa?.id_cliente ?? pessoa?.cliente?.id_cliente);
            if (ativo && id > 0) setContaLogada(prev => prev ? { ...prev, idCliente: id } : prev);
        }).catch(error => console.warn("Não foi possível identificar o cadastro de cliente:", error));
        return () => { ativo = false; };
    }, [clienteLogado, idCliente, contaLogada?.id]);

    // Curtidas: qualquer conta logada (cliente ou organização) pode curtir
    useEffect(() => {
        if (!posts.length) { setLikesPosts({}); return; }
        let ativo = true;
        Promise.all(posts.filter(p => p.id_post).map(async p => {
            const id = Number(p.id_post);
            try {
                const [contagem, verificacao] = await Promise.all([
                    api.get('/likes/contar', { params: { id_post: id } }),
                    contaLogada
                        ? api.get('/likes/verificar', { params: { id_post: id, id_pessoa: contaLogada.id } }).catch(() => ({ data: { curtiu: false } }))
                        : Promise.resolve({ data: { curtiu: false } }),
                ]);
                return { id, curtiu: Boolean(verificacao.data?.curtiu), totalLikes: Number(contagem.data?.total ?? 0) };
            } catch { return null; }
        })).then(resultados => {
            if (!ativo) return;
            const novos: Record<number, { curtiu: boolean; totalLikes: number }> = {};
            resultados.forEach(item => { if (item) novos[item.id] = { curtiu: item.curtiu, totalLikes: item.totalLikes }; });
            setLikesPosts(novos);
        });
        return () => { ativo = false; };
    }, [posts, contaLogada?.id]);

    async function alternarCurtida(idPost?: number) {
        const id = Number(idPost);
        if (!id || likesCarregando[id]) return;
        if (!contaLogada) { Alert.alert('Curtir publicação', 'Entre na sua conta para curtir.'); return; }
        setLikesCarregando(prev => ({ ...prev, [id]: true }));
        try {
            const { data } = await api.post('/likes/toggle', { id_post: id, id_pessoa: contaLogada.id, tipo_usuario: contaLogada.tipo });
            setLikesPosts(prev => ({ ...prev, [id]: { curtiu: Boolean(data?.curtiu), totalLikes: Number(data?.totalLikes ?? prev[id]?.totalLikes ?? 0) } }));
        } catch (e: any) { Alert.alert('Não foi possível curtir', e?.response?.data?.message ?? 'Verifique sua sessão e tente novamente.'); }
        finally { setLikesCarregando(prev => ({ ...prev, [id]: false })); }
    }
    function BotaoCurtir({ post }: { post: IPost }) {
        const id = Number(post.id_post); const info = likesPosts[id];
        return <TouchableOpacity accessibilityRole="button" disabled={!id || !!likesCarregando[id]} onPress={() => alternarCurtida(id)} style={styles.botaoCurtirNovo}>
            <Ionicons name={info?.curtiu ? 'heart' : 'heart-outline'} size={18} color="#B01013" />
            <Text style={styles.botaoCurtirTextoNovo}>{info?.curtiu ? 'Curtido' : 'Curtir'} {info?.totalLikes ?? 0}</Text>
        </TouchableOpacity>;
    }

    useEffect(() => {
        Animated.timing(animacaoEntrada, {
            toValue: 1, duration: 380, easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
        }).start();
    }, [animacaoEntrada]);

    useEffect(() => {
        const loop = Animated.loop(Animated.sequence([
            Animated.timing(pulsoMapa, { toValue: 1, duration: 1300, easing: Easing.out(Easing.quad), useNativeDriver: true }),
            Animated.timing(pulsoMapa, { toValue: 0, duration: 700, useNativeDriver: true }),
        ]));
        loop.start();
        return () => loop.stop();
    }, [pulsoMapa]);

    useEffect(() => {
        let ativo = true;
        if (!clienteLogado || !idCliente || !organizacao?.id_organizacao) return;
        api.get("/Favoritos", { params: { id_cliente: idCliente } })
            .then(({ data }) => {
                if (ativo) setFavoritado((data?.favoritos ?? data?.dados ?? []).some((f: any) =>
                    Number(f.id_organizacao) === Number(organizacao?.id_organizacao)));
            }).catch(() => { });
        return () => { ativo = false; };
    }, [clienteLogado, idCliente, idPessoa, organizacao?.id_organizacao]);

    async function alternarFavorito() {
        if (!clienteLogado || !idCliente) {
            Alert.alert("Entre como cliente", "Para favoritar, abra o perfil com sua conta de cliente.");
            return;
        }
        if (carregandoFavorito) return;
        setCarregandoFavorito(true);
        try {
            const { data } = await api.get("/Favoritos", { params: { id_cliente: idCliente } });
            const existente = (data?.favoritos ?? data?.dados ?? []).find((f: any) =>
                Number(f.id_organizacao) === Number(organizacao?.id_organizacao));
            if (existente) {
                await api.delete(`/Favoritos/${existente.id_favorito}`);
                setFavoritado(false);
            } else {
                await api.post("/Favoritos", { id_cliente: idCliente, id_organizacao: Number(organizacao?.id_organizacao) });
                setFavoritado(true);
            }
        } catch (e: any) {
            Alert.alert("Favoritos", e?.response?.data?.message ?? "Não foi possível atualizar o favorito.");
        } finally { setCarregandoFavorito(false); }
    }


    useEffect(() => {
        if (!idPessoa || isNaN(idPessoa)) {
            setLoading(false);
            return;
        }
        carregarDados();
    }, [idPessoa]);
    async function carregarDados() {
        try {
            setLoading(true);
            const pessoa = await buscarPessoa();
            if (
                !pessoa ||
                pessoa.tipo?.trim().toUpperCase() !== "ORGANIZACAO"
            ) {
                limparDados();
                setAvaliacoes([]);
                return;
            }
            const idOrganizacao = await carregarOrganizacao(pessoa);
            await Promise.all([
                carregarAvaliacoes(idOrganizacao),
                carregarPosts(),
            ]);
        } catch (error) {
            console.error("Erro ao carregar perfil:", error);
            limparDados();
        } finally {
            setLoading(false);
        }
    }

    function limparDados() {
        setOrganizacao(null);
        setCategoria(NA);
        setPosts([]);
        setAvaliacoes([]);
    }

    async function buscarPessoa(): Promise<IPessoa | null> {
        try {
            const resposta = await api.get("/pessoas", { params: { id: idPessoa } });
            const lista = resposta.data?.pessoaId ?? resposta.data?.pessoas ?? resposta.data?.data ?? [];
            const pessoa = Array.isArray(lista)
                ? lista.find((item: IPessoa) => Number(item.id_pessoa) === idPessoa)
                : resposta.data?.pessoa;
            return pessoa && Number(pessoa.id_pessoa) === idPessoa ? pessoa : null;
        } catch (error) {
            console.error("Erro ao buscar pessoa:", error);
            return null;
        }
    }
    async function carregarInformacoes() {
        if (!idPessoa) return;
        setCarregandoInformacoes(true);
        const [resC, resE] = await Promise.allSettled([
            api.get("/contatos", { params: { id_pessoa: idPessoa } }),
            api.get("/enderecos", { params: { id_pessoa: idPessoa } }),
        ]);
        if (resC.status === "fulfilled") {
            const lista = resC.value.data?.contatoPessoa ?? [];
            setContatos(Array.isArray(lista) ? lista : []);
            try {
                const bruto = await AsyncStorage.getItem(`tadaki-contato-principal-${idPessoa}`);
                if (bruto) setPrincipais({ email: null, telefone: null, ...JSON.parse(bruto) });
            } catch { /* sem escolha salva */ }
        } else console.warn("Não foi possível buscar contatos", resC.reason);
        if (resE.status === "fulfilled") {
            const lista: EnderecoPerfil[] = resE.value.data?.enderecoPessoa ?? [];
            const validos = Array.isArray(lista) ? lista : [];
            setEnderecos(validos);
            const salvo = Number(await AsyncStorage.getItem(`tadaki-endereco-preferido-${idPessoa}`));
            setEnderecoPreferidoId(validos.some(e => Number(e.id_endereco) === salvo) ? salvo : (validos[0]?.id_endereco ?? null));
        } else console.warn("Não foi possível buscar endereços", resE.reason);
        setCarregandoInformacoes(false);
    }

    useEffect(() => { if (idPessoa > 0) carregarInformacoes(); }, [idPessoa]);

    // Sempre UM contato principal por categoria. A escolha salva no aparelho vence o valor do
    // servidor, que pode vir com vários registros marcados como principal ao mesmo tempo.
    function principalDe(tipo: "email" | "telefone"): ContatoPerfil | undefined {
        const lista = contatos.filter(c => tipo === "email" ? !!c.email : !!c.telefone);
        return lista.find(c => c.id_contato === principais[tipo]) ?? lista.find(c => principalAtivo(c.principal)) ?? lista[0];
    }
    const contatoEmail = principalDe("email")?.email ?? organizacao?.email ?? "";
    const contatoTelefone = principalDe("telefone")?.telefone ?? organizacao?.telefone ?? "";
    const enderecoAtual = enderecos.find(e => Number(e.id_endereco) === Number(enderecoPreferidoId)) ?? enderecos[0];
    const textoEndereco = enderecoAtual
        ? [enderecoAtual.rua, enderecoAtual.numero, enderecoAtual.bairro, enderecoAtual.municipio, enderecoAtual.uf, enderecoAtual.cep].filter(Boolean).join(", ")
        : [organizacao?.endereco || organizacao?.logradouro, organizacao?.numero, organizacao?.bairro, organizacao?.cidade, organizacao?.estado, organizacao?.cep].filter(Boolean).join(", ");

    async function definirPrincipalLocal(tipo: "email" | "telefone", id: number | null) {
        const novos = { ...principais, [tipo]: id };
        setPrincipais(novos);
        try { await AsyncStorage.setItem(`tadaki-contato-principal-${idPessoa}`, JSON.stringify(novos)); } catch { /* ignora */ }
    }

    function marcarPrincipalNaLista(tipo: "email" | "telefone", id: number | null) {
        setContatos(prev => prev.map(c => (tipo === "email" ? !!c.email : !!c.telefone) ? { ...c, principal: c.id_contato === id ? 1 : 0 } : c));
    }

    async function tornarContatoPrincipal(contato: ContatoPerfil) {
        if (salvando) return;
        const tipo: "email" | "telefone" = contato.email ? "email" : "telefone";
        const anterior = principalDe(tipo)?.id_contato ?? null;
        if (anterior === contato.id_contato) return;
        setSalvando(true); setErroEdicao("");
        // Atualiza na hora e só um contato por categoria fica marcado
        await definirPrincipalLocal(tipo, contato.id_contato);
        marcarPrincipalNaLista(tipo, contato.id_contato);
        try {
            await api.put(`/contatos/principal?id=${contato.id_contato}`, { id_pessoa: idPessoa });
        } catch (e: any) {
            await definirPrincipalLocal(tipo, anterior);
            marcarPrincipalNaLista(tipo, anterior);
            setErroEdicao(e?.response?.data?.message ?? "Não foi possível alterar o contato principal.");
        } finally { setSalvando(false); }
    }

    async function cadastrarContato() {
        const valor = novoContato.trim();
        if (!modalNovoContato || salvando) return;
        if (modalNovoContato === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor)) { setErroEdicao("Informe um e-mail válido."); return; }
        if (modalNovoContato === "telefone" && ![10, 11].includes(valor.replace(/\D/g, "").length)) { setErroEdicao("Informe telefone com DDD (10 ou 11 números)."); return; }
        const tipo = modalNovoContato;
        const primeiroDaCategoria = !contatos.some(c => tipo === "email" ? !!c.email : !!c.telefone);
        setSalvando(true); setErroEdicao("");
        try {
            const { data } = await api.post("/contatos", { id_pessoa: idPessoa, email: tipo === "email" ? valor : null, telefone: tipo === "telefone" ? valor.replace(/\D/g, "") : null });
            const novoId = Number(data?.novo?.insertId ?? data?.novo?.id_contato);
            // Só vira principal sozinho se for o primeiro da categoria
            if (novoId > 0 && primeiroDaCategoria) {
                await definirPrincipalLocal(tipo, novoId);
                try { await api.put(`/contatos/principal?id=${novoId}`, { id_pessoa: idPessoa }); } catch (e) { console.warn("Principal não sincronizado:", e); }
            }
            setModalNovoContato(null); setNovoContato(""); await carregarInformacoes();
        } catch (e: any) { setErroEdicao(e?.response?.data?.message ?? "Não foi possível adicionar o contato."); }
        finally { setSalvando(false); }
    }

    async function escolherEndereco(id: number) {
        setEnderecoPreferidoId(id);
        await AsyncStorage.setItem(`tadaki-endereco-preferido-${idPessoa}`, String(id));
    }

    async function preencherCep() {
        const cep = novoEndereco.cep.replace(/\D/g, "");
        if (cep.length !== 8) { setErroEdicao("Digite um CEP com 8 números."); return; }
        setBuscandoCep(true); setErroEdicao("");
        try {
            const r = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
            const d = await r.json();
            if (!r.ok || d.erro) throw new Error("CEP não encontrado.");
            setNovoEndereco(e => ({ ...e, cep, rua: d.logradouro || e.rua, bairro: d.bairro || e.bairro, municipio: d.localidade || e.municipio, uf: d.uf || e.uf }));
        } catch { setErroEdicao("Não foi possível consultar o CEP."); }
        finally { setBuscandoCep(false); }
    }

    async function cadastrarEndereco() {
        const e = novoEndereco;
        if (!e.rua.trim() || !e.numero.trim() || !e.bairro.trim() || !e.municipio.trim() || !/^[a-z]{2}$/i.test(e.uf.trim()) || e.cep.replace(/\D/g, "").length !== 8) {
            setErroEdicao("Preencha CEP, rua, número, bairro, cidade e UF."); return;
        }
        setSalvando(true); setErroEdicao("");
        try {
            const { data } = await api.post("/enderecos", { ...e, cep: e.cep.replace(/\D/g, ""), uf: e.uf.toUpperCase(), id_pessoa: idPessoa });
            const novoId = Number(data?.novo?.insertId ?? data?.novo?.id_endereco);
            await carregarInformacoes();
            if (novoId > 0) await escolherEndereco(novoId);
            setAdicionandoEndereco(false); setNovoEndereco({ ...enderecoVazio });
        } catch (err: any) { setErroEdicao(err?.response?.data?.message ?? "Não foi possível adicionar o endereço."); }
        finally { setSalvando(false); }
    }

    async function carregarOrganizacao(pessoa: IPessoa) {
        const organizacaoBasica: IOrganizacao = {
            id_pessoa: pessoa.id_pessoa,
            nome: pessoa.nome,
            tipo: pessoa.tipo,
        };

        try {
            const resposta = await api.get("/pessoas", {
                params: { tipo: "ORGANIZACAO" },
            });

            const encontrada = extrairPessoas(resposta.data).find(
                (item: IOrganizacao) => Number(item.id_pessoa) === idPessoa && Number(item.id_organizacao) > 0
            );

            if (!encontrada) {
                setOrganizacao(organizacaoBasica);
                setCategoria(NA);
                return 0;
            }

            setOrganizacao(encontrada);

            if (encontrada.id_area_atuacao) {
                await carregarCategoria(
                    encontrada.id_area_atuacao
                );
            } else {
                setCategoria(NA);
            }
            return Number(encontrada.id_organizacao) || 0;
        } catch (error) {
            console.error("Erro ao buscar organização:", error);

            setOrganizacao(organizacaoBasica);
            setCategoria(NA);
            return 0;
        }
    }

    async function carregarCategoria(idArea: number) {
        try {
            const resposta = await api.get("/AreaAtuacao", {
                params: {
                    id_area_atuacao: idArea,
                },
            });

            const lista =
                resposta.data?.resultadoSelecionaId ||
                resposta.data?.dados ||
                resposta.data?.data ||
                [];

            setCategoria(lista[0]?.descricao || NA);
        } catch (error) {
            console.error(
                "Erro ao buscar área de atuação:",
                error
            );

            setCategoria(NA);
        }
    }

    async function carregarAvaliacoes(idOrganizacao = Number(organizacao?.id_organizacao)) {
        // Nunca consultar sem ID: isso poderia misturar avaliações de organizações.
        if (!Number.isSafeInteger(idOrganizacao) || idOrganizacao <= 0) {
            setAvaliacoes([]);
            return;
        }
        try {
            const resultado = await buscarAvaliacoesPorOrganizacao(idOrganizacao);
            setAvaliacoes(resultado.filter(item => Number(item.id_organizacao) === idOrganizacao));
        } catch (error) {
            console.error("Erro ao buscar avaliações desta organização:", error);
            setAvaliacoes([]);
        }
    }

    async function carregarPosts() {
        try {
            setLoadingPosts(true);

            const respostaOrganizacoes = await api.get("/pessoas?tipo=ORGANIZACAO");
            const listaOrganizacoes = respostaOrganizacoes.data?.funcionarios ?? respostaOrganizacoes.data?.pessoas ?? respostaOrganizacoes.data?.data ?? [];
            const idOrganizacao = Number(listaOrganizacoes.find((item: IOrganizacao) => Number(item.id_pessoa) === idPessoa)?.id_organizacao);
            if (!idOrganizacao) throw new Error("Organização não encontrada para este perfil.");
            const resposta = await api.get(
                "/posts/organizacao",
                {
                    params: {
                        id_organizacao: idOrganizacao,
                    },
                }
            );

            setPosts(
                resposta.data?.posts ||
                resposta.data?.dados ||
                resposta.data?.data ||
                []
            );
        } catch (error) {
            console.error("Erro ao buscar posts:", error);
            setPosts([]);
        } finally {
            setLoadingPosts(false);
        }
    }
    function obterUrlImagem(nome?: string) {
        return imageUrl(nome);
    }

    const enderecoOrganizacao = textoEndereco;

    async function abrirMapa() {
        if (!enderecoOrganizacao) {
            Alert.alert("Localização indisponível", "Esta organização ainda não informou um endereço.");
            return;
        }
        const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(enderecoOrganizacao)}`;
        try {
            setMapaCarregando(true);
            await Linking.openURL(url);
        } catch { Alert.alert("Não foi possível abrir o Google Maps."); }
        finally { setMapaCarregando(false); }
    }

    async function compartilharPerfil() {
        try {
            const nome = organizacao?.nome || "esta organização";
            const mensagem = `✨ Olha que legal!\n\nConheça ${nome} no TaDaKi, uma plataforma que conecta clientes a organizações e pequenos empreendedores.\n\n💬 Confira as publicações, conheça melhor o negócio e veja as avaliações de outros clientes.${enderecoOrganizacao ? `\n\n📍 ${enderecoOrganizacao}` : ""}\n\nVamos valorizar os negócios locais! ❤️`;
            await Share.share({ title: `Conheça ${nome} no TaDaKi`, message: mensagem });
        } catch { Alert.alert("Não foi possível compartilhar o perfil."); }
    }

    async function enviarAvaliacao() {
        setErroAvaliacao("");
        if (!clienteLogado) {
            setErroAvaliacao("Entre como cliente para publicar uma avaliação."); return;
        }
        if (!Number.isSafeInteger(idCliente) || idCliente <= 0) {
            setErroAvaliacao("Não foi possível identificar seu cadastro de cliente. Entre novamente na conta."); return;
        }
        if (notaSelecionada < 1 || notaSelecionada > 5) {
            setErroAvaliacao("Selecione uma nota de 1 a 5."); return;
        }
        if (tituloAvaliacao.trim().length < 5 || tituloAvaliacao.trim().length > 25) {
            setErroAvaliacao("O título deve ter entre 5 e 25 caracteres."); return;
        }
        if (comentarioAvaliacao.trim().length < 10 || comentarioAvaliacao.trim().length > 45) {
            setErroAvaliacao("O comentário deve ter entre 10 e 45 caracteres."); return;
        }
        const idOrganizacao = Number(organizacao?.id_organizacao);
        if (!idOrganizacao) { setErroAvaliacao("Organização não identificada."); return; }
        setEnviandoAvaliacao(true);
        try {
            await api.post("/Avaliacao", {
                comentario: comentarioAvaliacao.trim(), titulo: tituloAvaliacao.trim(),
                anonimo: avaliacaoAnonima ? 1 : 0, csat: notaSelecionada,
                id_cliente: idCliente, id_organizacao: idOrganizacao,
            });
            setModalAvaliacaoAberto(false);
            setNotaSelecionada(0); setTituloAvaliacao(""); setComentarioAvaliacao("");
            await carregarAvaliacoes(idOrganizacao);
            mostrarToast("Obrigado pela avaliação!", "Ela já aparece no perfil.");
        } catch (e: any) {
            setErroAvaliacao(e?.response?.data?.message || "Não foi possível publicar a avaliação.");
        } finally { setEnviandoAvaliacao(false); }
    }

    async function salvarPerfil() {
        if (!dono) return;
        if (!nomeEditado.trim()) return Alert.alert("Nome obrigatório", "Informe o nome da organização.");
        setSalvando(true);
        try {
            await api.patch(`/pessoas?id=${idPessoa}`, {
                nome: nomeEditado.trim(), cpf: organizacao?.cpf, cnpj: organizacao?.cnpj,
                data_criacao: organizacao?.data_criacao?.slice(0, 10),
                id_area_atuacao: organizacao?.id_area_atuacao,
            });
            setOrganizacao(prev => prev ? { ...prev, nome: nomeEditado.trim() } : prev);
            await carregarInformacoes();
            setEditando(false);
            mostrarToast("Perfil atualizado", "Os clientes já veem as mudanças.");
        } catch (e: any) { Alert.alert("Erro ao salvar", e?.response?.data?.message || "Não foi possível salvar o perfil."); }
        finally { setSalvando(false); }
    }

    async function carregarArquivados() {
        const id = Number(organizacao?.id_organizacao);
        if (!dono || !id) return;
        setLoadingArquivados(true);
        try {
            const { data } = await api.get("/posts/arquivados", { params: { id_organizacao: id } });
            const lista = data?.posts ?? data?.dados ?? data?.data ?? data;
            if (!Array.isArray(lista)) throw new Error("Resposta inválida da API");
            setArquivados(lista.filter((post: IPost) =>
                Number(post.id_organizacao) === id &&
                (!post.status || String(post.status).toUpperCase() === "ARQUIVADO")
            ));
            setErroArquivados("");
        } catch { setErroArquivados("Não foi possível carregar as publicações arquivadas."); }
        finally { setLoadingArquivados(false); }
    }

    async function desarquivar(post: IPost) {
        if (!post.id_post) return;
        setDesarquivandoId(Number(post.id_post));
        try {
            await api.patch(`/posts/desarquivar?id_post=${post.id_post}&id_organizacao=${organizacao?.id_organizacao}`);
            await Promise.all([carregarArquivados(), carregarPosts()]);
            mostrarToast("Publicação de volta!", "Ela voltou para o seu perfil.");
        } catch { Alert.alert("Erro", "Não foi possível desarquivar a publicação."); }
        finally { setDesarquivandoId(null); }
    }

    // Abre a tela de edição de perfil já existente (a partir do menu ⋮ do cabeçalho)
    function abrirEditarPerfil() {
        setMenuPerfilAberto(false);
        setNomeEditado(organizacao?.nome || "");
        setErroEdicao("");
        setEditando(true);
    }

    function mudarAba(aba: Aba) {
        if (aba === "arquivados") carregarArquivados();
        setAbaSelecionada(aba);
    }

    /* =========================
       COMPONENTES
    ========================= */

    function SemPosts({ grande = false }: { grande?: boolean }) {
        return (
            <View
                style={
                    grande
                        ? styles.semPostsGrande
                        : styles.semPosts
                }
            >
                <Ionicons
                    name="newspaper-outline"
                    size={grande ? 45 : 38}
                    color="#999"
                />

                <Text style={styles.semPostsTexto}>
                    Nenhum post publicado.
                </Text>
            </View>
        );
    }

    function SemAvaliacoes() {
        return (
            <View style={styles.semAvaliacoesContainer}>
                <Ionicons
                    name="star-outline"
                    size={42}
                    color="#999"
                />

                <Text style={styles.semAvaliacoes}>
                    Nenhuma avaliação encontrada.
                </Text>
            </View>
        );
    }

    function PostCard({ post }: { post: IPost }) {
        const imagem = obterUrlImagem(post.vincularImagem);

        return (
            <TouchableOpacity
                style={styles.cardPost}
                activeOpacity={0.85}
            >
                {imagem ? (
                    <Image
                        source={{ uri: imagem }}
                        style={styles.imagemPost}
                    />
                ) : (
                    <View style={styles.imagemPostSemImagem}>
                        <Ionicons
                            name="image-outline"
                            size={35}
                            color="#999"
                        />
                    </View>
                )}

                <View style={styles.conteudoPost}>
                    <Text
                        style={styles.tituloPost}
                        numberOfLines={2}
                    >
                        {post.titulo || NA}
                    </Text>

                    {post.descricao && (
                        <Text
                            style={styles.descricaoPost}
                            numberOfLines={2}
                        >
                            {post.descricao}
                        </Text>
                    )}
                </View>
            </TouchableOpacity>
        );
    }

    function PostCompleto({ post }: { post: IPost }) {
        const imagem = obterUrlImagem(post.vincularImagem);

        return (
            <View style={styles.postCompleto}>
                {imagem ? (
                    <Image
                        source={{ uri: imagem }}
                        style={styles.imagemPostCompleta}
                    />
                ) : (
                    <View
                        style={
                            styles.imagemPostCompletaSemImagem
                        }
                    >
                        <Ionicons
                            name="image-outline"
                            size={45}
                            color="#999"
                        />
                    </View>
                )}

                <View style={styles.postTexto}>
                    <Text style={styles.tituloPostCompleto}>
                        {post.titulo || NA}
                    </Text>

                    {post.descricao && (
                        <Text
                            style={
                                styles.descricaoPostCompleta
                            }
                        >
                            {post.descricao}
                        </Text>
                    )}
                </View>
            </View>
        );
    }

    function AvaliacaoCard({ avaliacao }: { avaliacao: IAvaliacao }) {
        const nota = Math.max(0, Math.min(5, Number(avaliacao.csat) || 0));
        const dataOriginal = (avaliacao as IAvaliacao & { data_avaliacao?: string; data_criacao?: string; created_at?: string }).data_avaliacao ??
            (avaliacao as any).data_criacao ?? (avaliacao as any).created_at;
        const dataValida = dataOriginal && !Number.isNaN(new Date(dataOriginal).getTime());
        const dataFormatada = dataValida ? new Date(dataOriginal).toLocaleDateString("pt-BR") : "";
        return (
            <View style={styles.reviewCardNovo}>
                <View style={styles.reviewTopoNovo}>
                    <View style={styles.reviewAvatarNovo}><Ionicons name="person" size={23} color="#B01013" /></View>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.reviewNomeNovo} numberOfLines={1}>{Number(avaliacao.anonimo) === 1 ? "Usuário anônimo" : (avaliacao.nome_cliente || "Usuário")}</Text>
                        {!!dataFormatada && <Text style={styles.reviewDataNovo}>{dataFormatada}</Text>}
                    </View>
                    <View style={styles.reviewNotaNovo}>
                        <Ionicons name="star" size={15} color="#D99318" />
                        <Text style={styles.reviewNotaTextoNovo}>{nota}/5</Text>
                    </View>
                </View>
                <View style={styles.reviewEstrelasNovo}>
                    {[1, 2, 3, 4, 5].map(n => <Ionicons key={n} name={n <= nota ? "star" : "star-outline"} size={17} color="#D99318" />)}
                </View>
                {!!avaliacao.titulo && <Text style={styles.reviewTituloNovo}>{avaliacao.titulo}</Text>}
                {!!avaliacao.comentario && <Text style={styles.reviewComentarioNovo}>{avaliacao.comentario}</Text>}
            </View>
        );
    }

    function ResumoAvaliacoes() {
        const total = avaliacoes.length;
        const contagens = [1, 2, 3, 4, 5].map(n => avaliacoes.filter(a => Number(a.csat) === n).length);
        const positivas = contagens[3] + contagens[4];
        const melhorar = contagens[0] + contagens[1];
        return (
            <View style={styles.resumoReviewNovo}>
                <View style={styles.resumoCabecalhoNovo}>
                    <View style={styles.resumoNotaAreaNovo}>
                        <Text style={styles.resumoNotaGrandeNovo}>{media}</Text>
                        <View style={styles.reviewEstrelasNovo}>
                            {[1, 2, 3, 4, 5].map(n => <Ionicons key={n} name={n <= Math.round(Number(String(media).replace(",", "."))) ? "star" : "star-outline"} size={17} color="#D99318" />)}
                        </View>
                        <Text style={styles.reviewDataNovo}>{total} {total === 1 ? "avaliação" : "avaliações"}</Text>
                    </View>
                    <View style={{ flex: 1, gap: 9 }}>
                        {[5, 4, 3, 2, 1].map(n => (
                            <View key={n} style={styles.barraLinhaNovo}>
                                <Text style={styles.barraRotuloNovo}>{n}★</Text>
                                <View style={styles.barraFundoNovo}><View style={[styles.barraPreenchidaNovo, { width: `${total ? (contagens[n - 1] / total) * 100 : 0}%` }]} /></View>
                                <Text style={styles.barraQtdNovo}>{contagens[n - 1]}</Text>
                            </View>
                        ))}
                    </View>
                </View>
                <View style={styles.resumoIndicadoresNovo}>
                    <View style={styles.indicadorNovo}>
                        <Ionicons name="heart" size={20} color="#B01013" />
                        <View style={{ flex: 1 }}><Text style={styles.indicadorValorNovo}>{total ? Math.round(positivas / total * 100) : 0}% positivas</Text><Text style={styles.indicadorDetalheNovo}>Notas de 4 e 5 estrelas</Text></View>
                    </View>
                    <View style={styles.indicadorNovo}>
                        <Ionicons name="star-outline" size={20} color="#B01013" />
                        <View style={{ flex: 1 }}><Text style={styles.indicadorValorNovo}>{melhorar} para melhorar</Text><Text style={styles.indicadorDetalheNovo}>Notas de 1 e 2 estrelas</Text></View>
                    </View>
                </View>
            </View>
        );
    }

    function TituloSecao({
        titulo,
        acao,
    }: {
        titulo: string;
        acao?: boolean;
    }) {
        return (
            <View style={styles.tituloLinha}>
                <View style={styles.tituloGrupo}>
                    <View style={styles.tituloMarcador} />
                    <Text style={styles.titulo}>{titulo}</Text>
                </View>

                {acao && (
                    <TouchableOpacity
                        style={styles.verTodos}
                        onPress={() =>
                            mudarAba(
                                titulo.toLowerCase().includes("publica")
                                    ? "posts"
                                    : "avaliacoes"
                            )
                        }
                    >
                        <Text style={styles.textoVerTodos}>
                            Ver todos
                        </Text>

                        <Ionicons
                            name="arrow-forward-outline"
                            size={20}
                            color="#26303C"
                        />
                    </TouchableOpacity>
                )}
            </View>
        );
    }

    // Seção "Onde nos encontrar" (aba Início)
    function SecaoEndereco() {
        const e = enderecoAtual;
        const linhas = e ? [
            [e.rua, e.numero].filter(Boolean).join(", ") + (e.complemento ? ` - ${e.complemento}` : ""),
            [e.bairro, [e.municipio, e.uf].filter(Boolean).join("/")].filter(Boolean).join(" · "),
            e.cep ? `CEP ${formatarCep(e.cep)}` : "",
        ].filter(Boolean) : (enderecoOrganizacao ? [enderecoOrganizacao] : []);
        const habilitado = !!enderecoOrganizacao && !mapaCarregando;
        return (
            <View style={{ marginBottom: 25 }}>
                <TituloSecao titulo="Onde nos encontrar" />
                <View style={styles.ondeCard}>
                    <TouchableOpacity activeOpacity={0.9} disabled={!habilitado} onPress={abrirMapa} style={styles.ondeMapa} accessibilityRole="button" accessibilityLabel="Abrir no Google Maps">
                        <View style={[styles.ondeRua, { top: 30, left: -20, right: -20, height: 10, transform: [{ rotate: "-8deg" }] }]} />
                        <View style={[styles.ondeRua, { top: 70, left: -20, right: -20, height: 7, transform: [{ rotate: "6deg" }] }]} />
                        <View style={[styles.ondeRua, { top: -20, bottom: -20, left: "35%", width: 9, transform: [{ rotate: "12deg" }] }]} />
                        <View style={[styles.ondeRua, { top: -20, bottom: -20, left: "72%", width: 7, transform: [{ rotate: "-10deg" }] }]} />
                        <View style={styles.ondePinArea}>
                            <Animated.View style={[styles.ondePulso, {
                                opacity: pulsoMapa.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0] }),
                                transform: [{ scale: pulsoMapa.interpolate({ inputRange: [0, 1], outputRange: [0.5, 2.2] }) }],
                            }]} />
                            <Ionicons name="location" size={36} color="#B01013" />
                        </View>
                    </TouchableOpacity>
                    <View style={styles.ondeEndereco}>
                        <View style={styles.contatoIcone}><Ionicons name="location-outline" size={20} color="#B01013" /></View>
                        <View style={{ flex: 1, minWidth: 0 }}>
                            {linhas.length ? linhas.map((l, i) => (
                                <Text key={i} style={i === 0 ? styles.ondeLinhaPrincipal : styles.ondeLinha}>{l}</Text>
                            )) : <Text style={styles.ondeLinha}>Endereço ainda não cadastrado</Text>}
                        </View>
                    </View>
                    <TouchableOpacity style={[styles.ondeBotao, !habilitado && { opacity: 0.45 }]} disabled={!habilitado} onPress={abrirMapa} accessibilityRole="button">
                        {mapaCarregando ? <ActivityIndicator size="small" color="#FFF" /> : <Ionicons name="map-outline" size={17} color="#FFF" />}
                        <Text style={styles.localCompactoBotaoTexto}>Ver mapa</Text>
                    </TouchableOpacity>
                </View>
            </View>
        );
    }

    function AbaInicio() {
        return (
            <View>
                <View style={styles.estatisticas}>
                    <Estatistica
                        icon="document-text-outline"
                        numero={String(posts.length)}
                        texto="Publicações"
                    />

                    <View style={styles.estatDivisor} />

                    <Estatistica
                        icon="chatbubble-outline"
                        numero={String(avaliacoes.length)}
                        texto="Avaliações"
                    />

                    <View style={styles.estatDivisor} />

                    <Estatistica
                        icon="star-outline"
                        numero={String(media)}
                        texto="Nota média"
                    />
                </View>

                {SecaoEndereco()}

                <Text style={styles.subtituloWeb}>{dono ? "Veja como seus posts aparecem para quem visita sua página." : "Descubra novidades, produtos e conteúdos desta organização."}</Text>
                <TituloSecao
                    titulo={dono ? "Suas publicações em destaque" : "Conheça nossas publicações"}
                    acao={posts.length > 0}
                />

                {loadingPosts && (
                    <Loading texto="Buscando as publicações..." tipo="posts" />
                )}

                {!loadingPosts && posts.length === 0 && (
                    <SemPosts />
                )}

                {!loadingPosts && posts.length > 0 && (
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        style={styles.destaques}
                    >
                        {posts
                            .slice(0, 5)
                            .map((post, i) => (
                                <Aparecer key={post.id_post} indice={i}>
                                    <PostCard post={post} />
                                </Aparecer>
                            ))}
                    </ScrollView>
                )}

                <TituloSecao
                    titulo="Avaliações dos clientes"
                    acao={avaliacoes.length > 0}
                />

                {clienteLogado && (
                    <View style={styles.avaliarBanner}>
                        <View style={styles.avaliarBannerIcone}><Ionicons name="star" size={20} color="#B01013" /></View>
                        <View style={{ flex: 1, minWidth: 0 }}>
                            <Text style={styles.avaliarBannerTitulo}>Teve uma boa experiência?</Text>
                            <Text style={styles.avaliarBannerTexto}>Conte como foi e ajude outros clientes.</Text>
                        </View>
                        <TouchableOpacity style={styles.avaliarBannerBotao} onPress={() => setModalAvaliacaoAberto(true)} accessibilityRole="button" accessibilityLabel="Criar avaliação">
                            <Ionicons name="add" size={16} color="#B01013" />
                            <Text style={styles.avaliarBannerBotaoTexto}>Avaliar</Text>
                        </TouchableOpacity>
                    </View>
                )}
                {loading && (
                    <Loading texto="Buscando as avaliações..." tipo="avaliacoes" />
                )}

                {!loading && avaliacoes.length === 0 && (
                    <SemAvaliacoes />
                )}

                {!loading &&
                    avaliacoes
                        .slice(0, 5)
                        .map((avaliacao, i) => (
                            <Aparecer key={avaliacao.id_avaliacao} indice={i}>
                                <AvaliacaoCard avaliacao={avaliacao} />
                            </Aparecer>
                        ))}

                {!loading && avaliacoes.length > 5 && (
                    <TouchableOpacity
                        style={styles.botaoVerMais}
                        onPress={() =>
                            mudarAba("avaliacoes")
                        }
                    >
                        <Text
                            style={styles.botaoVerMaisTexto}
                        >
                            Ver todas {avaliacoes.length}{" "}
                            avaliações
                        </Text>

                        <Ionicons
                            name="arrow-forward"
                            size={21}
                            color="#26303C"
                        />
                    </TouchableOpacity>
                )}
            </View>
        );
    }

    async function abrirContato(tipo: "email" | "telefone") {
        const valor = tipo === "email" ? contatoEmail : contatoTelefone;
        if (!valor) {
            Alert.alert("Contato indisponível", "A organização ainda não informou esse contato.");
            return;
        }
        const url = tipo === "email"
            ? `mailto:${valor.trim()}`
            : `tel:${valor.replace(/[^\d+]/g, "")}`;
        try {
            const suportado = await Linking.canOpenURL(url);
            if (!suportado) throw new Error("Aplicativo indisponível");
            await Linking.openURL(url);
        } catch {
            Alert.alert("Não foi possível abrir", "Verifique se há um aplicativo disponível para esse contato.");
        }
    }

    function AbaPerfil() {
        return (
            <View style={styles.conteudoAba}>
                <Text style={styles.tituloAba}>Sobre a organização</Text>
                <Text style={styles.textoAba}>
                    Conheça mais informações e entre em contato.
                </Text>
                <View style={styles.infoOrganizacao}>
                    <Text style={styles.infoOrganizacaoTexto}>
                        Nome: {organizacao?.nome || NA}
                    </Text>
                    <Text style={styles.infoOrganizacaoTexto}>
                        Área de atuação: {categoria || NA}
                    </Text>
                    {!!organizacao?.cnpj && (
                        <Text style={styles.infoOrganizacaoTexto}>
                            CNPJ: {organizacao.cnpj}
                        </Text>
                    )}
                    {!!contatoEmail && (
                        <TouchableOpacity
                            accessibilityRole="button"
                            onPress={() => abrirContato("email")}
                            style={{ paddingVertical: 10, flexDirection: "row", alignItems: "center" }}
                        >
                            <Ionicons name="mail-outline" size={20} color="#B01013" />
                            <Text style={[styles.infoOrganizacaoTexto, { marginLeft: 10, flexShrink: 1 }]}>
                                {contatoEmail}
                            </Text>
                        </TouchableOpacity>
                    )}
                    {!!contatoTelefone && (
                        <TouchableOpacity
                            accessibilityRole="button"
                            onPress={() => abrirContato("telefone")}
                            style={{ paddingVertical: 10, flexDirection: "row", alignItems: "center" }}
                        >
                            <Ionicons name="call-outline" size={20} color="#B01013" />
                            <Text style={[styles.infoOrganizacaoTexto, { marginLeft: 10 }]}>
                                {formatarTelefone(contatoTelefone)}
                            </Text>
                        </TouchableOpacity>
                    )}
                    {!!enderecoOrganizacao && (
                        <TouchableOpacity
                            accessibilityRole="button"
                            onPress={abrirMapa}
                            style={{ paddingVertical: 10, flexDirection: "row", alignItems: "center" }}
                        >
                            <Ionicons name="location-outline" size={20} color="#B01013" />
                            <Text style={[styles.infoOrganizacaoTexto, { marginLeft: 10, flexShrink: 1 }]}>
                                {enderecoOrganizacao}
                            </Text>
                        </TouchableOpacity>
                    )}
                </View>
            </View>
        );
    }

    function abrirEdicaoPublicacao(post: IPost) {
        if (!dono || !post.id_post) return;
        setMenuPostId(null);
        setPostEmEdicao(post);
        setTituloPostEditado(post.titulo ?? "");
        setDescricaoPostEditada(post.descricao ?? "");
    }

    async function salvarEdicaoPublicacao() {
        if (!dono || !postEmEdicao?.id_post || salvandoPost) return;
        if (!tituloPostEditado.trim()) return Alert.alert("Título obrigatório", "Informe o título da publicação.");
        setSalvandoPost(true);
        try {
            // A rota Web usa PUT multipart/form-data em /posts?id_post=...
            const form = new FormData();
            form.append("titulo", tituloPostEditado.trim());
            form.append("descricao", descricaoPostEditada.trim());
            form.append("id_categoria", String(postEmEdicao.id_categoria ?? ""));
            form.append("id_organizacao", String(organizacao?.id_organizacao ?? ""));
            await api.put(`/posts?id_post=${postEmEdicao.id_post}`, form, { headers: { "Content-Type": "multipart/form-data" } });
            setPostEmEdicao(null);
            await carregarPosts();
            mostrarToast("Publicação atualizada", "As mudanças já estão no ar.");
        } catch (e: any) {
            Alert.alert("Erro ao editar", e?.response?.data?.message ?? "Não foi possível editar a publicação.");
        } finally { setSalvandoPost(false); }
    }

    function confirmarArquivamento(post: IPost) {
        if (!dono || !post.id_post) return;
        setMenuPostId(null);
        Alert.alert("Arquivar publicação?", `Deseja arquivar ${post.titulo || "esta publicação"}?`, [
            { text: "Cancelar", style: "cancel" },
            {
                text: "Arquivar", style: "destructive", onPress: async () => {
                    if (!post.id_post) return;
                    setArquivandoPostId(post.id_post);
                    try {
                        // Mesmo endpoint usado pelo Web para arquivar
                        await api.delete(`/posts?id_post=${post.id_post}`);
                        await carregarPosts();
                        mostrarToast("Publicação arquivada", "Você pode restaurá-la na aba Arquivados.");
                    } catch (e: any) {
                        Alert.alert("Erro ao arquivar", e?.response?.data?.message ?? "Não foi possível arquivar a publicação.");
                    } finally { setArquivandoPostId(null); }
                }
            },
        ]);
    }

    function AbaPosts() {
        const encontrados = posts.filter(post => (post.titulo ?? "").toLocaleLowerCase("pt-BR").includes(buscaPosts.trim().toLocaleLowerCase("pt-BR")));
        return (
            <View style={styles.postsSecaoNova}>
                <View style={styles.postsCabecalhoNovo}>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.postsTituloNovo}>Publicações da organização</Text>
                        <Text style={styles.postsLegendaNova}>{posts.length} {posts.length === 1 ? "publicação" : "publicações"}</Text>
                    </View>
                </View>
                <View style={styles.postsBuscaNova}>
                    <Ionicons name="search-outline" size={19} color="#B01013" />
                    <TextInput style={styles.postsBuscaInputNova} value={buscaPosts} onChangeText={setBuscaPosts} placeholder="Pesquisar pelo título..." placeholderTextColor="#8C93A0" returnKeyType="search" />
                    {!!buscaPosts && <TouchableOpacity onPress={() => setBuscaPosts("")} accessibilityLabel="Limpar busca"><Ionicons name="close-circle" size={19} color="#8C93A0" /></TouchableOpacity>}
                </View>
                {loadingPosts ? <Loading texto="Buscando as publicações..." tipo="posts" /> : encontrados.length === 0 ? (
                    <View style={styles.postsVazioNovo}><Ionicons name="search-outline" size={32} color="#A2B9D5" /><Text style={styles.postsLegendaNova}>{buscaPosts ? "Nenhuma publicação encontrada para esta pesquisa." : "Nenhuma publicação encontrada."}</Text></View>
                ) : encontrados.map((post, i) => (
                    <Aparecer key={post.id_post} indice={i} style={styles.postsItemNovo}>
                        <View style={styles.postsItemTopoNovo}>
                            <View style={styles.postsItemIconeNovo}><MaterialCommunityIcons name={resolverIcone(chaveIconeAtual, categoria)} size={20} color="#B01013" /></View>
                            <View style={{ flex: 1 }}><Text style={styles.postsAutorNovo} numberOfLines={1}>{organizacao?.nome || "Organização"}</Text></View>
                            {dono && <TouchableOpacity style={styles.postsMaisNovo} onPress={() => setMenuPostId(menuPostId === post.id_post ? null : Number(post.id_post))} accessibilityLabel="Opções da publicação"><Ionicons name="ellipsis-vertical" size={22} color="#26303C" /></TouchableOpacity>}
                        </View>
                        {dono && menuPostId === post.id_post && <View style={styles.postsMenuNovo}>
                            <TouchableOpacity style={styles.postsMenuOpcaoNova} onPress={() => abrirEdicaoPublicacao(post)}><Ionicons name="create-outline" size={18} color="#26303C" /><Text style={styles.postsMenuTextoNovo}>Editar publicação</Text></TouchableOpacity>
                            <TouchableOpacity style={styles.postsMenuOpcaoNova} disabled={arquivandoPostId === post.id_post} onPress={() => confirmarArquivamento(post)}><Ionicons name="archive-outline" size={18} color="#B01013" /><Text style={[styles.postsMenuTextoNovo, { color: "#B01013" }]}>Arquivar publicação</Text></TouchableOpacity>
                        </View>}
                        <PostCompleto post={post} />
                        <BotaoCurtir post={post} />
                    </Aparecer>
                ))}
            </View>
        );
    }

    function AbaAvaliacoes() {
        return (
            <View style={styles.secaoAvaliacoesNova}>
                <View style={styles.cabecalhoAvaliacoesNovo}>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.tituloAvaliacoesNovo}>Avaliações</Text>
                        <Text style={styles.subtituloWeb}>O que os clientes estão dizendo</Text>
                    </View>
                    {clienteLogado && (
                        <TouchableOpacity style={styles.botaoAvaliarNovo} onPress={() => setModalAvaliacaoAberto(true)}>
                            <Ionicons name="create-outline" size={16} color="#FFF" />
                            <Text style={styles.botaoAvaliarTextoNovo}>Avaliar</Text>
                        </TouchableOpacity>
                    )}
                </View>
                {loading ? <Loading texto="Buscando as avaliações..." tipo="avaliacoes" /> : (
                    <>
                        <ResumoAvaliacoes />
                        {avaliacoes.length === 0 ? <SemAvaliacoes /> : avaliacoes.map((a, i) => (
                            <Aparecer key={a.id_avaliacao} indice={i}>
                                <AvaliacaoCard avaliacao={a} />
                            </Aparecer>
                        ))}
                    </>
                )}
            </View>
        );
    }

    /* =========================
       TELA
    ========================= */

    // Primeiro carregamento: esqueleto do perfil inteiro
    if (loading && !organizacao) {
        return (
            <SafeAreaView style={styles.container} edges={["bottom"]}>
                <PerfilSkeleton />
            </SafeAreaView>
        );
    }

    const opcoesIcone: { chave: string | null; nome: string; icon: any }[] = [
        { chave: null, nome: "Automático", icon: resolverIcone(null, categoria) },
        ...ICONES_ORGANIZACAO,
    ];

    return (
        <SafeAreaView style={styles.container} edges={["bottom"]}>
            <Animated.View style={{ flex: 1, opacity: animacaoEntrada, transform: [{ translateY: animacaoEntrada.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }}>
                <ScrollView
                    onScrollBeginDrag={() => setMenuPerfilAberto(false)}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.scrollContent}
                >
                    {/* Cabeçalho do perfil */}
                    <View style={styles.topoWeb}>
                        <View style={[styles.capa, { height: 88 + insets.top, paddingTop: insets.top + 12 }]}>
                            <View style={styles.capaCirculoGrande} />
                            <View style={styles.capaCirculoPequeno} />
                            <View style={styles.topoFerramentas}>
                                <TouchableOpacity style={styles.botaoCapa} onPress={() => navigation.goBack()} accessibilityLabel="Voltar">
                                    <Ionicons name="arrow-back" size={22} color="#B01013" />
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={styles.botaoCapa}
                                    onPress={() => setMenuPerfilAberto(v => !v)}
                                    accessibilityRole="button"
                                    accessibilityLabel="Mais opções"
                                >
                                    <Ionicons name="ellipsis-vertical" size={22} color="#B01013" />
                                </TouchableOpacity>
                            </View>
                        </View>
                        <View style={styles.perfilCorpo}>
                            <View style={styles.identidadeMobile}>
                                <Animated.View style={[styles.avatarWeb, { transform: [{ scale: animacaoEntrada.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }] }]}>
                                    <MaterialCommunityIcons name={resolverIcone(chaveIconeAtual, categoria)} size={42} color="#B01013" />
                                </Animated.View>
                                <View style={styles.identidadeTextoMobile}>
                                    <Text style={styles.nomeWeb}>{organizacao?.nome || "Organização"}</Text>
                                    <View style={styles.linhaCategoria}>
                                        <Text style={styles.categoriaWeb}>{categoria === NA ? "Organização" : categoria}</Text>
                                        {avaliacoes.length > 0 && (
                                            <View style={styles.notaChip}>
                                                <Ionicons name="star" size={14} color="#D99318" />
                                                <Text style={styles.reviewNotaTextoNovo}>{media}</Text>
                                            </View>
                                        )}
                                    </View>
                                </View>
                            </View>
                            {clienteLogado && !dono && (
                                <TouchableOpacity
                                    style={[styles.favoritoBotao, favoritado && styles.favoritoBotaoAtivo]}
                                    onPress={alternarFavorito}
                                    disabled={carregandoFavorito}
                                    accessibilityRole="button"
                                    accessibilityLabel={favoritado ? "Remover dos favoritos" : "Favoritar organização"}
                                >
                                    {carregandoFavorito
                                        ? <ActivityIndicator size="small" color={favoritado ? "#FFF" : "#B01013"} />
                                        : <Ionicons name={favoritado ? "heart" : "heart-outline"} size={19} color={favoritado ? "#FFF" : "#B01013"} />}
                                    <Text style={[styles.favoritoBotaoTexto, favoritado && { color: "#FFF" }]}>{favoritado ? "Favoritado" : "Favoritar"}</Text>
                                </TouchableOpacity>
                            )}
                        </View>
                    </View>

                    {/* CONTATOS (o endereço agora fica na seção "Onde nos encontrar" da aba Início) */}
                    {(!!contatoEmail || !!contatoTelefone) && (
                        <View style={{ marginHorizontal: 16, marginTop: 16 }}>
                            <View style={[styles.contatosCard, { marginTop: 0 }]}>
                                {!!contatoEmail && (
                                    <TouchableOpacity style={styles.contatoLinha} onPress={() => abrirContato("email")} accessibilityRole="button" accessibilityLabel="Enviar e-mail">
                                        <View style={styles.contatoIcone}><Ionicons name="mail-outline" size={20} color="#B01013" /></View>
                                        <View style={{ flex: 1, minWidth: 0 }}>
                                            <Text style={styles.contatoRotulo}>E-mail</Text>
                                            <Text style={styles.contatoValor} numberOfLines={1}>{contatoEmail}</Text>
                                        </View>
                                        <Ionicons name="chevron-forward" size={18} color="#B8A9AC" />
                                    </TouchableOpacity>
                                )}
                                {!!contatoEmail && !!contatoTelefone && <View style={styles.contatoDivisor} />}
                                {!!contatoTelefone && (
                                    <TouchableOpacity style={styles.contatoLinha} onPress={() => abrirContato("telefone")} accessibilityRole="button" accessibilityLabel="Ligar">
                                        <View style={styles.contatoIcone}><Ionicons name="call-outline" size={20} color="#B01013" /></View>
                                        <View style={{ flex: 1, minWidth: 0 }}>
                                            <Text style={styles.contatoRotulo}>Telefone</Text>
                                            <Text style={styles.contatoValor} numberOfLines={1}>{formatarTelefone(contatoTelefone)}</Text>
                                        </View>
                                        <Ionicons name="chevron-forward" size={18} color="#B8A9AC" />
                                    </TouchableOpacity>
                                )}
                            </View>
                        </View>
                    )}

                    {/* NAVEGAÇÃO */}
                    <View style={styles.areaMenu}>
                        <View style={styles.menuNavegacao}>
                            <BotaoAba aba="inicio" icon="home-outline" />

                            {dono && <BotaoAba aba="arquivados" icon="list-outline" />}
                            <BotaoAba aba="posts" icon="grid-outline" />

                            <BotaoAba aba="avaliacoes" icon="star-outline" />
                        </View>

                        <View style={styles.linha} />

                        {/* CONTEÚDO (chamado como função para não remontar a cada render) */}
                        {abaSelecionada === "inicio" && AbaInicio()}

                        {abaSelecionada === "arquivados" && dono && (
                            <View style={styles.secaoArquivadosNova}>
                                <View style={styles.cabecalhoArquivadosNovo}>
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.tituloAvaliacoesNovo}>Publicações arquivadas</Text>
                                        <Text style={styles.subtituloWeb}>Somente você pode ver estes posts. Restaure quando quiser.</Text>
                                    </View>
                                    <TouchableOpacity onPress={carregarArquivados} accessibilityLabel="Atualizar arquivados" style={styles.atualizarArquivadosNovo}>
                                        <Ionicons name="refresh" size={20} color="#B01013" />
                                    </TouchableOpacity>
                                </View>
                                {loadingArquivados ? <Loading texto="Buscando os arquivados..." /> : erroArquivados ? (
                                    <View style={styles.vazioArquivadosNovo}>
                                        <Ionicons name="alert-circle-outline" size={34} color="#B01013" />
                                        <Text style={styles.vazioTextoNovo}>{erroArquivados}</Text>
                                        <TouchableOpacity style={styles.botaoAvaliarNovo} onPress={carregarArquivados}><Text style={styles.botaoAvaliarTextoNovo}>Tentar novamente</Text></TouchableOpacity>
                                    </View>
                                ) : arquivados.length === 0 ? (
                                    <View style={styles.vazioArquivadosNovo}>
                                        <Ionicons name="archive-outline" size={44} color="#A2B9D5" />
                                        <Text style={styles.vazioTituloNovo}>Nenhuma publicação arquivada</Text>
                                        <Text style={styles.vazioTextoNovo}>Os posts arquivados aparecerão aqui.</Text>
                                    </View>
                                ) : arquivados.map((post, i) => (
                                    <Aparecer key={post.id_post ?? i} indice={i} style={styles.arquivadoCardNovo}>
                                        <View style={styles.arquivadoEtiquetaNovo}>
                                            <Ionicons name="archive-outline" size={14} color="#B01013" />
                                            <Text style={styles.arquivadoEtiquetaTextoNovo}>Arquivado</Text>
                                        </View>
                                        <PostCompleto post={post} />
                                        <TouchableOpacity disabled={desarquivandoId === Number(post.id_post)} style={styles.restaurarBotaoNovo} onPress={() => Alert.alert("Restaurar publicação", `Deseja restaurar ${post.titulo || "esta publicação"}?`, [{ text: "Cancelar", style: "cancel" }, { text: "Restaurar", onPress: () => desarquivar(post) }])}>
                                            {desarquivandoId === Number(post.id_post) ? <ActivityIndicator color="#FFF" /> : <><Ionicons name="arrow-undo-outline" size={17} color="#FFF" /><Text style={styles.botaoAvaliarTextoNovo}>Restaurar publicação</Text></>}
                                        </TouchableOpacity>
                                    </Aparecer>
                                ))}
                            </View>
                        )}
                        {abaSelecionada === "posts" && AbaPosts()}

                        {abaSelecionada === "avaliacoes" && AbaAvaliacoes()}


                    </View>
                </ScrollView>
            </Animated.View>

            {/* Menu ⋮ do cabeçalho */}
            {menuPerfilAberto && (
                <>
                    <TouchableOpacity
                        activeOpacity={1}
                        style={StyleSheet.absoluteFill}
                        onPress={() => setMenuPerfilAberto(false)}
                        accessibilityLabel="Fechar menu"
                    />
                    <View style={[styles.menuPerfil, { top: insets.top + 56 }]}>
                        <TouchableOpacity
                            style={styles.menuPerfilItem}
                            onPress={() => { setMenuPerfilAberto(false); compartilharPerfil(); }}
                            accessibilityRole="button"
                        >
                            <Ionicons name="share-social-outline" size={18} color="#B01013" />
                            <Text style={styles.menuPerfilTexto}>Compartilhar perfil</Text>
                        </TouchableOpacity>
                        {dono && (
                            <>
                                <View style={styles.menuPerfilDivisor} />
                                <TouchableOpacity style={styles.menuPerfilItem} onPress={abrirEditarPerfil} accessibilityRole="button">
                                    <Ionicons name="pencil-outline" size={18} color="#B01013" />
                                    <Text style={styles.menuPerfilTexto}>Editar informações</Text>
                                </TouchableOpacity>
                                <View style={styles.menuPerfilDivisor} />
                                <TouchableOpacity style={styles.menuPerfilItem} onPress={abrirAlterarIcone} accessibilityRole="button">
                                    <MaterialCommunityIcons name="shape-outline" size={18} color="#B01013" />
                                    <Text style={styles.menuPerfilTexto}>Alterar ícone do perfil</Text>
                                </TouchableOpacity>
                            </>
                        )}
                    </View>
                </>
            )}

            {/* Aviso de sucesso */}
            {!!toast && (
                <Animated.View
                    pointerEvents="none"
                    style={[
                        styles.toast,
                        {
                            top: insets.top + 10,
                            opacity: toastAnim,
                            transform: [{ translateY: toastAnim.interpolate({ inputRange: [0, 1], outputRange: [-30, 0] }) }],
                        },
                    ]}
                >
                    <View style={styles.toastIcone}><Ionicons name="checkmark" size={20} color="#FFF" /></View>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.toastTitulo}>{toast.titulo}</Text>
                        <Text style={styles.toastTexto}>{toast.texto}</Text>
                    </View>
                </Animated.View>
            )}

            <Modal transparent visible={!!postEmEdicao && dono} animationType="slide" onRequestClose={() => { if (!salvandoPost) setPostEmEdicao(null); }}>
                <SafeAreaView style={styles.postEdicaoOverlayNova} edges={["top", "bottom"]}>
                    <ScrollView contentContainerStyle={styles.postEdicaoScrollNova} keyboardShouldPersistTaps="handled">
                        <View style={styles.postEdicaoCartaoNovo}>
                            <View style={styles.postsCabecalhoNovo}>
                                <View style={{ flex: 1 }}><Text style={styles.postsTituloNovo}>Editar publicação</Text><Text style={styles.postsLegendaNova}>Atualize o título e a descrição do post.</Text></View>
                                <TouchableOpacity disabled={salvandoPost} onPress={() => setPostEmEdicao(null)}><Ionicons name="close" size={25} color="#B01013" /></TouchableOpacity>
                            </View>
                            <Text style={styles.campoRotuloWeb}>Título *</Text>
                            <TextInput style={styles.campoInputWeb} value={tituloPostEditado} onChangeText={setTituloPostEditado} maxLength={120} editable={!salvandoPost} />
                            <Text style={[styles.campoRotuloWeb, { marginTop: 16 }]}>Descrição</Text>
                            <TextInput style={[styles.campoInputWeb, { minHeight: 120, textAlignVertical: "top" }]} multiline value={descricaoPostEditada} onChangeText={setDescricaoPostEditada} maxLength={2000} editable={!salvandoPost} />
                            <View style={[styles.rodapeModalWeb, { marginTop: 22 }]}>
                                <TouchableOpacity style={styles.cancelarWeb} disabled={salvandoPost} onPress={() => setPostEmEdicao(null)}><Text style={styles.cancelarTextoWeb}>Cancelar</Text></TouchableOpacity>
                                <TouchableOpacity style={styles.enviarWeb} disabled={salvandoPost} onPress={salvarEdicaoPublicacao}>{salvandoPost ? <ActivityIndicator color="#FFF" /> : <Text style={styles.enviarTextoWeb}>Salvar alterações</Text>}</TouchableOpacity>
                            </View>
                        </View>
                    </ScrollView>
                </SafeAreaView>
            </Modal>
            <Modal transparent visible={editando && dono} animationType="slide" onRequestClose={() => { if (!salvando) setEditando(false); }}>
                <SafeAreaView style={styles.edicaoFundo} edges={["top", "bottom"]}>
                    <View style={styles.edicaoCabecalho}>
                        <View style={{ flex: 1 }}><Text style={styles.edicaoTitulo}>Informações da organização</Text><Text style={styles.edicaoSubtitulo}>Atualize as informações que os clientes veem na sua página.</Text></View>
                        <TouchableOpacity disabled={salvando} onPress={() => setEditando(false)}><Ionicons name="close-circle-outline" size={28} color="#B01013" /></TouchableOpacity>
                    </View>
                    {!!erroEdicao && <View style={{ marginHorizontal: 18, marginTop: 12, padding: 12, borderRadius: 12, backgroundColor: "#FFF0F2", borderWidth: 1, borderColor: "#F2C6CD" }}><Text style={styles.erroWeb}>{erroEdicao}</Text></View>}
                    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.edicaoConteudo}>
                        <View style={styles.edicaoSecaoLinha}><Ionicons name="business-outline" size={16} color="#B01013" /><Text style={[styles.edicaoSecao, { marginBottom: 0 }]}>INFORMAÇÕES BÁSICAS</Text></View>
                        <Text style={styles.campoRotuloWeb}>Nome da organização *</Text>
                        <TextInput style={styles.campoInputWeb} value={nomeEditado} onChangeText={setNomeEditado} maxLength={120} />
                        <Text style={[styles.campoRotuloWeb, { marginTop: 15 }]}>Categoria</Text>
                        <View style={[styles.edicaoCampoDesabilitado, { flexDirection: "row", alignItems: "center", gap: 10 }]}>
                            <Ionicons name="pricetag-outline" size={18} color="#B01013" />
                            <Text style={[styles.edicaoCampoDesabilitadoTexto, { flex: 1 }]}>{categoria}</Text>
                        </View>
                        <View style={styles.edicaoDivisor} />
                        <View style={styles.edicaoSecaoLinha}><Ionicons name="call-outline" size={16} color="#B01013" /><Text style={[styles.edicaoSecao, { marginBottom: 0 }]}>CONTATO</Text></View>
                        <Text style={styles.edicaoAjuda}>O contato marcado como principal aparece no perfil.</Text>
                        {(["email", "telefone"] as const).map(tipo => (
                            <View key={tipo} style={{ marginTop: 15 }}>
                                <Text style={styles.campoRotuloWeb}>{tipo === "email" ? "E-mail" : "Telefone"} *</Text>
                                {contatos.filter(c => tipo === "email" ? !!c.email : !!c.telefone).map(c => {
                                    const ehPrincipal = principalDe(tipo)?.id_contato === c.id_contato;
                                    return (
                                        <TouchableOpacity key={c.id_contato} disabled={salvando} style={[styles.edicaoItem, ehPrincipal && styles.edicaoItemAtivo]} onPress={() => tornarContatoPrincipal(c)} accessibilityRole="radio" accessibilityState={{ selected: ehPrincipal }}>
                                            <Ionicons name={tipo === "email" ? "mail-outline" : "call-outline"} size={19} color="#B01013" />
                                            <Text style={styles.edicaoItemTexto}>{tipo === "email" ? c.email : formatarTelefone(c.telefone || "")}</Text>
                                            {ehPrincipal && <Text style={styles.edicaoPrincipal}>Principal</Text>}
                                            <Ionicons name={ehPrincipal ? "radio-button-on" : "radio-button-off"} size={21} color={ehPrincipal ? "#16804A" : "#8994A4"} />
                                        </TouchableOpacity>
                                    );
                                })}
                                <TouchableOpacity style={styles.edicaoAdicionar} onPress={() => { setNovoContato(""); setErroEdicao(""); setModalNovoContato(tipo); }}><Ionicons name="add-circle-outline" size={20} color="#B01013" /><Text style={styles.edicaoAdicionarTexto}>Adicionar {tipo === "email" ? "e-mail" : "telefone"}</Text></TouchableOpacity>
                                {modalNovoContato === tipo && <View style={styles.edicaoNovoBloco}>
                                    <TextInput style={styles.campoInputWeb} placeholder={tipo === "email" ? "novo@email.com" : "(19) 99999-9999"} value={novoContato} onChangeText={valor => setNovoContato(tipo === "telefone" ? formatarTelefone(valor) : valor)} keyboardType={tipo === "email" ? "email-address" : "phone-pad"} autoCapitalize="none" />
                                    <View style={styles.edicaoAcoesLinha}><TouchableOpacity onPress={() => setModalNovoContato(null)} style={styles.cancelarWeb}><Text style={styles.cancelarTextoWeb}>Cancelar</Text></TouchableOpacity><TouchableOpacity disabled={salvando} onPress={cadastrarContato} style={styles.enviarWeb}><Text style={styles.enviarTextoWeb}>Adicionar</Text></TouchableOpacity></View>
                                </View>}
                            </View>
                        ))}
                        <View style={styles.edicaoDivisor} />
                        <View style={styles.edicaoSecaoLinha}><Ionicons name="location-outline" size={16} color="#B01013" /><Text style={[styles.edicaoSecao, { marginBottom: 0 }]}>ENDEREÇO</Text></View>
                        <Text style={styles.edicaoAjuda}>Selecione um endereço cadastrado ou adicione outro.</Text>
                        {enderecos.map(e => (
                            <TouchableOpacity key={e.id_endereco} style={styles.edicaoItem} onPress={() => escolherEndereco(e.id_endereco)}>
                                <Ionicons name="location-outline" size={20} color="#B01013" />
                                <View style={{ flex: 1 }}><Text style={styles.edicaoItemTexto}>{e.rua}, {e.numero}{e.complemento ? ` - ${e.complemento}` : ""}</Text><Text style={styles.edicaoAjuda}>{e.bairro} · {e.municipio}/{e.uf} · CEP {formatarCep(e.cep || "")}</Text></View>
                                {Number(enderecoPreferidoId) === Number(e.id_endereco) && <Text style={styles.edicaoPrincipal}>Principal</Text>}
                            </TouchableOpacity>
                        ))}
                        <TouchableOpacity style={styles.edicaoAdicionar} onPress={() => { setAdicionandoEndereco(!adicionandoEndereco); setErroEdicao(""); }}><Ionicons name={adicionandoEndereco ? "remove-circle-outline" : "add-circle-outline"} size={20} color="#B01013" /><Text style={styles.edicaoAdicionarTexto}>{adicionandoEndereco ? "Fechar endereço" : "Adicionar endereço"}</Text></TouchableOpacity>
                        {adicionandoEndereco && <View style={styles.edicaoNovoBloco}>
                            <View style={styles.edicaoCepLinha}><TextInput style={[styles.campoInputWeb, { flex: 1 }]} value={novoEndereco.cep} onChangeText={cep => setNovoEndereco(e => ({ ...e, cep: formatarCep(cep) }))} placeholder="00000-000" keyboardType="numeric" maxLength={9} /><TouchableOpacity style={styles.enviarWeb} onPress={preencherCep} disabled={buscandoCep}>{buscandoCep ? <ActivityIndicator color="#FFF" /> : <Text style={styles.enviarTextoWeb}>Confirmar CEP</Text>}</TouchableOpacity></View>
                            {([["rua", "Rua"], ["numero", "Número"], ["bairro", "Bairro"], ["municipio", "Cidade"], ["uf", "UF"], ["complemento", "Complemento"]] as const).map(([chave, rotulo]) => <View key={chave} style={{ marginTop: 12 }}><Text style={styles.campoRotuloWeb}>{rotulo}</Text><TextInput style={styles.campoInputWeb} value={novoEndereco[chave]} onChangeText={valor => setNovoEndereco(e => ({ ...e, [chave]: valor }))} placeholder={rotulo} /></View>)}
                            <TouchableOpacity style={[styles.enviarWeb, { marginTop: 15 }]} disabled={salvando} onPress={cadastrarEndereco}><Text style={styles.enviarTextoWeb}>Salvar novo endereço</Text></TouchableOpacity>
                        </View>}
                        {carregandoInformacoes && <ActivityIndicator color="#B01013" />}
                    </ScrollView>
                    <View style={styles.edicaoRodape}><TouchableOpacity style={styles.cancelarWeb} disabled={salvando} onPress={() => setEditando(false)}><Text style={styles.cancelarTextoWeb}>Cancelar</Text></TouchableOpacity><TouchableOpacity style={styles.enviarWeb} disabled={salvando} onPress={salvarPerfil}>{salvando ? <ActivityIndicator color="#FFF" /> : <Text style={styles.enviarTextoWeb}>Salvar alterações</Text>}</TouchableOpacity></View>
                </SafeAreaView>
            </Modal>

            {/* Escolha do ícone do perfil */}
            <Modal transparent visible={modalIconeAberto && dono} animationType="slide" onRequestClose={() => { if (!salvandoIcone) setModalIconeAberto(false); }}>
                <View style={styles.modalOverlayWeb}>
                    <View style={styles.iconeFolha}>
                        <View style={styles.modalCabecalhoWeb}>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.modalTituloWeb}>Ícone do perfil</Text>
                                <Text style={styles.modalSubtituloWeb}>Escolha o que melhor representa o seu negócio.</Text>
                            </View>
                            <TouchableOpacity disabled={salvandoIcone} onPress={() => setModalIconeAberto(false)} accessibilityLabel="Fechar"><Ionicons name="close" size={24} color="#B01013" /></TouchableOpacity>
                        </View>
                        <ScrollView contentContainerStyle={styles.iconeGrade} showsVerticalScrollIndicator={false}>
                            {opcoesIcone.map(op => {
                                const ativo = (iconeTemporario ?? null) === op.chave;
                                return (
                                    <TouchableOpacity key={op.chave ?? "auto"} style={[styles.iconeOpcao, ativo && styles.iconeOpcaoAtiva]} onPress={() => setIconeTemporario(op.chave)} accessibilityRole="button" accessibilityState={{ selected: ativo }}>
                                        <MaterialCommunityIcons name={op.icon} size={30} color={ativo ? "#FFF" : "#B01013"} />
                                        <Text style={[styles.iconeOpcaoTexto, ativo && { color: "#FFF" }]} numberOfLines={2}>{op.nome}</Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </ScrollView>
                        <Text style={styles.edicaoAjuda}>"Automático" usa o ícone da sua categoria; se não houver, aparece uma lojinha.</Text>
                        <View style={[styles.rodapeModalWeb, { marginTop: 16 }]}>
                            <TouchableOpacity style={styles.cancelarWeb} disabled={salvandoIcone} onPress={() => setModalIconeAberto(false)}><Text style={styles.cancelarTextoWeb}>Cancelar</Text></TouchableOpacity>
                            <TouchableOpacity style={styles.enviarWeb} disabled={salvandoIcone} onPress={salvarIcone}>
                                {salvandoIcone ? <ActivityIndicator color="#FFF" /> : <Text style={styles.enviarTextoWeb}>Salvar ícone</Text>}
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            <Modal
                transparent
                visible={modalAvaliacaoAberto}
                animationType="fade"
                onRequestClose={() => {
                    if (!enviandoAvaliacao) {
                        setModalAvaliacaoAberto(false);
                    }
                }}
            >
                <View style={styles.modalOverlayWeb}>
                    <ScrollView
                        keyboardShouldPersistTaps="handled"
                        contentContainerStyle={{
                            flexGrow: 1,
                            justifyContent: "center",
                            padding: 18,
                            paddingTop: Math.max(insets.top, 18),
                            paddingBottom: Math.max(insets.bottom, 18),
                        }}
                    >
                        <View style={styles.modalAvaliacaoWeb}>
                            <View style={styles.modalCabecalhoWeb}>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.modalTituloWeb}>
                                        Avaliar organização
                                    </Text>
                                    <Text style={styles.modalSubtituloWeb}>
                                        Compartilhe sua experiência
                                    </Text>
                                </View>

                                <TouchableOpacity
                                    onPress={() => setModalAvaliacaoAberto(false)}
                                    disabled={enviandoAvaliacao}
                                >
                                    <Ionicons
                                        name="close"
                                        size={24}
                                        color="#B01013"
                                    />
                                </TouchableOpacity>
                            </View>

                            <Text style={styles.campoRotuloWeb}>
                                Sua nota *
                            </Text>

                            <View style={styles.estrelasInputWeb}>
                                {[1, 2, 3, 4, 5].map((n) => (
                                    <TouchableOpacity
                                        key={n}
                                        onPress={() => setNotaSelecionada(n)}
                                        accessibilityLabel={`${n} estrelas`}
                                    >
                                        <Ionicons
                                            name={
                                                n <= notaSelecionada
                                                    ? "star"
                                                    : "star-outline"
                                            }
                                            size={34}
                                            color="#B01013"
                                        />
                                    </TouchableOpacity>
                                ))}
                            </View>

                            <Text style={styles.campoRotuloWeb}>
                                Título da avaliação *
                            </Text>

                            <TextInput
                                value={tituloAvaliacao}
                                onChangeText={setTituloAvaliacao}
                                maxLength={25}
                                placeholder="Título da sua avaliação"
                                style={styles.campoInputWeb}
                            />

                            <Text style={styles.contadorWeb}>
                                {tituloAvaliacao.length}/25
                            </Text>

                            <Text style={styles.campoRotuloWeb}>
                                Comentário *
                            </Text>

                            <TextInput
                                value={comentarioAvaliacao}
                                onChangeText={setComentarioAvaliacao}
                                maxLength={45}
                                multiline
                                placeholder="Conte como foi sua experiência"
                                style={[
                                    styles.campoInputWeb,
                                    {
                                        height: 94,
                                        textAlignVertical: "top",
                                    },
                                ]}
                            />

                            <Text style={styles.contadorWeb}>
                                {comentarioAvaliacao.length}/45
                            </Text>

                            <View style={styles.anonimoWeb}>
                                <Switch
                                    value={avaliacaoAnonima}
                                    onValueChange={setAvaliacaoAnonima}
                                    trackColor={{
                                        true: "#A2B9D5",
                                    }}
                                    thumbColor={
                                        avaliacaoAnonima
                                            ? "#B01013"
                                            : "#DDD"
                                    }
                                />

                                <Text style={styles.anonimoTextoWeb}>
                                    Publicar anonimamente
                                </Text>
                            </View>

                            {!!erroAvaliacao && (
                                <Text style={styles.erroWeb}>
                                    {erroAvaliacao}
                                </Text>
                            )}

                            <View style={styles.rodapeModalWeb}>
                                <TouchableOpacity
                                    style={styles.cancelarWeb}
                                    disabled={enviandoAvaliacao}
                                    onPress={() =>
                                        setModalAvaliacaoAberto(false)
                                    }
                                >
                                    <Text style={styles.cancelarTextoWeb}>
                                        Cancelar
                                    </Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={styles.enviarWeb}
                                    disabled={enviandoAvaliacao}
                                    onPress={enviarAvaliacao}
                                >
                                    {enviandoAvaliacao ? (
                                        <ActivityIndicator color="#FFF" />
                                    ) : (
                                        <Text style={styles.enviarTextoWeb}>
                                            Publicar avaliação
                                        </Text>
                                    )}
                                </TouchableOpacity>
                            </View>
                        </View>
                    </ScrollView>
                </View>
            </Modal>


        </SafeAreaView>
    );

    function BotaoAba({ aba, icon }: { aba: Aba; icon: any }) {
        const selecionada = abaSelecionada === aba;
        const rotulos: Record<Aba, string> = { inicio: "Início", arquivados: "Arquivados", posts: "Publicações", avaliacoes: "Avaliações" };
        return <TouchableOpacity style={[styles.abaWeb, selecionada && styles.abaAtivaWeb]} onPress={() => mudarAba(aba)} accessibilityRole="tab" accessibilityState={{ selected: selecionada }}>
            <Ionicons name={icon} size={15} color={selecionada ? "#FFF" : "#667C9A"} />
            <Text style={[styles.rotuloAbaWeb, selecionada && { color: "#FFF" }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{rotulos[aba]}</Text>
        </TouchableOpacity>;
    }

    function InfoLinha({
        icon,
        texto,
    }: {
        icon: any;
        texto: string;
    }) {
        return (
            <View style={styles.infoLinha}>
                <Ionicons
                    name={icon}
                    size={16}
                    color="#26303C"
                />

                <Text style={styles.infoTexto}>
                    {texto}
                </Text>
            </View>
        );
    }
}

const styles = StyleSheet.create({
    /* ---- Novos: endereço "Onde nos encontrar" e ícone do perfil ---- */
    edicaoSecaoLinha: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 14 },
    ondeCard: { backgroundColor: "#FFF", borderRadius: 18, borderWidth: 1, borderColor: "#F0E1E3", overflow: "hidden" },
    ondeMapa: { height: 120, backgroundColor: "#F6EEF0", overflow: "hidden", alignItems: "center", justifyContent: "center" },
    ondeRua: { position: "absolute", backgroundColor: "#FFFFFF" },
    ondePinArea: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
    ondePulso: { position: "absolute", width: 36, height: 36, borderRadius: 18, backgroundColor: "#B01013" },
    ondeEndereco: { flexDirection: "row", alignItems: "flex-start", gap: 12, padding: 14 },
    ondeLinhaPrincipal: { fontSize: 14, fontWeight: "700", color: "#1C2433", lineHeight: 20 },
    ondeLinha: { fontSize: 13, color: "#596579", lineHeight: 19, marginTop: 2 },
    ondeBotao: { backgroundColor: "#B01013", minHeight: 44, borderRadius: 12, marginHorizontal: 14, marginBottom: 14, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
    iconeFolha: { backgroundColor: "#FFF", borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, maxHeight: "85%", marginTop: "auto" },
    iconeGrade: { flexDirection: "row", flexWrap: "wrap", gap: 10, paddingBottom: 12 },
    iconeOpcao: { width: "30.8%", minHeight: 88, borderRadius: 14, borderWidth: 1, borderColor: "#F0E1E3", backgroundColor: "#FFFBFC", alignItems: "center", justifyContent: "center", gap: 6, padding: 8 },
    iconeOpcaoAtiva: { backgroundColor: "#B01013", borderColor: "#B01013" },
    iconeOpcaoTexto: { fontSize: 11, fontWeight: "700", color: "#26303C", textAlign: "center" },

    /* ---- capa, carregamento e aviso ---- */
    capa: { height: 88, backgroundColor: "#FFF5F6", overflow: "hidden", paddingHorizontal: 16, paddingTop: 12, borderTopWidth: 3, borderTopColor: "#B01013" },
    capaCirculoGrande: { position: "absolute", width: 220, height: 220, borderRadius: 110, backgroundColor: "#FCE5E9", right: -60, top: -80 },
    capaCirculoPequeno: { position: "absolute", width: 120, height: 120, borderRadius: 60, backgroundColor: "#FCECEF", left: -30, bottom: -50 },
    botaoCapa: { width: 40, height: 40, borderRadius: 20, backgroundColor: "#FFF", borderWidth: 1, borderColor: "#F1D9DD", alignItems: "center", justifyContent: "center" },
    menuPerfil: { position: "absolute", right: 16, minWidth: 170, backgroundColor: "#FFF", borderRadius: 14, borderWidth: 1, borderColor: "#F0E1E3", paddingVertical: 4, zIndex: 20, elevation: 8, shadowColor: "#000", shadowOpacity: 0.15, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
    menuPerfilItem: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 12, paddingHorizontal: 14 },
    menuPerfilTexto: { color: "#26303C", fontSize: 14, fontWeight: "700" },
    menuPerfilDivisor: { height: 1, backgroundColor: "#F3E6E8", marginHorizontal: 10 },
    favoritoBotao: { marginTop: 14, minHeight: 46, borderRadius: 24, borderWidth: 1.5, borderColor: "#B01013", backgroundColor: "#FFF", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
    favoritoBotaoAtivo: { backgroundColor: "#B01013" },
    favoritoBotaoTexto: { color: "#B01013", fontSize: 14, fontWeight: "800" },
    contatosCard: { marginTop: 16, backgroundColor: "#FFFBFC", borderRadius: 16, borderWidth: 1, borderColor: "#F0DFE2", overflow: "hidden" },
    contatoLinha: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, paddingHorizontal: 14 },
    contatoIcone: { width: 38, height: 38, borderRadius: 12, backgroundColor: "#FCECEF", alignItems: "center", justifyContent: "center" },
    contatoDivisor: { height: 1, backgroundColor: "#F3E6E8", marginLeft: 64 },
    perfilCorpo: { paddingHorizontal: 16, marginTop: -22 },
    identidadeMobile: { flexDirection: "row", alignItems: "center", gap: 14 },
    identidadeTextoMobile: { flex: 1, minWidth: 0 },
    linhaCategoria: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8, marginTop: 8 },
    notaChip: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "#FFF7E8", borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5 },
    carregandoRodape: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingVertical: 18 },
    esqPostCard: { width: 180, backgroundColor: "#FFF", borderRadius: 15, marginRight: 15, overflow: "hidden" },
    esqReview: { backgroundColor: "#FFF", borderRadius: 17, padding: 15, borderWidth: 1, borderColor: "#EEE5E7", marginBottom: 12 },
    toast: { position: "absolute", left: 16, right: 16, flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "#1C2433", borderRadius: 16, padding: 14, elevation: 8, shadowColor: "#000", shadowOpacity: 0.25, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
    toastIcone: { width: 34, height: 34, borderRadius: 17, backgroundColor: "#16A05A", alignItems: "center", justifyContent: "center" },
    toastTitulo: { color: "#FFF", fontSize: 14, fontWeight: "800" },
    toastTexto: { color: "#C9D0DB", fontSize: 12, marginTop: 2 },

    /* ---- Existentes ---- */
    botaoCurtirNovo: { alignSelf: "flex-start", marginHorizontal: 15, marginBottom: 16, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 22, borderWidth: 1, borderColor: "#F4CFD4", backgroundColor: "#FFF0F2", flexDirection: "row", alignItems: "center", gap: 7 },
    botaoCurtirTextoNovo: { color: "#B01013", fontWeight: "700", fontSize: 13 },
    localCompacto: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 12, backgroundColor: "#FFF", marginHorizontal: 16, marginTop: 18, marginBottom: 8, borderRadius: 19, borderWidth: 1, borderColor: "#F0DFE1", padding: 17 },
    localCompactoIcone: { backgroundColor: "#FCECEF", padding: 10, borderRadius: 12 },
    localCompactoTitulo: { fontSize: 12, fontWeight: "800", color: "#B01013", marginBottom: 3 },
    localCompactoEndereco: { fontSize: 12, color: "#273043", lineHeight: 17 },
    localCompactoBotao: { backgroundColor: "#B01013", minHeight: 40, flexDirection: "row", justifyContent: "center", paddingHorizontal: 14, paddingVertical: 11, borderRadius: 12, alignItems: "center", gap: 8 },
    localCompactoBotaoTexto: { color: "#FFF", fontWeight: "800", fontSize: 11 },
    edicaoFundo: { flex: 1, backgroundColor: "#FFF" },
    edicaoCabecalho: { flexDirection: "row", alignItems: "center", paddingHorizontal: 20, paddingVertical: 18, borderBottomWidth: 1, borderBottomColor: "#F0E4E6" },
    edicaoTitulo: { fontSize: 23, color: "#1C2433", fontWeight: "800" },
    edicaoSubtitulo: { color: "#748094", fontSize: 12, marginTop: 4 },
    edicaoConteudo: { padding: 20, paddingBottom: 35 },
    edicaoSecao: { fontSize: 13, color: "#B01013", fontWeight: "900", marginBottom: 14 },
    edicaoAjuda: { fontSize: 12, color: "#788394", marginTop: 4 },
    edicaoDivisor: { height: 1, backgroundColor: "#F0E4E6", marginVertical: 22 },
    edicaoCampoDesabilitado: { backgroundColor: "#FAF6F7", borderColor: "#E9D6D9", borderWidth: 1, borderRadius: 11, padding: 13 },
    edicaoCampoDesabilitadoTexto: { color: "#777", fontSize: 14 },
    edicaoItem: { flexDirection: "row", alignItems: "center", gap: 10, borderWidth: 1, borderColor: "#E2E8EF", backgroundColor: "#FAFBFC", borderRadius: 12, padding: 12, marginTop: 9 },
    edicaoItemAtivo: { borderColor: "#16804A", backgroundColor: "#F3FBF6" },
    edicaoItemTexto: { flex: 1, fontWeight: "700", color: "#1C2433", fontSize: 13 },
    edicaoPrincipal: { color: "#16804A", fontSize: 10, fontWeight: "800", backgroundColor: "#E8F7ED", borderRadius: 9, paddingHorizontal: 7, paddingVertical: 4, overflow: "hidden" },
    edicaoAdicionar: { flexDirection: "row", gap: 7, alignItems: "center", alignSelf: "flex-start", paddingVertical: 13 },
    edicaoAdicionarTexto: { color: "#B01013", fontSize: 13, fontWeight: "700" },
    edicaoNovoBloco: { padding: 12, borderWidth: 1, borderColor: "#F1DADC", borderRadius: 12, backgroundColor: "#FFFBFB" },
    edicaoAcoesLinha: { flexDirection: "row", justifyContent: "flex-end", gap: 10, marginTop: 12 },
    edicaoCepLinha: { flexDirection: "row", alignItems: "center", gap: 9 },
    edicaoRodape: { flexDirection: "row", gap: 10, justifyContent: "flex-end", padding: 15, borderTopWidth: 1, borderTopColor: "#EDE4E6" },

    secaoAvaliacoesNova: { backgroundColor: "#FFF", borderRadius: 20, padding: 15, marginBottom: 24, borderWidth: 1, borderColor: "#F0E7E8" },
    cabecalhoAvaliacoesNovo: { flexDirection: "row", alignItems: "flex-start", gap: 10, marginBottom: 14, flexWrap: "wrap" },
    tituloAvaliacoesNovo: { fontSize: 21, fontWeight: "800", color: "#1C2433", marginBottom: 4 },
    botaoAvaliarNovo: { backgroundColor: "#B01013", borderRadius: 12, minHeight: 40, paddingHorizontal: 14, paddingVertical: 9, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, alignSelf: "flex-start" },
    botaoAvaliarTextoNovo: { color: "#FFF", fontWeight: "700", fontSize: 12 },
    resumoReviewNovo: { borderRadius: 17, borderWidth: 1, borderColor: "#F4D5D9", backgroundColor: "#FFFBFB", padding: 14, marginBottom: 18 },
    resumoCabecalhoNovo: { flexDirection: "row", alignItems: "center", gap: 15 },
    resumoNotaAreaNovo: { width: 91, alignItems: "flex-start" },
    resumoNotaGrandeNovo: { color: "#B01013", fontSize: 44, fontWeight: "900", lineHeight: 53 },
    barraLinhaNovo: { flexDirection: "row", alignItems: "center", gap: 6 },
    barraRotuloNovo: { width: 23, fontSize: 11, fontWeight: "700", color: "#64748B" },
    barraFundoNovo: { height: 7, backgroundColor: "#EFE3E6", borderRadius: 10, flex: 1, overflow: "hidden" },
    barraPreenchidaNovo: { height: "100%", backgroundColor: "#B01013", borderRadius: 10 },
    barraQtdNovo: { width: 17, textAlign: "right", fontSize: 11, color: "#64748B" },
    resumoIndicadoresNovo: { marginTop: 16, gap: 8 },
    indicadorNovo: { flexDirection: "row", alignItems: "center", gap: 11, borderRadius: 12, backgroundColor: "#FFF", borderWidth: 1, borderColor: "#F0E3E5", padding: 11 },
    indicadorValorNovo: { color: "#B01013", fontSize: 14, fontWeight: "800" },
    indicadorDetalheNovo: { color: "#6B7280", fontSize: 11, marginTop: 2 },
    reviewCardNovo: { backgroundColor: "#FFF", borderRadius: 17, padding: 15, borderWidth: 1, borderColor: "#EEE5E7", marginBottom: 12, shadowColor: "#000", shadowOpacity: 0.035, shadowRadius: 5, shadowOffset: { width: 0, height: 2 }, elevation: 1 },
    reviewTopoNovo: { flexDirection: "row", alignItems: "center", gap: 10 },
    reviewAvatarNovo: { width: 43, height: 43, borderRadius: 22, backgroundColor: "#FFF0F2", borderWidth: 1, borderColor: "#F3CCD2", justifyContent: "center", alignItems: "center" },
    reviewNomeNovo: { color: "#1C2433", fontSize: 13, fontWeight: "800" },
    reviewDataNovo: { color: "#778195", fontSize: 11, marginTop: 3 },
    reviewNotaNovo: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 5, backgroundColor: "#FFF7E8", borderRadius: 9 },
    reviewNotaTextoNovo: { color: "#956013", fontSize: 12, fontWeight: "800" },
    reviewEstrelasNovo: { flexDirection: "row", alignItems: "center", gap: 2, marginTop: 8 },
    reviewTituloNovo: { fontSize: 15, color: "#1C2433", fontWeight: "800", marginTop: 10 },
    reviewComentarioNovo: { fontSize: 13, color: "#596579", marginTop: 5, lineHeight: 20 },
    secaoArquivadosNova: { backgroundColor: "#FFF", borderRadius: 20, padding: 15, marginBottom: 24, borderWidth: 1, borderColor: "#F0E7E8" },
    cabecalhoArquivadosNovo: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 14 },
    atualizarArquivadosNovo: { width: 40, height: 40, borderRadius: 12, backgroundColor: "#FFF0F2", alignItems: "center", justifyContent: "center" },
    vazioArquivadosNovo: { paddingVertical: 35, paddingHorizontal: 12, alignItems: "center", gap: 10 },
    vazioTituloNovo: { fontSize: 16, fontWeight: "800", color: "#1C2433", textAlign: "center" },
    vazioTextoNovo: { fontSize: 13, color: "#778195", textAlign: "center" },
    arquivadoCardNovo: { borderWidth: 1, borderColor: "#F0E7E8", borderRadius: 16, padding: 10, marginBottom: 14 },
    arquivadoEtiquetaNovo: { flexDirection: "row", alignItems: "center", gap: 5, alignSelf: "flex-start", backgroundColor: "#FFF0F2", paddingVertical: 6, paddingHorizontal: 9, borderRadius: 10, marginBottom: 10 },
    arquivadoEtiquetaTextoNovo: { fontSize: 11, fontWeight: "800", color: "#B01013" },
    restaurarBotaoNovo: { backgroundColor: "#B01013", minHeight: 43, borderRadius: 12, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 2 },

    acoesPerfilMobile: { flexDirection: "row", alignItems: "center", justifyContent: "flex-start", flexWrap: "wrap", gap: 9, marginTop: 10 },
    editarWeb: { backgroundColor: "#B01013", paddingHorizontal: 17, paddingVertical: 10, borderRadius: 24, flexDirection: "row", gap: 7, alignItems: "center", alignSelf: "flex-start", marginTop: 10 },
    editarTextoWeb: { color: "#FFF", fontSize: 13, fontWeight: "800" },
    abaWeb: { flex: 1, minHeight: 45, borderRadius: 12, flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 4, paddingHorizontal: 4, marginHorizontal: 3 },
    abaAtivaWeb: { backgroundColor: "#B01013", shadowColor: "#B01013", shadowOpacity: 0.16, shadowRadius: 6, shadowOffset: { width: 0, height: 3 }, elevation: 2 },
    rotuloAbaWeb: { fontSize: 10, color: "#667C9A", fontWeight: "700", textAlign: "center" },
    localWeb: { backgroundColor: "#FFF", marginHorizontal: 16, marginTop: 14, borderRadius: 20, padding: 18, borderWidth: 1, borderColor: "#F1E4E6" },
    mapaIlustrativo: { height: 115, backgroundColor: "#E9EFF5", alignItems: "center", justifyContent: "center", borderRadius: 12, marginBottom: 14 },
    localEtiqueta: { color: "#B01013", fontSize: 12, fontWeight: "800", marginBottom: 12 },
    enderecoTitulo: { fontSize: 19, fontWeight: "800", color: "#1C2433" },
    enderecoDetalhe: { fontSize: 12, color: "#697386", marginTop: 4 },
    botaoPrimarioWeb: { backgroundColor: "#B01013", borderRadius: 13, minHeight: 45, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 14 },
    botaoPrimarioTextoWeb: { color: "#FFF", fontWeight: "800", fontSize: 13 },
    botaoSecundarioWeb: { borderWidth: 1, borderColor: "#F2B9C0", borderRadius: 13, minHeight: 42, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 9 },
    botaoSecundarioTextoWeb: { color: "#B01013", fontSize: 12, fontWeight: "700" },
    subtituloWeb: { fontSize: 12, color: "#697386", marginBottom: 12 },
    secaoWeb: { backgroundColor: "#FFF", borderRadius: 18, padding: 16, marginBottom: 18 },
    topoWeb: { backgroundColor: "#FFF", paddingBottom: 22, borderBottomLeftRadius: 28, borderBottomRightRadius: 28, borderBottomWidth: 1, borderColor: "#F0E1E3", overflow: "hidden" },
    topoFerramentas: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
    identidadeWeb: { flexDirection: "row", alignItems: "center", gap: 16 },
    avatarWeb: { width: 82, height: 82, borderRadius: 41, backgroundColor: "#FFF0F2", borderWidth: 3, borderColor: "#FFF", alignItems: "center", justifyContent: "center", elevation: 3, shadowColor: "#B01013", shadowOpacity: 0.14, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
    nomeWeb: { color: "#1C2433", fontSize: 21, fontWeight: "800", marginTop: 0 },
    categoriaWeb: { color: "#B01013", fontSize: 13, fontWeight: "700", backgroundColor: "#FCE9EC", alignSelf: "flex-start", paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20 },
    favoritoWeb: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 10, alignSelf: "flex-start", borderWidth: 1, borderColor: "#A2B9D5", borderRadius: 20, paddingVertical: 7, paddingHorizontal: 13 },
    favoritoWebTexto: { color: "#A50910", fontSize: 13, fontWeight: "700" },
    contatosWeb: { gap: 9, marginTop: 16 },
    contatoWeb: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderRadius: 12, backgroundColor: "#FFFBFC", borderWidth: 1, borderColor: "#F0DFE2" },
    contatoRotulo: { fontSize: 11, color: "#6B7280" },
    contatoValor: { fontSize: 14, fontWeight: "600", color: "#26303C" },
    criarAvaliacao: { flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center", alignSelf: "flex-end", backgroundColor: "#B01013", paddingHorizontal: 22, paddingVertical: 13, borderRadius: 12, marginTop: 8, marginBottom: 15, minWidth: 180 },
    criarAvaliacaoTexto: { color: "#FFF", fontWeight: "700" },
    tituloGrupo: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8 },
    tituloMarcador: { width: 4, height: 18, borderRadius: 2, backgroundColor: "#B01013" },
    avaliarBanner: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "#B01013", borderRadius: 18, padding: 14, marginBottom: 16 },
    avaliarBannerIcone: { width: 40, height: 40, borderRadius: 20, backgroundColor: "#FFF", alignItems: "center", justifyContent: "center" },
    avaliarBannerTitulo: { color: "#FFF", fontSize: 14, fontWeight: "800" },
    avaliarBannerTexto: { color: "#FFE3E6", fontSize: 12, marginTop: 2, lineHeight: 16 },
    avaliarBannerBotao: { backgroundColor: "#FFF", borderRadius: 12, minHeight: 40, paddingHorizontal: 12, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4 },
    avaliarBannerBotaoTexto: { color: "#B01013", fontWeight: "800", fontSize: 13 },
    modalOverlayWeb: { flex: 1, backgroundColor: "#0009" },
    modalAvaliacaoWeb: { backgroundColor: "#FFF", borderRadius: 18, borderWidth: 2, borderColor: "#A2B9D5", padding: 20 },
    modalCabecalhoWeb: { flexDirection: "row", alignItems: "flex-start", marginBottom: 20 },
    modalTituloWeb: { fontSize: 21, fontWeight: "800", color: "#B01013" },
    modalSubtituloWeb: { color: "#667085", fontSize: 13, marginTop: 4 },
    campoRotuloWeb: { color: "#26303C", fontSize: 14, fontWeight: "700", marginBottom: 8 },
    estrelasInputWeb: { flexDirection: "row", gap: 12, marginBottom: 20 },
    campoInputWeb: { borderWidth: 1, borderColor: "#A2B9D5", borderRadius: 10, padding: 12, fontSize: 14, color: "#26303C" },
    contadorWeb: { alignSelf: "flex-end", fontSize: 11, color: "#7A8391", marginTop: 4, marginBottom: 15 },
    anonimoWeb: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 15 },
    anonimoTextoWeb: { color: "#26303C", fontSize: 14 },
    erroWeb: { color: "#B01013", fontSize: 13, marginBottom: 12 },
    rodapeModalWeb: { flexDirection: "row", gap: 10, justifyContent: "flex-end" },
    cancelarWeb: { borderWidth: 1, borderColor: "#A2B9D5", padding: 12, borderRadius: 10, justifyContent: "center" },
    cancelarTextoWeb: { color: "#B01013", fontWeight: "700" },
    enviarWeb: { backgroundColor: "#B01013", padding: 12, borderRadius: 10, justifyContent: "center", alignItems: "center", minWidth: 145 },
    enviarTextoWeb: { color: "#FFF", fontWeight: "700" },
    container: {
        flex: 1,
        backgroundColor: "#F7F8FA",
    },
    fundoModal: { flex: 1, backgroundColor: "#0007", justifyContent: "center", padding: 24 },
    cartaoModal: { backgroundColor: "#FFF", borderRadius: 20, padding: 22 },
    tituloModal: { color: "#26303C", fontSize: 20, fontWeight: "700", marginBottom: 14 },
    itemModal: { flexDirection: "row", alignItems: "center", paddingVertical: 14, gap: 12 },
    itemModalTexto: { color: "#26303C", fontSize: 15 },
    fecharModal: { backgroundColor: "#A50910", padding: 13, borderRadius: 12, alignItems: "center", marginTop: 10 },
    fecharModalTexto: { color: "#FFF", fontWeight: "700" },

    scrollContent: {
        paddingBottom: 30,
    },
    botaoMapa: {
        marginHorizontal: 20,
        marginTop: 12,
        marginBottom: 8,
        paddingVertical: 13,
        paddingHorizontal: 14,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: "#FFFFFF",
        backgroundColor: "#FFF0F2",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 9,
    },
    botaoMapaTexto: {
        color: "#A50910",
        fontSize: 13,
        fontWeight: "700",
        flexShrink: 1,
    },

    topo: {
        minHeight: 260,
        backgroundColor: "#FFFFFF",
        borderBottomLeftRadius: 28,
        borderBottomRightRadius: 28,
        borderBottomWidth: 1,
        borderColor: "#EADFE1",
        paddingTop: 35,
        paddingHorizontal: 20,
    },

    botaoVoltar: {
        position: "absolute",
        left: 14,
        top: 12,
        width: 50,
        height: 50,
        alignItems: "center",
        justifyContent: "center",
        zIndex: 10,
    },

    menu: {
        position: "absolute",
        right: 14,
        top: 12,
        width: 50,
        height: 50,
        alignItems: "center",
        justifyContent: "center",
        zIndex: 10,
    },

    perfil: {
        flexDirection: "row",
        alignItems: "center",
        flexWrap: "wrap",
        marginTop: 42,
    },

    avatar: {
        width: 92,
        height: 92,
        borderRadius: 50,
        backgroundColor: "#D6D6D6",
        alignItems: "center",
        justifyContent: "center",
    },

    informacoes: {
        marginLeft: 16,
        flex: 1,
    },

    nomeLoja: {
        fontSize: 21,
        fontWeight: "600",
        color: "#26303C",
        marginBottom: 3,
    },

    categoria: {
        fontSize: 16,
        color: "#26303C",
        marginBottom: 9,
    },

    infoLinha: {
        flexDirection: "row",
        alignItems: "center",
        marginBottom: 6,
    },

    infoTexto: {
        fontSize: 13,
        color: "#26303C",
        marginLeft: 6,
    },

    acoes: {
        width: "100%",
        marginTop: 14,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "flex-end",
    },

    favoritar: {
        backgroundColor: "#F7F8FA",
        borderRadius: 18,
        paddingHorizontal: 12,
        paddingVertical: 8,
        minHeight: 38,
        flexDirection: "row",
        alignItems: "center",
    },

    textoAcao: {
        fontSize: 12,
        marginLeft: 5,
        color: "#26303C",
        fontWeight: "500",
    },

    compartilhar: {
        flexDirection: "row",
        alignItems: "center",
        marginLeft: 10,
        padding: 4,
    },

    textoCompartilhar: {
        fontSize: 12,
        marginLeft: 5,
        color: "#26303C",
    },

    areaMenu: {
        paddingHorizontal: 16,
        paddingBottom: 18,
    },

    menuNavegacao: {
        minHeight: 69,
        backgroundColor: "#FFF",
        borderRadius: 17,
        paddingHorizontal: 7,
        paddingVertical: 8,
        marginTop: 16,
        marginBottom: 19,
        borderWidth: 1,
        borderColor: "#F1E7E9",
        flexDirection: "row",
        justifyContent: "space-around",
        alignItems: "center",
    },

    iconeMenu: {
        width: 58,
        height: 58,
        borderRadius: 29,
        alignItems: "center",
        justifyContent: "center",
    },

    iconeMenuSelecionado: {
        backgroundColor: "#FFF0F2",
    },

    linha: {
        height: 1,
        backgroundColor: "#E4E6EA",
        marginHorizontal: 12,
        marginBottom: 20,
    },

    estatisticas: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#FFFFFF",
        borderRadius: 18,
        paddingVertical: 14,
        marginBottom: 22,
        elevation: 3,
        shadowColor: "#000",
        shadowOpacity: 0.08,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 4 },
    },
    estatDivisor: { width: 1, height: 38, backgroundColor: "rgba(255,255,255,0.28)" },
    estatistica: { flex: 1, alignItems: "center", paddingHorizontal: 4 },
    estatisticaIconeNovo: {
        width: 30,
        height: 30,
        borderRadius: 15,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#FFF0F2",
    },
    estatisticaConteudoNovo: { flex: 1, minWidth: 0 },
    divisor: { display: "none" },
    numero: {
        fontSize: 19,
        fontWeight: "800",
        color: "#B01013",
        letterSpacing: -0.5,
        marginTop: 6,
    },
    label: {
        fontSize: 10,
        color: "#666666",
        marginTop: 1,
        textAlign: "center",
        fontWeight: "600",
    },
    postsSecaoNova: { backgroundColor: "#FFF", borderRadius: 20, padding: 15, borderWidth: 1, borderColor: "#F0E1E3", marginBottom: 24 },
    postsCabecalhoNovo: { flexDirection: "row", alignItems: "center", marginBottom: 17, gap: 12 },
    postsTituloNovo: { fontSize: 19, fontWeight: "800", color: "#1C2433" },
    postsLegendaNova: { fontSize: 12, color: "#697386", marginTop: 4 },
    postsBuscaNova: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "#FAF8F9", borderWidth: 1, borderColor: "#EADFE1", borderRadius: 14, paddingHorizontal: 13, marginBottom: 18, minHeight: 48 },
    postsBuscaInputNova: { flex: 1, color: "#1C2433", fontSize: 13, paddingVertical: 10 },
    postsVazioNovo: { alignItems: "center", padding: 28, gap: 8 },
    postsItemNovo: { backgroundColor: "#FFF", borderWidth: 1, borderColor: "#F0E1E3", borderRadius: 18, padding: 12, marginBottom: 16 },
    postsItemTopoNovo: { flexDirection: "row", alignItems: "center", gap: 9, marginBottom: 12 },
    postsItemIconeNovo: { width: 35, height: 35, borderRadius: 18, backgroundColor: "#FDECEF", alignItems: "center", justifyContent: "center" },
    postsAutorNovo: { color: "#1C2433", fontSize: 13, fontWeight: "800" },
    postsMaisNovo: { padding: 8 },
    postsMenuNovo: { alignSelf: "flex-end", backgroundColor: "#FFF", borderWidth: 1, borderColor: "#EADFE1", borderRadius: 12, padding: 4, marginBottom: 12, minWidth: 185, elevation: 3 },
    postsMenuOpcaoNova: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 12, paddingHorizontal: 10 },
    postsMenuTextoNovo: { fontSize: 13, fontWeight: "600", color: "#26303C" },
    postEdicaoOverlayNova: { flex: 1, backgroundColor: "#0008" },
    postEdicaoScrollNova: { flexGrow: 1, justifyContent: "center", padding: 18 },
    postEdicaoCartaoNovo: { backgroundColor: "#FFF", padding: 20, borderRadius: 20 },

    tituloLinha: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 14,
    },

    titulo: {
        fontSize: 17,
        fontWeight: "600",
        color: "#26303C",
        flex: 1,
    },

    verTodos: {
        minHeight: 40,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        paddingVertical: 6,
        paddingHorizontal: 8,
    },

    textoVerTodos: {
        fontSize: 12,
        color: "#26303C",
        marginRight: 5,
        fontWeight: "600",
    },

    destaques: {
        marginBottom: 32,
    },

    cardPost: {
        width: 230,
        backgroundColor: "#FFF",
        borderRadius: 18,
        marginRight: 15,
        overflow: "hidden",
        elevation: 2,
        shadowColor: "#000",
        shadowOffset: {
            width: 0,
            height: 1,
        },
        shadowOpacity: 0.08,
        shadowRadius: 3,
    },

    imagemPost: {
        width: "100%",
        height: 160,
        backgroundColor: "#D0D0D0",
    },

    imagemPostSemImagem: {
        width: "100%",
        height: 160,
        backgroundColor: "#D0D0D0",
        alignItems: "center",
        justifyContent: "center",
    },

    conteudoPost: {
        padding: 12,
    },

    tituloPost: {
        fontSize: 14,
        fontWeight: "600",
        color: "#26303C",
        lineHeight: 19,
    },

    descricaoPost: {
        fontSize: 12,
        color: "#666",
        marginTop: 5,
        lineHeight: 17,
    },

    semPosts: {
        height: 170,
        borderRadius: 15,
        backgroundColor: "#E7E5D8",
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 32,
    },

    semPostsGrande: {
        alignItems: "center",
        justifyContent: "center",
        paddingVertical: 50,
    },

    semPostsTexto: {
        marginTop: 10,
        fontSize: 14,
        color: "#777",
    },

    contadorPosts: {
        fontSize: 13,
        color: "#777",
        fontWeight: "500",
    },

    postCompleto: {
        backgroundColor: "#FFF",
        borderRadius: 18,
        overflow: "hidden",
        marginBottom: 18,
        elevation: 2,
        shadowColor: "#000",
        shadowOffset: {
            width: 0,
            height: 1,
        },
        shadowOpacity: 0.07,
        shadowRadius: 3,
    },

    imagemPostCompleta: {
        width: "100%",
        height: 210,
        backgroundColor: "#D0D0D0",
    },

    imagemPostCompletaSemImagem: {
        width: "100%",
        height: 210,
        backgroundColor: "#D0D0D0",
        alignItems: "center",
        justifyContent: "center",
    },

    postTexto: {
        padding: 15,
    },

    tituloPostCompleto: {
        fontSize: 18,
        fontWeight: "600",
        color: "#26303C",
    },

    descricaoPostCompleta: {
        fontSize: 14,
        color: "#555",
        marginTop: 8,
        lineHeight: 20,
    },

    carregando: {
        alignSelf: "stretch",
        paddingVertical: 10,
    },

    carregandoTexto: {
        fontSize: 13,
        color: "#697386",
        fontWeight: "600",
    },

    cardAvaliacao: {
        minHeight: 85,
        backgroundColor: "#FFF",
        borderRadius: 42,
        marginHorizontal: -4,
        marginBottom: 14,
        paddingHorizontal: 15,
        paddingVertical: 12,
        flexDirection: "row",
        alignItems: "center",
        shadowColor: "#000",
        shadowOffset: {
            width: 0,
            height: 1,
        },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 1,
    },

    avatarCliente: {
        width: 56,
        height: 56,
        borderRadius: 30,
        backgroundColor: "#D6D6D6",
        alignItems: "center",
        justifyContent: "center",
    },

    dadosAvaliacao: {
        flex: 1,
        marginLeft: 14,
    },

    nomeCliente: {
        fontSize: 15,
        fontWeight: "600",
        color: "#26303C",
    },

    estrelas: {
        flexDirection: "row",
        marginTop: 4,
        gap: 2,
    },

    tituloAvaliacao: {
        fontSize: 13,
        color: "#555",
        marginTop: 5,
    },

    nota: {
        fontSize: 16,
        fontWeight: "600",
        color: "#555",
        marginRight: 8,
    },

    semAvaliacoesContainer: {
        alignItems: "center",
        paddingVertical: 35,
    },

    semAvaliacoes: {
        textAlign: "center",
        fontSize: 15,
        color: "#555",
        marginTop: 10,
    },

    botaoVerMais: {
        backgroundColor: "#FFF7F8",
        borderWidth: 1,
        borderColor: "#F0DADD",
        borderRadius: 16,
        minHeight: 48,
        paddingHorizontal: 16,
        marginHorizontal: 0,
        marginTop: 8,
        marginBottom: 22,
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
    },

    botaoVerMaisTexto: {
        fontSize: 14,
        fontWeight: "600",
        color: "#26303C",
        marginRight: 8,
    },

    conteudoAba: {
        alignItems: "center",
        paddingVertical: 50,
    },

    tituloAba: {
        fontSize: 22,
        fontWeight: "600",
        color: "#26303C",
        marginBottom: 10,
    },

    textoAba: {
        fontSize: 15,
        color: "#555",
        textAlign: "center",
    },

    infoOrganizacao: {
        marginTop: 25,
        backgroundColor: "#FFFFFF",
        borderRadius: 20,
        padding: 20,
        width: "100%",
    },

    infoOrganizacaoTexto: {
        fontSize: 15,
        color: "#26303C",
        marginBottom: 8,
    },

    mediaContainer: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#FFFFFF",
        borderRadius: 20,
        paddingHorizontal: 12,
        paddingVertical: 8,
        marginLeft: 10,
    },

    mediaTexto: {
        fontSize: 14,
        fontWeight: "600",
        color: "#26303C",
        marginLeft: 5,
    },

    resumoAvaliacoes: {
        alignItems: "center",
        paddingVertical: 20,
        marginBottom: 20,
    },

    resumoTexto: {
        fontSize: 13,
        color: "#777",
    },
});
