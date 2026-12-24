import { Text, TextProps } from 'react-native';
import { colors } from '../theme';

// Text with the app defaults: cream-white colour, and it stops growing at 130% so layouts survive larger text.
export function Txt({ style, ...props }: TextProps) {
  return <Text maxFontSizeMultiplier={1.3} {...props} style={[{ color: colors.text }, style]} />;
}
