import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import * as Crypto from 'expo-crypto';
import { File } from 'expo-file-system';

// Supabase project, set on expo.dev (EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_KEY). The publishable key is
// safe in the app: row-level security in supabase/migrations decides who can read or change what.
const URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const KEY = process.env.EXPO_PUBLIC_SUPABASE_KEY ?? '';
export const backendReady = () => !!URL && !!KEY;

let sb: SupabaseClient | null = null;
export const db = () => (sb ??= createClient(URL, KEY, { auth: { storage: AsyncStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } }));

export type Status = 'pending' | 'confirmed' | 'declined' | 'cancelled';
export type RequestInput = {
  kind: 'design' | 'name' | 'custom';
  design_id?: string; design_title?: string;
  name_text?: string; name_date?: string;
  placement: string; size: string;
  client_name: string; phone?: string; email?: string; instagram?: string;
  preferred_dates: string[]; notes?: string;
};
export type BookingRequest = RequestInput & {
  id: string; created_at: string; updated_at: string; status: Status;
  ref_paths: string[]; artist_note: string | null; client_message: string | null;
};
export type Settings = { stencils_public: boolean; booking_open: boolean; deposit_policy: string; booking_policy: string; hours: string };
export type Override = { design_id: string; hidden: boolean; featured: boolean; stencil_public: boolean | null };
export type ExtraDesign = { id: string; title: string; categories: string[]; description: string; collection: string; shaded_path: string; stencil_path: string | null; width: number | null; height: number | null };

const clean = (s?: string) => { const t = (s ?? '').trim(); return t ? t : undefined; };
const ext = (uri: string) => (uri.split('?')[0].split('.').pop() ?? 'jpg').toLowerCase().replace('jpeg', 'jpg');
const mime = (e: string) => (e === 'png' ? 'image/png' : e === 'webp' ? 'image/webp' : e === 'heic' ? 'image/heic' : 'image/jpeg');

async function bytes(uri: string): Promise<ArrayBuffer> {
  if (uri.startsWith('file:')) return await new File(uri).arrayBuffer();
  return await (await fetch(uri)).arrayBuffer();
}

/**
 * Sends a booking request. Photos upload first into the request's private folder, then the request row is created.
 * Resolves only when the server has stored it; the caller shows "sent" only after this resolves.
 */
export async function submitRequest(input: RequestInput, photos: string[]): Promise<{ id: string; token: string }> {
  if (!backendReady()) throw new Error('Booking isn’t connected yet. Call or DM to book for now.');
  const id = Crypto.randomUUID();
  const token = Crypto.randomUUID();
  const ref_paths: string[] = [];
  for (const [i, uri] of photos.slice(0, 4).entries()) {
    const e = ext(uri);
    const path = `requests/${id}/${i + 1}.${e === 'heif' ? 'heic' : e}`;
    const { error } = await db().storage.from('references').upload(path, await bytes(uri), { contentType: mime(e), upsert: false });
    if (error) throw new Error(`Couldn’t upload photo ${i + 1}: ${error.message}`);
    ref_paths.push(path);
  }
  const row = {
    id, client_token: token, ref_paths,
    kind: input.kind,
    design_id: clean(input.design_id), design_title: clean(input.design_title),
    name_text: clean(input.name_text), name_date: clean(input.name_date),
    placement: input.placement.trim(), size: input.size.trim(),
    client_name: input.client_name.trim(),
    phone: clean(input.phone), email: clean(input.email), instagram: clean(input.instagram),
    preferred_dates: input.preferred_dates.slice(0, 5),
    notes: clean(input.notes),
  };
  const { error } = await db().from('booking_requests').insert(row);
  if (error) throw new Error(error.message.includes('contact_required') ? 'Add a phone number, email or Instagram so the artist can reach you.' : `Request didn’t go through: ${error.message}`);
  return { id, token };
}

export async function requestStatus(id: string, token: string): Promise<{ status: Status; client_message: string | null; updated_at: string } | null> {
  const { data, error } = await db().rpc('request_status', { p_id: id, p_token: token });
  if (error) throw error;
  return (data as any[])?.[0] ?? null;
}
export async function cancelRequest(id: string, token: string): Promise<boolean> {
  const { data, error } = await db().rpc('cancel_request', { p_id: id, p_token: token });
  if (error) throw error;
  return !!data;
}

