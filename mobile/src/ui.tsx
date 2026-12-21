import type { PropsWithChildren, ReactNode } from 'react';
import { ActivityIndicator, ImageBackground, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import Markdown from 'react-native-markdown-display';

export const colors = {
  bg: '#100B1D', panel: '#1C142C', panelLight: '#251A38', line: '#382B4C',
  ink: '#FFF8F0', muted: '#C4B5D4', gold: '#F6D99A', violet: '#D5B6FF', danger: '#FFB5C5',
};

export type IconName = keyof typeof Ionicons.glyphMap;

export function Icon({ name, color = colors.gold, size = 22 }: { name: IconName; color?: string; size?: number }) {
  return <Ionicons name={name} color={color} size={size} />;
}

export function Copy({ children, color = colors.muted }: PropsWithChildren<{ color?: string }>) {
  return <Text style={[styles.copy, { color }]}>{children}</Text>;
}

export function Label({ children }: PropsWithChildren) {
  return <Text style={styles.label}>{children}</Text>;
}

export function Title({ children, small }: PropsWithChildren<{ small?: boolean }>) {
  return <Text accessibilityRole="header" style={[styles.title, small && styles.smallTitle]}>{children}</Text>;
}

export function Page({ children }: PropsWithChildren) {
  return <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
    {children}
  </ScrollView>;
}

export function Panel({ children }: PropsWithChildren) {
  return <View style={styles.panel}>{children}</View>;
}

export function Button({ label, onPress, variant = 'gold', disabled, busy, icon }: {
  label: string; onPress: () => void; variant?: 'gold' | 'quiet' | 'danger'; disabled?: boolean; busy?: boolean; icon?: IconName;
}) {
  const color = variant === 'gold' ? colors.bg : variant === 'danger' ? colors.danger : colors.gold;
  return <Pressable accessibilityRole="button" disabled={disabled || busy} onPress={onPress}
    accessibilityState={{ disabled: Boolean(disabled || busy), busy: Boolean(busy) }}
    style={({ pressed }) => [styles.button, variant === 'gold' ? styles.primary : styles.secondary,
      (disabled || busy) && { opacity: 0.6 }, pressed && { opacity: 0.78 }]}>
    {busy ? <ActivityIndicator color={color} /> : icon && <Icon name={icon} color={color} size={18} />}
    <Text style={[styles.buttonText, { color }]}>{label}</Text>
  </Pressable>;
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return <View style={{ gap: 6 }}>
    <Text style={styles.fieldLabel}>{label}</Text>
    <TextInput accessibilityLabel={label} placeholderTextColor={colors.muted} selectionColor={colors.gold} {...props} style={[styles.input, props.style]} />
  </View>;
}

export function Row({ icon, title, detail, onPress, trailing }: {
  icon: IconName | string; title: string; detail?: string; onPress?: () => void; trailing?: ReactNode;
}) {
  const content = <>
    <View style={styles.tile}>
      {icon in Ionicons.glyphMap ? <Icon name={icon as IconName} /> : <Text style={{ fontSize: 22, color: colors.gold }}>{icon}</Text>}
    </View>
    <View style={{ flex: 1, gap: 3 }}>
      <Text style={styles.rowTitle}>{title}</Text>
      {!!detail && <Copy>{detail}</Copy>}
    </View>
    {trailing ?? (onPress && <Icon name="chevron-forward" color={colors.muted} size={17} />)}
  </>;
  return onPress
    ? <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.row, pressed && { opacity: 0.75 }]}>{content}</Pressable>
    : <View style={styles.row}>{content}</View>;
}

export function Hero({ title, detail, action, onPress }: { title: string; detail: string; action?: string; onPress?: () => void }) {
  return <ImageBackground source={require('../assets/celestial.jpg')} resizeMode="cover" style={styles.hero} imageStyle={{ borderRadius: 22 }}>
    <LinearGradient colors={['#170D26F2', '#170D2600']} start={{ x: 0, y: 0 }} end={{ x: 0.92, y: 0 }} style={StyleSheet.absoluteFill} />
    <View style={styles.heroContent}>
      <Title>{title}</Title>
      <Copy>{detail}</Copy>
      {action && onPress && <Pressable accessibilityRole="button" onPress={onPress} style={styles.heroAction}>
        <Text style={styles.heroActionText}>{action}</Text><Icon name="arrow-forward" size={16} color={colors.bg} />
      </Pressable>}
    </View>
  </ImageBackground>;
}

