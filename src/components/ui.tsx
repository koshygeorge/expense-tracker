import React, { useState } from 'react';
import { Alert, Modal, Pressable, StyleSheet, Text, TextInput, View, type TextInputProps, type ViewStyle } from 'react-native';
import { colors, font, radius, space, TAP } from '../theme/theme';
import { CURRENCIES } from '../domain/money';

export const Card = ({ children, style }: { children: React.ReactNode; style?: ViewStyle }) => (
  <View style={[s.card, style]}>{children}</View>
);

export const H1 = ({ children }: { children: React.ReactNode }) => (
  <Text accessibilityRole="header" style={[font.h1, { color: colors.text }]}>{children}</Text>
);
export const H2 = ({ children }: { children: React.ReactNode }) => (
  <Text accessibilityRole="header" style={[font.h2, { color: colors.text, marginBottom: space.sm }]}>{children}</Text>
);
export const Body = ({ children, dim, color }: { children: React.ReactNode; dim?: boolean; color?: string }) => (
  <Text style={[font.body, { color: color ?? (dim ? colors.textDim : colors.text) }]}>{children}</Text>
);

interface BtnProps { label: string; onPress: () => void; kind?: 'primary' | 'ghost' | 'danger'; disabled?: boolean }
export const Button = ({ label, onPress, kind = 'primary', disabled }: BtnProps) => (
  <Pressable
    accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }}
    disabled={disabled} onPress={onPress}
    style={({ pressed }) => [s.btn, kind === 'ghost' && s.ghost, kind === 'danger' && s.danger, disabled && { opacity: 0.4 }, pressed && { opacity: 0.75, transform: [{ scale: 0.98 }] }]}
  >
    <Text style={[s.btnText, kind !== 'primary' && { color: kind === 'danger' ? colors.coral : colors.text }]}>{label}</Text>
  </Pressable>
);

export const Field = ({ label, hint, ...p }: TextInputProps & { label: string; hint?: string }) => (
  <View style={{ marginBottom: space.md }}>
    <Text style={[font.small, { color: colors.textDim, marginBottom: 4 }]}>{label}</Text>
    <TextInput accessibilityLabel={label} placeholderTextColor={colors.textDim} style={s.input} {...p} />
    {hint ? <Text style={[font.small, { color: colors.textDim, marginTop: 4 }]}>{hint}</Text> : null}
  </View>
);

/** Plain-language status pill: colour + icon + words (never colour alone). */
export const Pill = ({ text, tone }: { text: string; tone: 'good' | 'watch' | 'low' }) => {
  const c = tone === 'good' ? colors.mint : tone === 'watch' ? colors.amber : colors.coral;
  const icon = tone === 'good' ? '✓' : tone === 'watch' ? '!' : '▲';
  return <View style={[s.pill, { borderColor: c }]}><Text style={{ color: c, fontWeight: '700' }}>{icon} {text}</Text></View>;
};

/** Header with a currency dropdown. Switching only changes how amounts are displayed, so we confirm first. */
export const AppHeader = ({ title, currency, onCurrency }: { title: string; currency: string; onCurrency: (c: string) => void }) => {
  const [open, setOpen] = useState(false);
  const pick = (c: string): void => {
    setOpen(false);
    if (c === currency) return;
    Alert.alert(
      `Show amounts in ${c}?`,
      'This only changes the symbol and format on screen. Your numbers are not converted using exchange rates.',
      [{ text: 'Cancel', style: 'cancel' }, { text: 'Change', onPress: () => onCurrency(c) }],
    );
  };
  return (
    <View style={s.header}>
      <H1>{title}</H1>
      <Pressable accessibilityRole="button" accessibilityLabel={`Currency: ${currency}. Tap to change`} onPress={() => setOpen(true)} style={s.cur}>
        <Text style={{ color: colors.text, fontWeight: '700' }}>{currency} ▾</Text>
      </Pressable>
      <Modal transparent visible={open} animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={s.backdrop} onPress={() => setOpen(false)}>
          <View style={s.sheet}>
            <H2>Choose currency</H2>
            {CURRENCIES.map(c => (
              <Pressable key={c} accessibilityRole="button" accessibilityLabel={c} onPress={() => pick(c)} style={s.row}>
                <Text style={{ color: c === currency ? colors.mint : colors.text, fontSize: 17, fontWeight: c === currency ? '700' : '400' }}>{c}{c === currency ? '  ✓' : ''}</Text>
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </View>
  );
};

/** 6-digit PIN entry with big keys. */
export const PinPad = ({ onComplete, title, error }: { onComplete: (pin: string) => void; title: string; error?: string | null }) => {
  const [pin, setPin] = useState('');
  const press = (d: string): void => {
    const next = (pin + d).slice(0, 6);
    setPin(next);
    if (next.length === 6) { setTimeout(() => setPin(''), 150); onComplete(next); }
  };
  return (
    <View style={{ alignItems: 'center' }}>
      <H2>{title}</H2>
      <View style={{ flexDirection: 'row', gap: 12, marginVertical: space.md }} accessibilityLabel={`${pin.length} of 6 digits entered`}>
        {[0, 1, 2, 3, 4, 5].map(i => <View key={i} style={[s.dot, i < pin.length && { backgroundColor: colors.mint }]} />)}
      </View>
      {error ? <Text accessibilityLiveRegion="polite" style={{ color: colors.coral, marginBottom: space.sm }}>{error}</Text> : null}
      <View style={{ width: 260, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' }}>
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map(k => (
          <Pressable key={k || 'sp'} disabled={!k} accessibilityRole="button" accessibilityLabel={k === '⌫' ? 'Delete' : k || undefined}
            onPress={() => (k === '⌫' ? setPin(pin.slice(0, -1)) : press(k))} style={[s.key, !k && { opacity: 0 }]}>
            <Text style={{ color: colors.text, fontSize: 24, fontWeight: '600' }}>{k}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
};

const s = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.md, marginBottom: space.md, borderWidth: 1, borderColor: colors.border },
  btn: { minHeight: TAP + 4, borderRadius: radius.pill, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.lg, marginVertical: space.xs },
  ghost: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.border },
  danger: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.coral },
  btnText: { color: colors.onAccent, fontSize: 17, fontWeight: '700' },
  input: { minHeight: TAP, backgroundColor: colors.surfaceAlt, color: colors.text, borderRadius: radius.md, paddingHorizontal: space.md, fontSize: 17, borderWidth: 1, borderColor: colors.border },
  pill: { alignSelf: 'flex-start', borderWidth: 1.5, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 6 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.md, paddingTop: space.md, paddingBottom: space.sm },
  cur: { minHeight: TAP, minWidth: TAP, justifyContent: 'center', paddingHorizontal: 14, borderRadius: radius.pill, backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.border },
  backdrop: { flex: 1, backgroundColor: '#000A', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.surface, padding: space.lg, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, maxHeight: '75%' },
  row: { minHeight: TAP, justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: colors.border },
  dot: { width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: colors.mint },
  key: { width: 80, height: 64, margin: 4, borderRadius: radius.md, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
});
