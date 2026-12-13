import { Image, type ImageStyle } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native';
import { ORIGINAL, THUMB } from './art';
import type { Design } from './catalog';
import { C, CHROME, F, R, S, T } from './theme';

export const tap = () => Haptics.selectionAsync().catch(() => {});

/** Artwork exactly as approved: contain-fit, never cropped, on its own white paper. */
export function Art({ design, stencil = false, size = 'full', style }: { design: Design; stencil?: boolean; size?: 'thumb' | 'full'; style?: StyleProp<ImageStyle> }) {
  const path = stencil && design.stencil_image ? design.stencil_image : design.shaded_image;
  const src = design.remote
    ? { uri: stencil && design.remote.stencil ? design.remote.stencil : design.remote.shaded }
    : (size === 'thumb' ? THUMB[path] : ORIGINAL[path]) ?? ORIGINAL[path];
  return (
    <Image source={src} style={[{ width: '100%', height: '100%' }, style]} contentFit="contain" transition={180}
      accessibilityLabel={`${design.title}${stencil ? ', stencil' : ''}`} recyclingKey={`${path}-${size}`} />
  );
}

/** Chrome-rimmed surface: the metal edge from the logo, around anything that should feel premium. */
export function Chrome({ children, radius = R.l, style, inner }: { children: ReactNode; radius?: number; style?: StyleProp<ViewStyle>; inner?: StyleProp<ViewStyle> }) {
  return (
    <LinearGradient colors={CHROME} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[{ borderRadius: radius, padding: 1.2 }, style]}>
      <View style={[{ borderRadius: radius - 1, backgroundColor: C.surface, overflow: 'hidden' }, inner]}>{children}</View>
    </LinearGradient>
  );
}

type BtnKind = 'lime' | 'chrome' | 'ghost' | 'danger';
export function Button({ title, onPress, kind = 'lime', icon, disabled, busy, style, small }: {
  title: string; onPress: () => void; kind?: BtnKind; icon?: ReactNode; disabled?: boolean; busy?: boolean; style?: StyleProp<ViewStyle>; small?: boolean;
}) {
  const h = small ? 40 : 54;
  const label = (color: string) => (
    <View style={[st.btnRow, { height: h - (kind === 'chrome' ? 2.4 : 0) }]}>
      {busy ? <ActivityIndicator color={color} /> : icon}
      <Text style={[st.btnText, small && { fontSize: 15 }, { color }]} numberOfLines={1}>{title}</Text>
    </View>
  );
  const press = () => { if (disabled || busy) return; tap(); onPress(); };
  return (
    <Pressable onPress={press} disabled={disabled || busy} accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ disabled: !!disabled, busy: !!busy }}
      style={({ pressed }) => [{ opacity: disabled ? 0.4 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] }, style]}>
      {kind === 'lime' && <View style={[st.lime, { height: h, borderRadius: h / 2 }]}>{label(C.black)}</View>}
      {kind === 'chrome' && <Chrome radius={h / 2} inner={{ backgroundColor: C.raised }}>{label(C.white)}</Chrome>}
      {kind === 'ghost' && <View style={[st.ghost, { height: h, borderRadius: h / 2 }]}>{label(C.white)}</View>}
      {kind === 'danger' && <View style={[st.ghost, { height: h, borderRadius: h / 2, borderColor: C.danger }]}>{label(C.danger)}</View>}
    </Pressable>
  );
}

export function Chip({ label, on, onPress, count }: { label: string; on?: boolean; onPress: () => void; count?: number }) {
  return (
    <Pressable onPress={() => { tap(); onPress(); }} style={({ pressed }) => [st.chip, on && st.chipOn, pressed && { transform: [{ scale: 0.96 }] }]}
      accessibilityRole="button" accessibilityState={{ selected: !!on }}>
      <Text style={[st.chipText, on && { color: C.black }]}>{label}{count != null ? `  ${count}` : ''}</Text>
    </Pressable>
  );
}

export function Field({ label, hint, error, ...p }: TextInputProps & { label: string; hint?: string; error?: string }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={T.label}>{label}</Text>
      <TextInput placeholderTextColor={C.faint} selectionColor={C.lime} {...p} accessibilityLabel={label}
        style={[st.input, p.multiline && { minHeight: 96, paddingTop: 14, textAlignVertical: 'top' }, !!error && { borderColor: C.danger }, p.style]} />
      {!!error && <Text style={[T.caption, { color: C.danger }]}>{error}</Text>}
      {!error && !!hint && <Text style={T.caption}>{hint}</Text>}
    </View>
  );
}

/** Brush-lettered section head: the INK drip, used sparingly. */
export function Brush({ children, size = 34, color = C.lime }: { children: string; size?: number; color?: string }) {
  return <Text style={{ fontFamily: F.brush, fontSize: size, lineHeight: size * 1.15, color }} accessibilityRole="header">{children}</Text>;
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[st.card, style]}>{children}</View>;
}

const st = StyleSheet.create({
  btnRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: S.s, paddingHorizontal: S.xl },
  btnText: { fontFamily: F.bold, fontSize: 17, letterSpacing: 0.2 },
  lime: { backgroundColor: C.lime, boxShadow: `0 0 22px ${C.limeGlow}` },
  ghost: { borderWidth: 1, borderColor: C.lineStrong, backgroundColor: 'transparent' },
  chip: { minHeight: 38, paddingHorizontal: 14, borderRadius: R.pill, borderWidth: 1, borderColor: C.lineStrong, justifyContent: 'center', backgroundColor: C.surface },
  chipOn: { backgroundColor: C.lime, borderColor: C.lime },
  chipText: { fontFamily: F.semibold, fontSize: 14, color: C.white },
  input: { minHeight: 52, borderRadius: R.m, borderWidth: 1, borderColor: C.line, backgroundColor: C.raised, paddingHorizontal: S.l, color: C.white, fontFamily: F.medium, fontSize: 16 },
  card: { backgroundColor: C.surface, borderRadius: R.l, borderWidth: 1, borderColor: C.line, padding: S.l, gap: S.m },
});
