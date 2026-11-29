import { Directory, File, Paths } from 'expo-file-system';
import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

export interface SavedPhoto {
  /** Tiny data URI for lists. */
  photo: string;
  /** Larger copy kept as a file, shown when the picture is enlarged. */
  photoFull?: string;
}

export type PhotoResult = ({ status: 'ok' } & SavedPhoto) | { status: 'cancelled' } | { status: 'denied' };

/** Shrink to a small square thumbnail stored as a data URI with the item. */
async function toThumbnail(uri: string): Promise<string | undefined> {
  try {
    const out = await ImageManipulator.manipulateAsync(uri, [{ resize: { width: 192 } }], {
      compress: 0.55,
      format: ImageManipulator.SaveFormat.JPEG,
      base64: true,
    });
    return out.base64 ? `data:image/jpeg;base64,${out.base64}` : undefined;
  } catch {
    return undefined;
  }
}

/** Take a photo or choose one from the gallery. The picker crops to a square, so no AI scan is used. */
export async function pickPhoto(source: 'camera' | 'library'): Promise<PhotoResult> {
  try {
    const permission =
      source === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return { status: 'denied' };
    const options: ImagePicker.ImagePickerOptions = {
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.6,
    };
    const result =
      source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
    if (result.canceled || !result.assets[0]) return { status: 'cancelled' };
    const uri = result.assets[0].uri;
    const photo = await toThumbnail(uri);
    if (!photo) return { status: 'cancelled' };
    return { status: 'ok', photo, photoFull: await savePhotoFile(uri) };
  } catch {
    return { status: 'cancelled' };
  }
}

/** Copy a picture into the app's own folder so it survives cache clears. Returns its file uri. */
export async function savePhotoFile(sourceUri: string): Promise<string | undefined> {
  try {
    const dir = new Directory(Paths.document, 'photos');
    dir.create({ idempotent: true });
    const out = await ImageManipulator.manipulateAsync(sourceUri, [{ resize: { width: 900 } }], {
      compress: 0.75,
      format: ImageManipulator.SaveFormat.JPEG,
    });
    const target = new File(dir, `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}.jpg`);
    new File(out.uri).copy(target);
    return target.uri;
  } catch {
    return undefined;
  }
}

export function deletePhotoFile(uri: string | undefined): void {
  if (!uri) return;
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // Nothing to clean up.
  }
}
