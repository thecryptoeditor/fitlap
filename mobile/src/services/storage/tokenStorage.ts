import * as SecureStore from 'expo-secure-store';

/** Auth tokens are kept in the iOS Keychain via expo-secure-store. */
const ACCESS = 'auth.accessToken';
const REFRESH = 'auth.refreshToken';
const options: SecureStore.SecureStoreOptions = { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY };

export interface StoredTokens {
  accessToken: string;
  refreshToken: string;
}

export const tokenStorage = {
  async get(): Promise<StoredTokens | null> {
    const [accessToken, refreshToken] = await Promise.all([
      SecureStore.getItemAsync(ACCESS, options),
      SecureStore.getItemAsync(REFRESH, options),
    ]);
    return accessToken && refreshToken ? { accessToken, refreshToken } : null;
  },
  async set(tokens: StoredTokens) {
    await Promise.all([
      SecureStore.setItemAsync(ACCESS, tokens.accessToken, options),
      SecureStore.setItemAsync(REFRESH, tokens.refreshToken, options),
    ]);
  },
  async clear() {
    await Promise.all([SecureStore.deleteItemAsync(ACCESS, options), SecureStore.deleteItemAsync(REFRESH, options)]);
  },
};
