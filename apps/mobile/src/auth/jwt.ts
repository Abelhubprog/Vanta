import * as SecureStore from "expo-secure-store";

const KEY = "betvanta/jwt";

export async function getJWT(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(KEY);
  } catch {
    return null;
  }
}

export async function setJWT(token: string): Promise<void> {
  await SecureStore.setItemAsync(KEY, token, {
    keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY
  });
}

export async function clearJWT(): Promise<void> {
  await SecureStore.deleteItemAsync(KEY);
}
