import { useState } from 'react';
import { Image, Linking, Text, View } from 'react-native';
import { apiOrigin, authenticate } from './api';
import { useAction, useApi, useLanguage, useSession } from './session';
import { Button, colors, Copy, ErrorCard, Field, Hero, Label, Page, Panel, Row, Title } from './ui';

export function LanguageButton() {
  const { language, toggleLanguage } = useLanguage();
  return <Button label={language === 'en' ? 'မြန်မာ' : 'English'} icon="globe-outline" onPress={toggleLanguage} variant="quiet" />;
}

export function Auth({ onAuthenticate }: { onAuthenticate: (token: string) => Promise<void> }) {
  const { t } = useLanguage();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const action = useAction();
  const joining = mode === 'register';
  const label = joining ? t('Create account', 'အကောင့်ဖွင့်မည်') : t('Sign in', 'ဝင်မည်');

  function submit() {
    return action.run(async () => {
      if (!email.trim() || !password) throw new Error(t('Enter your email and password.', 'အီးမေးလ်နှင့် စကားဝှက် ထည့်ပါ။'));
      await onAuthenticate(await authenticate(mode, email.trim(), password));
    });
  }

  return <Page>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Image source={require('../assets/icon.png')} style={{ width: 40, height: 40, borderRadius: 11 }} />
        <Text style={{ color: colors.ink, fontSize: 24, fontFamily: 'CormorantGaramond_700Bold' }}>NatKhatai</Text>
      </View>
      <LanguageButton />
    </View>
    <Hero title={t('Written in the stars', 'ကြယ်တာရာတို့၏ လမ်းညွှန်')} detail={t('Personal readings and Myanmar astrology guidance.', 'ကိုယ်ပိုင်ဟောစာတမ်းများနှင့် မြန်မာဗေဒင် လမ်းညွှန်ချက်များ။')} />
    <Panel>
      <Title small>{joining ? t('Begin your reading', 'စတင်ဖတ်ရှုမည်') : t('Welcome back', 'ပြန်လည်ကြိုဆိုပါသည်')}</Title>
      <Field label={t('Email', 'အီးမေးလ်')} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" editable={!action.busy} />
      <Field label={t('Password', 'စကားဝှက်')} value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoComplete={joining ? 'new-password' : 'current-password'} editable={!action.busy} onSubmitEditing={submit} />
      {!!action.error && <ErrorCard error={action.error} label="" />}
      <Button label={label} onPress={submit} busy={action.busy} icon="arrow-forward" />
    </Panel>
    <Button label={joining ? t('Already have an account? Sign in', 'အကောင့်ရှိပြီးသားလား။ ဝင်မည်') : t('New to NatKhatai? Create an account', 'NatKhatai တွင် အကောင့်ဖွင့်မည်')} variant="quiet" disabled={action.busy}
      onPress={() => { action.clearError(); setPassword(''); setMode(joining ? 'login' : 'register'); }} />
  </Page>;
}

export function BirthForm({ onboarding = false }: { onboarding?: boolean }) {
  const { user, refreshUser } = useSession();
  const api = useApi();
  const { t } = useLanguage();
  const birth = user.astrologicalProfile;
  const [name, setName] = useState(user.name ?? '');
  const [dob, setDob] = useState(birth?.dob.slice(0, 10) ?? '');
  const [birthTime, setTime] = useState(birth?.birthTime ?? '');
  const [birthLocation, setLocation] = useState(birth?.birthLocation ?? '');
  const [saved, setSaved] = useState(false);
  const action = useAction();

  const save = () => action.run(async () => {
    setSaved(false);
    await api(onboarding ? 'profile' : 'user/profile', onboarding ? 'POST' : 'PUT',
      { dob: dob.trim(), birthTime: birthTime.trim(), birthLocation: birthLocation.trim(), ...(onboarding ? {} : { name: name.trim() }) });
    await refreshUser();
    setSaved(true);
  });

  return <Panel>
    <Title small>{t('Birth profile', 'မွေးဖွားမှု အချက်အလက်')}</Title>
    {onboarding && <Copy>{t('Add your birth details to unlock your readings and consultations.', 'ဟောစာတမ်းများနှင့် ဗေဒင်အကြံဉာဏ်များအတွက် မွေးဖွားမှုအချက်အလက် ထည့်ပါ။')}</Copy>}
    {!onboarding && <Field label={t('Name', 'အမည်')} value={name} onChangeText={setName} maxLength={80} />}
    <Field label={t('Date of birth', 'မွေးသက္ကရာဇ်')} placeholder="YYYY-MM-DD" keyboardType="numbers-and-punctuation" value={dob} onChangeText={setDob} />
    <Field label={t('Birth time', 'မွေးချိန်')} placeholder="HH:MM" value={birthTime} onChangeText={setTime} />
    <Field label={t('Birthplace', 'မွေးရပ်မြေ')} value={birthLocation} onChangeText={setLocation} />
    {!!action.error && <ErrorCard error={action.error} label="" />}
    {saved && <Copy color={colors.gold}>{t('Birth profile saved.', 'မွေးဖွားမှု အချက်အလက် သိမ်းပြီးပါပြီ။')}</Copy>}
    <Button label={onboarding ? t('Save and continue', 'သိမ်းပြီး ဆက်လုပ်မည်') : t('Save birth profile', 'မွေးဖွားမှု အချက်အလက် သိမ်းမည်')} onPress={save} busy={action.busy} disabled={!dob.trim() || !birthTime.trim() || !birthLocation.trim()} />
  </Panel>;
}

