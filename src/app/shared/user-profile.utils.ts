import { HrUser } from '../models/auth.models';

/**
 * Resolve the user's display name (prefers staffName, falls back to userName).
 */
export function getUserDisplayName(user: Partial<HrUser> | null | undefined): string {
  const staff = typeof user?.staffName === 'string' ? user.staffName.trim() : '';
  const username = typeof user?.userName === 'string' ? user.userName.trim() : '';
  return staff || username || 'Employee';
}

/**
 * Resolve the login username.
 */
export function getUserHandle(user: Partial<HrUser> | null | undefined): string {
  return typeof user?.userName === 'string' ? user.userName.trim() : '';
}

/**
 * Resolve the user's designation or work position label when available.
 */
export function getUserDesignation(user: Partial<HrUser> | null | undefined): string {
  const designation = typeof user?.designation === 'string' ? user.designation.trim() : '';
  if (designation) {
    return designation;
  }

  const nav = user?.workPositionNavigation;
  if (nav && typeof nav === 'object') {
    const candidateKeys = [
      'workPositionName',
      'positionName',
      'designationName',
      'position',
      'title',
      'name',
      'description',
    ];
    for (const key of candidateKeys) {
      const value = nav[key];
      if (typeof value === 'string' && value.trim()) {
        return value.trim();
      }
    }
  }

  if (typeof user?.workPosition === 'string' && user.workPosition.trim()) {
    return user.workPosition.trim();
  }

  return 'Employee';
}

/**
 * Compute 1-2 uppercase initials for default avatar fallback.
 */
export function getUserInitials(user: Partial<HrUser> | null | undefined): string {
  const name = getUserDisplayName(user);
  const parts = name.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

/**
 * Extract a valid browser image src (data URI or URL) from the login response's faceImage / faceImageData.
 * Supports:
 * - Full data URI ("data:image/jpeg;base64,...")
 * - Raw Base64 string (auto-detects JPEG/PNG/GIF/WebP/BMP MIME type)
 * - JSON-encoded string or object containing image/base64/data/faceImage/photo fields
 * - Plain http(s) URL if backend ever returns one
 * Returns null when empty or invalid so UI falls back to default avatar cleanly.
 */
export function getUserPhotoSrc(user: Partial<HrUser> | null | undefined): string | null {
  if (!user) {
    return null;
  }

  const candidate = extractImageCandidate(user.faceImageData)
    || extractImageCandidate(user.faceImage);

  if (!candidate) {
    return null;
  }

  const cleaned = candidate.trim().replace(/^["']|["']$/g, '');
  if (!cleaned) {
    return null;
  }

  if (/^data:image\/[a-zA-Z0-9.+-]+;base64,/i.test(cleaned)) {
    return cleaned.replace(/\s+/g, '');
  }

  if (/^https?:\/\//i.test(cleaned)) {
    return cleaned;
  }

  // Strip whitespace/newlines from raw base64
  const compact = cleaned.replace(/\s+/g, '');
  if (!isLikelyBase64Image(compact)) {
    return null;
  }

  const mime = detectImageMime(compact);
  return `data:${mime};base64,${compact}`;
}

function extractImageCandidate(source: unknown): string | null {
  if (!source) {
    return null;
  }

  if (typeof source === 'string') {
    const trimmed = source.trim();
    if (!trimmed) {
      return null;
    }

    // Check if the string is actually a JSON payload wrapping the image
    if ((trimmed.startsWith('{') && trimmed.endsWith('}')) || (trimmed.startsWith('[') && trimmed.endsWith(']')) || (trimmed.startsWith('"') && trimmed.endsWith('"'))) {
      try {
        const parsed = JSON.parse(trimmed) as unknown;
        return extractImageCandidate(parsed);
      } catch {
        // Not valid JSON; treat as malformed unless it looks like a data URI
        if (/^data:image\//i.test(trimmed)) {
          return trimmed;
        }
        return null;
      }
    }

    return trimmed;
  }

  if (Array.isArray(source)) {
    for (const item of source) {
      const found = extractImageCandidate(item);
      if (found) {
        return found;
      }
    }
    return null;
  }

  if (typeof source === 'object') {
    const obj = source as Record<string, unknown>;
    const imageKeys = [
      'faceImage',
      'image',
      'imageBase64',
      'base64',
      'base64Image',
      'photo',
      'avatar',
      'picture',
      'data',
      'img',
      'file',
    ];
    for (const key of imageKeys) {
      if (key in obj) {
        const found = extractImageCandidate(obj[key]);
        if (found) {
          return found;
        }
      }
    }
  }

  return null;
}

function isLikelyBase64Image(value: string): boolean {
  // Ignore short placeholder strings or malformed tokens
  if (value.length < 32) {
    return false;
  }
  return /^[A-Za-z0-9+/=_-]+$/.test(value);
}

function detectImageMime(base64: string): string {
  if (base64.startsWith('/9j/')) return 'image/jpeg';
  if (base64.startsWith('iVBOR')) return 'image/png';
  if (base64.startsWith('R0lGOD')) return 'image/gif';
  if (base64.startsWith('UklGR')) return 'image/webp';
  if (base64.startsWith('Qk')) return 'image/bmp';
  if (base64.startsWith('PHN2')) return 'image/svg+xml';
  return 'image/jpeg';
}
