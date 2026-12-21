import { useCallback, useEffect, useRef, useState } from 'react';
import { Image, StatusBar, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { DarkTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import * as SecureStore from 'expo-secure-store';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { CormorantGaramond_700Bold } from '@expo-google-fonts/cormorant-garamond/700Bold';
import { ApiError, json, sessionKey, type Language, type User } from './api';
import { AdminAccount, Auth, BirthForm, LanguageButton, Profile } from './account';
import { Chat } from './chat';
import { Home, Readings, History, type Routes, type TabRoutes } from './readings';
import { messageOf, SessionProvider, SettingsContext, useAction, useLanguage } from './session';
import { Button, colors, ErrorCard, Icon, Loading, Page, Title } from './ui';

void SplashScreen.preventAutoHideAsync().catch(() => {});

const Tab = createBottomTabNavigator<TabRoutes>();
const Stack = createNativeStackNavigator<Routes>();
const theme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, primary: colors.gold, background: colors.bg, card: colors.panel, text: colors.ink, border: colors.line },
};

function Tabs() {
  const { t } = useLanguage();
  return <Tab.Navigator screenOptions={{
    headerShown: false, tabBarActiveTintColor: colors.gold, tabBarInactiveTintColor: colors.muted,
    tabBarHideOnKeyboard: true, tabBarLabelStyle: { fontWeight: '700' },
  }}>
    <Tab.Screen name="Home" component={Home} options={{ title: t('Home', 'မူလ'), tabBarIcon: ({ color }) => <Icon name="home-outline" color={color} /> }} />
    <Tab.Screen name="Readings" component={Readings} options={{ title: t('Readings', 'ဟောစာတမ်း'), tabBarIcon: ({ color }) => <Icon name="moon-outline" color={color} /> }} />
    <Tab.Screen name="History" component={History} options={{ title: t('History', 'မှတ်တမ်း'), tabBarIcon: ({ color }) => <Icon name="chatbubbles-outline" color={color} /> }} />
    <Tab.Screen name="Profile" component={Profile} options={{ title: t('Profile', 'ပရိုဖိုင်'), tabBarIcon: ({ color }) => <Icon name="person-circle-outline" color={color} /> }} />
  </Tab.Navigator>;
}

function Onboarding({ signOut }: { signOut: () => Promise<void> }) {
  const { t } = useLanguage();
  const action = useAction();
  return <Page>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      <Image source={require('../assets/icon.png')} style={{ width: 42, height: 42, borderRadius: 11 }} />
      <LanguageButton />
    </View>
    <Title>{t('Your astrology starts here', 'သင့်ဗေဒင်ကို စတင်ပါ')}</Title>
    <BirthForm onboarding />
    {!!action.error && <ErrorCard error={action.error} label="" />}
    <Button label={t('Sign out', 'ထွက်မည်')} variant="quiet" onPress={() => action.run(signOut)} />
  </Page>;
}

function SessionGate() {
  const { t } = useLanguage();
  const [state, setState] = useState<'loading' | 'anonymous' | 'authenticated' | 'failed'>('loading');
  const [user, setUser] = useState<User>();
  const [error, setError] = useState('');
  const token = useRef<string>(null);

  const signOut = useCallback(async () => {
    await SecureStore.deleteItemAsync(sessionKey);
    token.current = null;
    setUser(undefined);
    setState('anonymous');
    setError('');
  }, []);

  const refreshUser = useCallback(async () => {
    const captured = token.current;
    if (!captured) return;
    try {
      const result = await json<{ user: User }>('user/profile', captured);
      if (captured !== token.current) return;
      setUser(result.user);
      setState('authenticated');
    } catch (error) {
      if (captured !== token.current) return;
      if (error instanceof ApiError && error.status === 401) await signOut();
      else throw error;
    }
  }, [signOut]);

  const restore = useCallback(async () => {
    setState('loading');
    try {
      token.current = await SecureStore.getItemAsync(sessionKey);
      if (token.current) await refreshUser();
      else setState('anonymous');
    } catch (error) {
      setError(messageOf(error));
      setState('failed');
    }
  }, [refreshUser]);

  useEffect(() => { void restore(); }, [restore]);

  async function onAuthenticate(value: string) {
    await SecureStore.setItemAsync(sessionKey, value);
    token.current = value;
    try {
      await refreshUser();
    } catch (error) {
      setError(messageOf(error));
      setState('failed');
    }
  }

  if (state === 'loading') return <Loading label={t('Opening NatKhatai…', 'NatKhatai ဖွင့်နေပါသည်…')} />;
  if (state === 'failed') return <Page>
    <ErrorCard error={error} retry={restore} label={t('Try again', 'ထပ်စမ်းမည်')} />
    <Button label={t('Sign out', 'ထွက်မည်')} variant="quiet" onPress={() => void signOut().catch(error => setError(messageOf(error)))} />
  </Page>;
  if (!user || !token.current) return <Auth onAuthenticate={onAuthenticate} />;

  return <SessionProvider value={{ token: token.current, user, signOut, refreshUser }}>
    {user.role === 'ADMIN' ? <AdminAccount /> : user.astrologicalProfile ? (
      <NavigationContainer theme={theme}>
        <Stack.Navigator>
          <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
          <Stack.Screen name="Chat" component={Chat} options={({ route }) => ({ title: route.params.name, headerBackButtonDisplayMode: 'minimal' })} />
        </Stack.Navigator>
      </NavigationContainer>
    ) : <Onboarding signOut={signOut} />}
  </SessionProvider>;
}

export default function App() {
  const [fontsLoaded, fontError] = useFonts({ CormorantGaramond_700Bold });
  const [language, setLanguage] = useState<Language>('en');
  useEffect(() => { void SecureStore.getItemAsync('language').then(value => {
    if (value === 'my') setLanguage('my');
  }).catch(() => {}); }, []);
  useEffect(() => {
    if (fontsLoaded || fontError) void SplashScreen.hideAsync().catch(() => {});
  }, [fontsLoaded, fontError]);

  function toggleLanguage() {
    const next = language === 'en' ? 'my' : 'en';
    setLanguage(next);
    void SecureStore.setItemAsync('language', next).catch(() => {});
  }

  return <SafeAreaProvider>
    <StatusBar barStyle="light-content" />
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <SettingsContext.Provider value={{ language, toggleLanguage }}>
        {(fontsLoaded || fontError) && <SessionGate />}
      </SettingsContext.Provider>
    </SafeAreaView>
  </SafeAreaProvider>;
}
