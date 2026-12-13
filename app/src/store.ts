import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { artworkUrl, backendReady, loadPublic, type ExtraDesign, type Override, type Settings } from './backend';
import { DESIGNS, type Design } from './catalog';

// ---------- Things kept on this phone ----------
export type MyRequest = { id: string; token: string; title: string; created: number; status?: string; message?: string | null; checked?: number };
type Local = {
  favorites: string[];
  requests: MyRequest[];
  toggleFav: (id: string) => void;
  addRequest: (r: MyRequest) => void;
  patchRequest: (id: string, p: Partial<MyRequest>) => void;
  forgetRequest: (id: string) => void;
};
export const useLocal = create<Local>()(persist((set, get) => ({
  favorites: [],
  requests: [],
  toggleFav: (id) => set({ favorites: get().favorites.includes(id) ? get().favorites.filter((x) => x !== id) : [id, ...get().favorites] }),
  addRequest: (r) => set({ requests: [r, ...get().requests] }),
  patchRequest: (id, p) => set({ requests: get().requests.map((r) => (r.id === id ? { ...r, ...p } : r)) }),
  forgetRequest: (id) => set({ requests: get().requests.filter((r) => r.id !== id) }),
}), { name: 'scratch-ink-local-v1', storage: createJSONStorage(() => AsyncStorage) }));

// ---------- Navigation ----------
export type Tab = 'home' | 'gallery' | 'names' | 'pricing' | 'me';
export type BookPrefill = { kind: 'design' | 'name' | 'custom'; design?: Design; nameText?: string; nameDate?: string };
type Nav = {
  tab: Tab; detail: string | null; zoom: { design: Design; stencil: boolean } | null; book: BookPrefill | null;
  artist: boolean; // signed in as the artist (sees stencils even when they're private)
  dashboard: boolean; // the artist dashboard is open
  go: (t: Tab) => void; open: (id: string | null) => void; setZoom: (z: Nav['zoom']) => void; startBooking: (b: BookPrefill | null) => void; setArtist: (v: boolean) => void; setDashboard: (v: boolean) => void;
};
export const useNav = create<Nav>()((set) => ({
  tab: 'home', detail: null, zoom: null, book: null, artist: false, dashboard: false,
  go: (tab) => set({ tab }), open: (detail) => set({ detail }), setZoom: (zoom) => set({ zoom }),
  startBooking: (book) => set({ book, detail: null, zoom: null }), setArtist: (artist) => set({ artist }), setDashboard: (dashboard) => set({ dashboard }),
}));

// ---------- What the artist controls (from the backend) ----------
type Live = {
  settings: Settings | null; overrides: Record<string, Override>; extras: Design[]; loaded: boolean;
  refresh: () => Promise<void>;
};
const toDesign = (x: ExtraDesign): Design => ({
  id: x.id, title: x.title, categories: x.categories, description: x.description, collection: x.collection, approved: true,
  shaded_image: x.shaded_path, stencil_image: x.stencil_path,
  remote: { shaded: artworkUrl(x.shaded_path), stencil: x.stencil_path ? artworkUrl(x.stencil_path) : null },
});
export const useLive = create<Live>()((set) => ({
  settings: null, overrides: {}, extras: [], loaded: false,
  refresh: async () => {
    if (!backendReady()) { set({ loaded: true }); return; }
    try {
      const r = await loadPublic();
      set({ settings: r.settings, overrides: Object.fromEntries(r.overrides.map((o) => [o.design_id, o])), extras: r.extras.map(toDesign), loaded: true });
    } catch { set({ loaded: true }); }
  },
}));

/** All designs clients can see: catalog plus artist-added, minus anything the artist hid. Featured first when asked. */
export function useVisibleDesigns(): Design[] {
  const { overrides, extras } = useLive();
  return [...DESIGNS, ...extras].filter((d) => !overrides[d.id]?.hidden);
}
/** Whether clients may switch to the stencil for this design. Never shown when there is no approved stencil. */
export function stencilAllowed(d: Design, settings: Settings | null, overrides: Record<string, Override>, artist: boolean) {
  if (!d.stencil_image) return false;
  if (artist) return true;
  const o = overrides[d.id]?.stencil_public;
  return o ?? settings?.stencils_public ?? true;
}
