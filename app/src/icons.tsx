import Svg, { Circle, Rect } from 'react-native-svg';
export * from 'lucide-react-native';

/** Instagram glyph (brand icons aren't in lucide), drawn to match lucide's 2px stroke. */
export function Instagram({ color = '#fff', size = 24 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Rect x={2.5} y={2.5} width={19} height={19} rx={5.5} />
      <Circle cx={12} cy={12} r={4.2} />
      <Circle cx={17.4} cy={6.6} r={0.9} fill={color} stroke="none" />
    </Svg>
  );
}
