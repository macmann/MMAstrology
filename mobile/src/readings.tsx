import { useEffect, useState } from 'react';
import { Alert, AppState, Modal, Pressable, Text, View } from 'react-native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps, NavigatorScreenParams } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ApiError, endpoint, type Blueprint, type Catalog, type Conversation } from './api';
import { messageOf, useAction, useApi, useLanguage, useResource, useSession } from './session';
import { Button, colors, Copy, ErrorCard, Hero, Icon, Label, Loading, Page, Panel, RichText, Row, Title } from './ui';

type ReadingView = 'dailyReading' | 'overallReading';
export type TabRoutes = { Home: undefined; Readings: { view: ReadingView } | undefined; History: undefined; Profile: undefined };
export type Routes = {
  Tabs: NavigatorScreenParams<TabRoutes> | undefined;
  Chat: { providerName: string; name: string };
};

type TabProps<T extends keyof TabRoutes> = CompositeScreenProps<
  BottomTabScreenProps<TabRoutes, T>,
  NativeStackScreenProps<Routes, 'Tabs'>
>;

function Reward({ onClaim }: { onClaim: () => void }) {
  const { t } = useLanguage();
  const api = useApi();
  const { refreshUser } = useSession();
  const [seconds, setSeconds] = useState<number | null>(null);
  const [notice, setNotice] = useState('');
  const action = useAction();

  useEffect(() => {
    if (seconds === null || seconds <= 0) return;
    const timer = setTimeout(() => {
      if (AppState.currentState === 'active') setSeconds(seconds - 1);
    }, 1000);
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') setSeconds(value => value === seconds ? seconds - 1 : value);
    });
    return () => { clearTimeout(timer); subscription.remove(); };
  }, [seconds]);

  function claim() {
    return action.run(async () => {
      await api('credits/reward', 'POST');
      setSeconds(null);
      setNotice(t('One purchased credit was added.', 'ဝယ်ယူထားသော ခရက်ဒစ် ၁ ခု ထည့်ပြီးပါပြီ။'));
      onClaim();
      await refreshUser();
    });
  }

  return <>
    <Button label={t('Watch for 1 credit', 'ကြည့်ပြီး ခရက်ဒစ် ၁ ခု ရယူမည်')} variant="quiet" icon="play-circle-outline"
      onPress={() => { action.clearError(); setNotice(''); setSeconds(15); }} />
    {!!notice && <Copy color={colors.gold}>{notice}</Copy>}
    <Modal visible={seconds !== null} transparent onRequestClose={() => !action.busy && setSeconds(null)}>
      <View style={{ flex: 1, justifyContent: 'center', padding: 22, backgroundColor: '#100B1DED' }}>
        <Panel>
          <Icon name="sparkles-outline" size={32} />
          <Label>{t('SPONSORED MESSAGE', 'စပွန်ဆာ မက်ဆေ့ချ်')}</Label>
          <Title small>{t('Your credit reward', 'သင့် ခရက်ဒစ်ဆု')}</Title>
          <Copy>{seconds ? t('Reward available in ' + seconds + ' seconds.', seconds + ' စက္ကန့်အကြာတွင် ဆုရရှိပါမည်။') : t('Your reward is ready.', 'သင့်ဆု ရယူနိုင်ပါပြီ။')}</Copy>
          {!!action.error && <ErrorCard error={action.error} label="" />}
          <Button label={t('Claim credit', 'ခရက်ဒစ် ရယူမည်')} disabled={seconds !== 0} busy={action.busy} onPress={claim} />
          <Button label={t('Close', 'ပိတ်မည်')} disabled={action.busy} variant="quiet" onPress={() => setSeconds(null)} />
        </Panel>
      </View>
    </Modal>
  </>;
}

type Credits = { freeCredits: number; purchasedCredits: number; dailyFreeCreditAllowance: number };

