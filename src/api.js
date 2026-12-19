const apiBase = (import.meta.env.VITE_API_BASE_URL?.trim() || '/api').replace(/\/+$/, '');

export async function postApi(endpoint, data, cancellation) {
  const isUpload = data instanceof FormData;
  const timeout = AbortSignal.timeout(40000);
  const signal = cancellation ? AbortSignal.any([cancellation, timeout]) : timeout;
  let response;
  let result;

  try {
    response = await fetch(`${apiBase}/${endpoint}`, {
      method: 'POST',
      headers: isUpload ? undefined : { 'Content-Type': 'application/json' },
      body: isUpload ? data : JSON.stringify(data),
      signal,
    });
    if (response.headers.get('content-type')?.includes('application/json')) result = await response.json();
  } catch {
    if (timeout.aborted) throw new Error('The request timed out. Please try again.');
    throw new Error('Couldn’t reach the FoodSnap service. Please try again.');
  }

  if (!response.ok || !result || typeof result !== 'object') {
    if (response.status === 413) throw new Error('Choose an image under 4 MB.');
    throw new Error(result?.error || 'The FoodSnap API is unavailable. Please try again.');
  }
  return result;
}

export const IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif';

export function getImageError(file) {
  if (!file.size) return 'Choose an image that contains photo data.';
  if (file.size > 4 * 1024 * 1024) return 'Choose an image under 4 MB.';
  if (!IMAGE_ACCEPT.split(',').includes(file.type)) return 'Choose a JPEG, PNG, WebP, HEIC, or HEIF image.';
  return '';
}
