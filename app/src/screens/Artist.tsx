import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Modal, Pressable, RefreshControl, ScrollView, StyleSheet, Switch, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  addDesign, backendReady, db, isArtist, listRequests, referenceUrls, saveOverride, saveSettings, signIn, signOut, signUp, updateRequest,
  type BookingRequest, type Override, type Status,
} from '../backend';
import { CATEGORIES, DESIGNS } from '../catalog';
import { ChevronLeft, ImagePlus, LogOut, Mail, MessageSquare, Phone, RefreshCw, X } from '../icons';
import { useLive, useNav } from '../store';
import { C, F, R, S, T } from '../theme';
import { Art, Button, Chip, Field, tap } from '../ui';
import { STATUS } from './Me';

type Tab = 'requests' | 'artwork' | 'settings';

export default function Artist() {
  const nav = useNav();
  const insets = useSafeAreaInsets();
  const [state, setState] = useState<'loading' | 'out' | 'not-artist' | 'in'>('loading');
  const [tab, setTab] = useState<Tab>('requests');

  const check = useCallback(async () => {
    if (!backendReady()) { setState('out'); return; }
    const { data } = await db().auth.getSession();
    if (!data.session) { setState('out'); return; }
    setState((await isArtist()) ? 'in' : 'not-artist');
  }, []);
  useEffect(() => { check(); }, [check]);
  useEffect(() => { nav.setArtist(state === 'in'); }, [state]); // eslint-disable-line react-hooks/exhaustive-deps

  const close = () => nav.setDashboard(false);

  return (
    <Modal visible animationType="slide" presentationStyle="fullScreen" onRequestClose={close}>
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        <View style={[st.bar, { paddingTop: insets.top + S.s }]}>
          <Pressable onPress={close} style={st.iconBtn} accessibilityLabel="Close dashboard"><X color={C.white} size={22} /></Pressable>
          <Text style={st.barTitle}>Artist</Text>
          {state === 'in' ? <Pressable onPress={async () => { await signOut(); nav.setArtist(false); setState('out'); }} style={st.iconBtn} accessibilityLabel="Sign out"><LogOut color={C.white} size={20} /></Pressable> : <View style={{ width: 44 }} />}
        </View>
        {state === 'in' && (
          <View style={st.tabs}>
            {(['requests', 'artwork', 'settings'] as Tab[]).map((t) => (
              <Pressable key={t} onPress={() => { tap(); setTab(t); }} style={[st.tab, tab === t && st.tabOn]} accessibilityRole="tab" accessibilityState={{ selected: tab === t }}>
                <Text style={[st.tabText, tab === t && { color: C.black }]}>{t[0].toUpperCase() + t.slice(1)}</Text>
              </Pressable>
            ))}
          </View>
        )}
        {state === 'loading' && <ActivityIndicator color={C.lime} style={{ marginTop: S.xxxl }} />}
        {state === 'out' && <Login onDone={check} />}
        {state === 'not-artist' && (
          <View style={{ padding: S.l, gap: S.m }}>
            <Text style={T.heading}>This account isn’t the artist</Text>
            <Text style={T.sub}>The dashboard belongs to the first account that signed in. Sign in with that account.</Text>
            <Button title="Sign out" kind="chrome" onPress={async () => { await signOut(); setState('out'); }} />
          </View>
        )}
        {state === 'in' && tab === 'requests' && <Requests />}
        {state === 'in' && tab === 'artwork' && <Artwork />}
        {state === 'in' && tab === 'settings' && <SettingsPane />}
      </View>
    </Modal>
  );
}