export function Home({ navigation }: TabProps<'Home'>) {
  const { t } = useLanguage();
  const { user } = useSession();
  const catalog = useResource<Catalog>('astrologers');
  const credits = useResource<Credits>('credits');
  const free = credits.data?.freeCredits ?? user.dailyFreeCredits;
  const purchased = credits.data?.purchasedCredits ?? user.purchasedCredits;
  const missingCatalog = catalog.error instanceof ApiError && catalog.error.status === 404;

  return <Page>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
      <Title small>NatKhatai</Title>
      <Pressable onPress={() => navigation.navigate('Profile')} accessibilityRole="button" accessibilityLabel={t('Open profile', 'ပရိုဖိုင် ဖွင့်မည်')}
        style={{ borderWidth: 1, borderColor: colors.line, backgroundColor: colors.panel, borderRadius: 22, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: colors.gold, fontWeight: '700' }}>{(user.name || user.email).slice(0, 2).toUpperCase()}</Text>
      </Pressable>
    </View>
    <View>
      <Label>{t('YOUR ASTROLOGY', 'သင့် ဗေဒင်')}</Label>
      <Title>{user.name ? t('Hello, ' + user.name, 'မင်္ဂလာပါ၊ ' + user.name) : t('Look to the stars', 'ကြယ်တာရာတို့ကို မျှော်ကြည့်ပါ')}</Title>
    </View>
    <Hero title={t('Daily reading', 'နေ့စဉ် ဟောစာတမ်း')} detail={t('See what today has in store for you.', 'ယနေ့အတွက် ဟောကိန်းကို ဖတ်ရှုပါ။')}
      action={t('Read today', 'ယနေ့အတွက် ဖတ်မည်')} onPress={() => navigation.navigate('Readings', { view: 'dailyReading' })} />
    <Panel>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Icon name="sparkles-outline" />
        <View style={{ flex: 1 }}>
          <Label>{t('CREDIT BALANCE', 'ခရက်ဒစ် လက်ကျန်')}</Label>
          <Copy>{free} {t('daily', 'နေ့စဉ်')} · {purchased} {t('purchased', 'ဝယ်ယူထားသော')}</Copy>
        </View>
        <Title small>{free + purchased}</Title>
      </View>
      {!!credits.error && <ErrorCard error={messageOf(credits.error)} retry={credits.reload} label={t('Refresh', 'ပြန်ဖွင့်မည်')} />}
    </Panel>
    {catalog.data?.adsEnabled && free === 0 && <Reward onClaim={credits.reload} />}
    <Title small>{t('Ask an astrologer', 'ဗေဒင်ဆရာကို မေးမြန်းမည်')}</Title>
    {catalog.loading && !catalog.data && <Loading label={t('Loading astrologers…', 'ဗေဒင်ဆရာများ ရယူနေပါသည်…')} />}
    {!!catalog.error && <ErrorCard error={missingCatalog
      ? t('The astrologer directory is unavailable on this server. You can reopen consultations from History.', 'ဤဆာဗာတွင် ဗေဒင်ဆရာစာရင်း မရရှိသေးပါ။ မှတ်တမ်းမှ ဆွေးနွေးမှုများ ဖွင့်နိုင်ပါသည်။')
      : messageOf(catalog.error)} retry={catalog.reload} label={t('Try again', 'ထပ်စမ်းမည်')} />}
    {catalog.data?.astrologers.length === 0 && <Copy>{t('No astrologers are available right now.', 'လောလောဆယ် ဗေဒင်ဆရာ မရှိပါ။')}</Copy>}
    {catalog.data?.astrologers.map(person => <Row key={person.providerName} icon={person.symbol} title={person.name} detail={person.tagline}
      trailing={person.isLocked ? <Icon name="lock-closed-outline" size={18} /> : undefined}
      onPress={() => person.isLocked
        ? Alert.alert(t('Pro astrologer', 'Pro ဗေဒင်ဆရာ'), t('This consultation requires Pro access.', 'ဤဆွေးနွေးမှုအတွက် Pro အသုံးပြုခွင့် လိုအပ်ပါသည်။'))
        : navigation.navigate('Chat', { providerName: person.providerName, name: person.name })} />)}
  </Page>;
}

