import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Body, Button, Card, Field, H1, H2, PinPad } from '../components/ui';
import { colors, space } from '../theme/theme';
import { CURRENCIES, parseMoney } from '../domain/money';
import { useStore } from '../state/store';
import * as cloud from '../sync/cloudSync';
import { biometricAvailable, unlockWithBiometrics } from '../security/deviceGuard';

const Screen = ({ children }: { children: React.ReactNode }) => (
  <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
    <ScrollView contentContainerStyle={{ padding: space.lg, flexGrow: 1, justifyContent: 'center' }} keyboardShouldPersistTaps="handled">{children}</ScrollView>
  </SafeAreaView>
);

/** Step by step first-run: privacy -> Google -> PIN -> currency + safety limit. Or restore on a new phone. */
export function WelcomeScreen() {
  const { signIn, startSetup, restoreWithBlockStore, restoreWithPhrase, error } = useStore();
  const [step, setStep] = useState<'privacy' | 'google' | 'restore' | 'pin1' | 'pin2' | 'money'>('privacy');
  const [agreed, setAgreed] = useState(false);
  const [adult, setAdult] = useState(false);
  const [pin, setPin] = useState('');
  const [mode, setMode] = useState<'new' | 'restore'>('new');
  const [phrase, setPhrase] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [limit, setLimit] = useState('');
  const [busy, setBusy] = useState(false);

  const afterGoogle = async (): Promise<void> => {
    setBusy(true);
    await signIn();
    if (cloud.currentUid()) {
      const has = await cloud.hasCloudCopy().catch(() => false);
      setMode(has ? 'restore' : 'new');
      setStep(has ? 'restore' : 'pin1');
    }
    setBusy(false);
  };

  if (step === 'privacy') return (
    <Screen>
      <H1>Welcome to MoneyPulse</H1>
      <Body dim>See what is left after your loans, savings and spending, in one calm screen.</Body>
      <Card style={{ marginTop: space.lg }}>
        <H2>Your privacy, in plain words</H2>
        <Body>• Your numbers are locked on your phone.</Body>
        <Body>• A scrambled copy is kept in your own Google account so you can get it back on a new phone.</Body>
        <Body>• Nobody at MoneyPulse can read your numbers. We show no ads and sell nothing.</Body>
        <Body>• We never read your SMS, contacts or bank accounts.</Body>
      </Card>
      <View style={st.row}><Switch value={adult} onValueChange={setAdult} accessibilityLabel="I am 18 or older" /><Text style={st.label}>I am 18 years or older</Text></View>
      <View style={st.row}><Switch value={agreed} onValueChange={setAgreed} accessibilityLabel="I agree to the privacy terms" /><Text style={st.label}>I have read and agree to the privacy terms</Text></View>
      <Button label="Continue" disabled={!(agreed && adult)} onPress={() => setStep('google')} />
    </Screen>
  );

  if (step === 'google') return (
    <Screen>
      <H1>Sign in</H1>
      <Body dim>Use the Google account already on this phone. It keeps you signed in and lets you restore your data later.</Body>
      {error ? <Text style={st.err}>{error}</Text> : null}
      <View style={{ marginTop: space.lg }}><Button label={busy ? 'Please wait…' : 'Continue with Google'} disabled={busy} onPress={afterGoogle} /></View>
    </Screen>
  );

  if (step === 'restore') return (
    <Screen>
      <H1>Welcome back</H1>
      <Body dim>We found your saved data. Choose a new 6-digit PIN for this phone, then we will bring it back.</Body>
      <View style={{ marginTop: space.lg }}><Button label="Choose PIN and restore" onPress={() => setStep('pin1')} /></View>
    </Screen>
  );

  if (step === 'pin1') return <Screen><PinPad title="Create a 6-digit PIN" onComplete={p => { setPin(p); setStep('pin2'); }} /></Screen>;

  if (step === 'pin2') return (
    <Screen>
      <PinPad title="Enter the PIN again" error={error} onComplete={async p => {
        if (p !== pin) { useStore.setState({ error: 'The PINs did not match.' }); setStep('pin1'); return; }
        useStore.setState({ error: null });
        if (mode === 'restore') {
          const ok = await restoreWithBlockStore(pin);
          if (!ok) setStep('money'); // fall back to the Emergency Passkey screen below
        } else setStep('money');
      }} />
    </Screen>
  );

  // step === 'money'
  if (mode === 'restore') return (
    <Screen>
      <H1>Emergency Passkey</H1>
      <Body dim>Automatic restore was not available. Type the 12 words you saved when you first set up MoneyPulse.</Body>
      <Field label="Your 12 words" value={phrase} onChangeText={setPhrase} autoCapitalize="none" autoCorrect={false} multiline />
      {error ? <Text style={st.err}>{error}</Text> : null}
      <Button label="Restore my data" onPress={() => void restoreWithPhrase(pin, phrase)} />
    </Screen>
  );

  const limitMinor = parseMoney(limit);
  return (
    <Screen>
      <H1>Almost done</H1>
      <Field label="Currency (shown on screen)" value={currency} onChangeText={t => setCurrency(t.toUpperCase().slice(0, 3))}
        hint={`Examples: ${CURRENCIES.slice(0, 5).join(', ')}. You can change this any time from the top of the screen.`} autoCapitalize="characters" />
      <Field label="Warn me when money left falls below" value={limit} onChangeText={setLimit} keyboardType="decimal-pad" placeholder="e.g. 5000" />
      <Button label="Create my account" disabled={limitMinor === null || !(CURRENCIES as readonly string[]).includes(currency)}
        onPress={() => void startSetup(pin, currency, limitMinor ?? 0)} />
    </Screen>
  );
}

/** Shows the 12 words once. */
export function RecoveryCodeScreen() {
  const { pendingPhrase, confirmRecoveryCode } = useStore();
  const [saved, setSaved] = useState(false);
  const words = (pendingPhrase ?? '').split(' ');
  return (
    <Screen>
      <H1>Your Emergency Passkey</H1>
      <Body dim>These 12 words are your spare key. If you lose your phone and automatic restore does not work, they bring your data back. Write them in a notebook. Do not take a screenshot.</Body>
      <Card style={{ marginTop: space.md }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {words.map((w, i) => <Text key={i} style={st.word}>{i + 1}. {w}</Text>)}
        </View>
      </Card>
      <Body dim>We cannot show these again, and we cannot recover them for you.</Body>
      <View style={st.row}><Switch value={saved} onValueChange={setSaved} accessibilityLabel="I have written down my 12 words" /><Text style={st.label}>I have written them down safely</Text></View>
      <Button label="Done" disabled={!saved} onPress={() => void confirmRecoveryCode()} />
    </Screen>
  );
}

export function UnlockScreen() {
  const { unlockWithPin, unlockedByBiometrics, error } = useStore();
  useEffect(() => {
    void (async () => { if ((await biometricAvailable()) && (await unlockWithBiometrics())) await unlockedByBiometrics(); })();
  }, [unlockedByBiometrics]);
  return <Screen><PinPad title="Enter your PIN" error={error} onComplete={p => void unlockWithPin(p)} /></Screen>;
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 48, marginVertical: 4 },
  label: { color: colors.text, fontSize: 16, marginLeft: 12, flex: 1 },
  err: { color: colors.coral, marginVertical: space.sm, fontSize: 15 },
  word: { color: colors.text, fontSize: 18, width: '50%', paddingVertical: 6, fontWeight: '600' },
});
