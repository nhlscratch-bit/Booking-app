import { Image } from 'expo-image';
import { Heart, Instagram, MapPin, MessageSquare, Phone, User } from '../icons';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BRAND } from '../art';
import { aspect, CATEGORIES, CONTACT, igUrl, NAME_DESIGNS, smsUrl, telUrl } from '../catalog';
import { useLive, useLocal, useNav, useVisibleDesigns } from '../store';
import { C, F, R, S, T } from '../theme';
import { Art, Brush, Button, Chrome, tap } from '../ui';

export default function Home() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const nav = useNav();
  const all = useVisibleDesigns();
  const { overrides, settings } = useLive();
  const favs = useLocal((s) => s.favorites.length);
  const signature = all.filter((d) => d.collection === 'signature');
  const featured = signature.filter((d) => overrides[d.id]?.featured);
  const spotlight = (featured.length ? featured : signature).slice(0, 8);
  const cardW = Math.min(width * 0.58, 260);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingTop: insets.top + S.s, paddingBottom: 140 }}>
      {/* brand */}
      <View style={[st.pad, st.top]}>
        <View style={st.sticker}><Image source={BRAND.logo} style={{ width: '100%', height: '100%' }} contentFit="contain" accessibilityLabel="Scratch Ink logo" /></View>
        <View style={{ flex: 1 }}>
          <Text style={st.word} accessibilityRole="header">SCRATCH</Text>
          <Brush size={30}>INK</Brush>
        </View>
        <Pressable onPress={() => { tap(); nav.go('me'); }} style={st.me} accessibilityRole="button" accessibilityLabel={`Your favorites and requests${favs ? `, ${favs} saved` : ''}`}>
          <User color={C.white} size={20} />
          {favs > 0 && <View style={st.dot} />}
        </Pressable>
      </View>
      <Text style={[st.pad, st.tagline]}>Tattoo · Art · Custom work</Text>

      {/* hero call */}
      <View style={[st.pad, { marginTop: S.xl, gap: S.m }]}>
        <Text style={T.hero}>Original flash.{'\n'}Built to wear.</Text>
        <Text style={T.sub}>{signature.length} signature designs and {NAME_DESIGNS.length} name pieces, drawn in-house. Pick one, or bring your own idea.</Text>
        <View style={{ flexDirection: 'row', gap: S.s, marginTop: S.s }}>
          <Button title="Book a session" onPress={() => nav.startBooking({ kind: 'custom' })} style={{ flex: 1 }} disabled={settings?.booking_open === false} />
          <Button title="See the work" kind="chrome" onPress={() => nav.go('gallery')} style={{ flex: 1 }} />
        </View>
        {settings?.booking_open === false && <Text style={T.caption}>Booking requests are paused right now. Reach out by phone or Instagram.</Text>}
      </View>

      {/* spotlight wall */}
      <View style={[st.pad, st.secHead]}>
        <Brush size={28}>{featured.length ? 'Featured' : 'Fresh off the wall'}</Brush>
        <Pressable onPress={() => nav.go('gallery')} hitSlop={10}><Text style={st.link}>All designs</Text></Pressable>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} decelerationRate="fast" snapToInterval={cardW + S.m}
        contentContainerStyle={{ paddingHorizontal: S.l, gap: S.m }}>
        {spotlight.map((d) => (
          <Pressable key={d.id} onPress={() => { tap(); nav.open(d.id); }} style={({ pressed }) => [{ width: cardW }, pressed && { transform: [{ scale: 0.98 }] }]}
            accessibilityRole="button" accessibilityLabel={`${d.title}, design ${d.id}`}>
            <View style={[st.paper, { height: cardW / Math.max(0.55, Math.min(1, aspect(d.shaded_image))) }]}><Art design={d} size="thumb" /></View>
            <Text style={st.cardTitle} numberOfLines={1}>{d.title}</Text>
            <Text style={T.caption} numberOfLines={1}>#{d.id} · {d.categories.join(' / ')}</Text>
          </Pressable>
        ))}
      </ScrollView>

      {/* vibes */}
      <View style={[st.pad, st.secHead]}><Brush size={28}>Find your vibe</Brush></View>
      <View style={[st.pad, st.vibes]}>
        {CATEGORIES.map((c) => {
          const n = signature.filter((d) => d.categories.includes(c)).length;
          return (
            <Pressable key={c} onPress={() => { tap(); useGalleryFilter.set(c); nav.go('gallery'); }} style={({ pressed }) => [st.vibe, pressed && { transform: [{ scale: 0.97 }] }]} accessibilityRole="button">
              <Text style={st.vibeText} numberOfLines={2}>{c}</Text>
              <Text style={st.vibeN}>{n}</Text>
            </Pressable>
          );
        })}
      </View>

      {/* names */}
      <Pressable onPress={() => { tap(); nav.go('names'); }} style={({ pressed }) => [st.pad, { marginTop: S.xxl }, pressed && { opacity: 0.9 }]} accessibilityRole="button">
        <Chrome radius={R.xl} inner={{ padding: S.l, flexDirection: 'row', alignItems: 'center', gap: S.l }}>
          <View style={[st.paper, { width: 108, height: 72, borderRadius: R.m }]}>{NAME_DESIGNS[0] && <Art design={NAME_DESIGNS[0]} size="thumb" />}</View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={T.heading}>Names for Dad</Text>
            <Text style={T.caption}>{NAME_DESIGNS.length} designs, your name and date</Text>
          </View>
          <Heart color={C.lime} size={20} />
        </Chrome>
      </Pressable>

      {/* contact */}
      <View style={[st.pad, { marginTop: S.xxl, gap: S.m }]}>
        <View style={st.locRow}><MapPin color={C.lime} size={16} /><Text style={T.strong}>{CONTACT.location}</Text><Text style={T.sub}>· {CONTACT.travel}</Text></View>
        <View style={{ flexDirection: 'row', gap: S.s }}>
          <Contact icon={<Instagram color={C.white} size={18} />} label={CONTACT.instagram} onPress={() => Linking.openURL(igUrl())} />
          <Contact icon={<Phone color={C.white} size={18} />} label="Call" onPress={() => Linking.openURL(telUrl())} />
          <Contact icon={<MessageSquare color={C.white} size={18} />} label="Text" onPress={() => Linking.openURL(smsUrl())} />
        </View>
        <Text style={T.caption}>Every design here is an available concept drawn by Scratch Ink, not a photo of a healed tattoo.</Text>
      </View>
    </ScrollView>
  );
}

