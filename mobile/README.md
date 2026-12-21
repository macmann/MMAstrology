# NatKhatai for Android

NatKhatai is a React Native 0.81 and Expo SDK 54 app written in TypeScript. It uses native screens, navigation, text inputs, storage and streaming HTTP. The package is `space.natkhatai.app`, with Android 7.0 (API 24) as the minimum and API 36 as the target.

## Repository assessment

The existing web app runs on the Next.js App Router with React, TypeScript, Prisma and PostgreSQL. Web pages and route handlers share session validation, credit accounting, astrology generation, provider configuration, and chat storage. The existing PWA service worker and web deployment remain independent of the Android build. The mobile app uses the server route handlers over HTTPS. The backend owns Prisma connections and AI provider credentials. Next.js middleware guards the web routes by role, while the API handlers independently validate each signed cookie and check the current database account and ban status. React DOM components and browser storage stay in the web build. Android reuses the app icon assets and the server-side provider display, zodiac, credit, history and reading logic.

| Journey | Existing implementation | Android implementation |
| --- | --- | --- |
| Register, sign in, sign out | `/api/auth/{register,login,logout}`, signed HttpOnly session cookie | Native account forms. Android reuses the cookie value via Expo SecureStore and clears its local copy on sign-out. |
| Birth details and settings | `/api/profile`, `/api/user/profile` | Native onboarding, account and birth details, password change, credit transactions, English/Myanmar selection. |
| Daily and life readings | `/api/astrology/blueprint` | Both readings, sign, element and reading date, with server-provided English/Myanmar text. |
| Astrologer discovery | Server-rendered dashboard uses active `ProviderConfig` rows, shared display presets and the user's Pro entitlement | Authenticated `GET /api/astrologers` uses the same lookup, display logic and Pro locks. This is the only new backend endpoint. |
| Chat | `GET/POST /api/chat`, server-sent events, server-side provider configuration and credit deduction | Native conversation, rendered Markdown, incremental replies and credit balance. |
| History | `GET/DELETE /api/chat/history-summary` | Open or delete a conversation, with confirmation. Changes are shared with the web client. |
| Credits | `/api/credits`, `/api/credits/reward` and transactional history | Daily and purchased credits, account ledger, and the web app's timed placeholder reward flow when ads are enabled and free credits are depleted. |
| Advertising | Web AdSense banners and a timed placeholder reward | No live Android ad network. Real ads require an Android ad integration and approved Android ad-unit settings. |
| Administration | Web dashboard and server actions manage users, bans, Pro access, astrologers, prompts, ad settings, daily allowances and usage logs. Credit grants use `/api/admin/add-credits`. | Admin users can open the web dashboard in the system browser and sign in there. |
| PWA installation and offline shell | Browser install manifest and service worker | Standalone Android install. The account features require network access. |

The default origin is `https://natkhatai.space`. Existing production API contracts did not change. The new directory endpoint must be deployed through the existing backend release process after approval to enable provider discovery and its ad setting. Against a server without it, Android shows an unavailable state and can still reopen conversations from History. No schema changes are required.

The native client uses the existing seven-day signed session cookie. Expo HTTP disables its automatic cookie jar and redirect following, passes the encrypted-at-rest session value only to the configured HTTPS origin, and clears it after an API 401. Logout on web and Android clears the session stored by that client. The existing token lifetime and server-side banned-user check still apply.

## Reproduce the build

Install Node.js 22, JDK 17, and the Android command-line tools. Put the tools in `$ANDROID_HOME/cmdline-tools/latest`. The build uses the generated Gradle 8.14.3 wrapper. Cloud users can put the SDK, Gradle cache and npm cache in a writable workspace directory and supply the environment's required Java/SDK proxy and trust settings.

```bash
cd mobile
export JAVA_HOME=/absolute/path/to/jdk17
export ANDROID_HOME=/absolute/path/to/android-sdk
./scripts/setup-android.sh
npm ci
npm run typecheck
npm run build:android
```

Set `EXPO_PUBLIC_API_ORIGIN` to an HTTPS staging origin before running the build to test with a separate instance of the existing backend. This value is bundled into the application. Never put secrets in `EXPO_PUBLIC_*` variables. The default APK includes arm64-v8a, armeabi-v7a and x86_64. Set `ANDROID_ABIS` to limit the ABI list for local development.

The build script verifies signatures and writes `dist/NatKhatai-<version>-<build-id>.apk`. It generates and reuses a local QA key under the ignored `.expo/qa-signing` directory unless you set `ANDROID_QA_KEY_DIR`. The QA key is for sideloading. GitHub-hosted runners generate a new QA key for each build, so uninstall a previous CI build if Android reports a signing mismatch before reinstalling.

## GitHub Actions and installation

The **NatKhatai Android APK** workflow builds on pushes that change Android files on `mobile/android`. It also supports manual dispatch with an optional staging origin. GitHub exposes manual dispatch once the workflow file is present on the default branch. The workflow performs no deployment.

Open the workflow run in **Actions**, download the `NatKhatai-<version>-gh-<run>-<attempt>-<commit>` artifact, and extract the APK. Transfer it to Android and tap it to install, or connect a device with USB debugging and run `adb install /path/to/NatKhatai-…apk`. The release APK bundles the app and runs without Metro or Expo Go.

## Physical device checklist

- Install on supported Android and confirm the launcher icon, splash screen, first launch and relaunch.
- On staging, create a QA account, complete onboarding and confirm the shared birth details and credit balance on the website. Update the profile and password from Android, then sign in again on both clients.
- Kill and reopen the app to test session persistence. Test sign-out and expiry. Relaunch offline and confirm a recoverable error.
- Open daily and life readings in English and Myanmar. Check Burmese glyph shaping, layout at increased font size, and navigation with TalkBack.
- Test active and Pro-locked astrologers. Send a question, confirm incremental rendering and one credit deduction, and reopen the same thread on web and Android. Test an interrupted request, empty balance, and the timed reward flow on staging.
- Delete a QA conversation with confirmation and verify removal on both clients. Test keyboard resize, Android back navigation, and returning from the background during chat or rewards.
