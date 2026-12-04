/** MIME type of a picked photo (the API checks the bytes too and accepts JPEG, PNG and WebP). */
export function photoMimeType(name: string | null | undefined, hint?: string | null): string {
  if (hint && /^image\/(jpeg|png|webp)$/.test(hint)) return hint;
  const ext = name?.split('.').pop()?.toLowerCase();
  if (ext === 'png') return 'image/png';
  if (ext === 'webp') return 'image/webp';
  return 'image/jpeg';
}

/** The file name sent with the upload (pickers on web often give none). */
export function photoFileName(name: string | null | undefined, mimeType: string): string {
  if (name) return name;
  const ext = mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : 'jpg';
  return `photo.${ext}`;
}