function Login({ onDone }: { onDone: () => void }) {
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  if (!backendReady()) {
    return (
      <View style={{ padding: S.l, gap: S.m }}>
        <Text style={T.heading}>The backend isn’t connected yet</Text>
        <Text style={T.sub}>Once Supabase is set up (see the README), booking requests land here.</Text>
      </View>
    );
  }
  const go = async (mode: 'in' | 'up') => {
    setBusy(true); setMsg('');
    try {
      if (mode === 'in') { await signIn(email, pw); onDone(); }
      else {
        const r = await signUp(email, pw);
        if (r === 'confirm') setMsg('Check your email to confirm the account, then sign in here.');
        else onDone();
      }
    } catch (e: any) { setMsg(e?.message ?? 'Couldn’t sign in.'); }
    setBusy(false);
  };
  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: S.l, gap: S.l }}>
      <Text style={T.title}>Sign in</Text>
      <Text style={T.sub}>For Scratch Ink only. The first account created becomes the artist account; nobody else can claim it after.</Text>
      <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} textContentType="username" />
      <Field label="Password" value={pw} onChangeText={setPw} secureTextEntry textContentType="password" />
      {!!msg && <Text style={[T.strong, { color: C.warn }]}>{msg}</Text>}
      <Button title="Sign in" busy={busy} disabled={!email.trim() || pw.length < 6} onPress={() => go('in')} />
      <Button title="Create the artist account" kind="ghost" disabled={busy || !email.trim() || pw.length < 8} onPress={() => go('up')} />
      <Text style={T.caption}>Password needs at least 8 characters to create the account.</Text>
    </ScrollView>
  );
}

