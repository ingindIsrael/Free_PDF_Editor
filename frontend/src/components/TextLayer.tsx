import React, { useEffect, useRef } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { pdfPointToCss, textItemToCss, applyTransform, combineTransforms } from '../utils/coordinateUtils';

// Import PDF.js text layer CSS - this is important for proper styling
// Note: PDF.js CSS needs to be loaded, we'll add it inline

interface TextLayerProps {
  page: any; // PDF.js page object
  viewport: any; // PDF.js viewport
  disabled?: boolean; // Disable text selection when true
  onMouseDown?: (e: React.MouseEvent<HTMLDivElement>) => void; // Handler for mousedown events
}

/**
 * TextLayer component using PDF.js built-in TextLayerBuilder
 * This is the recommended approach for text selection in PDF.js
 */
const TextLayer: React.FC<TextLayerProps> = ({ page, viewport, disabled = false, onMouseDown }) => {
  const textLayerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!textLayerRef.current || !page || !viewport || disabled) {
      return;
    }

    const renderTextLayer = async () => {
      try {
        // Extract text content from PDF page
        const textContent = await page.getTextContent({
          normalizeWhitespace: false,
          disableCombineTextItems: false,
        });


        // Check if PDF has text content
        if (!textContent.items || textContent.items.length === 0) {
          console.warn('PDF appears to be image-based (no text layer). Text selection not available.');
          if (textLayerRef.current) {
            textLayerRef.current.innerHTML = '';
          }
          return;
        }

        // Clear previous content
        if (textLayerRef.current) {
          textLayerRef.current.innerHTML = '';
        }

        const container = textLayerRef.current;
        if (!container) return;

        // Render text items using proper PDF.js coordinate transformation
        // PDF.js uses a specific coordinate system that needs proper handling
        const scale = viewport.scale;
        const viewportTransform = viewport.transform;

        textContent.items.forEach((item: any) => {
          if (!item.str || item.str.trim() === '') return;

          // Get text item transform matrix [a, b, c, d, e, f]
          // This transform is in PDF coordinate space
          // The transform represents: x' = a*x + c*y + e, y' = b*x + d*y + f
          const itemTransform = item.transform || [1, 0, 0, 1, 0, 0];
          
          // For PDF.js text items, the transform typically represents:
          // - Position of text baseline (e, f components)
          // - Font scaling (a, d components often equal fontSize)
          // - Rotation/skewing (b, c components, usually 0 for normal text)
          
          // Extract position from transform matrix
          // PDF.js text items have transform [a, b, c, d, e, f] in PDF coordinate space
          // For normal text: [fontSize, 0, 0, fontSize, x, y] or [1, 0, 0, 1, x, y]
          // e, f are the X, Y positions in PDF points
          
          // Use the utility function for proper coordinate conversion
          // This handles both the text item transform and viewport transform correctly
          const { xCss, yCss } = textItemToCss(itemTransform, viewport);
          
          // For debugging, also log the raw values
          const itemX = itemTransform[4];
          const itemY = itemTransform[5];
          
          // Font size: prefer item.fontSize, then item.height, then transform matrix
          // The transform matrix [a, b, c, d, e, f] often has:
          // - a = d = fontSize (for normal text without rotation)
          // - But item.fontSize is more reliable
          const baseFontSize = item.fontSize || item.height || itemTransform[0] || 12;
          const fontSize = baseFontSize * scale;
          
          // PDF.js positions text at the baseline, but CSS 'top' positions from element top
          // Adjust Y position to align baselines: subtract approximate baseline offset
          const baselineOffsetRatio = 0.8; // Approximate for most fonts (baseline ~80% from top)
          const baselineOffset = fontSize * baselineOffsetRatio;
          const adjustedYCss = yCss - baselineOffset;

          const div = document.createElement('span');
          div.textContent = item.str;
          div.style.position = 'absolute';
          div.style.left = xCss + 'px';
          div.style.top = adjustedYCss + 'px';
          
          div.style.fontSize = fontSize + 'px';
          div.style.fontFamily = item.fontName || 'monospace';
          
          // Set line-height to match font size for accurate baseline alignment
          div.style.lineHeight = fontSize + 'px';
          
          // Make text transparent but selectable
          div.style.color = 'transparent';
          div.style.backgroundColor = 'transparent';
          div.style.whiteSpace = 'pre';
          div.style.cursor = 'text';
          div.style.userSelect = 'text';
          div.style.pointerEvents = 'auto';
          div.style.letterSpacing = '0px';
          div.style.wordSpacing = '0px';
          div.style.zIndex = '2'; // Ensure text spans are above the container

          div.setAttribute('role', 'presentation');
          div.setAttribute('aria-hidden', 'true');

          container.appendChild(div);
        });

        const renderedCount = textContent.items.filter((item: any) => item.str && item.str.trim()).length;
        if (renderedCount > 0) {
          console.log(`✅ Rendered ${renderedCount} text items for selection`);
        }

      } catch (error) {
        console.error('Error rendering text layer:', error);
      }
    };

    renderTextLayer();
  }, [page, viewport, disabled]);


  if (!page || !viewport || disabled) {
    return null;
  }

  return (
    <>
      {/* Add PDF.js text layer CSS styles */}
      <style>{`
        .textLayer {
          position: absolute;
          left: 0;
          top: 0;
          right: 0;
          bottom: 0;
          overflow: hidden;
          opacity: 1; /* Full opacity - individual spans are transparent */
          line-height: 1.0;
          user-select: text;
          -webkit-user-select: text;
          -moz-user-select: text;
        }
        .textLayer > span {
          position: absolute;
          white-space: pre;
          cursor: text;
          transform-origin: 0% 0%;
          z-index: 10; /* Above other elements */
        }
        .textLayer ::selection {
          background: rgba(0, 0, 255, 0.3);
        }
        .textLayer ::-moz-selection {
          background: rgba(0, 0, 255, 0.3);
        }
      `}</style>
      <div
        ref={textLayerRef}
        className="textLayer"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: viewport.width + 'px',
          height: viewport.height + 'px',
          userSelect: disabled ? 'none' : 'text',
          pointerEvents: disabled ? 'none' : 'auto',
          zIndex: 10, // High z-index to ensure text is selectable
        }}
        onMouseDown={onMouseDown}
      />
    </>
  );
};

export default TextLayer;