export function Readings({ navigation, route }: TabProps<'Readings'>) {
  const { t, language } = useLanguage();
  const reading = useResource<{ blueprint: Blueprint }>('astrology/blueprint');
  const view = route.params?.view ?? 'dailyReading';
  const blueprint = reading.data?.blueprint;
  const content = blueprint?.[view][language] || blueprint?.[view].en;
  return <Page>
    <Label>{t('PERSONAL HOROSCOPE', 'ကိုယ်ပိုင် ဇာတာ')}</Label>
    <Title>{t('Your readings', 'သင့် ဟောစာတမ်းများ')}</Title>
    {blueprint && <Hero title={blueprint.glyph + ' ' + blueprint.sunSign} detail={blueprint.element} />}
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <View style={{ flex: 1 }}><Button label={t('Daily', 'နေ့စဉ်')} variant={view === 'dailyReading' ? 'gold' : 'quiet'} onPress={() => navigation.setParams({ view: 'dailyReading' })} /></View>
      <View style={{ flex: 1 }}><Button label={t('Life', 'ဘဝတစ်သက်တာ')} variant={view === 'overallReading' ? 'gold' : 'quiet'} onPress={() => navigation.setParams({ view: 'overallReading' })} /></View>
    </View>
    {reading.loading && <Loading label={t('Preparing your reading…', 'ဟောစာတမ်း ပြင်ဆင်နေပါသည်…')} />}
    {!!reading.error && <ErrorCard error={messageOf(reading.error)} retry={reading.reload} label={t('Try again', 'ထပ်စမ်းမည်')} />}
    {blueprint && <Panel>
      <Title small>{view === 'dailyReading' ? t('Daily reading', 'နေ့စဉ် ဟောစာတမ်း') : t('Life reading', 'ဘဝတစ်သက်တာ ဟောစာတမ်း')}</Title>
      {view === 'dailyReading' && blueprint.dailyReadingDate && <Copy>{new Date(blueprint.dailyReadingDate).toLocaleDateString(language, { timeZone: 'UTC', dateStyle: 'long' })}</Copy>}
      {content ? <RichText content={content} /> : <Copy>{t('Your reading is unavailable. Try again shortly.', 'သင့်ဟောစာတမ်း မရရှိသေးပါ။ ခဏကြာမှ ပြန်စမ်းပါ။')}</Copy>}
    </Panel>}
  </Page>;
}

export function History({ navigation }: TabProps<'History'>) {
  const { t, language } = useLanguage();
  const api = useApi();
  const history = useResource<{ history: Conversation[] }>('chat/history-summary');
  const action = useAction();
  function remove(item: Conversation) {
    Alert.alert(t('Delete this conversation?', 'ဤဆွေးနွေးမှု ဖျက်မလား။'),
      t('It will be removed from both Android and the website.', 'Android နှင့် ဝဘ်ဆိုက် နှစ်ခုလုံးမှ ဖယ်ရှားပါမည်။'), [
        { text: t('Cancel', 'ပယ်ဖျက်မည်'), style: 'cancel' },
        { text: t('Delete', 'ဖျက်မည်'), style: 'destructive', onPress: () => action.run(async () => {
          await api(endpoint('chat/history-summary', item.providerName), 'DELETE');
          history.reload();
        }) },
      ]);
  }
  return <Page>
    <Label>{t('CONSULTATIONS', 'ဗေဒင် ဆွေးနွေးမှုများ')}</Label>
    <Title>{t('Conversation history', 'ဆွေးနွေးမှု မှတ်တမ်း')}</Title>
    {history.loading && !history.data && <Loading label={t('Loading conversations…', 'ဆွေးနွေးမှုများ ရယူနေပါသည်…')} />}
    {!!history.error && <ErrorCard error={messageOf(history.error)} retry={history.reload} label={t('Try again', 'ထပ်စမ်းမည်')} />}
    {!!action.error && <ErrorCard error={action.error} label="" />}
    {history.data?.history.length === 0 && <Panel><Copy>{t('Your consultations will appear here after your first chat.', 'ပထမဆုံး ဆွေးနွေးပြီးနောက် မှတ်တမ်းများကို ဤနေရာတွင် တွေ့နိုင်ပါသည်။')}</Copy></Panel>}
    {history.data?.history.map(item => <Panel key={item.providerName}>
      <Title small>{item.providerDisplayName}</Title>
      <Copy>{new Date(item.createdAt).toLocaleDateString(language)}</Copy>
      <Copy>{item.snippet}</Copy>
      <Button label={t('Open conversation', 'ဆွေးနွေးမှု ဖွင့်မည်')} icon="chatbubble-outline" onPress={() => navigation.navigate('Chat', { providerName: item.providerName, name: item.providerDisplayName })} />
      <Button label={t('Delete conversation', 'ဆွေးနွေးမှု ဖျက်မည်')} variant="danger" disabled={action.busy} onPress={() => remove(item)} />
    </Panel>)}
  </Page>;
}
