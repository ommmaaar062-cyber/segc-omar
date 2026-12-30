// Gallery posts: PDF + up to 10 images, no schema change.
// Image metadata is encoded at the end of the shared_items.body text
// behind a marker, so existing rows and the current Supabase schema
// keep working unchanged (backward compatible).
export const MAX_IMAGES = 10;
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_FILE_BYTES = 25 * 1024 * 1024;
const MARKER = '\n\n[[SEGC_GALLERY_V1]]';

export function validateImages(files, existingCount = 0) {
  const list = [...(files || [])];
  if (existingCount + list.length > MAX_IMAGES) {
    return `يمكنك نشر ${MAX_IMAGES} صور كحد أقصى في المنشور الواحد.`;
  }
  for (const f of list) {
    if (!/^image\/(png|jpe?g|webp|gif)$/i.test(f.type || '')
      && !/\.(png|jpe?g|webp|gif)$/i.test(f.name || '')) {
      return `«${f.name}» ليست صورة مدعومة. الصور المقبولة: PNG, JPG, WEBP.`;
    }
    if (f.size > MAX_IMAGE_BYTES) {
      return `الصورة «${f.name}» كبيرة جداً (الحد 10 MB لكل صورة).`;
    }
  }
  return '';
}

export function encodeGalleryBody(body, images) {
  const clean = String(body || '').split(MARKER)[0].trimEnd();
  if (!images?.length) return clean;
  const payload = images.slice(0, MAX_IMAGES + 1).map((im) => ({
    url: im.url || '', path: im.path || '', localKey: im.localKey || '',
    name: im.name || '', size: im.size || 0, mime: im.mime || 'image/jpeg',
  }));
  return `${clean}${MARKER}${JSON.stringify(payload)}`;
}

export function decodeGalleryBody(body) {
  const text = String(body || '');
  const idx = text.indexOf(MARKER);
  if (idx < 0) return { body: text, images: [] };
  let images = [];
  try {
    const parsed = JSON.parse(text.slice(idx + MARKER.length));
    if (Array.isArray(parsed)) {
      images = parsed.filter((im) => im && (im.url || im.localKey)).slice(0, MAX_IMAGES + 1);
    }
  } catch { images = []; }
  return { body: text.slice(0, idx).trimEnd(), images };
}

// Compress/resize an image client-side (max 1600px, JPEG) to keep
// storage light. Falls back to the original file on any failure.
export async function compressImage(file, maxDim = 1600, quality = 0.82) {
  if (!/^image\/(png|jpe?g|webp)$/i.test(file.type || '')) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size < 700 * 1024) { bitmap.close?.(); return file; }
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close?.();
    const blob = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', quality));
    if (!blob || blob.size >= file.size) return file;
    const name = file.name.replace(/\.[^.]+$/, '') + '.jpg';
    return new File([blob], name, { type: 'image/jpeg' });
  } catch {
    return file;
  }
}