export function ErrorCard({ error, retry, label }: { error: string; retry?: () => void; label: string }) {
  return <Panel><Text accessibilityRole="alert" style={styles.error}>{error}</Text>
    {retry && <Button label={label} onPress={retry} variant="quiet" />}
  </Panel>;
}

export function Loading({ label }: { label: string }) {
  return <View style={styles.loading} accessibilityRole="progressbar"><ActivityIndicator color={colors.gold} /><Copy>{label}</Copy></View>;
}

const markdownStyles = {
  body: { color: colors.ink, fontSize: 15, lineHeight: 24 },
  heading1: { color: colors.gold, fontSize: 24, marginTop: 16 },
  heading2: { color: colors.gold, fontSize: 21, marginTop: 14 },
  heading3: { color: colors.gold, fontSize: 18, marginTop: 12 },
  link: { color: colors.violet }, blockquote: { backgroundColor: colors.panelLight, borderColor: colors.gold },
  code_inline: { backgroundColor: colors.panelLight, color: colors.ink },
  code_block: { backgroundColor: colors.panelLight, color: colors.ink },
  fence: { backgroundColor: colors.panelLight, color: colors.ink },
  table: { borderColor: colors.line }, tr: { borderColor: colors.line },
};

export function RichText({ content }: { content: string }) {
  return <Markdown style={markdownStyles} onLinkPress={url => /^https:\/\//i.test(url)}
    rules={{ image: () => null }}>{content}</Markdown>;
}

export const styles = StyleSheet.create({
  page: { width: '100%', maxWidth: 620, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 18, paddingBottom: 30, gap: 18 },
  copy: { fontSize: 14, lineHeight: 21 },
  label: { color: colors.gold, fontSize: 12, fontWeight: '700', letterSpacing: 1.65 },
  title: { color: colors.ink, fontSize: 39, lineHeight: 45, fontFamily: 'CormorantGaramond_700Bold' },
  smallTitle: { fontSize: 28, lineHeight: 34 },
  panel: { backgroundColor: colors.panel, borderRadius: 19, padding: 17, gap: 12, borderWidth: 1, borderColor: colors.line },
  button: { minHeight: 49, paddingHorizontal: 14, paddingVertical: 11, borderRadius: 13, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
  primary: { backgroundColor: colors.gold },
  secondary: { backgroundColor: colors.panel, borderWidth: 1, borderColor: colors.line },
  buttonText: { fontWeight: '700', fontSize: 14, textAlign: 'center' },
  input: { borderRadius: 12, color: colors.ink, backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 13, paddingVertical: 11, fontSize: 16, minHeight: 46 },
  fieldLabel: { color: colors.ink, fontWeight: '600', fontSize: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 11, padding: 12, borderColor: colors.line, borderWidth: 1, borderRadius: 16, backgroundColor: colors.panel },
  rowTitle: { fontWeight: '700', color: colors.ink, fontSize: 16 },
  tile: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: colors.panelLight },
  hero: { borderRadius: 22, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' },
  heroContent: { padding: 20, minHeight: 200, gap: 10, maxWidth: '75%', justifyContent: 'center', alignItems: 'flex-start' },
  heroAction: { paddingVertical: 9, paddingHorizontal: 12, borderRadius: 10, backgroundColor: colors.gold, flexDirection: 'row', alignItems: 'center', gap: 6 },
  heroActionText: { color: colors.bg, fontWeight: '700', fontSize: 13 },
  error: { color: colors.danger, lineHeight: 21 },
  loading: { padding: 26, alignItems: 'center', justifyContent: 'center', gap: 10 },
});
