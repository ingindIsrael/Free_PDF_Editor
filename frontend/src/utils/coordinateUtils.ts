/**
 * PDF coordinate conversion utilities using pdf.js transforms
 * Ensures robust coordinate handling across zoom levels and rotations
 */

/**
 * Convert CSS pixel coordinates to PDF points
 * Uses pdf.js viewport transform matrix
 */
export function cssToPdfPoint(
  xCss: number,
  yCss: number,
  viewport: any
): { xPt: number; yPt: number } {
  // Get the inverse transform to convert CSS -> PDF
  const inv = viewport.transform.slice(); // Copy the transform array
  
  // Compute inverse of 2x3 transform matrix
  // Transform matrix: [a, b, c, d, e, f]
  // Represents: x' = a*x + c*y + e, y' = b*x + d*y + f
  
  const a = inv[0], b = inv[1], c = inv[2];
  const d = inv[3], e = inv[4], f = inv[5];
  
  // For a 2x3 matrix, the inverse is:
  // det = a*d - b*c
  const det = a * d - b * c;
  
  if (Math.abs(det) < 1e-10) {
    // Degenerate case, return original
    console.warn('Degenerate transform matrix');
    return { xPt: xCss, yPt: yCss };
  }
  
  // Inverse transform
  const aInv = d / det;
  const bInv = -b / det;
  const cInv = -c / det;
  const dInv = a / det;
  
  const x = xCss - e;
  const y = yCss - f;
  
  const xPt = aInv * x + cInv * y;
  const yPt = bInv * x + dInv * y;
  
  return { xPt, yPt };
}

/**
 * Convert PDF points to CSS pixel coordinates
 * Uses pdf.js viewport transform matrix
 */
export function pdfPointToCss(
  xPt: number,
  yPt: number,
  viewport: any
): { xCss: number; yCss: number } {
  // Apply the viewport transform directly
  const transform = viewport.transform;
  const a = transform[0], b = transform[1], c = transform[2];
  const d = transform[3], e = transform[4], f = transform[5];
  
  const xCss = a * xPt + c * yPt + e;
  const yCss = b * xPt + d * yPt + f;
  
  return { xCss, yCss };
}

/**
 * Get the viewport transform matrix
 */
export function getViewportTransform(viewport: any): number[] {
  return viewport.transform.slice();
}

/**
 * Check if a point is within annotation bounds
 */
export function isPointInBounds(
  xCss: number,
  yCss: number,
  xPt: number,
  yPt: number,
  widthPt: number,
  heightPt: number,
  viewport: any
): boolean {
  const { xCss: xLeft, yCss: yTop } = pdfPointToCss(xPt, yPt, viewport);
  const { xCss: xRight, yCss: yBottom } = pdfPointToCss(
    xPt + widthPt,
    yPt + heightPt,
    viewport
  );
  
  const minX = Math.min(xLeft, xRight);
  const maxX = Math.max(xLeft, xRight);
  const minY = Math.min(yTop, yBottom);
  const maxY = Math.max(yTop, yBottom);
  
  return xCss >= minX && xCss <= maxX && yCss >= minY && yCss <= maxY;
}

/**
 * Get bounding box for annotation in CSS coordinates
 */
export function getAnnotationBounds(
  xPt: number,
  yPt: number,
  widthPt: number,
  heightPt: number,
  viewport: any
): { x: number; y: number; width: number; height: number } {
  const { xCss: x1, yCss: y1 } = pdfPointToCss(xPt, yPt, viewport);
  const { xCss: x2, yCss: y2 } = pdfPointToCss(
    xPt + widthPt,
    yPt + heightPt,
    viewport
  );
  
  return {
    x: Math.min(x1, x2),
    y: Math.min(y1, y2),
    width: Math.abs(x2 - x1),
    height: Math.abs(y2 - y1),
  };
}

