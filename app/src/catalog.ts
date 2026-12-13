import raw from './catalog.json';

// catalog.json is the source of truth: IDs, titles, categories and file paths come straight from it.
export type Design = {
  id: string;
  title: string;
  categories: string[];
  description: string;
  collection: 'signature' | 'name' | string;
  approved: boolean;
  shaded_image: string;
  stencil_image: string | null;
  /** Designs the artist adds later from the dashboard live in storage, not in the app bundle. */
  remote?: { shaded: string; stencil: string | null };
};
export type Price = { service: string; price: number; starting_at: boolean };

type Meta = { width: number; height: number };
export const CATALOG = raw as unknown as {
  brand: string;
  designs: Design[];
  image_metadata: Record<string, Meta>;
  contact: { location: string; travel: string; instagram: string; phone: string };
  flyer_prices_usd: Price[];
};

export const DESIGNS: Design[] = CATALOG.designs.filter((d) => d.approved);
export const SIGNATURE = DESIGNS.filter((d) => d.collection === 'signature');
export const NAME_DESIGNS = DESIGNS.filter((d) => d.collection === 'name');
export const CONTACT = CATALOG.contact;
export const PRICES = CATALOG.flyer_prices_usd;
export const NAME_PRICE = PRICES.find((p) => /^names/i.test(p.service));

/** Native size of an image, so the detail view shows it uncropped at its real aspect ratio. */
export const aspect = (path: string) => { const m = CATALOG.image_metadata[path]; return m ? m.width / m.height : 2 / 3; };

/** Every category used by the signature designs, in catalog order. */
export const CATEGORIES: string[] = [...new Set(SIGNATURE.flatMap((d) => d.categories))];

export const money = (p: Price) => `${p.starting_at ? 'From ' : ''}$${p.price}`;
export const igUrl = () => `https://instagram.com/${CONTACT.instagram.replace(/^@/, '')}`;
export const telUrl = () => `tel:${CONTACT.phone.replace(/[^\d+]/g, '')}`;
export const smsUrl = () => `sms:${CONTACT.phone.replace(/[^\d+]/g, '')}`;
