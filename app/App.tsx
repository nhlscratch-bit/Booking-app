import { Anton_400Regular } from '@expo-google-fonts/anton';
import { Barlow_400Regular, Barlow_500Medium, Barlow_600SemiBold, Barlow_700Bold } from '@expo-google-fonts/barlow';
import { BlurView } from 'expo-blur';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { backendReady, isArtist } from './src/backend';
import { House, LayoutGrid, PenLine, Plus, Tag } from './src/icons';
import Artist from './src/screens/Artist';
import Book from './src/screens/Book';
import Detail, { Zoom } from './src/screens/Detail';
import Gallery from './src/screens/Gallery';
import Home from './src/screens/Home';
import Me from './src/screens/Me';
import Names from './src/screens/Names';
import Pricing from './src/screens/Pricing';
import { useLive, useNav, type Tab } from './src/store';
import { C, F, S } from './src/theme';
import { tap } from './src/ui';

export default function App() {
  const [loaded] = useFonts({
    Dacherry: require('./assets/fonts/Dacherry.ttf'),
    Anton_400Regular, Barlow_400Regular, Barlow_500Medium, Barlow_600SemiBold, Barlow_700Bold,
  });
  if (!loaded) return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  return <SafeAreaProvider><StatusBar style="light" /><Shell /></SafeAreaProvider>;
}

const TABS: { id: Tab; label: string; Icon: typeof House }[] = [
  { id: 'home', label: 'Home', Icon: House },
  { id: 'gallery', label: 'Designs', Icon: LayoutGrid },
  { id: 'names', label: 'Names', Icon: PenLine },
  { id: 'pricing', label: 'Pricing', Icon: Tag },
];

function Shell() {
  const insets = useSafeAreaInsets();
  const nav = useNav();
  const refresh = useLive((s) => s.refresh);
  useEffect(() => {
    refresh();
    if (backendReady()) isArtist().then(nav.setArtist).catch(() => {});
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') refresh(); });
    return () => sub.remove();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const left = TABS.slice(0, 2), right = TABS.slice(2);
  const item = ({ id, label, Icon }: (typeof TABS)[number]) => {
    const on = nav.tab === id;
    return (
      <Pressable key={id} onPress={() => { tap(); nav.go(id); }} style={st.tab} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={label}>
        <Icon color={on ? C.lime : C.dim} size={22} strokeWidth={on ? 2.4 : 2} />
        <Text style={[st.tabText, on && { color: C.lime }]}>{label}</Text>
      </Pressable>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      {nav.tab === 'home' && <Home />}
      {nav.tab === 'gallery' && <Gallery />}
      {nav.tab === 'names' && <Names />}
      {nav.tab === 'pricing' && <Pricing />}
      {nav.tab === 'me' && <Me />}

      <View style={[st.barWrap, { bottom: Math.max(insets.bottom, S.s) }]} pointerEvents="box-none">
        <View style={st.bar}>
          <BlurView intensity={40} tint="dark" style={[StyleSheet.absoluteFill, { borderRadius: 32, overflow: 'hidden' }]} />
          {left.map(item)}
          <Pressable onPress={() => { tap(); nav.startBooking({ kind: 'custom' }); }} style={st.bookWrap} accessibilityRole="button" accessibilityLabel="Book a session">
            <View style={st.book}><Plus color={C.black} size={26} strokeWidth={3} /></View>
            <Text style={[st.tabText, { color: C.lime }]}>Book</Text>
          </Pressable>
          {right.map(item)}
        </View>
      </View>

      {nav.detail && <Detail />}
      {nav.zoom && <Zoom />}
      {nav.book && <Book />}
      {nav.dashboard && <Artist />}
    </View>
  );
}

const st = StyleSheet.create({
  barWrap: { position: 'absolute', left: S.m, right: S.m },
  bar: { flexDirection: 'row', alignItems: 'center', height: 72, borderRadius: 32, backgroundColor: 'rgba(14,14,15,0.86)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)', paddingHorizontal: S.s, boxShadow: '0 10px 30px rgba(0,0,0,0.6)' },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, height: '100%' },
  tabText: { fontFamily: F.semibold, fontSize: 11, color: C.dim, letterSpacing: 0.3 },
  bookWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, marginTop: -26 },
  book: { width: 58, height: 58, borderRadius: 29, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: C.bg, boxShadow: `0 0 24px ${C.limeGlow}` },
});
