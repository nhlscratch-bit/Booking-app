import DateTimePicker from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { backendReady, submitRequest } from '../backend';
import { CONTACT, igUrl, money, PRICES, telUrl } from '../catalog';
import { Calendar, Check, ImagePlus, Plus, X } from '../icons';
import { useLive, useLocal, useNav } from '../store';
import { C, F, R, S, T } from '../theme';
import { Art, Button, Chip, Field, tap } from '../ui';

const PLACEMENTS = ['Forearm', 'Upper arm', 'Shoulder', 'Chest', 'Back', 'Ribs', 'Stomach', 'Thigh', 'Calf', 'Hand', 'Neck', 'Face', 'Other'];
const SIZES = ['Small (2–4 in)', 'Medium (4–7 in)', 'Large (7 in+)', 'Quarter sleeve', 'Half sleeve', 'Not sure'];
const fmtDate = (d: Date) => d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });

/** The flyer line that matches what they picked, if any. Shown as a guide, never as a quote. */
function flyerGuide(kind: string, placement: string, size: string, coverUp: boolean) {
  const find = (re: RegExp) => PRICES.find((p) => re.test(p.service));
  if (coverUp) return find(/cover/i);
  if (kind === 'name') return find(/^names/i);
  if (size === 'Half sleeve') return find(/half sleeve/i);
  if (size === 'Quarter sleeve') return find(/quarter sleeve/i);
  if (placement === 'Thigh') return find(/^thigh/i);
  if (placement === 'Hand' || placement === 'Neck') return find(/hand/i);
  if (placement === 'Face') return find(/^face/i);
  return undefined;
}

