import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { aspect, DESIGNS, NAME_PRICE, money, type Design } from '../catalog';
import { Heart, X, ZoomIn } from '../icons';
import { stencilAllowed, useLive, useLocal, useNav } from '../store';
import { C, F, R, S, T } from '../theme';
import { Art, Button, tap } from '../ui';

/** Shaded / stencil switch. Hidden entirely when there's no approved stencil or the artist keeps stencils private. */
export function StencilSwitch({ design, stencil, onChange }: { design: Design; stencil: boolean; onChange: (v: boolean) => void }) {
  const { settings, overrides } = useLive();
  const artist = useNav((n) => n.artist);
  if (!stencilAllowed(design, settings, overrides, artist)) return null;
  return (
    <View style={st.seg} accessibilityRole="tablist">
      {(['Shaded', 'Stencil'] as const).map((l) => {
        const on = (l === 'Stencil') === stencil;
        return (
          <Pressable key={l} onPress={() => { tap(); onChange(l === 'Stencil'); }} style={[st.segBtn, on && st.segOn]} accessibilityRole="tab" accessibilityState={{ selected: on }}>
            <Text style={[st.segText, on && { color: C.black }]}>{l}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function findDesign(id: string | null): Design | undefined {
  if (!id) return undefined;
  return DESIGNS.find((d) => d.id === id) ?? useLive.getState().extras.find((d) => d.id === id);
}

export default function Detail() {
  const nav = useNav();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const favs = useLocal((s) => s.favorites);
  const toggleFav = useLocal((s) => s.toggleFav);
  const [stencil, setStencil] = useState(false);
  const d = findDesign(nav.detail);
  if (!d) return null;
  const fav = favs.includes(d.id);
  const isName = d.collection === 'name';
  const w = width - S.l * 2;
  const path = stencil && d.stencil_image ? d.stencil_image : d.shaded_image;
  const ratio = d.remote ? 2 / 3 : aspect(path);

  return (
    <Modal visible animationType="slide" presentationStyle="fullScreen" onRequestClose={() => nav.open(null)}>
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        <View style={[st.bar, { paddingTop: insets.top + S.s }]}>
          <Pressable onPress={() => { setStencil(false); nav.open(null); }} style={st.iconBtn} accessibilityLabel="Close"><X color={C.white} size={22} /></Pressable>
          <Text style={st.id}>#{d.id}</Text>
          <Pressable onPress={() => { tap(); toggleFav(d.id); }} style={[st.iconBtn, fav && { backgroundColor: C.lime, borderColor: C.lime }]}
            accessibilityLabel={fav ? 'Remove from favorites' : 'Save to favorites'}>
            <Heart color={fav ? C.black : C.white} fill={fav ? C.black : 'transparent'} size={20} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={{ padding: S.l, paddingBottom: insets.bottom + 110, gap: S.l }}>
          <StencilSwitch design={d} stencil={stencil} onChange={setStencil} />
          <Pressable onPress={() => { tap(); nav.setZoom({ design: d, stencil }); }} accessibilityRole="button" accessibilityLabel="Open full screen and zoom">
            <View style={[st.paper, { width: w, height: Math.min(w / ratio, height * 0.72) }]}>
              <Art design={d} stencil={stencil} />
            </View>
            <View style={st.zoomHint}><ZoomIn color={C.black} size={16} /><Text style={st.zoomText}>Tap to zoom</Text></View>
          </Pressable>

          <View style={{ gap: S.s }}>
            <Text style={T.title}>{d.title}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: S.xs }}>
              {d.categories.map((c) => <View key={c} style={st.tag}><Text style={st.tagText}>{c}</Text></View>)}
            </View>
            {!!d.description && <Text style={T.body}>{d.description}</Text>}
            {isName && NAME_PRICE && <Text style={[T.strong, { color: C.lime }]}>{NAME_PRICE.service}: {money(NAME_PRICE)}</Text>}
            <Text style={T.caption}>Available concept by Scratch Ink, not a photo of a healed tattoo. Final size, placement and price are set with the artist.</Text>
          </View>
        </ScrollView>

        <View style={[st.dock, { paddingBottom: insets.bottom + S.s }]}>
          {isName
            ? <Button title="Put a name on this" onPress={() => { nav.open(null); nav.go('names'); useNamePick.set(d.id); }} />
            : <Button title="Request this design" onPress={() => nav.startBooking({ kind: 'design', design: d })} disabled={useLive.getState().settings?.booking_open === false} />}
        </View>
      </View>
    </Modal>
  );
}

/** Lets the detail view hand a picked name design to the Names screen. */
export const useNamePick = { value: null as string | null, set(v: string | null) { this.value = v; } };

/** Full-screen artwork with pinch zoom (iPhone), shaded/stencil switch, on black. */
export function Zoom() {
  const nav = useNav();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const z = nav.zoom;
  const [stencil, setStencil] = useState(z?.stencil ?? false);
  if (!z) return null;
  return (
    <Modal visible animationType="fade" presentationStyle="overFullScreen" transparent onRequestClose={() => nav.setZoom(null)}>
      <View style={{ flex: 1, backgroundColor: '#000' }}>
        <ScrollView key={String(stencil)} maximumZoomScale={6} minimumZoomScale={1} bouncesZoom centerContent
          showsHorizontalScrollIndicator={false} showsVerticalScrollIndicator={false}
          contentContainerStyle={{ width, height, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width, height: height * 0.86, backgroundColor: C.paper }}>
            <Art design={z.design} stencil={stencil} />
          </View>
        </ScrollView>
        <View style={[st.zoomBar, { top: insets.top + S.s }]}>
          <Pressable onPress={() => nav.setZoom(null)} style={st.iconBtnDark} accessibilityLabel="Close full screen"><X color={C.white} size={22} /></Pressable>
          <View style={{ flex: 1, alignItems: 'center' }}><StencilSwitch design={z.design} stencil={stencil} onChange={setStencil} /></View>
          <View style={{ width: 44 }} />
        </View>
        <Text style={[st.pinch, { bottom: insets.bottom + S.m }]}>Pinch to zoom · {z.design.title}</Text>
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: S.l, paddingBottom: S.s },
  iconBtn: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: C.lineStrong, alignItems: 'center', justifyContent: 'center' },
  iconBtnDark: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(20,20,20,0.85)', alignItems: 'center', justifyContent: 'center' },
  id: { fontFamily: F.display, fontSize: 22, color: C.lime, letterSpacing: 1 },
  paper: { backgroundColor: C.paper, borderRadius: R.xl, overflow: 'hidden', padding: 8, alignSelf: 'center' },
  zoomHint: { position: 'absolute', bottom: 12, right: 12, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: C.lime, borderRadius: R.pill, paddingHorizontal: 10, height: 30 },
  zoomText: { fontFamily: F.bold, fontSize: 13, color: C.black },
  seg: { flexDirection: 'row', alignSelf: 'center', backgroundColor: C.raised, borderRadius: R.pill, padding: 4, borderWidth: 1, borderColor: C.line },
  segBtn: { minWidth: 104, height: 38, borderRadius: R.pill, alignItems: 'center', justifyContent: 'center', paddingHorizontal: S.l },
  segOn: { backgroundColor: C.lime },
  segText: { fontFamily: F.bold, fontSize: 15, color: C.white },
  tag: { borderRadius: R.pill, borderWidth: 1, borderColor: C.lineStrong, paddingHorizontal: 10, paddingVertical: 4 },
  tagText: { fontFamily: F.semibold, fontSize: 13, color: C.white },
  dock: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: S.l, paddingTop: S.m, backgroundColor: 'rgba(5,5,5,0.94)', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.line },
  zoomBar: { position: 'absolute', left: S.l, right: S.l, flexDirection: 'row', alignItems: 'center' },
  pinch: { position: 'absolute', alignSelf: 'center', fontFamily: F.medium, fontSize: 13, color: 'rgba(255,255,255,0.55)' },
});
