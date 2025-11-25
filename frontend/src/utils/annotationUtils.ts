/**
 * Annotation utility functions for hit testing and selection
 */

import type { PDFAnnotation } from '../types';
import { pdfPointToCss, getAnnotationBounds, isPointInBounds } from './coordinateUtils';

export type ResizeHandle = 
  | 'nw' | 'n' | 'ne'  // North
  | 'w' | 'e'          // West/East
  | 'sw' | 's' | 'se'; // South

export interface HandlePosition {
  x: number;
  y: number;
}

export interface AnnotationHitResult {
  hit: boolean;
  handle: ResizeHandle | null;
}

const HANDLE_SIZE = 8; // pixels
const HANDLE_HIT_ZONE = HANDLE_SIZE / 2;

/**
 * Hit test a point against an annotation, checking both the annotation body and resize handles
 * Returns 'annotation' if hit on body, ResizeHandle if hit on handle, or null if no hit
 */
export function hitTestAnnotation(
  xCss: number,
  yCss: number,
  annotation: PDFAnnotation,
  viewport: any
): 'annotation' | ResizeHandle | null {
  // First check resize handles (higher priority)
  const handle = hitTestResizeHandle(xCss, yCss, annotation, viewport);
  if (handle) return handle;
  
  // Then check annotation body
  if (hitTestAnnotationBody(xCss, yCss, annotation, viewport)) {
    return 'annotation';
  }
  
  return null;
}

/**
 * Hit test against resize handles
 */
function hitTestResizeHandle(
  xCss: number,
  yCss: number,
  annotation: PDFAnnotation,
  viewport: any
): ResizeHandle | null {
  // Only show handles for annotations with width and height
  if (!annotation.width || !annotation.height) return null;
  
  const bounds = getAnnotationBounds(
    annotation.x,
    annotation.y,
    annotation.width,
    annotation.height,
    viewport
  );
  
  const handles = getHandlePositions(bounds);
  
  // Check each handle
  for (const [handle, pos] of Object.entries(handles)) {
    const distance = Math.sqrt(
      Math.pow(xCss - pos.x, 2) + Math.pow(yCss - pos.y, 2)
    );
    if (distance <= HANDLE_HIT_ZONE) {
      return handle as ResizeHandle;
    }
  }
  
  return null;
}

/**
 * Get positions of all 8 resize handles in CSS coordinates
 */
export function getHandlePositions(
  bounds: { x: number; y: number; width: number; height: number }
): Record<ResizeHandle, HandlePosition> {
  const { x, y, width, height } = bounds;
  
  return {
    nw: { x, y }, // Northwest
    n: { x: x + width / 2, y }, // North
    ne: { x: x + width, y }, // Northeast
    e: { x: x + width, y: y + height / 2 }, // East
    se: { x: x + width, y: y + height }, // Southeast
    s: { x: x + width / 2, y: y + height }, // South
    sw: { x, y: y + height }, // Southwest
    w: { x, y: y + height / 2 }, // West
  };
}

/**
 * Hit test against annotation body
 */
function hitTestAnnotationBody(
  xCss: number,
  yCss: number,
  annotation: PDFAnnotation,
  viewport: any
): boolean {
  switch (annotation.type) {
    case 'text':
      return hitTestText(xCss, yCss, annotation, viewport);
    case 'highlight':
      return hitTestHighlight(xCss, yCss, annotation, viewport);
    case 'signature':
      return hitTestSignature(xCss, yCss, annotation, viewport);
    case 'drawing':
      return hitTestDrawing(xCss, yCss, annotation, viewport);
    default:
      return false;
  }
}

/**
 * Hit test for text annotation
 */
function hitTestText(
  xCss: number,
  yCss: number,
  annotation: PDFAnnotation,
  viewport: any
): boolean {
  const { xCss: x1, yCss: y1 } = pdfPointToCss(annotation.x, annotation.y, viewport);
  
  // Estimate text dimensions
  // For better accuracy, we could use canvas measureText, but this is a good approximation
  const fontSize = 16; // Default font size
  const textWidth = (annotation.content?.length || 0) * (fontSize * 0.6); // Approximate char width
  const textHeight = fontSize;
  
  // Add padding for easier clicking
  const padding = 5;
  
  return (
    xCss >= x1 - padding &&
    xCss <= x1 + textWidth + padding &&
    yCss >= y1 - textHeight &&
    yCss <= y1 + padding
  );
}

/**
 * Hit test for highlight annotation
 */
function hitTestHighlight(
  xCss: number,
  yCss: number,
  annotation: PDFAnnotation,
  viewport: any
): boolean {
  if (!annotation.width || !annotation.height) return false;
  
  return isPointInBounds(
    xCss,
    yCss,
    annotation.x,
    annotation.y,
    annotation.width,
    annotation.height,
    viewport
  );
}

/**
 * Hit test for signature annotation
 */
function hitTestSignature(
  xCss: number,
  yCss: number,
  annotation: PDFAnnotation,
  viewport: any
): boolean {
  if (!annotation.width || !annotation.height) return false;
  
  return isPointInBounds(
    xCss,
    yCss,
    annotation.x,
    annotation.y,
    annotation.width,
    annotation.height,
    viewport
  );
}

/**
 * Hit test for drawing annotation
 * This is simplified - ideally we'd check if the point is on the actual path
 */
function hitTestDrawing(
  xCss: number,
  yCss: number,
  annotation: PDFAnnotation,
  viewport: any
): boolean {
  if (!annotation.width || !annotation.height) {
    // For drawings without explicit bounds, use a default hit area
    const { xCss: x1, yCss: y1 } = pdfPointToCss(annotation.x, annotation.y, viewport);
    const tolerance = 10; // pixels
    return (
      xCss >= x1 - tolerance &&
      xCss <= x1 + tolerance &&
      yCss >= y1 - tolerance &&
      yCss <= y1 + tolerance
    );
  }
  
  // Use bounding box if available
  return isPointInBounds(
    xCss,
    yCss,
    annotation.x,
    annotation.y,
    annotation.width,
    annotation.height,
    viewport
  );
}

/**
 * Find annotation at a point (CSS coordinates)
 */
export function findAnnotationAtPoint(
  xCss: number,
  yCss: number,
  annotations: PDFAnnotation[],
  viewport: any
): PDFAnnotation | null {
  // Test annotations in reverse order (top to bottom, so later annotations are on top)
  for (let i = annotations.length - 1; i >= 0; i--) {
    const annotation = annotations[i];
    const hit = hitTestAnnotation(xCss, yCss, annotation, viewport);
    if (hit === 'annotation' || hit) {
      return annotation;
    }
  }
  return null;
}

/**
 * Get cursor style for a resize handle
 */
export function getResizeCursor(handle: ResizeHandle): string {
  switch (handle) {
    case 'n':
    case 's':
      return 'ns-resize';
    case 'e':
    case 'w':
      return 'ew-resize';
    case 'nw':
    case 'se':
      return 'nwse-resize';
    case 'ne':
    case 'sw':
      return 'nesw-resize';
    default:
      return 'default';
  }
}

/**
 * Get handle size constant
 */
export function getHandleSize(): number {
  return HANDLE_SIZE;
}


