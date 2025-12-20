/**
 * Convert Google Drive file ID or share link to proxied image URL
 * Uses our API proxy to bypass CORS issues by fetching server-side
 */
export function convertDriveImageUrl(input: string): string {
  if (!input || !input.trim()) return '';

  const trimmed = input.trim();

  // If it's already a direct URL (starts with http/https)
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    // Check if it's a Google Drive share link (multiple formats)
    // Format 1: https://drive.google.com/file/d/FILE_ID/view?usp=sharing
    // Format 2: https://drive.google.com/file/d/FILE_ID/view?usp=drive_link
    // Format 3: https://drive.google.com/open?id=FILE_ID
    let fileId: string | null = null;
    
    // Try to extract file ID from various Google Drive URL formats
    const fileIdMatch = trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (fileIdMatch) {
      fileId = fileIdMatch[1];
    } else {
      // Try open?id= format
      const openIdMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
      if (openIdMatch) {
        fileId = openIdMatch[1];
      }
    }
    
    if (fileId) {
      // Use our API proxy to fetch images server-side (bypasses CORS)
      // Try thumbnail format first
      return `/api/image-proxy?id=${fileId}&format=thumbnail`;
    }

    // Check if it's already a direct Google Drive image URL - extract file ID and proxy it
    if (trimmed.includes('drive.google.com/uc') || trimmed.includes('drive.google.com/thumbnail')) {
      const idMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
      if (idMatch) {
        return `/api/image-proxy?id=${idMatch[1]}&format=thumbnail`;
      }
    }

    // If it's lh3.googleusercontent.com, try to extract file ID
    if (trimmed.includes('lh3.googleusercontent.com/d/')) {
      const lh3Match = trimmed.match(/\/d\/([a-zA-Z0-9_-]+)/);
      if (lh3Match) {
        return `/api/image-proxy?id=${lh3Match[1]}&format=thumbnail`;
      }
    }

    // Otherwise, assume it's already a valid image URL (not Google Drive)
    return trimmed;
  }

  // If it's just a file ID (alphanumeric string), use proxy
  if (/^[a-zA-Z0-9_-]+$/.test(trimmed)) {
    return `/api/image-proxy?id=${trimmed}&format=thumbnail`;
  }

  // If we can't parse it, return as-is (might be a local path or other format)
  return trimmed;
}
