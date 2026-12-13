import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { backendReady, cancelRequest, requestStatus } from '../backend';
import { ChevronLeft, Lock } from '../icons';
import { useLocal, useNav, useVisibleDesigns } from '../store';
import { C, F, R, S, T } from '../theme';
import { Art, Button, tap } from '../ui';

export const STATUS: Record<string, { label: string; color: string; note: string }> = {
  pending: { label: 'Pending', color: C.warn, note: 'Waiting on the artist to review it.' },
  confirmed: { label: 'Confirmed', color: C.lime, note: 'The artist confirmed. Watch for his message about time and deposit.' },
  declined: { label: 'Declined', color: C.danger, note: 'The artist can’t take this one. Reach out if you want to talk options.' },
  cancelled: { label: 'Cancelled', color: C.faint, note: 'This request was cancelled.' },
};

export default function Me() {
  const insets = useSafeAreaInsets();
  const nav = useNav();
  const { favorites, requests, patchRequest, forgetRequest } = useLocal();
  const designs = useVisibleDesigns();
  const favDesigns = designs.filter((d) => favorites.includes(d.id));
  const [busy, setBusy] = useState(false);

  // statuses come from the server, using the private token saved when the request was sent
  const refresh = async () => {
    if (!backendReady() || !requests.length) return;
    setBusy(true);
    await Promise.all(requests.map(async (r) => {
      try { const s = await requestStatus(r.id, r.token); if (s) patchRequest(r.id, { status: s.status, message: s.client_message, checked: Date.now() }); } catch {}
    }));
    setBusy(false);
  };
  useEffect(() => { refresh(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const cancel = (id: string, token: string) => Alert.alert('Cancel this request?', 'The artist will see it as cancelled.', [
    { text: 'Keep it', style: 'cancel' },
    { text: 'Cancel request', style: 'destructive', onPress: async () => { try { if (await cancelRequest(id, token)) patchRequest(id, { status: 'cancelled' }); else refresh(); } catch (e: any) { Alert.alert('Couldn’t cancel', e?.message ?? ''); } } },
  ]);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingTop: insets.top + S.s, paddingHorizontal: S.l, paddingBottom: 150, gap: S.xl }}
      refreshControl={<RefreshControl refreshing={busy} onRefresh={refresh} tintColor={C.lime} />}>
      <Pressable onPress={() => nav.go('home')} style={st.back} accessibilityRole="button" accessibilityLabel="Back to home"><ChevronLeft color={C.lime} size={20} /><Text style={st.backText}>Home</Text></Pressable>
      <Text style={T.title} accessibilityRole="header">You</Text>

      <View style={{ gap: S.m }}>
        <View style={st.head}><Text style={T.heading}>Your requests</Text>{busy && <ActivityIndicator color={C.lime} size="small" />}</View>
        {requests.length === 0 && <Text style={T.sub}>Requests you send from this phone show up here with their status.</Text>}
        {requests.map((r) => {
          const s = STATUS[r.status ?? 'pending'] ?? STATUS.pending;
          return (
            <View key={r.id} style={st.req}>
              <View style={st.head}>
                <Text style={[T.strong, { flex: 1 }]} numberOfLines={2}>{r.title}</Text>
                <View style={[st.badge, { borderColor: s.color }]}><Text style={[st.badgeText, { color: s.color }]}>{s.label}</Text></View>
              </View>
              <Text style={T.caption}>Sent {new Date(r.created).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}{r.checked ? `, checked ${new Date(r.checked).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}` : ''}</Text>
              <Text style={T.sub}>{s.note}</Text>
              {!!r.message && <View style={st.msg}><Text style={T.label}>From the artist</Text><Text style={T.body}>{r.message}</Text></View>}
              <View style={{ flexDirection: 'row', gap: S.m }}>
                {r.status === 'pending' && <Pressable onPress={() => cancel(r.id, r.token)} hitSlop={8}><Text style={[st.act, { color: C.danger }]}>Cancel request</Text></Pressable>}
                {(r.status === 'cancelled' || r.status === 'declined') && <Pressable onPress={() => forgetRequest(r.id)} hitSlop={8}><Text style={st.act}>Remove from list</Text></Pressable>}
              </View>
            </View>
          );
        })}
      </View>

      <View style={{ gap: S.m }}>
        <Text style={T.heading}>Favorites</Text>
        {favDesigns.length === 0 && <Text style={T.sub}>Tap the heart on any design to keep it here.</Text>}
        <View style={st.grid}>
          {favDesigns.map((d) => (
            <Pressable key={d.id} onPress={() => { tap(); nav.open(d.id); }} style={st.fav} accessibilityRole="button" accessibilityLabel={d.title}>
              <View style={st.favArt}><Art design={d} size="thumb" /></View>
              <Text style={st.favTitle} numberOfLines={1}>{d.title}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <Pressable onPress={() => { tap(); nav.setDashboard(true); }} style={st.artist} accessibilityRole="button" accessibilityLabel="Artist dashboard">
        <Lock color={C.dim} size={16} /><Text style={T.caption}>Artist dashboard</Text>
      </Pressable>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  back: { flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 44, alignSelf: 'flex-start' },
  backText: { fontFamily: F.semibold, fontSize: 16, color: C.lime },
  head: { flexDirection: 'row', alignItems: 'center', gap: S.s, justifyContent: 'space-between' },
  req: { backgroundColor: C.surface, borderRadius: R.l, borderWidth: 1, borderColor: C.line, padding: S.l, gap: S.s },
  badge: { borderWidth: 1, borderRadius: R.pill, paddingHorizontal: 10, paddingVertical: 3 },
  badgeText: { fontFamily: F.bold, fontSize: 12, letterSpacing: 0.5, textTransform: 'uppercase' },
  msg: { borderLeftWidth: 3, borderLeftColor: C.lime, paddingLeft: S.m, gap: 2 },
  act: { fontFamily: F.semibold, fontSize: 14, color: C.dim },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: S.s },
  fav: { width: '31.5%' },
  favArt: { aspectRatio: 2 / 3, backgroundColor: C.paper, borderRadius: R.m, overflow: 'hidden', padding: 3 },
  favTitle: { fontFamily: F.semibold, fontSize: 13, color: C.white, marginTop: 4 },
  artist: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 44, marginTop: S.xl },
});