// ---------- Requests ----------
function Requests() {
  const [rows, setRows] = useState<BookingRequest[]>([]);
  const [busy, setBusy] = useState(true);
  const [err, setErr] = useState('');
  const [filter, setFilter] = useState<Status | 'all'>('pending');
  const [open, setOpen] = useState<BookingRequest | null>(null);
  const load = async () => { setBusy(true); setErr(''); try { setRows(await listRequests()); } catch (e: any) { setErr(e?.message ?? 'Couldn’t load requests.'); } setBusy(false); };
  useEffect(() => { load(); }, []);
  const count = (s: Status) => rows.filter((r) => r.status === s).length;
  const list = filter === 'all' ? rows : rows.filter((r) => r.status === filter);

  if (open) return <RequestDetail r={open} onBack={() => { setOpen(null); load(); }} />;
  return (
    <ScrollView contentContainerStyle={{ padding: S.l, gap: S.m, paddingBottom: S.xxxl }} refreshControl={<RefreshControl refreshing={busy} onRefresh={load} tintColor={C.lime} />}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: S.s }}>
        {(['pending', 'confirmed', 'declined', 'cancelled'] as Status[]).map((s) => <Chip key={s} label={STATUS[s].label} count={count(s)} on={filter === s} onPress={() => setFilter(s)} />)}
        <Chip label="All" count={rows.length} on={filter === 'all'} onPress={() => setFilter('all')} />
      </ScrollView>
      {!!err && <Text style={[T.strong, { color: C.danger }]}>{err}</Text>}
      {!busy && list.length === 0 && <Text style={T.sub}>No {filter === 'all' ? '' : STATUS[filter].label.toLowerCase() + ' '}requests.</Text>}
      {list.map((r) => {
        const s = STATUS[r.status];
        const design = DESIGNS.find((d) => d.id === r.design_id);
        return (
          <Pressable key={r.id} onPress={() => { tap(); setOpen(r); }} style={({ pressed }) => [st.row, pressed && { opacity: 0.85 }]} accessibilityRole="button">
            {design ? <View style={st.rowArt}><Art design={design} size="thumb" /></View> : <View style={[st.rowArt, { backgroundColor: C.raised2, alignItems: 'center', justifyContent: 'center' }]}><Text style={st.custom}>{r.kind === 'custom' ? 'CUSTOM' : 'NAME'}</Text></View>}
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={T.strong} numberOfLines={1}>{r.client_name}</Text>
              <Text style={T.caption} numberOfLines={1}>{r.kind === 'name' ? `“${r.name_text}” · ${r.design_title}` : r.design_title ?? 'Custom idea'} · {r.placement}, {r.size}</Text>
              <Text style={T.caption}>{new Date(r.created_at).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}{r.ref_paths.length ? ` · ${r.ref_paths.length} photo${r.ref_paths.length > 1 ? 's' : ''}` : ''}</Text>
            </View>
            <View style={[st.badge, { borderColor: s.color }]}><Text style={[st.badgeText, { color: s.color }]}>{s.label}</Text></View>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

function RequestDetail({ r, onBack }: { r: BookingRequest; onBack: () => void }) {
  const { width } = useWindowDimensions();
  const [urls, setUrls] = useState<string[]>([]);
  const [view, setView] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>(r.status);
  const [clientMsg, setClientMsg] = useState(r.client_message ?? '');
  const [note, setNote] = useState(r.artist_note ?? '');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  useEffect(() => { referenceUrls(r.ref_paths).then(setUrls).catch(() => {}); }, [r.ref_paths]);
  const design = DESIGNS.find((d) => d.id === r.design_id);
  const save = async () => {
    setBusy(true);
    try { await updateRequest(r.id, { status, client_message: clientMsg.trim() || null, artist_note: note.trim() || null }); setSaved(true); }
    catch (e: any) { Alert.alert('Didn’t save', e?.message ?? ''); }
    setBusy(false);
  };
  const line = (k: string, v?: string | null) => (v ? <View style={st.kv}><Text style={T.label}>{k}</Text><Text style={T.body} selectable>{v}</Text></View> : null);
  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: S.l, gap: S.l, paddingBottom: S.xxxl }}>
      <Pressable onPress={onBack} style={st.back} accessibilityRole="button"><ChevronLeft color={C.lime} size={20} /><Text style={st.backText}>Requests</Text></Pressable>
      <Text style={T.title}>{r.client_name}</Text>
      <View style={{ flexDirection: 'row', gap: S.s, flexWrap: 'wrap' }}>
        {!!r.phone && <Button small kind="chrome" title="Call" icon={<Phone color={C.white} size={16} />} onPress={() => Linking.openURL(`tel:${r.phone}`)} />}
        {!!r.phone && <Button small kind="chrome" title="Text" icon={<MessageSquare color={C.white} size={16} />} onPress={() => Linking.openURL(`sms:${r.phone}`)} />}
        {!!r.email && <Button small kind="chrome" title="Email" icon={<Mail color={C.white} size={16} />} onPress={() => Linking.openURL(`mailto:${r.email}`)} />}
        {!!r.instagram && <Button small kind="chrome" title={r.instagram} onPress={() => Linking.openURL(`https://instagram.com/${r.instagram!.replace(/^@/, '')}`)} />}
      </View>
      <View style={st.card}>
        {design && <View style={[st.rowArt, { width: 120, height: 160 }]}><Art design={design} size="thumb" /></View>}
        {line('Type', r.kind === 'design' ? `Design #${r.design_id}, ${r.design_title}` : r.kind === 'name' ? `Name tattoo, ${r.design_title}` : 'Custom idea')}
        {line('Name to tattoo', r.name_text)}
        {line('Date on the tattoo', r.name_date)}
        {line('Placement', r.placement)}
        {line('Size', r.size)}
        {line('Preferred dates', r.preferred_dates.join(', ') || 'None given')}
        {line('Notes', r.notes)}
        {line('Phone', r.phone)}{line('Email', r.email)}{line('Instagram', r.instagram)}
        {line('Sent', new Date(r.created_at).toLocaleString())}
      </View>
      {r.ref_paths.length > 0 && (
        <View style={{ gap: S.s }}>
          <Text style={T.label}>Reference photos</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: S.s }}>
            {urls.length === 0 && <ActivityIndicator color={C.lime} />}
            {urls.map((u) => (
              <Pressable key={u} onPress={() => setView(u)} style={{ width: (width - S.l * 2 - S.s) / 2, aspectRatio: 1, borderRadius: R.m, overflow: 'hidden', backgroundColor: C.raised }}>
                <Image source={{ uri: u }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
              </Pressable>
            ))}
          </View>
        </View>
      )}
      <View style={{ gap: S.s }}>
        <Text style={T.label}>Status</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: S.s }}>
          {(['pending', 'confirmed', 'declined', 'cancelled'] as Status[]).map((s) => <Chip key={s} label={STATUS[s].label} on={status === s} onPress={() => { setStatus(s); setSaved(false); }} />)}
        </View>
      </View>
      <Field label="Message the client sees with the status" value={clientMsg} onChangeText={(t) => { setClientMsg(t); setSaved(false); }} multiline maxLength={600}
        hint="Shows in their app under Your requests. Reach out directly to set the time and deposit." />
      <Field label="Private note (only you)" value={note} onChangeText={(t) => { setNote(t); setSaved(false); }} multiline maxLength={1500} />
      <Button title={saved ? 'Saved' : 'Save'} busy={busy} onPress={save} disabled={saved} />
      <Modal visible={!!view} transparent animationType="fade" onRequestClose={() => setView(null)}>
        <Pressable style={{ flex: 1, backgroundColor: '#000' }} onPress={() => setView(null)}>
          {view && <Image source={{ uri: view }} style={{ flex: 1 }} contentFit="contain" />}
        </Pressable>
      </Modal>
    </ScrollView>
  );
}

