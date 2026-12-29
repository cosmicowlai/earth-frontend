import { api } from './http';

export const photoFileLimit = 5 * 1024 * 1024;
const mimeTypes = ['image/jpeg', 'image/png', 'image/webp'];

async function compressPhoto(file: File): Promise<Blob> {
  if (
    file.size <= 256 * 1024 ||
    !mimeTypes.includes(file.type) ||
    typeof createImageBitmap !== 'function'
  )
    return file;

  let bitmap: ImageBitmap | undefined;
  try {
    bitmap = await createImageBitmap(file);
    if (bitmap.width * bitmap.height > 25_000_000) return file;
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    if (!context) return file;
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const result = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, 'image/webp', 0.88);
    });
    return result?.type === 'image/webp' && result.size < file.size
      ? result
      : file;
  } catch {
    return file;
  } finally {
    bitmap?.close();
  }
}

export async function uploadPhoto(file: File) {
  if (file.size > photoFileLimit)
    throw new Error('Each photo must be 5 MB or smaller.');
  const photo = await compressPhoto(file);
  const form = new FormData();
  form.append('photo', photo, photo === file ? file.name : 'photo.webp');
  return api<{ url: string; status: 'approved' | 'pending' }>('/photos', {
    form,
  });
}
