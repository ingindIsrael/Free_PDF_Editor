import React from 'react';
import type { PDFAnnotation } from '../types';
import { getAnnotationBounds, pdfPointToCss } from '../utils/coordinateUtils';
import {
  getHandlePositions,
  getResizeCursor,
  getHandleSize,
  type ResizeHandle,
} from '../utils/annotationUtils';

interface SelectionOverlayProps {
  selectedAnnotations: PDFAnnotation[];
  viewport: any;
  currentPage: number;
  onResizeStart?: (annotationId: string, handle: ResizeHandle, x: number, y: number) => void;
}

const SelectionOverlay: React.FC<SelectionOverlayProps> = ({
  selectedAnnotations,
  viewport,
  currentPage,
  onResizeStart,
}) => {
  // Filter annotations for current page
  const pageAnnotations = selectedAnnotations.filter(
    (ann) => ann.pageNumber === currentPage
  );

  if (!viewport || pageAnnotations.length === 0) {
    return null;
  }

  const handleSize = getHandleSize();

  return (
    <div className="absolute inset-0 pointer-events-none">
      {pageAnnotations.map((annotation) => {
        // Only show handles for annotations with width and height
        const showHandles = annotation.width !== undefined && annotation.height !== undefined;

        if (!showHandles) {
          // For annotations without explicit bounds (like point-based text), just show a selection indicator
          const { xCss, yCss } = pdfPointToCss(annotation.x, annotation.y, viewport);
          return (
            <div
              key={annotation.id}
              className="absolute pointer-events-auto"
              style={{
                left: xCss - 4,
                top: yCss - 4,
                width: 8,
                height: 8,
                borderRadius: '50%',
                backgroundColor: '#3b82f6',
                border: '2px solid white',
                boxShadow: '0 0 0 1px rgba(59, 130, 246, 0.5)',
              }}
            />
          );
        }

        const bounds = getAnnotationBounds(
          annotation.x,
          annotation.y,
          annotation.width!,
          annotation.height!,
          viewport
        );

        const handles = getHandlePositions(bounds);

        return (
          <div key={annotation.id} className="absolute pointer-events-none">
            {/* Selection border */}
            <div
              className="absolute selection-border"
              style={{
                left: bounds.x,
                top: bounds.y,
                width: bounds.width,
                height: bounds.height,
                border: '2px dashed #3b82f6',
                borderRadius: '2px',
                boxSizing: 'border-box',
                pointerEvents: 'none',
                animation: 'selection-pulse 2s ease-in-out infinite',
              }}
            />

            {/* Resize handles */}
            {onResizeStart &&
              Object.entries(handles).map(([handle, pos]) => (
                <div
                  key={handle}
                  className="absolute resize-handle pointer-events-auto"
                  style={{
                    left: pos.x - handleSize / 2,
                    top: pos.y - handleSize / 2,
                    width: handleSize,
                    height: handleSize,
                    borderRadius: ['nw', 'ne', 'sw', 'se'].includes(handle) ? '50%' : '2px',
                    backgroundColor: '#3b82f6',
                    border: '2px solid white',
                    cursor: getResizeCursor(handle as ResizeHandle),
                    boxShadow: '0 0 0 1px rgba(59, 130, 246, 0.3)',
                    transition: 'transform 0.1s',
                  }}
                  onMouseDown={(e) => {
                    e.stopPropagation();
                    if (onResizeStart) {
                      const rect = e.currentTarget.getBoundingClientRect();
                      onResizeStart(
                        annotation.id,
                        handle as ResizeHandle,
                        e.clientX,
                        e.clientY
                      );
                    }
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'scale(1.3)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'scale(1)';
                  }}
                />
              ))}
          </div>
        );
      })}
      <style>{`
        @keyframes selection-pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.6; }
        }
        
        .resize-handle:hover {
          transform: scale(1.3);
        }
      `}</style>
    </div>
  );
};

export default SelectionOverlay;

