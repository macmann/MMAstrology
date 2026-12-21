import { useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ApiError, endpoint, sendMessage, type Message } from './api';
import { messageOf, useLanguage, useResource, useSession } from './session';
import type { Routes } from './readings';
import { colors, Copy, ErrorCard, Icon, Loading, Panel, RichText, styles } from './ui';

export function Chat({ route }: NativeStackScreenProps<Routes, 'Chat'>) {
  const { providerName } = route.params;
  const { token, refreshUser, signOut } = useSession();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const chat = useResource<{ messages: Message[]; credits: { dailyFreeCredits: number; purchasedCredits: number } }>(endpoint('chat', providerName));
  const [composer, setComposer] = useState('');
  const [question, setQuestion] = useState('');
  const [reply, setReply] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const list = useRef<FlatList<Message>>(null);
  const activeSend = useRef<AbortController | null>(null);
  const messages = chat.data?.messages ?? [];

  useEffect(() => () => activeSend.current?.abort(), []);

  async function send() {
    const text = composer.trim();
    if (!text || activeSend.current || chat.loading || chat.error) return;
    const controller = new AbortController();
    activeSend.current = controller;
    setBusy(true);
    setQuestion(text);
    setReply('');
    setError('');
    setComposer('');
    try {
      await sendMessage(token, providerName, text, controller.signal, delta => setReply(value => value + delta));
    } catch (error) {
      if (!controller.signal.aborted) {
        if (error instanceof ApiError && error.status === 401) await signOut();
        if (error instanceof ApiError && error.status >= 400 && error.status < 500) setComposer(text);
        setError(messageOf(error));
      }
    } finally {
      if (!controller.signal.aborted) {
        setQuestion('');
        setReply('');
        chat.reload();
        void refreshUser().catch(() => {});
        setBusy(false);
      }
      activeSend.current = null;
    }
  }

  return <View style={{ flex: 1, paddingBottom: insets.bottom }}>
    {chat.data && <View style={{ padding: 10, alignItems: 'center', backgroundColor: colors.panel }}>
      <Copy>{chat.data.credits.dailyFreeCredits + chat.data.credits.purchasedCredits} {t('credits available', 'ခရက်ဒစ် ရှိပါသည်')}</Copy>
    </View>}
    <FlatList ref={list} data={messages} keyExtractor={item => item.id}
      contentContainerStyle={{ width: '100%', maxWidth: 620, alignSelf: 'center', padding: 16, gap: 12 }}
      keyboardShouldPersistTaps="handled"
      onContentSizeChange={() => list.current?.scrollToEnd({ animated: false })}
      renderItem={({ item }) => <Bubble user={item.role === 'user'} content={item.content} />}
      ListEmptyComponent={chat.loading ? <Loading label={t('Loading chat…', 'ဆွေးနွေးမှု ရယူနေပါသည်…')} />
        : !chat.error ? <Panel><Copy>{t('What would you like to ask your astrologer?', 'ဗေဒင်ဆရာကို ဘာမေးချင်ပါသလဲ။')}</Copy></Panel> : null}
      ListFooterComponent={<View style={{ gap: 10 }}>
        {!!question && <Bubble user content={question} />}
        {!!reply ? <Bubble content={reply} /> : busy && <Loading label={t('Waiting for reply…', 'အဖြေ စောင့်နေပါသည်…')} />}
        {!!error && <ErrorCard error={error} label="" />}
        {!!chat.error && <ErrorCard error={messageOf(chat.error)} retry={chat.reload} label={t('Refresh conversation', 'ဆွေးနွေးမှု ပြန်ဖွင့်မည်')} />}
      </View>} />
    <View style={{ flexDirection: 'row', gap: 9, alignItems: 'flex-end', padding: 12, borderTopWidth: 1, borderColor: colors.line, backgroundColor: colors.panel }}>
      <TextInput value={composer} onChangeText={setComposer} multiline maxLength={4000}
        accessibilityLabel={t('Message', 'မက်ဆေ့ချ်')} placeholder={t('Ask a question…', 'မေးခွန်း မေးပါ…')}
        placeholderTextColor={colors.muted} selectionColor={colors.gold} style={[styles.input, { flex: 1, maxHeight: 116 }]} />
      <Pressable onPress={send} disabled={!composer.trim() || busy || chat.loading || !!chat.error}
        accessibilityRole="button" accessibilityLabel={t('Send message', 'မက်ဆေ့ချ် ပို့မည်')}
        style={({ pressed }) => ({ width: 48, height: 48, justifyContent: 'center', alignItems: 'center', borderRadius: 13,
          backgroundColor: colors.gold, opacity: pressed || !composer.trim() || busy || chat.loading || chat.error ? 0.55 : 1 })}>
        <Icon name="send" color={colors.bg} size={19} />
      </Pressable>
    </View>
  </View>;
}

function Bubble({ content, user }: { content: string; user?: boolean }) {
  return <View style={{ alignSelf: user ? 'flex-end' : 'flex-start', maxWidth: '89%', borderRadius: 17,
    backgroundColor: user ? '#382553' : colors.panel, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 13, paddingVertical: 8 }}>
    {user ? <Text style={{ color: colors.ink, fontSize: 15, lineHeight: 23 }}>{content}</Text> : <RichText content={content} />}
  </View>;
}