// ---------- Public settings and artwork state ----------
export async function loadPublic(): Promise<{ settings: Settings | null; overrides: Override[]; extras: ExtraDesign[] }> {
  if (!backendReady()) return { settings: null, overrides: [], extras: [] };
  const [s, o, x] = await Promise.all([
    db().from('app_settings').select('*').eq('id', 1).maybeSingle(),
    db().from('design_overrides').select('*'),
    db().from('extra_designs').select('*').order('created_at'),
  ]);
  return { settings: (s.data as Settings) ?? null, overrides: (o.data as Override[]) ?? [], extras: (x.data as ExtraDesign[]) ?? [] };
}
export const artworkUrl = (path: string) => db().storage.from('artwork').getPublicUrl(path).data.publicUrl;

// ---------- Artist ----------
export async function signIn(email: string, password: string) {
  const { error } = await db().auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw new Error(error.message);
  return claim();
}
export async function signUp(email: string, password: string) {
  const { data, error } = await db().auth.signUp({ email: email.trim(), password });
  if (error) throw new Error(error.message);
  if (!data.session) return 'confirm' as const; // email confirmation is on: confirm, then sign in
  return (await claim()) ? ('artist' as const) : ('not-artist' as const);
}
/** The first account to claim becomes the artist; afterwards this only reports whether you're the artist. */
export async function claim(): Promise<boolean> {
  const { data, error } = await db().rpc('claim_artist');
  if (error) throw new Error(error.message);
  return !!data;
}
export async function isArtist(): Promise<boolean> {
  const { data } = await db().auth.getSession();
  if (!data.session) return false;
  const { data: ok } = await db().rpc('is_artist');
  return !!ok;
}
export const signOut = () => db().auth.signOut();

export async function listRequests(): Promise<BookingRequest[]> {
  const { data, error } = await db().from('booking_requests').select('*').order('created_at', { ascending: false }).limit(300);
  if (error) throw new Error(error.message);
  return data as BookingRequest[];
}
export async function updateRequest(id: string, patch: Partial<Pick<BookingRequest, 'status' | 'artist_note' | 'client_message'>>) {
  const { error } = await db().from('booking_requests').update(patch).eq('id', id);
  if (error) throw new Error(error.message);
}
export async function referenceUrls(paths: string[]): Promise<string[]> {
  if (!paths.length) return [];
  const { data, error } = await db().storage.from('references').createSignedUrls(paths, 60 * 30);
  if (error) throw new Error(error.message);
  return data.map((d) => d.signedUrl ?? '').filter(Boolean);
}
export async function saveSettings(patch: Partial<Settings>) {
  const { error } = await db().from('app_settings').update({ ...patch, updated_at: new Date().toISOString() }).eq('id', 1);
  if (error) throw new Error(error.message);
}
export async function saveOverride(o: Override) {
  const { error } = await db().from('design_overrides').upsert({ ...o, updated_at: new Date().toISOString() });
  if (error) throw new Error(error.message);
}
/** Adds a new approved design: uploads the exact files as picked (no re-encoding) and records it like catalog.json. */
export async function addDesign(d: { id: string; title: string; categories: string[]; description: string; collection: 'signature' | 'name' }, shaded: { uri: string; width: number; height: number }, stencil?: { uri: string }) {
  const put = async (uri: string, kind: string) => {
    const e = ext(uri); const path = `${d.id}/${d.id}-${kind}.${e}`;
    const { error } = await db().storage.from('artwork').upload(path, await bytes(uri), { contentType: mime(e), upsert: true });
    if (error) throw new Error(error.message);
    return path;
  };
  const shaded_path = await put(shaded.uri, 'shaded');
  const stencil_path = stencil ? await put(stencil.uri, 'outline') : null;
  const { error } = await db().from('extra_designs').insert({ ...d, shaded_path, stencil_path, width: shaded.width, height: shaded.height });
  if (error) throw new Error(error.message);
}
