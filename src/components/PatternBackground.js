import { StyleSheet } from 'react-native';
import Svg, { Circle, Defs, Line, Path, Pattern, Rect } from 'react-native-svg';
import AnimatedBackground from './AnimatedBackground';
import { PATTERNS } from '../theme/themes';

// Seçilen motifi ekranın arkasına, yazıları rahatsız etmeyecek kadar silik çizer.
function PatternTile({ id, pattern, color }) {
  switch (pattern) {
    case 'noktali':
      return (
        <Pattern id={id} width={22} height={22} patternUnits="userSpaceOnUse">
          <Circle cx={11} cy={11} r={1.6} fill={color} />
        </Pattern>
      );
    case 'cizgili':
      return (
        <Pattern id={id} width={18} height={18} patternUnits="userSpaceOnUse">
          <Line x1={0} y1={18} x2={18} y2={0} stroke={color} strokeWidth={1.2} />
        </Pattern>
      );
    case 'kareli':
      return (
        <Pattern id={id} width={26} height={26} patternUnits="userSpaceOnUse">
          <Path d="M26 0 L0 0 0 26" fill="none" stroke={color} strokeWidth={1} />
        </Pattern>
      );
    case 'dalgali':
      return (
        <Pattern id={id} width={40} height={20} patternUnits="userSpaceOnUse">
          <Path d="M0 10 Q10 0 20 10 T40 10" fill="none" stroke={color} strokeWidth={1.3} />
        </Pattern>
      );
    case 'elmas':
      return (
        <Pattern id={id} width={24} height={24} patternUnits="userSpaceOnUse">
          <Path d="M12 2 L22 12 L12 22 L2 12 Z" fill="none" stroke={color} strokeWidth={1} />
        </Pattern>
      );
    default:
      return null;
  }
}

export default function PatternBackground({ pattern, color, opacity = 0.09, style, preview = false }) {
  if (!pattern || pattern === 'duz') return null;
  if (PATTERNS[pattern]?.animated) return <AnimatedBackground key={pattern} pattern={pattern} preview={preview} />;
  const id = `motif-${pattern}`;
  return (
    <Svg style={[StyleSheet.absoluteFill, style]} pointerEvents="none">
      <Defs>
        <PatternTile id={id} pattern={pattern} color={color} />
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} opacity={opacity} />
    </Svg>
  );
}