function PasswordForm() {
  const { t } = useLanguage();
  const api = useApi();
  const [currentPassword, setCurrent] = useState('');
  const [newPassword, setNew] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [saved, setSaved] = useState(false);
  const action = useAction();
  function save() {
    return action.run(async () => {
      setSaved(false);
      if (newPassword !== confirmation) throw new Error(t('The new passwords do not match.', 'စကားဝှက်အသစ်များ မတူညီပါ။'));
      await api('user/profile', 'PUT', { currentPassword, newPassword });
      setCurrent(''); setNew(''); setConfirmation(''); setSaved(true);
    });
  }
  return <Panel>
    <Title small>{t('Change password', 'စကားဝှက် ပြောင်းမည်')}</Title>
    <Field label={t('Current password', 'လက်ရှိ စကားဝှက်')} value={currentPassword} secureTextEntry autoComplete="current-password" onChangeText={setCurrent} />
    <Field label={t('New password', 'စကားဝှက်အသစ်')} value={newPassword} secureTextEntry autoComplete="new-password" onChangeText={setNew} />
    <Field label={t('Confirm new password', 'စကားဝှက်အသစ် အတည်ပြုပါ')} value={confirmation} secureTextEntry autoComplete="new-password" onChangeText={setConfirmation} />
    {!!action.error && <ErrorCard error={action.error} label="" />}
    {saved && <Copy color={colors.gold}>{t('Password updated.', 'စကားဝှက် ပြောင်းပြီးပါပြီ။')}</Copy>}
    <Button label={t('Update password', 'စကားဝှက် ပြင်ဆင်မည်')} onPress={save} busy={action.busy} disabled={!currentPassword || !newPassword || !confirmation} />
  </Panel>;
}

export function Profile() {
  const { user, signOut } = useSession();
  const { language, t } = useLanguage();
  const action = useAction();
  return <Page>
    <Label>{t('ACCOUNT', 'အကောင့်')}</Label>
    <Title>{user.name || t('Your profile', 'သင့်ပရိုဖိုင်')}</Title>
    <Copy>{user.email}</Copy>
    <BirthForm />
    <PasswordForm />
    <Panel><Title small>{t('App language', 'အက်ပ် ဘာသာစကား')}</Title><LanguageButton /></Panel>
    <Panel>
      <Title small>{t('Credit activity', 'ခရက်ဒစ် မှတ်တမ်း')}</Title>
      <Copy>{t('Daily credits', 'နေ့စဉ် ခရက်ဒစ်')} {user.dailyFreeCredits} / {user.dailyFreeCreditAllowance} · {t('Purchased', 'ဝယ်ယူထားသော ခရက်ဒစ်')} {user.purchasedCredits}</Copy>
      {user.creditTransactions.length === 0 && <Copy>{t('No credit transactions yet.', 'ခရက်ဒစ် မှတ်တမ်း မရှိသေးပါ။')}</Copy>}
      {user.creditTransactions.map(item => <Row key={item.id} icon="receipt-outline" title={item.reason}
        detail={(item.amount > 0 ? '+' : '') + item.amount + ' · ' + new Date(item.createdAt).toLocaleDateString(language)} />)}
    </Panel>
    {!!action.error && <ErrorCard error={action.error} label="" />}
    <Button label={t('Sign out', 'ထွက်မည်')} icon="log-out-outline" variant="danger" busy={action.busy} onPress={() => action.run(signOut)} />
  </Page>;
}

export function AdminAccount() {
  const { signOut } = useSession();
  const { t } = useLanguage();
  const action = useAction();
  return <Page>
    <Title>{t('Administrator account', 'စီမံခန့်ခွဲသူ အကောင့်')}</Title>
    <Copy>{t('Sign in on the website to manage providers, credits and usage.', 'ဝန်ဆောင်မှုပေးသူများ၊ ခရက်ဒစ်နှင့် အသုံးပြုမှုအတွက် ဝဘ်ဆိုက်တွင် ဝင်ပါ။')}</Copy>
    {!!action.error && <ErrorCard error={action.error} label="" />}
    <Button label={t('Open web administration', 'ဝဘ် စီမံခန့်ခွဲမှု ဖွင့်မည်')} onPress={() => action.run(() => Linking.openURL(apiOrigin + '/admin/dashboard'))} />
    <Button label={t('Sign out', 'ထွက်မည်')} variant="quiet" onPress={() => action.run(signOut)} />
  </Page>;
}