export default function Book() {
  const nav = useNav();
  const pre = nav.book!;
  const insets = useSafeAreaInsets();
  const addRequest = useLocal((s) => s.addRequest);
  const bookingOpen = useLive((s) => s.settings?.booking_open !== false);

  const [placement, setPlacement] = useState('');
  const [size, setSize] = useState('');
  const [coverUp, setCoverUp] = useState(false);
  const [idea, setIdea] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [ig, setIg] = useState('');
  const [dates, setDates] = useState<Date[]>([]);
  const [flexible, setFlexible] = useState(false);
  const [picking, setPicking] = useState<Date | null>(null);
  const [photos, setPhotos] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [tried, setTried] = useState(false);
  const [done, setDone] = useState<{ id: string } | null>(null);

  const guide = useMemo(() => flyerGuide(pre.kind, placement, size, coverUp), [pre.kind, placement, size, coverUp]);
  const what = pre.kind === 'design' ? pre.design!.title : pre.kind === 'name' ? `${pre.nameText} in “${pre.design!.title}”` : 'Custom tattoo';
  const missing = {
    placement: !placement, size: !size, name: !name.trim(),
    contact: !phone.trim() && !email.trim() && !ig.trim(),
    idea: pre.kind === 'custom' && !idea.trim() && photos.length === 0,
    email: !!email.trim() && !/^\S+@\S+\.\S+$/.test(email.trim()),
  };
  const valid = !Object.values(missing).some(Boolean);

  const addPhotos = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: 4 - photos.length, quality: 0.8 });
    if (!r.canceled) setPhotos([...photos, ...r.assets.map((a) => a.uri)].slice(0, 4));
  };
  const addDate = (d: Date) => { if (dates.length < 3 && !dates.some((x) => x.toDateString() === d.toDateString())) setDates([...dates, d].sort((a, b) => a.getTime() - b.getTime())); };

  const send = async () => {
    setTried(true); setErr('');
    if (!valid) { setErr('A few things are missing. They’re marked above.'); return; }
    setBusy(true);
    try {
      const notes = [pre.kind === 'custom' ? idea.trim() : idea.trim() ? `Notes: ${idea.trim()}` : '', coverUp ? 'This is a cover-up.' : ''].filter(Boolean).join('\n');
      const r = await submitRequest({
        kind: pre.kind,
        design_id: pre.design?.id, design_title: pre.design?.title,
        name_text: pre.nameText, name_date: pre.nameDate,
        placement, size, client_name: name, phone, email, instagram: ig.replace(/^@?/, '@').replace(/^@$/, ''),
        preferred_dates: flexible ? ['Flexible', ...dates.map(fmtDate)] : dates.map(fmtDate),
        notes,
      }, photos);
      addRequest({ id: r.id, token: r.token, title: what, created: Date.now(), status: 'pending' });
      setDone({ id: r.id });
    } catch (e: any) { setErr(e?.message ?? 'Request didn’t go through. Try again.'); }
    setBusy(false);
  };

  if (!backendReady() || !bookingOpen) {
    return (
      <Shell title="Book" onClose={() => nav.startBooking(null)}>
        <View style={st.card}>
          <Text style={T.heading}>{bookingOpen ? 'In-app booking isn’t live yet' : 'Requests are paused'}</Text>
          <Text style={T.sub}>Reach Scratch Ink directly to set up your piece.</Text>
          <Button title={`DM ${CONTACT.instagram}`} onPress={() => Linking.openURL(igUrl())} />
          <Button title={`Call ${CONTACT.phone}`} kind="chrome" onPress={() => Linking.openURL(telUrl())} />
        </View>
      </Shell>
    );
  }

  if (done) {
    return (
      <Shell title="Request sent" onClose={() => nav.startBooking(null)}>
        <View style={[st.card, { borderColor: C.lime }]}>
          <View style={st.okDot}><Check color={C.black} size={26} strokeWidth={3} /></View>
          <Text style={T.title}>Got it.</Text>
          <Text style={T.body}>Your request for <Text style={{ fontFamily: F.bold }}>{what}</Text> is in. It’s <Text style={{ color: C.lime, fontFamily: F.bold }}>pending</Text> until the artist reviews it.</Text>
          <Text style={T.sub}>Nothing is booked yet. Price, deposit and your time get confirmed with you directly. You can check the status any time under Your requests.</Text>
          <Button title="See your requests" onPress={() => { nav.startBooking(null); nav.go('me'); }} />
          <Button title="Done" kind="ghost" onPress={() => nav.startBooking(null)} />
        </View>
      </Shell>
    );
  }

  return (
    <Shell title="Request a session" onClose={() => nav.startBooking(null)}>
      {/* what */}
      <View style={st.what}>
        {pre.design ? <View style={st.whatArt}><Art design={pre.design} size="thumb" /></View> : null}
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={T.label}>{pre.kind === 'design' ? `Design #${pre.design!.id}` : pre.kind === 'name' ? 'Name tattoo' : 'Your own idea'}</Text>
          <Text style={T.heading}>{what}</Text>
          {pre.kind === 'name' && !!pre.nameDate && <Text style={T.caption}>Date: {pre.nameDate}</Text>}
        </View>
      </View>
      {pre.kind === 'custom' && (
        <Field label="Describe your idea" value={idea} onChangeText={setIdea} multiline maxLength={1200}
          placeholder="What you want, the vibe, any text. Add photos below if you have references."
          error={tried && missing.idea ? 'Describe it or add a reference photo.' : undefined} />
      )}

      <Section label="Placement" error={tried && missing.placement ? 'Pick where it goes.' : undefined}>
        <View style={st.wrap}>{PLACEMENTS.map((p) => <Chip key={p} label={p} on={placement === p} onPress={() => setPlacement(p)} />)}</View>
      </Section>
      <Section label="Approximate size" error={tried && missing.size ? 'Pick a size, or Not sure.' : undefined}>
        <View style={st.wrap}>{SIZES.map((p) => <Chip key={p} label={p} on={size === p} onPress={() => setSize(p)} />)}</View>
      </Section>
      <View style={st.toggle}>
        <Text style={[T.strong, { flex: 1 }]}>This is a cover-up</Text>
        <Switch value={coverUp} onValueChange={setCoverUp} trackColor={{ true: C.lime, false: C.raised2 }} thumbColor={C.white} accessibilityLabel="This is a cover-up" />
      </View>
      {guide && (
        <View style={st.guide}>
          <Text style={T.label}>Flyer price guide</Text>
          <Text style={st.guidePrice}>{guide.service}: {money(guide)}</Text>
          <Text style={T.caption}>A guide, not a quote. The artist confirms the final price.</Text>
        </View>
      )}

      <Section label="Reference photos (optional, up to 4)">
        <View style={st.wrap}>
          {photos.map((u) => (
            <View key={u} style={st.photo}>
              <Image source={{ uri: u }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
              <Pressable onPress={() => setPhotos(photos.filter((x) => x !== u))} style={st.photoX} hitSlop={8} accessibilityLabel="Remove photo"><X color={C.white} size={14} /></Pressable>
            </View>
          ))}
          {photos.length < 4 && (
            <Pressable onPress={() => { tap(); addPhotos(); }} style={st.addPhoto} accessibilityRole="button" accessibilityLabel="Add reference photos">
              <ImagePlus color={C.lime} size={24} /><Text style={st.addText}>Add</Text>
            </Pressable>
          )}
        </View>
        <Text style={T.caption}>Photos go only to the artist.</Text>
      </Section>

      <Section label="Preferred dates (up to 3)">
        <View style={st.wrap}>
          {dates.map((d) => (
            <Pressable key={d.toISOString()} onPress={() => setDates(dates.filter((x) => x !== d))} style={[st.dateChip]} accessibilityLabel={`Remove ${fmtDate(d)}`}>
              <Text style={st.dateText}>{fmtDate(d)}</Text><X color={C.black} size={14} />
            </Pressable>
          ))}
          {dates.length < 3 && (
            <Pressable onPress={() => { tap(); setPicking(new Date(Date.now() + 7 * 864e5)); }} style={st.addDate} accessibilityRole="button">
              <Calendar color={C.lime} size={18} /><Text style={st.addText}>Add a date</Text>
            </Pressable>
          )}
        </View>
        <View style={st.toggle}>
          <Text style={[T.strong, { flex: 1 }]}>I’m flexible</Text>
          <Switch value={flexible} onValueChange={setFlexible} trackColor={{ true: C.lime, false: C.raised2 }} thumbColor={C.white} accessibilityLabel="I'm flexible on dates" />
        </View>
        <Text style={T.caption}>These are your preferences. Your actual appointment is set by the artist.</Text>
      </Section>

      <Section label="Your info">
        <Field label="Name" value={name} onChangeText={setName} placeholder="First and last" autoCapitalize="words" maxLength={80} error={tried && missing.name ? 'Add your name.' : undefined} />
        <Field label="Phone" value={phone} onChangeText={setPhone} placeholder="So the artist can text you" keyboardType="phone-pad" maxLength={30} />
        <Field label="Email" value={email} onChangeText={setEmail} placeholder="Optional" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} maxLength={120} error={tried && missing.email ? 'That email doesn’t look right.' : undefined} />
        <Field label="Instagram" value={ig} onChangeText={setIg} placeholder="@yourhandle" autoCapitalize="none" autoCorrect={false} maxLength={60} />
        {tried && missing.contact && <Text style={[T.caption, { color: C.danger }]}>Add at least one way to reach you: phone, email or Instagram.</Text>}
        {pre.kind !== 'custom' && <Field label="Anything else? (optional)" value={idea} onChangeText={setIdea} multiline maxLength={1200} placeholder="Changes you want, colors, questions" />}
      </Section>

      {!!err && <Text style={[T.strong, { color: C.danger }]}>{err}</Text>}
      <Button title={busy ? 'Sending…' : 'Send request'} busy={busy} onPress={send} />
      <Text style={[T.caption, { textAlign: 'center' }]}>Sending a request doesn’t book or charge anything.</Text>

      {picking && (
        <Modal transparent animationType="fade" onRequestClose={() => setPicking(null)}>
          <Pressable style={st.scrim} onPress={() => setPicking(null)}>
            <Pressable style={st.picker} onPress={() => {}}>
              <Text style={T.heading}>Pick a day</Text>
              <DateTimePicker value={picking} mode="date" display={Platform.OS === 'ios' ? 'inline' : 'default'} minimumDate={new Date()} themeVariant="dark" accentColor={C.lime}
                onChange={(e, d) => { if (Platform.OS !== 'ios') { setPicking(null); if (e.type === 'set' && d) addDate(d); } else if (d) setPicking(d); }} />
              {Platform.OS === 'ios' && <Button title="Add this day" onPress={() => { addDate(picking); setPicking(null); }} />}
            </Pressable>
          </Pressable>
        </Modal>
      )}
    </Shell>
  );
}

