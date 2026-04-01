import { z } from 'zod';

export const stitchUrlSchema = z.object({
  url: z.string().url('Invalid URL format'),
});

export function validateStitchUrl(url: string): { valid: true } | { valid: false; error: string } {
  try {
    const parsed = new URL(url);

    if (parsed.protocol !== 'https:') {
      return { valid: false, error: 'URL must use HTTPS' };
    }

    if (parsed.hostname !== 'stitch.withgoogle.com') {
      return { valid: false, error: 'Not a valid Stitch URL. Only stitch.withgoogle.com links are supported.' };
    }

    if (parsed.pathname.length <= 1) {
      return { valid: false, error: 'Invalid Stitch prototype link' };
    }

    return { valid: true };
  } catch {
    return { valid: false, error: 'Invalid URL format' };
  }
}

export async function checkUrlReachability(
  url: string
): Promise<{ reachable: true } | { reachable: false; error: string }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

  try {
    const response = await fetch(url, {
      method: 'HEAD',
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
      },
    });

    clearTimeout(timeout);

    if (response.status === 403 || response.status === 401) {
      return { reachable: false, error: 'This prototype appears to be private or restricted' };
    }

    if (response.status === 404) {
      return { reachable: false, error: 'Prototype not found — check the URL' };
    }

    if (response.status >= 400) {
      return { reachable: false, error: 'Could not reach the prototype' };
    }

    return { reachable: true };
  } catch (e) {
    clearTimeout(timeout);
    if (e instanceof Error && e.name === 'AbortError') {
      return { reachable: false, error: 'Prototype took too long to respond' };
    }
    return { reachable: false, error: 'Could not reach the prototype' };
  }
}
