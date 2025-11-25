import { PDFDocument, rgb } from 'pdf-lib';
import { logger } from '../utils/logger';
// DISABLED: File system imports - not needed since we use memory-only processing
// import fs from 'fs/promises';
// import path from 'path';
// import crypto from 'crypto';

export interface PDFAnnotation {
  id: string;
  type: 'text' | 'drawing' | 'highlight' | 'signature';
  x: number;
  y: number;
  width?: number;
  height?: number;
  content?: string;
  data?: string;
  color?: string;
  pageNumber: number;
}

export class PDFService {
  // DISABLED: Temp directory not used - all files processed in memory only
  // private tempDir: string;

  constructor() {
    // DISABLED: No file storage - all processing happens in memory
    // this.tempDir = path.join(process.cwd(), 'temp');
    // this.ensureTempDir();
  }

  // DISABLED: Temp directory creation - not needed since we use memory storage only
  // private async ensureTempDir() {
  //   try {
  //     await fs.mkdir(this.tempDir, { recursive: true });
  //   } catch (error) {
  //     logger.error(`Error creating temp directory: ${error}`);
  //   }
  // }

  private parseColor(colorString: string): { r: number; g: number; b: number } {
    // Parse hex color (#RRGGBB or #RGB)
    if (colorString.startsWith('#')) {
      const hex = colorString.slice(1);
      if (hex.length === 3) {
        // Expand shorthand (e.g., #f00 -> #ff0000)
        return {
          r: parseInt(hex[0] + hex[0], 16) / 255,
          g: parseInt(hex[1] + hex[1], 16) / 255,
          b: parseInt(hex[2] + hex[2], 16) / 255,
        };
      } else if (hex.length === 6) {
        return {
          r: parseInt(hex.slice(0, 2), 16) / 255,
          g: parseInt(hex.slice(2, 4), 16) / 255,
          b: parseInt(hex.slice(4, 6), 16) / 255,
        };
      }
    }
    // Parse rgba color
    if (colorString.startsWith('rgba')) {
      const matches = colorString.match(/rgba\((\d+),\s*(\d+),\s*(\d+),\s*[\d.]+\)/);
      if (matches) {
        return {
          r: parseInt(matches[1]) / 255,
          g: parseInt(matches[2]) / 255,
          b: parseInt(matches[3]) / 255,
        };
      }
    }
    // Default to black
    return { r: 0, g: 0, b: 0 };
  }

