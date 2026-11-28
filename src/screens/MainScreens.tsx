import React, { useState } from 'react';
import { Alert, ScrollView, Share, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppHeader, Body, Button, Card, Field, H2, Pill } from '../components/ui';
import { colors, font, healthColor, space, type Health } from '../theme/theme';
import { formatMoney, parseMoney } from '../domain/money';
import { useStore } from '../state/store';
import type { ExpenseCategory, InvestmentType } from '../domain/types';

export const Page = ({ title, children }: { title: string; children: React.ReactNode }) => {
  const { settings, setCurrency } = useStore();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader title={title} currency={settings.currency} onCurrency={setCurrency} />
      <ScrollView contentContainerStyle={{ padding: space.md, paddingBottom: 120 }} keyboardShouldPersistTaps="handled">{children}</ScrollView>
    </SafeAreaView>
  );
};

const CATEGORY_LABEL: Record<string, string> = { GYM: 'Gym', TRANSPORT: 'Transport', MOBILE_DATA: 'Mobile & data', FOOD: 'Food', OTHER: 'Other' };
const label = (k: string): string => CATEGORY_LABEL[k] ?? k.replace('CUSTOM:', '');
const INVEST_TYPES: [InvestmentType, string][] = [
  ['MUTUAL_FUND', 'Mutual fund / SIP'], ['POST_OFFICE', 'Post office'], ['NPS', 'NPS'], ['PPF', 'PPF'], ['INSURANCE', 'Insurance'],
  ['SHARES', 'Shares'], ['FIXED_DEPOSIT', 'Fixed deposit'], ['GOLD', 'Gold'], ['EPF_VPF', 'EPF / VPF'], ['OTHER', 'Other'],
];