function Contact({ icon, label, onPress }: { icon: React.ReactNode; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={() => { tap(); onPress(); }} style={({ pressed }) => [st.contact, pressed && { transform: [{ scale: 0.97 }] }]} accessibilityRole="link" accessibilityLabel={label}>
      {icon}<Text style={st.contactText} numberOfLines={1}>{label}</Text>
    </Pressable>
  );
}

// Lets Home open the gallery already filtered to a category.
export const useGalleryFilter = { value: null as string | null, set(v: string | null) { this.value = v; } };

const st = StyleSheet.create({
  pad: { paddingHorizontal: S.l },
  top: { flexDirection: 'row', alignItems: 'center', gap: S.m },
  sticker: { width: 64, height: 64, borderRadius: 18, backgroundColor: C.paper, overflow: 'hidden', boxShadow: `0 0 0 2px ${C.lime}, 0 0 24px ${C.limeGlow}` },
  word: { fontFamily: F.display, fontSize: 30, lineHeight: 32, color: C.white, letterSpacing: 3 },
  tagline: { ...T.label, color: C.dim, marginTop: S.s, letterSpacing: 2, textTransform: 'uppercase' },
  me: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: C.lineStrong, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', top: 9, right: 9, width: 8, height: 8, borderRadius: 4, backgroundColor: C.lime },
  secHead: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: S.xxl, marginBottom: S.m },
  link: { fontFamily: F.semibold, fontSize: 15, color: C.lime },
  paper: { backgroundColor: C.paper, borderRadius: R.l, overflow: 'hidden', padding: 6 },
  cardTitle: { fontFamily: F.bold, fontSize: 16, color: C.white, marginTop: S.s },
  vibes: { flexDirection: 'row', flexWrap: 'wrap', gap: S.s },
  vibe: { width: '48.6%', minHeight: 64, borderRadius: R.m, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, padding: S.m, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: S.s },
  vibeText: { flex: 1, fontFamily: F.semibold, fontSize: 15, color: C.white },
  vibeN: { fontFamily: F.display, fontSize: 20, color: C.lime },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  contact: { flex: 1, height: 48, borderRadius: R.pill, borderWidth: 1, borderColor: C.lineStrong, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: S.s },
  contactText: { fontFamily: F.semibold, fontSize: 14, color: C.white, flexShrink: 1 },
});
