import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { colors } from '../theme';
import { Icon, IconName } from './icons';

export type Tab = 'home' | 'practise' | 'progress';

const tabs: { id: Tab; label: string; icon: IconName }[] = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'practise', label: 'Practise', icon: 'mic' },
  { id: 'progress', label: 'Progress', icon: 'bars' },
];

// Floats over the bottom of a screen. Give the screen's scroll view about 120 of bottom padding.
export function TabBar({ active, onChange }: { active: Tab; onChange: (tab: Tab) => void }) {
  const insets = useSafeAreaInsets();
  // The design puts the bar 26 above the bottom edge of an iPhone with a home indicator (34).
  const bottom = insets.bottom > 0 ? insets.bottom - 8 : 16;

  return (
    <>
      {/* The one fade in the app: content slides under the bar without a hard edge. */}
      <Svg
        pointerEvents="none"
        style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}
        width="100%"
        height={130 + insets.bottom}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Defs>
          <LinearGradient id="tabfade" x1="0" y1="1" x2="0" y2="0">
            <Stop offset="0.45" stopColor={colors.bg} stopOpacity={1} />
            <Stop offset="1" stopColor={colors.bg} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#tabfade)" />
      </Svg>
      <View
        accessibilityRole="tablist"
        style={{
          position: 'absolute',
          left: 24,
          right: 24,
          bottom,
          height: 60,
          padding: 4,
          borderRadius: 30,
          backgroundColor: colors.raised,
          flexDirection: 'row',
          alignItems: 'center',
          columnGap: 4,
          shadowColor: '#000',
          shadowOpacity: 0.45,
          shadowRadius: 15,
          shadowOffset: { width: 0, height: 10 },
        }}
      >
        {tabs.map((t) => {
          const on = t.id === active;
          return (
            <Pressable
              key={t.id}
              accessibilityRole="tab"
              accessibilityLabel={t.label}
              accessibilityState={{ selected: on }}
              onPress={() => onChange(t.id)}
              style={{
                flex: 1,
                height: 52,
                borderRadius: 26,
                alignItems: 'center',
                justifyContent: 'center',
                rowGap: 2,
                backgroundColor: on ? colors.tabActive : 'transparent',
              }}
            >
              <Icon name={t.icon} size={22} color={on ? colors.text : colors.muted} />
              <Text maxFontSizeMultiplier={1.2} style={{ fontSize: 11, fontWeight: '600', color: on ? colors.text : colors.muted }}>
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </>
  );
}