/* ---------------- HOME: "Money Glass" ---------------- */
export function HomeScreen() {
  const { delta, settings, alerts, lock, commitments, payments, income, markPaid } = useStore();
  const f = (n: number): string => formatMoney(n, settings.currency);
  const pct = delta.income > 0 ? Math.max(0, Math.min(1, delta.left / delta.income)) : 0;
  const health: Health = income.length === 0 ? 'good' : delta.left < settings.thresholdMinor ? 'low' : delta.left < settings.thresholdMinor * 1.5 ? 'watch' : 'good';
  const sentence = income.length === 0 ? 'Add this month’s income to get started.'
    : health === 'low' ? `You are below your safety limit of ${f(settings.thresholdMinor)}.`
    : `You have ${f(delta.left)} free this month.`;
  const paid = new Set(payments.map(p => p.commitmentId));
  const today = new Date().getDate();
  const upcoming = commitments.filter(c => !paid.has(c.id)).sort((a, b) => a.dueDay - b.dueDay).slice(0, 4);

  return (
    <Page title="Home">
      <Card>
        <Text style={{ color: colors.textDim }}>Money left this month</Text>
        <Text accessibilityLabel={`Money left ${f(delta.left)}`} style={[font.big, { color: healthColor(health), marginVertical: 6 }]}>{f(delta.left)}</Text>
        <View accessibilityLabel={`${Math.round(pct * 100)} percent of income left`} style={{ height: 16, borderRadius: 8, backgroundColor: colors.surfaceAlt, overflow: 'hidden' }}>
          <View style={{ width: `${pct * 100}%`, height: '100%', backgroundColor: healthColor(health) }} />
        </View>
        <View style={{ marginTop: space.sm }}><Body>{sentence}</Body></View>
        <View style={{ marginTop: space.sm }}>
          <Pill tone={health} text={health === 'good' ? 'On track' : health === 'watch' ? 'Getting close to your limit' : 'Needs attention'} />
        </View>
      </Card>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
        {[['Coming in', delta.income, colors.mint], ['Set aside', delta.committed, colors.accent], ['Charity', delta.charity, colors.amber], ['Spent', delta.spent, colors.coral]].map(([n, v, c]) => (
          <Card key={n as string} style={{ width: '48%' }}>
            <Text style={{ color: colors.textDim }}>{n as string}</Text>
            <Text style={[font.h2, { color: c as string }]}>{f(v as number)}</Text>
          </Card>
        ))}
      </View>

      {alerts.map((a, i) => (
        <Card key={i} style={{ borderColor: colors.coral }}>
          <Pill tone="low" text={a.kind === 'LOW_BALANCE' ? 'Balance low' : 'Please update'} />
          <View style={{ marginTop: 6 }}><Body>{a.kind === 'LOW_BALANCE' ? 'Your money left is below the limit you set.' : `${commitments.find(c => c.id === a.commitmentId)?.name ?? 'A payment'} is past its due date and not marked paid.`}</Body></View>
          {a.commitmentId ? <Button label="Mark as paid" kind="ghost" onPress={() => markPaid(a.commitmentId as string)} /> : null}
        </Card>
      ))}

      {lock.locked ? (
        <Card style={{ borderColor: colors.amber }}>
          <Pill tone="watch" text="Savings shield is on" />
          <View style={{ marginTop: 6 }}><Body dim>For the rest of this month your savings amounts cannot be lowered or removed. Your real bank money is never touched. You can still mark payments as paid and use charity freely.</Body></View>
        </Card>
      ) : null}

      <H2>Coming up</H2>
      {upcoming.length === 0 ? <Body dim>Nothing pending. Nice.</Body> : upcoming.map(c => (
        <Card key={c.id}>
          <Text style={{ color: colors.text, fontWeight: '700', fontSize: 17 }}>{c.name}</Text>
          <Body dim>{f(c.amount)} · due on the {c.dueDay}{ord(c.dueDay)}{today > c.dueDay ? ' · overdue' : ''}</Body>
          <Button label="I paid this" kind="ghost" onPress={() => markPaid(c.id)} />
        </Card>
      ))}
    </Page>
  );
}
const ord = (n: number): string => (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');

/* ---------------- PLAN: income, loans, investments, charity ---------------- */
export function PlanScreen() {
  const { settings, income, addIncome, commitments, saveCommitment, removeCommitment, lock, charity, setCharity, suggestions } = useStore();
  const f = (n: number): string => formatMoney(n, settings.currency);
  const [inc, setInc] = useState('');
  const [kind, setKind] = useState<'LOAN' | 'INVESTMENT'>('LOAN');
  const [type, setType] = useState<InvestmentType>('MUTUAL_FUND');
  const [name, setName] = useState('');
  const [amt, setAmt] = useState('');
  const [day, setDay] = useState('');
  const [char, setChar] = useState('');
  const amount = parseMoney(amt); const dueDay = Number(day);
  const valid = name.trim().length > 0 && amount !== null && amount > 0 && dueDay >= 1 && dueDay <= 28;
  const blocked = kind === 'INVESTMENT' && lock.locked;

  return (
    <Page title="My plan">
      <H2>Income this month</H2>
      {income.map(i => <Body key={i.id}>{i.label}: {f(i.amount)}</Body>)}
      <Field label="Add salary or other income" value={inc} onChangeText={setInc} keyboardType="decimal-pad" placeholder="e.g. 80000" />
      <Button label="Add income" disabled={parseMoney(inc) === null} onPress={() => { addIncome('Income', parseMoney(inc) ?? 0); setInc(''); }} />

      <H2>Must-pay items</H2>
      <Body dim>Loan payments and savings you set aside every month.</Body>
      {commitments.map(c => (
        <Card key={c.id}>
          <Text style={{ color: colors.text, fontWeight: '700', fontSize: 17 }}>{c.name}</Text>
          <Body dim>{c.kind === 'LOAN' ? 'Loan payment' : INVEST_TYPES.find(t => t[0] === c.investmentType)?.[1] ?? 'Investment'} · {f(c.amount)} · day {c.dueDay}</Body>
          {suggestions[`INV:${c.id}`] ? <Body color={colors.mint}>Same for 3 months: {f(suggestions[`INV:${c.id}`] as number)}</Body> : null}
          <Button label="Remove" kind="danger" onPress={() => { if (!removeCommitment(c.id)) Alert.alert('Savings shield', 'Savings cannot be removed this month because your balance went below your limit.'); }} />
        </Card>
      ))}

      <Card>
        <H2>Add a loan or savings item</H2>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}><Button label="Loan" kind={kind === 'LOAN' ? 'primary' : 'ghost'} onPress={() => setKind('LOAN')} /></View>
          <View style={{ flex: 1 }}><Button label="Investment" kind={kind === 'INVESTMENT' ? 'primary' : 'ghost'} onPress={() => setKind('INVESTMENT')} /></View>
        </View>
        {kind === 'INVESTMENT' ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: space.sm }}>
            {INVEST_TYPES.map(([k, l]) => (
              <View key={k}><Button label={l} kind={type === k ? 'primary' : 'ghost'} onPress={() => setType(k)} /></View>
            ))}
          </View>
        ) : null}
        <Field label="Name" value={name} onChangeText={setName} placeholder={kind === 'LOAN' ? 'e.g. Home loan' : 'e.g. Index fund SIP'} />
        <Field label="Amount each month" value={amt} onChangeText={setAmt} keyboardType="decimal-pad" />
        <Field label="Due day of the month (1 to 28)" value={day} onChangeText={setDay} keyboardType="number-pad" />
        {blocked ? <Body color={colors.amber}>Savings shield is on, so new savings items can be added next month.</Body> : null}
        <Button label="Save" disabled={!valid || blocked} onPress={() => {
          const ok = saveCommitment({ kind, name: name.trim(), amount: amount ?? 0, dueDay, mandatory: true, ...(kind === 'INVESTMENT' ? { investmentType: type } : {}) });
          if (ok) { setName(''); setAmt(''); setDay(''); }
        }} />
      </Card>

      <H2>Charity and giving</H2>
      <Body dim>Always flexible. Change it any time, even when your savings shield is on.</Body>
      <Body>Planned {f(charity.planned)} · Given {f(charity.given)}</Body>
      <Field label="Set this month’s charity amount" value={char} onChangeText={setChar} keyboardType="decimal-pad" />
      <Button label="Update charity" disabled={parseMoney(char) === null} onPress={() => { setCharity(parseMoney(char) ?? 0, Math.min(charity.given, parseMoney(char) ?? 0)); setChar(''); }} />
      <Button label="Mark planned amount as given" kind="ghost" onPress={() => setCharity(charity.planned, charity.planned)} />
    </Page>
  );
}

