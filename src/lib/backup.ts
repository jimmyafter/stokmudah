import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import type { ExtraLine, Garden, Item, PurchaseEvent, Settings, UsageEvent } from '@/types';

/** Bump when the file layout changes in a way old apps could not read. */
export const BACKUP_VERSION = 1;
const APP_ID = 'stokmudah';

/** The part of the app's state that goes into a backup. The plan and first-run flags are not included. */
export interface BackupData {
  items: Item[];
  settings: Settings;
  extras: ExtraLine[];
  excluded: Record<string, boolean>;
  usage: UsageEvent[];
  /** Purchase history for Insights. Missing in backups made before it existed. */
  purchases?: PurchaseEvent[];
  /** The watering game. Missing in backups made before it existed. */
  garden?: Garden;
}

export interface BackupFile {
  app: typeof APP_ID;
  version: number;
  createdAt: string;
  data: BackupData;
}

export type BackupError = 'cancelled' | 'unreadable' | 'notBackup' | 'newer';

export type PickResult = { ok: true; backup: BackupFile; fileName: string; bytes: number } | { ok: false; reason: BackupError };

export function backupFileName(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `stokmudah-backup-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}.json`;
}

/** Build the file contents. Large photo files live outside the app data, so only the small thumbnails travel. */
export function buildBackup(data: BackupData): BackupFile {
  return {
    app: APP_ID,
    version: BACKUP_VERSION,
    createdAt: new Date().toISOString(),
    data: { ...data, items: data.items.map(({ photoFull: _photoFull, ...item }) => item) },
  };
}

/** Write the backup to a temporary file and open the phone's share sheet. Returns false if sharing is unavailable. */
export async function shareBackup(data: BackupData): Promise<boolean> {
  if (!(await Sharing.isAvailableAsync())) return false;
  const file = new File(Paths.cache, backupFileName());
  if (file.exists) file.delete();
  file.create();
  await file.write(JSON.stringify(buildBackup(data)));
  await Sharing.shareAsync(file.uri, {
    mimeType: 'application/json',
    UTI: 'public.json',
    dialogTitle: 'StokMudah backup',
  });
  return true;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Check a parsed file is a StokMudah backup we can read, and tidy up fields that might be missing. */
export function validateBackup(raw: unknown): { ok: true; backup: BackupFile } | { ok: false; reason: BackupError } {
  if (!isObject(raw) || raw.app !== APP_ID || !isObject(raw.data)) return { ok: false, reason: 'notBackup' };
  if (typeof raw.version !== 'number') return { ok: false, reason: 'notBackup' };
  if (raw.version > BACKUP_VERSION) return { ok: false, reason: 'newer' };
  const data = raw.data;
  if (!Array.isArray(data.items) || !isObject(data.settings)) return { ok: false, reason: 'notBackup' };
  const items = data.items.filter(
    (i): i is Item => isObject(i) && typeof i.id === 'string' && typeof i.name === 'string' && Array.isArray(i.batches),
  );
  return {
    ok: true,
    backup: {
      app: APP_ID,
      version: raw.version,
      createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
      data: {
        items,
        settings: data.settings as unknown as Settings,
        extras: Array.isArray(data.extras) ? (data.extras as ExtraLine[]) : [],
        excluded: isObject(data.excluded) ? (data.excluded as Record<string, boolean>) : {},
        usage: Array.isArray(data.usage) ? (data.usage as UsageEvent[]) : [],
        purchases: Array.isArray(data.purchases) ? (data.purchases as PurchaseEvent[]) : [],
        garden: isObject(data.garden) && typeof data.garden.status === 'string' ? (data.garden as unknown as Garden) : undefined,
      },
    },
  };
}

/** Read a picked file as text. Falls back to fetch when the file API cannot open the location. */
async function readText(uri: string): Promise<string> {
  try {
    return await new File(uri).text();
  } catch {
    const response = await fetch(uri);
    return await response.text();
  }
}

/** Let the user choose a backup file and read it. Nothing is changed until they confirm. */
export async function pickBackup(): Promise<PickResult> {
  try {
    const picked = await DocumentPicker.getDocumentAsync({
      type: ['application/json', 'text/plain', '*/*'],
      copyToCacheDirectory: true,
    });
    if (picked.canceled || !picked.assets[0]) return { ok: false, reason: 'cancelled' };
    const asset = picked.assets[0];
    const text = (await readText(asset.uri)).replace(/^\uFEFF/, '');
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      return { ok: false, reason: 'notBackup' };
    }
    const result = validateBackup(parsed);
    if (!result.ok) return result;
    return { ok: true, backup: result.backup, fileName: asset.name, bytes: asset.size ?? text.length };
  } catch {
    return { ok: false, reason: 'unreadable' };
  }
}

/** Items needed before Home suggests a first backup. */
const BACKUP_MIN_ITEMS = 5;

/** True when Home should show the backup reminder: only until a backup is made or the user dismisses it. */
export function backupDue(itemCount: number, lastBackupAt?: string, dismissedAt?: string): boolean {
  return itemCount >= BACKUP_MIN_ITEMS && !lastBackupAt && !dismissedAt;
}
