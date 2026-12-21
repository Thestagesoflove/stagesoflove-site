// Turns whatever the client picks (phone photo, screenshot, huge JPEG) into a
// small WebP before it ever leaves their device.

const MAX_ORIGINAL_BYTES = 10 * 1024 * 1024;
const MAX_RESULT_BYTES = 1.5 * 1024 * 1024;
const MAX_EDGE = 2000;

const toBlob = (canvas, quality) =>
  new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', quality));

export async function processImage(file) {
  if (!file.type.startsWith('image/')) throw new Error('Please choose a picture (JPG, PNG, WebP, or similar).');
  if (file.size > MAX_ORIGINAL_BYTES) throw new Error('That picture is over 10 MB. Please choose a smaller one.');

  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("We couldn't open that picture. Try a JPG or PNG.");
  }

  let scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  let blob = null;

  for (let attempt = 0; attempt < 6; attempt++) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    for (const quality of [0.82, 0.7, 0.58]) {
      blob = await toBlob(canvas, quality);
      if (blob && blob.size <= MAX_RESULT_BYTES) {
        bitmap.close?.();
        return { blob, width: canvas.width, height: canvas.height, originalSize: file.size };
      }
    }
    scale *= 0.8;
  }

  bitmap.close?.();
  throw new Error('That picture is too detailed to shrink enough. Please try a different one.');
}

export const formatBytes = (n) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.round(n / 1024)} KB`);