  async processPDF(fileBuffer: Buffer, annotations: PDFAnnotation[]): Promise<Buffer> {
    try {
      const pdfDoc = await PDFDocument.load(fileBuffer);
      const pages = pdfDoc.getPages();

      // Apply annotations to pages
      for (const annotation of annotations) {
        if (annotation.pageNumber > 0 && annotation.pageNumber <= pages.length) {
          const page = pages[annotation.pageNumber - 1];
          const { width, height } = page.getSize();

          switch (annotation.type) {
            case 'text':
              if (annotation.content) {
                // Annotation coordinates are already in PDF points from client
                // Convert from pdf.js coordinate system (top-left origin) to pdf-lib (bottom-left origin)
                page.drawText(annotation.content, {
                  x: annotation.x,
                  y: height - annotation.y, // Flip Y axis for bottom-left origin
                  size: 12,
                  color: this.parseColor(annotation.color || '#000000'),
                });
              }
              break;

            case 'signature':
              // Handle signature
              if (annotation.data) {
                try {
                  const imgData = annotation.data.split(',')[1]; // Remove data URL prefix
                  const imageBytes = Buffer.from(imgData, 'base64');
                  let image;
                  
                  // Try PNG first, then JPEG
                  try {
                    image = await pdfDoc.embedPng(imageBytes);
                  } catch {
                    image = await pdfDoc.embedJpg(imageBytes);
                  }

                  page.drawImage(image, {
                    x: annotation.x,
                    y: height - annotation.y - (annotation.height || 50), // Adjust for bottom-left origin
                    width: annotation.width || 100,
                    height: annotation.height || 50,
                  });
                } catch (err) {
                  logger.error(`Error embedding signature: ${err}`);
                }
              }
              break;

            case 'highlight':
              // Draw highlight as a colored rectangle
              if (annotation.width && annotation.height) {
                const color = annotation.color ? this.parseColor(annotation.color) : { r: 1, g: 1, b: 0 };
                page.drawRectangle({
                  x: annotation.x,
                  y: height - annotation.y - annotation.height, // Convert to bottom-left origin
                  width: annotation.width,
                  height: annotation.height,
                  color: rgb(color.r, color.g, color.b),
                  opacity: 0.3,
                });
              }
              break;

            case 'drawing':
              // For drawing, parse the SVG path data and draw it
              // pathData is stored relative to annotation.x and annotation.y in PDF points
              if (annotation.data) {
                const color = annotation.color ? this.parseColor(annotation.color) : { r: 0, g: 0, b: 0 };
                
                // Parse the path data (format: "M x y L x y L x y...")
                const pathMatch = annotation.data.match(/[ML]\s+([\d.-]+)\s+([\d.-]+)/g);
                if (pathMatch && pathMatch.length > 0) {
                  // Get the starting point (relative to annotation origin)
                  const startMatch = pathMatch[0].match(/[\d.-]+/g);
                  if (startMatch) {
                    let currentX = parseFloat(startMatch[0]) + annotation.x;
                    let currentY = height - (parseFloat(startMatch[1]) + annotation.y); // Convert to bottom-left
                    
                    // Draw lines to each subsequent point
                    for (let i = 1; i < pathMatch.length; i++) {
                      const match = pathMatch[i].match(/[\d.-]+/g);
                      if (match) {
                        const nextX = parseFloat(match[0]) + annotation.x;
                        const nextY = height - (parseFloat(match[1]) + annotation.y);
                        
                        page.drawLine({
                          start: { x: currentX, y: currentY },
                          end: { x: nextX, y: nextY },
                          thickness: 2,
                          color: rgb(color.r, color.g, color.b),
                        });
                        
                        currentX = nextX;
                        currentY = nextY;
                      }
                    }
                  }
                }
              }
              break;

            default:
              break;
          }
        }
      }

      const pdfBytes = await pdfDoc.save();
      return Buffer.from(pdfBytes);
    } catch (error) {
      logger.error(`Error processing PDF: ${error}`);
      throw error;
    }
  }

  async compressPDF(fileBuffer: Buffer): Promise<Buffer> {
    try {
      const pdfDoc = await PDFDocument.load(fileBuffer);
      
      // Flatten form fields to reduce file size
      const pdfBytes = await pdfDoc.save({
        useObjectStreams: false,
      });

      return Buffer.from(pdfBytes);
    } catch (error) {
      logger.error(`Error compressing PDF: ${error}`);
      throw error;
    }
  }

  async mergePDFs(fileBuffers: Buffer[]): Promise<Buffer> {
    try {
      const mergedPdf = await PDFDocument.create();

      for (const fileBuffer of fileBuffers) {
        const pdf = await PDFDocument.load(fileBuffer);
        const pages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
        pages.forEach((page) => mergedPdf.addPage(page));
      }

      const pdfBytes = await mergedPdf.save();
      return Buffer.from(pdfBytes);
    } catch (error) {
      logger.error(`Error merging PDFs: ${error}`);
      throw error;
    }
  }

  // DISABLED: Temp file methods - not used since all processing is in-memory
  // These methods are kept for potential future use but currently disabled
  // to ensure no customer PDF data is ever written to disk
  // generateTempFilePath(): string {
  //   const filename = crypto.randomBytes(16).toString('hex');
  //   return path.join(this.tempDir, `temp_${filename}.pdf`);
  // }

  // async cleanupTempFile(filepath: string): Promise<void> {
  //   try {
  //     await fs.unlink(filepath);
  //   } catch (error) {
  //     logger.error(`Error cleaning up temp file: ${error}`);
  //   }
  // }
}