// ---------- Artwork ----------
function Artwork() {
  const { settings, overrides, extras, refresh } = useLive();
  const [adding, setAdding] = useState(false);
  const all = [...DESIGNS, ...extras];
  const set = async (id: string, patch: Partial<Override>) => {
    const cur: Override = overrides[id] ?? { design_id: id, hidden: false, featured: false, stencil_public: null };
    try { await saveOverride({ ...cur, ...patch }); await refresh(); } catch (e: any) { Alert.alert('Didn’t save', e?.message ?? ''); }
  };
  const stencilLabel = (v: boolean | null | undefined) => (v == null ? 'Default' : v ? 'Shown' : 'Hidden');
  const nextStencil = (v: boolean | null | undefined) => (v == null ? true : v ? false : null);
  if (adding) return <AddDesign onDone={() => { setAdding(false); refresh(); }} />;
  return (
    <ScrollView contentContainerStyle={{ padding: S.l, gap: S.m, paddingBottom: S.xxxl }}>
      <View style={st.card}>
        <View style={st.switchRow}>
          <View style={{ flex: 1 }}><Text style={T.strong}>Clients can see stencils</Text><Text style={T.caption}>Off keeps outlines artist-only. Each design can override below.</Text></View>
          <Switch value={settings?.stencils_public ?? true} onValueChange={async (v) => { try { await saveSettings({ stencils_public: v }); await refresh(); } catch (e: any) { Alert.alert('Didn’t save', e?.message ?? ''); } }}
            trackColor={{ true: C.lime, false: C.raised2 }} thumbColor={C.white} />
        </View>
      </View>
      <Button title="Add a new approved design" kind="chrome" icon={<ImagePlus color={C.white} size={18} />} onPress={() => setAdding(true)} />
      {all.map((d) => {
        const o = overrides[d.id];
        return (
          <View key={d.id} style={[st.row, o?.hidden && { opacity: 0.55 }]}>
            <View style={st.rowArt}><Art design={d} size="thumb" /></View>
            <View style={{ flex: 1, gap: S.s }}>
              <Text style={T.strong} numberOfLines={1}>#{d.id} {d.title}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                <Mini label={o?.hidden ? 'Hidden' : 'Visible'} on={!o?.hidden} onPress={() => set(d.id, { hidden: !o?.hidden })} />
                <Mini label="Featured" on={!!o?.featured} onPress={() => set(d.id, { featured: !o?.featured })} />
                {d.stencil_image && <Mini label={`Stencil: ${stencilLabel(o?.stencil_public)}`} on={o?.stencil_public !== false} onPress={() => set(d.id, { stencil_public: nextStencil(o?.stencil_public) })} />}
              </View>
            </View>
          </View>
        );
      })}
    </ScrollView>
  );
}
function Mini({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={() => { tap(); onPress(); }} style={[st.mini, on && { borderColor: C.lime }]} accessibilityRole="button">
      <Text style={[st.miniText, on && { color: C.lime }]}>{label}</Text>
    </Pressable>
  );
}

