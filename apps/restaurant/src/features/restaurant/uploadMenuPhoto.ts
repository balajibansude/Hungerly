import { ApiError, MenuItemSchema, paths, type MenuItem } from '@hungerly/api-client';
import { File } from 'expo-file-system';

import { api, IS_PROTOTYPE_MODE } from '@/lib/api';

import { photoFileName, photoMimeType } from './photo';

/**
 * Uploads a picked photo for a menu item (multipart `file`) and returns the updated item, whose `imageUrl`
 * customers see. Web reads the picker's blob: URL with fetch; native sends the file's bytes.
 */
export async function uploadMenuPhoto(
  branchId: string,
  itemId: string,
  photo: { uri: string; fileName?: string | null; mimeType?: string | null },
): Promise<MenuItem | undefined> {
  if (IS_PROTOTYPE_MODE) {
    await new Promise((r) => setTimeout(r, 300));
    return undefined;
  }
  const type = photoMimeType(photo.fileName, photo.mimeType);
  const name = photoFileName(photo.fileName, type);
  const form = new FormData();
  if (process.env.EXPO_OS === 'web') {
    let blob: Blob;
    try {
      blob = await (await fetch(photo.uri)).blob();
    } catch {
      throw new ApiError(0, 'network', 'Could not read the selected photo. Please pick it again.');
    }
    if (blob.size === 0) throw new ApiError(0, 'network', 'The selected photo is empty. Please pick another one.');
    form.append('file', new Blob([blob], { type }), name);
  } else {
    let bytes: Uint8Array;
    try {
      bytes = await new File(photo.uri).bytes();
    } catch {
      throw new ApiError(0, 'network', 'Could not read the selected photo. Please pick it again.');
    }
    // expo/fetch accepts parts that expose bytes() (see uploadDocument.ts).
    form.append('file', { name, type, bytes: async () => bytes } as unknown as Blob);
  }
  return api.request('POST', paths.partner.menuItemImage(branchId, itemId), { schema: MenuItemSchema, form });
}