/* ---------------- SPEND ---------------- */
export function SpendScreen() {
  const { settings, expenses, addExpense, suggestions } = useStore();
  const f = (n: number): string => formatMoney(n, settings.currency);
  const [cat, setCat] = useState<ExpenseCategory>('FOOD');
  const [custom, setCustom] = useState('');
  const [amt, setAmt] = useState('');
  const [note, setNote] = useState('');
  const cats: ExpenseCategory[] = ['FOOD', 'TRANSPORT', 'MOBILE_DATA', 'GYM', 'OTHER'];
  const chosen: ExpenseCategory = custom.trim() ? (`CUSTOM:${custom.trim()}` as ExpenseCategory) : cat;
  const fills = Object.entries(suggestions).filter(([k]) => !k.startsWith('INV:'));

  return (
    <Page title="Spending">
      {fills.map(([k, v]) => (
        <Card key={k} style={{ borderColor: colors.mint }}>
          <Body>{label(k)} was about {f(v)} for 3 months. Add it again?</Body>
          <Button label={`Yes, add ${f(v)}`} onPress={() => addExpense(k as ExpenseCategory, v, 'Auto-filled')} />
        </Card>
      ))}
      <Card>
        <H2>Add spending</H2>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {cats.map(c => <View key={c}><Button label={label(c)} kind={cat === c && !custom ? 'primary' : 'ghost'} onPress={() => { setCat(c); setCustom(''); }} /></View>)}
        </View>
        <Field label="Or your own category" value={custom} onChangeText={setCustom} placeholder="e.g. Pets" />
        <Field label="Amount" value={amt} onChangeText={setAmt} keyboardType="decimal-pad" />
        <Field label="Note (optional)" value={note} onChangeText={setNote} />
        <Button label="Add" disabled={parseMoney(amt) === null} onPress={() => { addExpense(chosen, parseMoney(amt) ?? 0, note || undefined); setAmt(''); setNote(''); }} />
      </Card>
      <H2>This month</H2>
      {expenses.length === 0 ? <Body dim>No spending added yet.</Body> : expenses.map(e => (
        <Card key={e.id}><Text style={{ color: colors.text, fontWeight: '700' }}>{label(e.category)} · {f(e.amount)}</Text>{e.note ? <Body dim>{e.note}</Body> : null}</Card>
      ))}
    </Page>
  );
}