function AddDesign({ onDone }: { onDone: () => void }) {
  const [id, setId] = useState('');
  const [title, setTitle] = useState('');
  const [cats, setCats] = useState<string[]>([]);
  const [desc, setDesc] = useState('');
  const [collection, setCollection] = useState<'signature' | 'name'>('signature');
  const [shaded, setShaded] = useState<{ uri: string; width: number; height: number } | null>(null);
  const [stencil, setStencil] = useState<{ uri: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const taken = [...DESIGNS, ...useLive.getState().extras].some((d) => d.id.toLowerCase() === id.trim().toLowerCase());
  // quality 1 and no editing: the file uploads as picked, so the approved art isn't altered
  const pick = async (which: 'shaded' | 'stencil') => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1, allowsEditing: false });
    if (r.canceled) return;
    const a = r.assets[0];
    if (which === 'shaded') setShaded({ uri: a.uri, width: a.width, height: a.height }); else setStencil({ uri: a.uri });
  };
  const save = async () => {
    if (!shaded) return;
    setBusy(true);
    try { await addDesign({ id: id.trim(), title: title.trim(), categories: collection === 'name' ? ['Dad'] : cats, description: desc.trim(), collection }, shaded, stencil ?? undefined); onDone(); }
    catch (e: any) { Alert.alert('Couldn’t add it', e?.message ?? ''); }
    setBusy(false);
  };
  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: S.l, gap: S.l, paddingBottom: S.xxxl }}>
      <Pressable onPress={onDone} style={st.back}><ChevronLeft color={C.lime} size={20} /><Text style={st.backText}>Artwork</Text></Pressable>
      <Text style={T.title}>New design</Text>
      <Text style={T.sub}>Only add finished, approved art. Files upload exactly as picked.</Text>
      <Field label="ID" value={id} onChangeText={setId} placeholder="Next number, like 024" autoCapitalize="characters" maxLength={32} error={taken ? 'That ID is already used.' : undefined} />
      <Field label="Title" value={title} onChangeText={setTitle} maxLength={120} />
      <View style={{ flexDirection: 'row', gap: S.s }}>
        <Chip label="Signature" on={collection === 'signature'} onPress={() => setCollection('signature')} />
        <Chip label="Name design" on={collection === 'name'} onPress={() => setCollection('name')} />
      </View>
      {collection === 'signature' && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: S.s }}>
          {CATEGORIES.map((c) => <Chip key={c} label={c} on={cats.includes(c)} onPress={() => setCats(cats.includes(c) ? cats.filter((x) => x !== c) : [...cats, c])} />)}
        </View>
      )}
      <Field label="Description" value={desc} onChangeText={setDesc} maxLength={300} />
      <View style={{ flexDirection: 'row', gap: S.m }}>
        <Pressable onPress={() => pick('shaded')} style={st.pick}>{shaded ? <Image source={{ uri: shaded.uri }} style={{ width: '100%', height: '100%' }} contentFit="contain" /> : <Text style={st.pickText}>Shaded (required)</Text>}</Pressable>
        <Pressable onPress={() => pick('stencil')} style={st.pick}>{stencil ? <Image source={{ uri: stencil.uri }} style={{ width: '100%', height: '100%' }} contentFit="contain" /> : <Text style={st.pickText}>Stencil (optional)</Text>}</Pressable>
      </View>
      <Button title="Add design" busy={busy} disabled={!id.trim() || taken || !title.trim() || !shaded || (collection === 'signature' && !cats.length)} onPress={save} />
    </ScrollView>
  );
}

