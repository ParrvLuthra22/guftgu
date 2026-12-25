import Svg, { Circle, Path, Rect } from 'react-native-svg';

// Line icons on a 24 by 24 grid, drawn with a 1.9 stroke and round ends, as in the design.
const paths = {
  mic: (
    <>
      <Rect x={9} y={3} width={6} height={11} rx={3} />
      <Path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" />
    </>
  ),
  back: <Path d="M15 5l-7 7 7 7" />,
  close: <Path d="M6 6l12 12M18 6L6 18" />,
  pause: <Path d="M9 5.5v13M15 5.5v13" />,
  phone: (
    <>
      <Rect x={7} y={3} width={10} height={18} rx={2.5} />
      <Path d="M11 18h2" />
    </>
  ),
  lines: <Path d="M5 7h14M5 12h14M5 17h8" />,
  home: <Path d="M4 11l8-7 8 7v8a1.5 1.5 0 0 1-1.5 1.5H15v-6H9v6H5.5A1.5 1.5 0 0 1 4 19z" />,
  bars: <Path d="M5 20v-6M12 20V5M19 20v-10" />,
};

export type IconName = keyof typeof paths;

export function Icon({ name, size = 22, color, stroke = 1.9 }: { name: IconName; size?: number; color: string; stroke?: number }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {paths[name]}
    </Svg>
  );
}

// The logo: four bars, then one dot. A voice that gets cut off. Next to the word "Guftgu".
export function Mark({ color, width = 30 }: { color: string; width?: number }) {
  const height = (width * 20) / 30;
  return (
    <Svg width={width} height={height} viewBox="0 0 30 20" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Rect x={1.3} y={4.8} width={3.4} height={10.5} rx={1.7} fill={color} />
      <Rect x={7.3} y={4.9} width={3.4} height={10.2} rx={1.7} fill={color} />
      <Rect x={13.3} y={5.6} width={3.4} height={8.8} rx={1.7} fill={color} />
      <Rect x={19.3} y={4.8} width={3.4} height={10.4} rx={1.7} fill={color} />
      <Circle cx={27} cy={10} r={1.7} fill={color} />
    </Svg>
  );
}

// The investor's face: a tiny waveform on an amber disc. Two sizes in the design, so two drawings.
export function InvestorGlyph({ color, size = 18, variant = 'card' }: { color: string; size?: number; variant?: 'card' | 'sheet' }) {
  const sheet = variant === 'sheet';
  const box = sheet ? { w: 24, h: 20 } : { w: 18, h: 15 };
  return (
    <Svg
      width={size}
      height={(size * box.h) / box.w}
      viewBox={`0 0 ${box.w} ${box.h}`}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Path
        d={
          sheet
            ? 'M2.4 2.3v15.5M7.2 2.4v15.3M12 9.4v1.1M16.8 8.4v3.2M21.6 2.5v15'
            : 'M2.2 1.8v11.3M6.8 1.5v12M11.2 5.8v3.3M15.8 5.9v3.2'
        }
        stroke={color}
        strokeWidth={sheet ? 2.8 : 2.4}
        strokeLinecap="round"
        fill="none"
      />
    </Svg>
  );
}
