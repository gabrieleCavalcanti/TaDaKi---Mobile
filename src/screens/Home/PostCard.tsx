import { useEffect, useRef, useState } from "react";
import {
  Animated,
  Image,
  Platform,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { imageUrl } from "../../api/api";
import { colors, styles as s } from "./styles";
import { Reveal } from "./motion";
import { postDateLabel } from "./model";
import type { Post } from "./model";
export default function PostCard({
  post,
  liked,
  count,
  favorite,
  canFavorite,
  favoriteError,
  pendingLike,
  pendingFavorite,
  reduced,
  visible = true,
  onLike,
  onFavorite,
  onProfile,
  onImage,
}: {
  post: Post;
  liked: boolean;
  count?: number;
  favorite: boolean;
  canFavorite: boolean;
  favoriteError?: string;
  pendingLike: boolean;
  pendingFavorite: boolean;
  reduced: boolean;
  visible?: boolean;
  onLike: () => void;
  onFavorite: () => void;
  onProfile: () => void;
  onImage: () => void;
}) {
  const [failed, setFailed] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const imageOpacity = useRef(new Animated.Value(1)).current;
  const imageAnimation = useRef<Animated.CompositeAnimation | null>(null);
  useEffect(() => {
    if (reduced) { imageAnimation.current?.stop(); imageOpacity.setValue(1); }
    return () => imageAnimation.current?.stop();
  }, [reduced, imageOpacity]);
  const animateImage = () => {
    if (reduced) return;
    imageAnimation.current?.stop();
    imageOpacity.setValue(0.45);
    imageAnimation.current = Animated.timing(imageOpacity, { toValue: 1, duration: 380, useNativeDriver: Platform.OS !== "web" });
    imageAnimation.current.start();
  };
  const heartScale = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (reduced) {
      heartScale.setValue(1);
      return;
    }
    const animation = Animated.sequence([
      Animated.timing(heartScale, {
        toValue: liked ? 1.32 : 0.88,
        duration: 150,
        useNativeDriver: Platform.OS !== "web",
      }),
      Animated.timing(heartScale, {
        toValue: 1,
        duration: 130,
        useNativeDriver: Platform.OS !== "web",
      }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [liked, reduced, heartScale]);
  return (
    <Reveal reduced={reduced} visible={visible}>
      <View style={s.card}>
        <View style={s.cardHeader}>
          <TouchableOpacity
            style={s.orgButton}
            disabled={!post.id_pessoa_organizacao}
            onPress={onProfile}
            accessibilityRole="button"
            accessibilityLabel={`Abrir perfil de ${post.nome_organizacao}`}
          >
            <View style={s.avatar}>
              {post.foto_organizacao && !avatarFailed ? (
                <Image source={{ uri: imageUrl(post.foto_organizacao) }} style={s.avatarImage} onError={() => setAvatarFailed(true)} />
              ) : (
                <Text style={s.avatarText}>
                  {post.nome_organizacao?.charAt(0) || "T"}
                </Text>
              )}
            </View>
            <View style={{flex:1,gap:3}}><Text style={s.orgName} numberOfLines={1}>{post.nome_organizacao}</Text><Text style={{color:colors.muted,fontSize:12}}>{postDateLabel(post)}</Text><View style={{flexDirection:"row",alignItems:"center",gap:4}}><Ionicons name="location-outline" size={12} color={colors.muted}/><Text numberOfLines={1} style={{color:colors.muted,fontSize:11}}>{post.descricao_categoria || "Negócio local"}</Text></View></View>
          </TouchableOpacity>
          {/* Categoria e favorito ficam juntos. */}
          <View style={s.postHeaderActions}>
            <View style={s.category}>
              <Ionicons name="pricetag-outline" size={12} color={colors.muted} /><Text style={s.categoryText} numberOfLines={1}>{post.descricao_categoria}</Text>
            </View>
            {canFavorite && (
              <TouchableOpacity
                style={[s.social, s.favoriteAction, favorite && s.favoriteSelected, pendingFavorite && { opacity: 0.5 }]}
                onPress={onFavorite}
                hitSlop={4}
                disabled={pendingFavorite}
                accessibilityRole="button"
                accessibilityState={{ selected: favorite, disabled: pendingFavorite }}
                accessibilityLabel={favorite ? "Remover organização dos favoritos" : "Favoritar organização"}
              >
                <Ionicons name={favorite ? "star" : "star-outline"} size={16} color={favorite ? colors.brand : colors.ink} />
                <Text style={s.socialText}>{pendingFavorite ? "Salvando…" : favorite ? "Favoritada" : "Favoritar"}</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
        {canFavorite && favoriteError ? <Text style={s.error} accessibilityRole="alert">{favoriteError}</Text> : null}
        <TouchableOpacity
          style={s.media}
          onPress={onImage}
          disabled={!post.vincularImagem || failed}
          activeOpacity={0.92}
          accessibilityRole="button"
          accessibilityLabel={`Ampliar foto de ${post.titulo}`}
        >
          {post.vincularImagem && !failed ? (
            <Animated.Image source={{ uri: imageUrl(post.vincularImagem) }} style={[s.mediaImage, { opacity: imageOpacity }]} resizeMode="cover" onLoad={animateImage} onError={() => setFailed(true)} />
          ) : (
            <>
              <Ionicons name="image-outline" size={35} color={colors.muted} />
              <Text style={s.helper}>Imagem indisponível</Text>
            </>
          )}
        </TouchableOpacity>
        <View style={s.footer}>
          <View style={s.socialRow}>
            <TouchableOpacity
              style={s.social}
              onPress={onLike}
              disabled={pendingLike}
              accessibilityRole="button"
              accessibilityState={{ selected: liked, disabled: pendingLike }}
              accessibilityLabel={
                liked
                  ? `Remover curtida de ${post.titulo}`
                  : `Curtir ${post.titulo}`
              }
            >
              <Animated.View style={{ transform: [{ scale: heartScale }] }}>
                <Ionicons name={liked ? "heart" : "heart-outline"} size={24} color={liked ? colors.brand : colors.ink} />
              </Animated.View>
              <Text style={[s.socialText, liked && { color: colors.brand }]}>
                {count === undefined
                  ? liked
                    ? "Curtido"
                    : "Curtir"
                  : `${count} ${count === 1 ? "curtida" : "curtidas"}`}
              </Text>
            </TouchableOpacity>
          </View>
          <Text style={s.postTitle}>{post.titulo}</Text>
          {post.descricao && (
            <>
              <Text style={s.description} numberOfLines={ expanded || post.descricao.length <= 160 ? undefined : 3 }>
                {post.descricao}
              </Text>
              {post.descricao.length > 160 && (
                <TouchableOpacity onPress={() => setExpanded(!expanded)}>
                  <Text style={s.textButton}>
                    {expanded ? "Mostrar menos" : "Ver descrição completa"}
                  </Text>
                </TouchableOpacity>
              )}
            </>
          )}
          <TouchableOpacity style={s.businessLink} accessibilityRole="button" accessibilityLabel={`Conhecer organização ${post.nome_organizacao}`} disabled={!post.id_pessoa_organizacao} onPress={onProfile}>
            <Ionicons name="storefront-outline" size={17} color="white" /><Text style={s.businessLinkText}>Conhecer organização</Text>
            <Ionicons name="arrow-forward-outline" size={17} color="white" />
          </TouchableOpacity>
        </View>
      </View>
    </Reveal>
  );
}