/* ---------------- INSIGHTS: Spending spikes ---------------- */
export function InsightsScreen() {
  const { bleed, settings, expenses } = useStore();
  const f = (n: number): string => formatMoney(n, settings.currency);
  const total = expenses.reduce((a, e) => a + e.amount, 0);
  const byCat = Object.entries(expenses.reduce<Record<string, number>>((m, e) => ({ ...m, [e.category]: (m[e.category] ?? 0) + e.amount }), {})).sort((a, b) => b[1] - a[1]);
  return (
    <Page title="Spending spikes">
      <Body dim>Categories costing noticeably more than your usual. Best read near the end of the month, because early in the month spending looks smaller.</Body>
      <View style={{ height: space.md }} />
      {bleed.length === 0 ? <Card><Body>No spikes found. Your spending looks steady.</Body></Card> : bleed.map(b => (
        <Card key={b.category} style={{ borderColor: colors.coral }}>
          <Text style={{ color: colors.coral, fontWeight: '800', fontSize: 18 }}>▲ {label(b.category)} +{b.percent}%</Text>
          <Body>{f(b.current)} this month, usually about {f(b.average)}. That is {f(b.increase)} more.</Body>
        </Card>
      ))}
      <H2>Where it went this month</H2>
      {byCat.map(([k, v]) => (
        <View key={k} style={{ marginBottom: space.sm }}>
          <Body>{label(k)} · {f(v)}</Body>
          <View style={{ height: 12, borderRadius: 6, backgroundColor: colors.surfaceAlt }}>
            <View style={{ width: `${total ? (v / total) * 100 : 0}%`, height: '100%', borderRadius: 6, backgroundColor: colors.accent }} />
          </View>
        </View>
      ))}
    </Page>
  );
}

/* ---------------- SETTINGS ---------------- */
export function SettingsScreen() {
  const { settings, setThreshold, exportData, deleteEverything, lockApp } = useStore();
  const [limit, setLimit] = useState('');
  return (
    <Page title="Settings">
      <Card>
        <H2>Safety limit</H2>
        <Body dim>Current: {formatMoney(settings.thresholdMinor, settings.currency)}. You get a warning when money left goes below this.</Body>
        <Field label="New safety limit" value={limit} onChangeText={setLimit} keyboardType="decimal-pad" />
        <Button label="Save limit" disabled={parseMoney(limit) === null} onPress={() => { setThreshold(parseMoney(limit) ?? 0); setLimit(''); }} />
      </Card>
      <Card>
        <H2>Your data</H2>
        <Button label="Export my data" kind="ghost" onPress={() => void Share.share({ message: exportData(), title: 'MoneyPulse data' })} />
        <Button label="Lock the app now" kind="ghost" onPress={lockApp} />
        <Button label="Delete my account and all data" kind="danger" onPress={() => Alert.alert('Delete everything?', 'This erases your data from this phone and from your Google backup. It cannot be undone.', [
          { text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => void deleteEverything() }])} />
      </Card>
      <Card>
        <H2>About privacy</H2>
        <Body dim>Your numbers are locked with a key that lives on your phone. The copy in your Google account is scrambled and unreadable to us and to Google. We use no ads and no tracking.</Body>
      </Card>
    </Page>
  );
}
