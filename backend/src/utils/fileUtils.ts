import crypto from 'crypto';
import path from 'path';
import fs from 'fs/promises';

/**
 * Validate PDF file buffer
 */
export async function validatePDF(buffer: Buffer): Promise<boolean> {
  // Check for PDF magic bytes
  const pdfHeader = buffer.slice(0, 4).toString();
  return pdfHeader === '%PDF';
}

/**
 * Generate a unique filename for temporary storage
 */
export function generateUniqueFilename(originalName: string): string {
  const ext = path.extname(originalName);
  const randomStr = crypto.randomBytes(16).toString('hex');
  const timestamp = Date.now();
  return `temp_${timestamp}_${randomStr}${ext}`;
}

/**
 * Check if buffer is malicious (basic heuristics)
 */
export function scanForThreats(buffer: Buffer): boolean {
  // Check for suspicious patterns (simplified version)
  const suspiciousPatterns = [
    /<script/i,
    /javascript:/i,
    /onerror=/i,
    /onload=/i,
  ];

  const content = buffer.toString('latin1');
  return suspiciousPatterns.some((pattern) => pattern.test(content));
}

/**
 * Clean up old temporary files
 */
export async function cleanupOldFiles(directory: string, maxAgeMs: number = 24 * 60 * 60 * 1000) {
  try {
    const files = await fs.readdir(directory);
    const now = Date.now();

    for (const file of files) {
      const filePath = path.join(directory, file);
      const stats = await fs.stat(filePath);
      const age = now - stats.mtimeMs;

      if (age > maxAgeMs) {
        await fs.unlink(filePath);
        console.log(`Deleted old temp file: ${file}`);
      }
    }
  } catch (error) {
    console.error(`Error cleaning up old files: ${error}`);
  }
}

