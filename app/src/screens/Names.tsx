import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { aspect, money, NAME_DESIGNS, NAME_PRICE } from '../catalog';
import { Check, ChevronDown, ZoomIn } from '../icons';
import { useLive, useNav, useVisibleDesigns } from '../store';
import { C, F, R, S, T } from '../theme';
import { Art, Brush, Button, Field, tap } from '../ui';
import { useNamePick } from './Detail';

/** Name tattoos: pick one of the Dad designs from the dropdown, add the name and an optional date, request it. */
export default function Names() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const nav = useNav();
  const visible = useVisibleDesigns();
  const choices = [...NAME_DESIGNS, ...visible.filter((d) => d.collection === 'name' && !NAME_DESIGNS.includes(d))].filter((d) => visible.includes(d));
  const [pick, setPick] = useState(choices[0]?.id ?? '');
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [date, setDate] = useState('');
  const bookingOpen = useLive((s) => s.settings?.booking_open !== false);
  useEffect(() => { if (useNamePick.value) { setPick(useNamePick.value); useNamePick.set(null); } }, []);
  const d = choices.find((x) => x.id === pick) ?? choices[0];
  if (!d) return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  const w = width - S.l * 2;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: insets.top + S.s, paddingHorizontal: S.l, paddingBottom: 150, gap: S.l }}>
      <View style={{ gap: 2 }}>
        <Text style={T.title} accessibilityRole="header">Names</Text>
        <Brush size={30}>For Dad</Brush>
        {NAME_PRICE && <Text style={T.sub}>{NAME_PRICE.service}: <Text style={{ color: C.lime, fontFamily: F.bold }}>{money(NAME_PRICE)}</Text> on the flyer. The artist confirms the final quote.</Text>}
      </View>

      {/* dropdown */}
      <View style={{ gap: 6 }}>
        <Text style={T.label}>Design</Text>
        <Pressable onPress={() => { tap(); setOpen(!open); }} style={[st.select, open && { borderColor: C.lime }]} accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={`Design: ${d.title}`}>
          <Text style={st.selectText}>{d.title}</Text>
          <Text style={st.selectId}>#{d.id}</Text>
          <ChevronDown color={C.white} size={20} style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }} />
        </Pressable>
        {open && (
          <View style={st.menu}>
            {choices.map((c, i) => (
              <Pressable key={c.id} onPress={() => { tap(); setPick(c.id); setOpen(false); }} style={[st.option, i > 0 && st.optionLine]} accessibilityRole="menuitem" accessibilityState={{ selected: c.id === d.id }}>
                <View style={st.optThumb}><Art design={c} size="thumb" /></View>
                <View style={{ flex: 1 }}>
                  <Text style={T.strong}>{c.title}</Text>
                  <Text style={T.caption}>#{c.id}</Text>
                </View>
                {c.id === d.id && <Check color={C.lime} size={20} />}
              </Pressable>
            ))}
          </View>
        )}
      </View>

      <Pressable onPress={() => { tap(); nav.setZoom({ design: d, stencil: false }); }} accessibilityRole="button" accessibilityLabel="Open full screen and zoom">
        <View style={[st.paper, { height: Math.min(w / (d.remote ? 1.4 : aspect(d.shaded_image)), w * 1.1) }]}><Art design={d} /></View>
        <View style={st.zoomHint}><ZoomIn color={C.black} size={16} /></View>
      </Pressable>
      <Text style={T.caption}>“Name” and the date on the design are placeholders. Yours gets lettered in this style.</Text>

      <Field label="Name to tattoo" value={name} onChangeText={setName} placeholder="Exactly how it should read" maxLength={40} autoCapitalize="words" />
      <Field label="Date (optional)" value={date} onChangeText={setDate} placeholder="Like 04-12-1971" maxLength={20} keyboardType="numbers-and-punctuation" />
      {!!name.trim() && (
        <View style={st.preview}>
          <Text style={T.label}>Your request</Text>
          <Text style={st.previewName}>{name.trim()}</Text>
          {!!date.trim() && <Text style={st.previewDate}>{date.trim()}</Text>}
          <Text style={T.caption}>in “{d.title}”</Text>
        </View>
      )}

      <Button title="Request this name tattoo" disabled={!name.trim() || !bookingOpen}
        onPress={() => nav.startBooking({ kind: 'name', design: d, nameText: name.trim(), nameDate: date.trim() })} />
      {!bookingOpen && <Text style={T.caption}>Booking requests are paused right now. Reach out by phone or Instagram.</Text>}
    </ScrollView>
  );
}

const st = StyleSheet.create({
  select: { minHeight: 56, borderRadius: R.m, borderWidth: 1, borderColor: C.lineStrong, backgroundColor: C.raised, paddingHorizontal: S.l, flexDirection: 'row', alignItems: 'center', gap: S.s },
  selectText: { flex: 1, fontFamily: F.bold, fontSize: 17, color: C.white },
  selectId: { fontFamily: F.semibold, fontSize: 13, color: C.lime },
  menu: { borderRadius: R.m, borderWidth: 1, borderColor: C.lineStrong, backgroundColor: C.surface, overflow: 'hidden' },
  option: { flexDirection: 'row', alignItems: 'center', gap: S.m, padding: S.m, minHeight: 64 },
  optionLine: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.line },
  optThumb: { width: 72, height: 48, borderRadius: 8, backgroundColor: C.paper, overflow: 'hidden', padding: 2 },
  paper: { backgroundColor: C.paper, borderRadius: R.xl, overflow: 'hidden', padding: 8 },
  zoomHint: { position: 'absolute', bottom: 12, right: 12, width: 34, height: 34, borderRadius: 17, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' },
  preview: { borderRadius: R.l, borderWidth: 1, borderColor: C.lime, padding: S.l, gap: 4, backgroundColor: 'rgba(182,255,46,0.06)' },
  previewName: { fontFamily: F.brush, fontSize: 40, lineHeight: 48, color: C.white },
  previewDate: { fontFamily: F.display, fontSize: 20, color: C.lime, letterSpacing: 1 },
});