// ---------- Settings ----------
function SettingsPane() {
  const { settings, refresh } = useLive();
  const [open, setOpen] = useState(settings?.booking_open ?? true);
  const [deposit, setDeposit] = useState(settings?.deposit_policy ?? '');
  const [policy, setPolicy] = useState(settings?.booking_policy ?? '');
  const [hours, setHours] = useState(settings?.hours ?? '');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const save = async () => {
    setBusy(true);
    try { await saveSettings({ booking_open: open, deposit_policy: deposit.trim(), booking_policy: policy.trim(), hours: hours.trim() }); await refresh(); setSaved(true); }
    catch (e: any) { Alert.alert('Didn’t save', e?.message ?? ''); }
    setBusy(false);
  };
  const touch = <T,>(f: (v: T) => void) => (v: T) => { f(v); setSaved(false); };
  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: S.l, gap: S.l, paddingBottom: S.xxxl }}>
      <View style={st.card}>
        <View style={st.switchRow}>
          <View style={{ flex: 1 }}><Text style={T.strong}>Taking requests</Text><Text style={T.caption}>Off shows clients your phone and Instagram instead of the form.</Text></View>
          <Switch value={open} onValueChange={touch(setOpen)} trackColor={{ true: C.lime, false: C.raised2 }} thumbColor={C.white} />
        </View>
      </View>
      <Text style={T.sub}>These show on the Pricing page only once you fill them in. Leave blank to keep them off the app.</Text>
      <Field label="Deposit" value={deposit} onChangeText={touch(setDeposit)} multiline maxLength={600} placeholder="Your deposit amount and how to pay it" />
      <Field label="Booking policy" value={policy} onChangeText={touch(setPolicy)} multiline maxLength={1200} placeholder="Rescheduling, late arrivals, age, ID…" />
      <Field label="Hours" value={hours} onChangeText={touch(setHours)} multiline maxLength={300} placeholder="When you tattoo" />
      <Button title={saved ? 'Saved' : 'Save settings'} busy={busy} disabled={saved} onPress={save} icon={!saved ? <RefreshCw color={C.black} size={16} /> : undefined} />
    </ScrollView>
  );
}

const st = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: S.l, paddingBottom: S.s },
  barTitle: { fontFamily: F.display, fontSize: 22, color: C.lime, letterSpacing: 1, textTransform: 'uppercase' },
  iconBtn: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: C.lineStrong, alignItems: 'center', justifyContent: 'center' },
  tabs: { flexDirection: 'row', marginHorizontal: S.l, backgroundColor: C.raised, borderRadius: R.pill, padding: 4, borderWidth: 1, borderColor: C.line },
  tab: { flex: 1, height: 38, borderRadius: R.pill, alignItems: 'center', justifyContent: 'center' },
  tabOn: { backgroundColor: C.lime },
  tabText: { fontFamily: F.bold, fontSize: 15, color: C.white },
  row: { flexDirection: 'row', alignItems: 'center', gap: S.m, backgroundColor: C.surface, borderRadius: R.l, borderWidth: 1, borderColor: C.line, padding: S.m },
  rowArt: { width: 56, height: 76, borderRadius: R.s, backgroundColor: C.paper, overflow: 'hidden', padding: 2 },
  custom: { fontFamily: F.display, fontSize: 11, color: C.lime },
  badge: { borderWidth: 1, borderRadius: R.pill, paddingHorizontal: 8, paddingVertical: 3 },
  badgeText: { fontFamily: F.bold, fontSize: 11, letterSpacing: 0.5, textTransform: 'uppercase' },
  back: { flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 44, alignSelf: 'flex-start' },
  backText: { fontFamily: F.semibold, fontSize: 16, color: C.lime },
  card: { backgroundColor: C.surface, borderRadius: R.l, borderWidth: 1, borderColor: C.line, padding: S.l, gap: S.m },
  kv: { gap: 2 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: S.m },
  mini: { borderWidth: 1, borderColor: C.lineStrong, borderRadius: R.pill, paddingHorizontal: 10, minHeight: 30, justifyContent: 'center' },
  miniText: { fontFamily: F.semibold, fontSize: 12, color: C.dim },
  pick: { flex: 1, aspectRatio: 2 / 3, borderRadius: R.l, borderWidth: 1, borderStyle: 'dashed', borderColor: C.lime, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: C.paper },
  pickText: { fontFamily: F.bold, fontSize: 14, color: C.black, textAlign: 'center', padding: S.s },
});
