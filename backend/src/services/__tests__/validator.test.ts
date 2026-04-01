import { describe, it, expect } from 'vitest';
import { validateStitchUrl } from '../validator.js';

describe('validateStitchUrl', () => {
  it('valid stitch URL passes', () => {
    const result = validateStitchUrl('https://stitch.withgoogle.com/project/abc123');
    expect(result.valid).toBe(true);
  });

  it('non-stitch domain fails', () => {
    const result = validateStitchUrl('https://example.com/project/abc123');
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.error).toContain('Not a valid Stitch URL');
    }
  });

  it('HTTP (not HTTPS) fails', () => {
    const result = validateStitchUrl('http://stitch.withgoogle.com/project/abc123');
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.error).toContain('HTTPS');
    }
  });

  it('URL with no path fails', () => {
    const result = validateStitchUrl('https://stitch.withgoogle.com/');
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.error).toContain('Invalid Stitch prototype link');
    }
  });

  it('malformed URL fails', () => {
    const result = validateStitchUrl('not-a-url');
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.error).toContain('Invalid URL format');
    }
  });

  it('homepage-only URL fails', () => {
    const result = validateStitchUrl('https://stitch.withgoogle.com');
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.error).toContain('Invalid Stitch prototype link');
    }
  });
});
