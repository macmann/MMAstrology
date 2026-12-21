module.exports = ({ config }) => {
  const origin = new URL(process.env.EXPO_PUBLIC_API_ORIGIN || 'https://natkhatai.space');
  if (origin.protocol !== 'https:' || origin.href !== origin.origin + '/') {
    throw new Error('EXPO_PUBLIC_API_ORIGIN must be an HTTPS origin.');
  }
  return { ...config, extra: { ...config.extra, apiOrigin: origin.origin } };
};
