import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { aspect, CATEGORIES, type Design } from '../catalog';
import { Heart, Search, X } from '../icons';
import { useLocal, useNav, useVisibleDesigns } from '../store';
import { C, F, R, S, T } from '../theme';
import { Art, Chip, tap } from '../ui';
import { useGalleryFilter } from './Home';

const FAVS = 'Favorites';

export default function Gallery() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const nav = useNav();
  const favorites = useLocal((s) => s.favorites);
  const toggleFav = useLocal((s) => s.toggleFav);
  const all = useVisibleDesigns();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<string | null>(useGalleryFilter.value);
  useEffect(() => { useGalleryFilter.set(null); }, []);

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return all.filter((d) => {
      if (cat === FAVS) { if (!favorites.includes(d.id)) return false; }
      else if (cat === 'Names') { if (d.collection !== 'name') return false; }
      else if (cat) { if (!d.categories.includes(cat)) return false; }
      if (!term) return true;
      return [d.title, d.description, d.id, ...d.categories].join(' ').toLowerCase().includes(term);
    });
  }, [all, q, cat, favorites]);

  // two columns, each card at the art's own proportions so nothing gets cropped
  const colW = (width - S.l * 2 - S.m) / 2;
  const cols: Design[][] = [[], []];
  const heights = [0, 0];
  for (const d of list) { const h = colW / Math.max(0.5, Math.min(1.6, aspect(d.shaded_image))) + 56; const i = heights[0] <= heights[1] ? 0 : 1; cols[i].push(d); heights[i] += h; }

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ paddingTop: insets.top + S.s, paddingHorizontal: S.l, gap: S.m }}>
        <Text style={T.title} accessibilityRole="header">The wall</Text>
        <View style={st.search}>
          <Search color={C.dim} size={18} />
          <TextInput value={q} onChangeText={setQ} placeholder="Search designs, themes, numbers" placeholderTextColor={C.faint} selectionColor={C.lime}
            style={st.searchInput} returnKeyType="search" autoCorrect={false} accessibilityLabel="Search designs" />
          {!!q && <Pressable onPress={() => setQ('')} hitSlop={10} accessibilityLabel="Clear search"><X color={C.dim} size={18} /></Pressable>}
        </View>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, flexShrink: 0, height: 62 }} contentContainerStyle={{ gap: S.s, paddingHorizontal: S.l, alignItems: 'center' }}>
        <Chip label="All" on={!cat} onPress={() => setCat(null)} />
        <Chip label={FAVS} on={cat === FAVS} onPress={() => setCat(cat === FAVS ? null : FAVS)} count={favorites.length || undefined} />
        {CATEGORIES.map((c) => <Chip key={c} label={c} on={cat === c} onPress={() => setCat(cat === c ? null : c)} />)}
        <Chip label="Names" on={cat === 'Names'} onPress={() => setCat(cat === 'Names' ? null : 'Names')} />
      </ScrollView>

      <ScrollView contentContainerStyle={{ paddingHorizontal: S.l, paddingBottom: 140 }} keyboardDismissMode="on-drag">
        <Text style={[T.caption, { marginBottom: S.m }]}>{list.length} design{list.length === 1 ? '' : 's'}{cat ? ` in ${cat}` : ''}{q ? ` matching “${q.trim()}”` : ''}</Text>
        {list.length === 0 && (
          <View style={st.empty}>
            <Text style={T.heading}>{cat === FAVS && !favorites.length ? 'No favorites yet' : 'Nothing matches that'}</Text>
            <Text style={[T.sub, { textAlign: 'center' }]}>{cat === FAVS && !favorites.length ? 'Tap the heart on any design to save it here.' : 'Try another word, or clear the filter.'}</Text>
          </View>
        )}
        <View style={{ flexDirection: 'row', gap: S.m, alignItems: 'flex-start' }}>
          {cols.map((col, i) => (
            <View key={i} style={{ flex: 1, gap: S.l }}>
              {col.map((d) => {
                const fav = favorites.includes(d.id);
                return (
                  <Pressable key={d.id} onPress={() => { tap(); nav.open(d.id); }} style={({ pressed }) => [pressed && { transform: [{ scale: 0.98 }] }]}
                    accessibilityRole="button" accessibilityLabel={`${d.title}, design ${d.id}`}>
                    <View style={[st.paper, { height: colW / Math.max(0.5, Math.min(1.6, aspect(d.shaded_image))) }]}><Art design={d} size="thumb" /></View>
                    <Pressable onPress={() => { tap(); toggleFav(d.id); }} hitSlop={8} style={[st.heart, fav && { backgroundColor: C.lime }]}
                      accessibilityRole="button" accessibilityLabel={fav ? `Remove ${d.title} from favorites` : `Save ${d.title} to favorites`}>
                      <Heart color={fav ? C.black : C.white} fill={fav ? C.black : 'transparent'} size={16} />
                    </Pressable>
                    <Text style={st.title} numberOfLines={2}>{d.title}</Text>
                    <Text style={st.meta} numberOfLines={1}>#{d.id}</Text>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  search: { flexDirection: 'row', alignItems: 'center', gap: S.s, height: 50, borderRadius: R.pill, backgroundColor: C.raised, borderWidth: 1, borderColor: C.line, paddingHorizontal: S.l },
  searchInput: { flex: 1, color: C.white, fontFamily: F.medium, fontSize: 16, height: '100%' },
  paper: { backgroundColor: C.paper, borderRadius: R.l, overflow: 'hidden', padding: 5 },
  heart: { position: 'absolute', top: 8, right: 8, width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(0,0,0,0.72)', alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: F.bold, fontSize: 15, lineHeight: 19, color: C.white, marginTop: S.s },
  meta: { fontFamily: F.semibold, fontSize: 12, color: C.lime, marginTop: 2, letterSpacing: 0.5 },
  empty: { alignItems: 'center', gap: S.s, paddingVertical: S.xxxl },
});