function Shell({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: C.bg }}>
        <View style={[st.bar, { paddingTop: insets.top + S.s }]}>
          <Text style={T.title}>{title}</Text>
          <Pressable onPress={onClose} style={st.close} accessibilityLabel="Close"><X color={C.white} size={22} /></Pressable>
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: S.l, paddingBottom: insets.bottom + S.xxxl, gap: S.xl }}>{children}</ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function Section({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: S.s }}>
      <Text style={[T.label, { color: C.white, fontSize: 14 }]}>{label}</Text>
      {children}
      {!!error && <Text style={[T.caption, { color: C.danger }]}>{error}</Text>}
    </View>
  );
}

const st = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: S.l, paddingBottom: S.s, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.line },
  close: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: C.lineStrong, alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: C.surface, borderRadius: R.xl, borderWidth: 1, borderColor: C.line, padding: S.xl, gap: S.m },
  okDot: { width: 52, height: 52, borderRadius: 26, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' },
  what: { flexDirection: 'row', alignItems: 'center', gap: S.m, backgroundColor: C.surface, borderRadius: R.l, padding: S.m, borderWidth: 1, borderColor: C.line },
  whatArt: { width: 72, height: 96, borderRadius: R.s, backgroundColor: C.paper, overflow: 'hidden', padding: 3 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: S.s },
  toggle: { flexDirection: 'row', alignItems: 'center', minHeight: 48 },
  guide: { borderRadius: R.l, borderWidth: 1, borderColor: C.lime, padding: S.l, gap: 4, backgroundColor: 'rgba(182,255,46,0.06)' },
  guidePrice: { fontFamily: F.display, fontSize: 24, color: C.lime, textTransform: 'uppercase' },
  photo: { width: 76, height: 76, borderRadius: R.m, overflow: 'hidden', backgroundColor: C.raised },
  photoX: { position: 'absolute', top: 4, right: 4, width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(0,0,0,0.75)', alignItems: 'center', justifyContent: 'center' },
  addPhoto: { width: 76, height: 76, borderRadius: R.m, borderWidth: 1, borderStyle: 'dashed', borderColor: C.lime, alignItems: 'center', justifyContent: 'center', gap: 2 },
  addText: { fontFamily: F.bold, fontSize: 13, color: C.lime },
  dateChip: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 38, borderRadius: R.pill, backgroundColor: C.lime, paddingHorizontal: 14 },
  dateText: { fontFamily: F.bold, fontSize: 14, color: C.black },
  addDate: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 38, borderRadius: R.pill, borderWidth: 1, borderColor: C.lime, paddingHorizontal: 14 },
  scrim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', padding: S.l },
  picker: { backgroundColor: C.surface, borderRadius: R.xl, padding: S.l, gap: S.m, borderWidth: 1, borderColor: C.line },
});
