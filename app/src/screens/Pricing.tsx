import { Image } from 'expo-image';
import { useState } from 'react';
import { Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BRAND } from '../art';
import { CATALOG, CONTACT, igUrl, money, PRICES, smsUrl, telUrl } from '../catalog';
import { Instagram, MapPin, MessageSquare, Phone, X } from '../icons';
import { useLive, useNav } from '../store';
import { C, F, R, S, T } from '../theme';
import { Brush, Button, Chrome, tap } from '../ui';

/** Prices exactly as on the Return of the Scratch flyer. Nothing here is invented: policies show only once the artist sets them. */
export default function Pricing() {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const nav = useNav();
  const settings = useLive((s) => s.settings);
  const [flyer, setFlyer] = useState(false);
  const fm = CATALOG.image_metadata['branding/return-of-the-scratch-flyer.webp'] ?? { width: 1122, height: 1402 };
  const policies = [
    { label: 'Deposit', text: settings?.deposit_policy },
    { label: 'Booking policy', text: settings?.booking_policy },
    { label: 'Hours', text: settings?.hours },
  ].filter((p) => p.text?.trim());

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingTop: insets.top + S.s, paddingHorizontal: S.l, paddingBottom: 150, gap: S.l }}>
      <View style={{ gap: 2 }}>
        <Text style={T.title} accessibilityRole="header">Pricing</Text>
        <Brush size={30}>Return of the Scratch</Brush>
      </View>

      <Chrome radius={R.xl} inner={{ paddingVertical: S.s }}>
        {PRICES.map((p, i) => (
          <View key={p.service} style={[st.row, i > 0 && st.line]}>
            <Text style={st.service}>{p.service}</Text>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={st.price}>{money(p)}</Text>
              {p.starting_at && <Text style={st.vary}>Prices may vary</Text>}
            </View>
          </View>
        ))}
      </Chrome>
      <Text style={T.caption}>Flyer prices are a guide. Your final quote and appointment are set by the artist after he reviews your request.</Text>

      <Button title="Request a quote" onPress={() => nav.startBooking({ kind: 'custom' })} disabled={settings?.booking_open === false} />

      {policies.length > 0 ? (
        <View style={st.card}>
          {policies.map((p) => (
            <View key={p.label} style={{ gap: 4 }}>
              <Text style={T.label}>{p.label}</Text>
              <Text style={T.body}>{p.text}</Text>
            </View>
          ))}
        </View>
      ) : (
        <View style={st.card}>
          <Text style={T.strong}>Deposits, hours and policies</Text>
          <Text style={T.sub}>Not posted yet. The artist covers these with you when he confirms your appointment.</Text>
        </View>
      )}

      <Pressable onPress={() => { tap(); setFlyer(true); }} style={({ pressed }) => [st.flyer, pressed && { opacity: 0.9 }]} accessibilityRole="button" accessibilityLabel="Open the pricing flyer">
        <Image source={BRAND.flyer} style={{ width: '100%', aspectRatio: fm.width / fm.height }} contentFit="contain" />
      </Pressable>

      <View style={{ gap: S.s }}>
        <View style={st.loc}><MapPin color={C.lime} size={16} /><Text style={T.strong}>{CONTACT.location}</Text><Text style={T.sub}>· {CONTACT.travel}</Text></View>
        <View style={{ flexDirection: 'row', gap: S.s }}>
          <Contact label={CONTACT.instagram} icon={<Instagram color={C.white} size={18} />} url={igUrl()} />
          <Contact label={CONTACT.phone} icon={<Phone color={C.white} size={18} />} url={telUrl()} />
          <Contact label="Text" icon={<MessageSquare color={C.white} size={18} />} url={smsUrl()} />
        </View>
      </View>

      <Modal visible={flyer} transparent animationType="fade" onRequestClose={() => setFlyer(false)}>
        <View style={{ flex: 1, backgroundColor: '#000' }}>
          <ScrollView maximumZoomScale={5} minimumZoomScale={1} centerContent contentContainerStyle={{ width, height, alignItems: 'center', justifyContent: 'center' }}>
            <Image source={BRAND.flyer} style={{ width, height: height * 0.9 }} contentFit="contain" />
          </ScrollView>
          <Pressable onPress={() => setFlyer(false)} style={[st.close, { top: insets.top + S.s }]} accessibilityLabel="Close flyer"><X color={C.white} size={22} /></Pressable>
        </View>
      </Modal>
    </ScrollView>
  );
}

function Contact({ label, icon, url }: { label: string; icon: React.ReactNode; url: string }) {
  return (
    <Pressable onPress={() => { tap(); Linking.openURL(url); }} style={({ pressed }) => [st.contact, pressed && { transform: [{ scale: 0.97 }] }]} accessibilityRole="link" accessibilityLabel={label}>
      {icon}<Text style={st.contactText} numberOfLines={1} adjustsFontSizeToFit>{label}</Text>
    </Pressable>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: S.l, minHeight: 60, gap: S.m },
  line: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.line },
  service: { flex: 1, fontFamily: F.display, fontSize: 20, color: C.white, textTransform: 'uppercase', letterSpacing: 0.5 },
  price: { fontFamily: F.display, fontSize: 28, color: C.lime },
  vary: { fontFamily: F.semibold, fontSize: 11, color: C.dim, textTransform: 'uppercase', letterSpacing: 0.5 },
  card: { backgroundColor: C.surface, borderRadius: R.l, borderWidth: 1, borderColor: C.line, padding: S.l, gap: S.m },
  flyer: { borderRadius: R.xl, overflow: 'hidden', borderWidth: 1, borderColor: C.line },
  loc: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  contact: { flex: 1, height: 48, borderRadius: R.pill, borderWidth: 1, borderColor: C.lineStrong, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: S.s },
  contactText: { fontFamily: F.semibold, fontSize: 14, color: C.white, flexShrink: 1 },
  close: { position: 'absolute', left: S.l, width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(20,20,20,0.85)', alignItems: 'center', justifyContent: 'center' },
});
