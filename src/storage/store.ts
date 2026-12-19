import AsyncStorage from '@react-native-async-storage/async-storage';
import { createEmptyWorkspace } from '../constants';
import { UserAccount, WorkspaceData } from '../types';

const KEYS = {
  users: '@nemo_users_v1',
  sessionUserId: '@nemo_session_user_id_v1',
  workspacePrefix: '@nemo_ws_v1_',
};

export function simpleHash(input: string): string {
  let hash = 5381;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 33) ^ input.charCodeAt(i);
  }
  return `nh_${(hash >>> 0).toString(16)}`;
}

export async function loadUsers(): Promise<UserAccount[]> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.users);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function saveUsers(users: UserAccount[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.users, JSON.stringify(users));
}

export async function loadSessionUserId(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(KEYS.sessionUserId);
  } catch {
    return null;
  }
}

export async function saveSessionUserId(userId: string | null): Promise<void> {
  if (userId) await AsyncStorage.setItem(KEYS.sessionUserId, userId);
  else await AsyncStorage.removeItem(KEYS.sessionUserId);
}

export async function loadWorkspace(userId: string, fallbackName = 'Friend'): Promise<WorkspaceData> {
  try {
    const raw = await AsyncStorage.getItem(`${KEYS.workspacePrefix}${userId}`);
    if (!raw) return createEmptyWorkspace(fallbackName);
    return JSON.parse(raw) as WorkspaceData;
  } catch {
    return createEmptyWorkspace(fallbackName);
  }
}

export async function saveWorkspace(userId: string, data: WorkspaceData): Promise<void> {
  try {
    await AsyncStorage.setItem(`${KEYS.workspacePrefix}${userId}`, JSON.stringify(data));
  } catch {
    // silently ignore storage quota warnings on prototype
  }
}

export async function clearUserWorkspace(userId: string): Promise<void> {
  await AsyncStorage.removeItem(`${KEYS.workspacePrefix}${userId}`);
}
