import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
// @ts-ignore - Worker import
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min?url';
import { usePDFStore } from '../store';
import { useTranslation } from 'react-i18next';
import type { PDFAnnotation } from '../types';
import { cssToPdfPoint, pdfPointToCss } from '../utils/coordinateUtils';
import { findAnnotationAtPoint } from '../utils/annotationUtils';
import SelectionOverlay from './SelectionOverlay';
import TextLayer from './TextLayer';

// Configure pdf.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

interface PDFViewerProps {
  file: File | null;
}

const PDFViewer: React.FC<PDFViewerProps> = ({ file }) => {
  const { t } = useTranslation();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [numPages, setNumPages] = useState(0);
  const [isDrawing, setIsDrawing] = useState(false);
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });
  const [currentPath, setCurrentPath] = useState<number[][]>([]);
  const [viewDimensions, setViewDimensions] = useState({ width: 0, height: 0 });
  const [currentViewport, setCurrentViewport] = useState<any>(null);
  const [currentPageObject, setCurrentPageObject] = useState<any>(null); // PDF.js page object for text layer
  
  const {
    currentPage,
    zoom,
    annotations,
    tool,
    color,
    selectedAnnotationIds,
    addAnnotation,
    removeAnnotation,
    setPageInfo,
    getPageInfo,
    selectAnnotation,
    clearSelection,
    getSelectedAnnotations,
  } = usePDFStore();

  // Clear selection when changing pages if selected annotations are not on current page
  useEffect(() => {
    const selectedAnnotations = getSelectedAnnotations();
    const hasAnnotationsOnCurrentPage = selectedAnnotations.some(
      (ann) => ann.pageNumber === currentPage
    );
    // Only clear if no selected annotations are on the current page
    if (selectedAnnotations.length > 0 && !hasAnnotationsOnCurrentPage) {
      clearSelection();
    }
  }, [currentPage, getSelectedAnnotations, clearSelection]);

  // Handle keyboard shortcuts for selection
  useEffect(() => {
    if (tool !== 'select') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Delete or Backspace to remove selected annotations
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedAnnotationIds.length > 0) {
        e.preventDefault();
        selectedAnnotationIds.forEach((id) => {
          removeAnnotation(id);
        });
        clearSelection();
      }
      // Escape to clear selection
      if (e.key === 'Escape' && selectedAnnotationIds.length > 0) {
        e.preventDefault();
        clearSelection();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [tool, selectedAnnotationIds, removeAnnotation, clearSelection]);

  useEffect(() => {
    if (!file) return;

    const loadPDF = async () => {
      try {
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        setNumPages(pdf.numPages);

        if (pdf.numPages > 0) {
          const page = await pdf.getPage(currentPage);
          const viewport = page.getViewport({ scale: zoom });
          const baseViewport = page.getViewport({ scale: 1.0 });

          // Store page object for text layer
          setCurrentPageObject(page);

          const canvas = canvasRef.current;
          if (canvas) {
            canvas.height = viewport.height;
            canvas.width = viewport.width;
            setViewDimensions({ width: viewport.width, height: viewport.height });
            setCurrentViewport(viewport);

            // Store page info with viewport transform for proper coordinate conversion
            setPageInfo(currentPage, {
              width: baseViewport.width,
              height: baseViewport.height,
              viewportWidth: viewport.width,
              viewportHeight: viewport.height,
              zoom: zoom,
              viewportTransform: viewport.transform,
              baseViewport: baseViewport,
            });

            const context = canvas.getContext('2d');
            if (context) {
              await page.render({
                canvasContext: context,
                viewport: viewport,
              }).promise;
            }
          }
        }
      } catch (error) {
        console.error('Error loading PDF:', error);
      }
    };

    loadPDF();
  }, [file, currentPage, zoom]);

  // Render annotations on overlay canvas
  useEffect(() => {
    if (!overlayRef.current) return;

    const overlayCanvas = overlayRef.current;
    const ctx = overlayCanvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);

    // Get page info for coordinate denormalization
    const pageInfo = getPageInfo(currentPage);

    // Draw annotations for current page
    const pageAnnotations = annotations.filter(
      (ann) => ann.pageNumber === currentPage
    );

    // Convert annotations from PDF points to CSS for display
    pageAnnotations.forEach((annotation) => {
      if (!currentViewport) return;
      
      // Convert PDF point to CSS pixel coordinates
      const { xCss: x, yCss: y } = pdfPointToCss(annotation.x, annotation.y, currentViewport);
      
      let width = undefined;
      let height = undefined;
      if (annotation.width && annotation.height) {
        const { xCss: x2, yCss: y2 } = pdfPointToCss(
          annotation.x + annotation.width,
          annotation.y + annotation.height,
          currentViewport
        );
        width = Math.abs(x2 - x);
        height = Math.abs(y2 - y);
      }

      switch (annotation.type) {
        case 'text':
          if (annotation.content) {
            ctx.fillStyle = annotation.color || '#000000';
            ctx.font = '16px Arial';
            ctx.fillText(
              annotation.content,
              x,
              y
            );
          }
          break;

        case 'highlight':
          if (width && height) {
            ctx.fillStyle = annotation.color || 'rgba(255, 255, 0, 0.3)';
            ctx.fillRect(x, y, width, height);
          }
          break;

        case 'drawing':
          // Draw path from data (pathData is already in PDF points, stored relative to bounding box)
          if (annotation.data) {
            const pathMatch = annotation.data.match(/[ML]\s+([\d.-]+)\s+([\d.-]+)/g);
            if (pathMatch && pathMatch.length > 0) {
              ctx.beginPath();
              let firstPoint = true;
              pathMatch.forEach((match) => {
                const coords = match.match(/[\d.-]+/g);
                if (coords) {
                  const px = parseFloat(coords[0]);
                  const py = parseFloat(coords[1]);
                  
                  // Convert the relative PDF point to CSS coordinates
                  const { xCss: xPos, yCss: yPos } = pdfPointToCss(
                    annotation.x + px,
                    annotation.y + py,
                    currentViewport
                  );
                  
                  if (firstPoint) {
                    ctx.moveTo(xPos, yPos);
                    firstPoint = false;
                  } else {
                    ctx.lineTo(xPos, yPos);
                  }
                }
              });
              ctx.strokeStyle = annotation.color || '#000000';
              ctx.lineWidth = 2;
              ctx.lineCap = 'round';
              ctx.stroke();
            }
          }
          break;

        case 'signature':
          // Load and draw image from data URL
          if (annotation.data && width && height) {
            const img = new Image();
            img.onload = () => {
              ctx.drawImage(img, x, y, width, height);
            };
            img.src = annotation.data;
          }
          break;
      }
    });
  }, [annotations, currentPage, currentViewport]);

  // Set overlay canvas dimensions to match main canvas
  useEffect(() => {
    if (overlayRef.current && canvasRef.current) {
      overlayRef.current.width = canvasRef.current.width;
      overlayRef.current.height = canvasRef.current.height;
      // Redraw annotations after resizing
      const ctx = overlayRef.current.getContext('2d');
      if (ctx) {
        const pageAnnotations = annotations.filter(
          (ann) => ann.pageNumber === currentPage
        );

        pageAnnotations.forEach((annotation) => {
          switch (annotation.type) {
            case 'text':
              if (annotation.content) {
                ctx.fillStyle = annotation.color || '#000000';
                ctx.font = '16px Arial';
                ctx.fillText(
                  annotation.content,
                  annotation.x,
                  annotation.y
                );
              }
              break;

            case 'highlight':
              if (annotation.width && annotation.height) {
                ctx.fillStyle = annotation.color || 'rgba(255, 255, 0, 0.3)';
                ctx.fillRect(annotation.x, annotation.y, annotation.width, annotation.height);
              }
              break;
          }
        });
      }
    }
  }, [viewDimensions, currentPage, annotations]);

  const getCanvasCoordinates = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!overlayRef.current) return { x: 0, y: 0 };
    const rect = overlayRef.current.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const pos = getCanvasCoordinates(e);
    const pageInfo = getPageInfo(currentPage);
    
    // For select tool, handle selection
    if (tool === 'select') {
      if (!currentViewport) return;
      
      // Find annotation at click position
      const pageAnnotations = annotations.filter(
        (ann) => ann.pageNumber === currentPage
      );
      const clickedAnnotation = findAnnotationAtPoint(
        pos.x,
        pos.y,
        pageAnnotations,
        currentViewport
      );
      
      if (clickedAnnotation) {
        // Check if modifier keys are pressed for multi-select
        const isMultiSelect = e.shiftKey || e.metaKey || e.ctrlKey;
        
        if (isMultiSelect) {
          // Toggle selection
          if (selectedAnnotationIds.includes(clickedAnnotation.id)) {
            usePDFStore.getState().deselectAnnotation(clickedAnnotation.id);
          } else {
            selectAnnotation(clickedAnnotation.id, true);
          }
        } else {
          // Single select - clear others and select this one
          if (!selectedAnnotationIds.includes(clickedAnnotation.id)) {
            clearSelection();
            selectAnnotation(clickedAnnotation.id);
          }
          // If already selected, don't clear selection (allows drag to start)
        }
      } else {
        // Clicked empty space - clear selection if no modifier keys
        if (!e.shiftKey && !e.metaKey && !e.ctrlKey) {
          clearSelection();
        }
      }
      return;
    }

    // For text tool, convert CSS coords to PDF points
    if (tool === 'text') {
      if (!currentViewport) return;
      
      // Convert CSS click to PDF points using proper transform
      const { xPt, yPt } = cssToPdfPoint(pos.x, pos.y, currentViewport);
      
      const content = prompt('Enter text:');
      if (content && content.trim()) {
        addAnnotation({
          id: `annotation-${Date.now()}`,
          type: 'text',
          x: xPt,
          y: yPt,
          content,
          color,
          pageNumber: currentPage,
        });
      }
      return;
    }

    // For signature, create signature image
    if (tool === 'signature') {
      if (!currentViewport) return;
      
      const { xPt, yPt } = cssToPdfPoint(pos.x, pos.y, currentViewport);
      
      const signatureText = prompt('Enter your name for signature:');
      if (signatureText && signatureText.trim()) {
        const canvas = document.createElement('canvas');
        canvas.width = 300;
        canvas.height = 80;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.strokeStyle = color;
          ctx.lineWidth = 2;
          ctx.font = 'italic 40px Brush Script MT, cursive';
          ctx.fillStyle = color;
          ctx.fillText(signatureText, 10, 50);
        }
        const dataURL = canvas.toDataURL();
        
        // Store in PDF points for proper export
        addAnnotation({
          id: `annotation-${Date.now()}`,
          type: 'signature',
          x: xPt,
          y: yPt,
          width: 200,
          height: 50,
          data: dataURL,
          color,
          pageNumber: currentPage,
        });
      }
      return;
    }

    setIsDrawing(true);
    setStartPos(pos);

    // For draw tool, store CSS coords initially (will convert to PDF on mouseUp)
    if (tool === 'draw') {
      setCurrentPath([[pos.x, pos.y]]);
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !overlayRef.current) return;

    const pos = getCanvasCoordinates(e);

    if (tool === 'draw' || tool === 'highlight') {
      const ctx = overlayRef.current.getContext('2d');
      if (ctx) {
        if (tool === 'draw') {
          ctx.beginPath();
          ctx.moveTo(startPos.x, startPos.y);
          ctx.lineTo(pos.x, pos.y);
          ctx.strokeStyle = color;
          ctx.lineWidth = 2;
          ctx.lineCap = 'round';
          ctx.stroke();
          setStartPos(pos);
          setCurrentPath([...currentPath, [pos.x, pos.y]]);
        }
      }
    }
  };

  const handleMouseUp = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;

    const pos = getCanvasCoordinates(e);

    if (tool === 'highlight') {
      if (!currentViewport) return;
      
      // Convert CSS coords to PDF points
      const { xPt: x1Pt, yPt: y1Pt } = cssToPdfPoint(startPos.x, startPos.y, currentViewport);
      const { xPt: x2Pt, yPt: y2Pt } = cssToPdfPoint(pos.x, pos.y, currentViewport);
      
      const width = Math.abs(x2Pt - x1Pt);
      const height = Math.abs(y2Pt - y1Pt);
      
      if (width > 5 && height > 5) {
        addAnnotation({
          id: `annotation-${Date.now()}`,
          type: 'highlight',
          x: Math.min(x1Pt, x2Pt),
          y: Math.min(y1Pt, y2Pt),
          width,
          height,
          color: 'rgba(255, 255, 0, 0.3)',
          pageNumber: currentPage,
        });
      }
    }

    if (tool === 'draw' && currentPath.length > 0 && currentViewport) {
      // Convert CSS path to PDF points
      const pdfPath = currentPath.map(p => cssToPdfPoint(p[0], p[1], currentViewport));
      
      const minX = Math.min(...pdfPath.map(p => p.xPt));
      const minY = Math.min(...pdfPath.map(p => p.yPt));
      const maxX = Math.max(...pdfPath.map(p => p.xPt));
      const maxY = Math.max(...pdfPath.map(p => p.yPt));
      
      // Create SVG path data with coordinates relative to the bounding box origin (in PDF points)
      const pathData = pdfPath.reduce((acc, point, idx) => {
        const relX = point.xPt - minX;
        const relY = point.yPt - minY;
        return idx === 0 ? `M ${relX} ${relY}` : `${acc} L ${relX} ${relY}`;
      }, '');

      addAnnotation({
        id: `annotation-${Date.now()}`,
        type: 'drawing',
        x: minX,
        y: minY,
        width: maxX - minX,
        height: maxY - minY,
        data: pathData,
        color,
        pageNumber: currentPage,
      });
      setCurrentPath([]);
    }

    setIsDrawing(false);
  };

  if (!file) {
    return (
      <div className="flex items-center justify-center h-full bg-gray-100">
        <div className="text-center">
          <p className="text-gray-500 text-lg mb-4">
            {t('editor.uploadPrompt')}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-gray-100">
      {/* Page Navigation */}
      <div className="bg-white border-b border-gray-200 px-4 py-2 flex items-center justify-between">
        <button
          onClick={() => usePDFStore.getState().setCurrentPage(Math.max(1, currentPage - 1))}
          disabled={currentPage === 1}
          className="px-4 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Previous
        </button>
        <span className="text-gray-700 font-medium">
          {t('editor.pageOf', { current: currentPage, total: numPages })}
        </span>
        <button
          onClick={() => usePDFStore.getState().setCurrentPage(Math.min(numPages, currentPage + 1))}
          disabled={currentPage === numPages}
          className="px-4 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Next
        </button>
      </div>

      {/* PDF Canvas with Overlay */}
      <div className="flex-1 overflow-auto p-4" ref={containerRef}>
        <div className="flex justify-center">
          {/* Canvas and text layer wrapper - ensures they align */}
          <div className="relative inline-block">
            <canvas
              ref={canvasRef}
              className="bg-white shadow-lg rounded"
            />
            {/* Annotation Click Detector - Uses pointerEvents: 'none' to allow text selection */}
            {/* Annotation clicks are handled in the text layer's event handler */}
            {tool === 'select' && currentViewport && (
              <div
                className="absolute top-0 left-0"
                style={{
                  width: currentViewport.width + 'px',
                  height: currentViewport.height + 'px',
                  zIndex: 11, // Above text layer (10) but transparent to events
                  pointerEvents: 'none', // Allows events to pass through to text layer
                  cursor: 'default',
                }}
              />
            )}
            {/* Text Layer - Enabled for text selection */}
            {currentPageObject && currentViewport && (
              <TextLayer
                page={currentPageObject}
                viewport={currentViewport}
                disabled={tool !== 'select'}
                onMouseDown={(e) => {
                  // Check for annotations first before allowing text selection
                  if (tool !== 'select' || !currentViewport) return;
                  
                  const rect = e.currentTarget.getBoundingClientRect();
                  const x = e.clientX - rect.left;
                  const y = e.clientY - rect.top;
                  
                  const pageAnnotations = annotations.filter(
                    (ann) => ann.pageNumber === currentPage
                  );
                  
                  const clickedAnnotation = findAnnotationAtPoint(
                    x,
                    y,
                    pageAnnotations,
                    currentViewport
                  );
                  
                  if (clickedAnnotation) {
                    // Found annotation - prevent text selection and handle annotation selection
                    e.preventDefault();
                    e.stopPropagation();
                    
                    const isMultiSelect = e.shiftKey || e.metaKey || e.ctrlKey;
                    if (isMultiSelect) {
                      if (selectedAnnotationIds.includes(clickedAnnotation.id)) {
                        usePDFStore.getState().deselectAnnotation(clickedAnnotation.id);
                      } else {
                        selectAnnotation(clickedAnnotation.id, true);
                      }
                    } else {
                      if (!selectedAnnotationIds.includes(clickedAnnotation.id)) {
                        clearSelection();
                        selectAnnotation(clickedAnnotation.id);
                      }
                    }
                  } else {
                    // No annotation - allow text selection
                    // Don't prevent default - let browser handle text selection
                    if (!e.shiftKey && !e.metaKey && !e.ctrlKey) {
                      clearSelection();
                    }
                  }
                }}
              />
            )}
            {/* Annotation canvas - for rendering annotations */}
            <canvas
              ref={overlayRef}
              className="absolute top-0 left-0"
              style={{ 
                pointerEvents: 'none', // Never capture events - text layer handles it
                zIndex: 2, // Below text layer
                cursor: tool === 'text' ? 'text' : 
                        tool === 'select' ? 'default' : 
                        tool === 'highlight' ? 'crosshair' : 
                        tool === 'draw' ? 'crosshair' : 
                        tool === 'signature' ? 'default' : 'default'
              }}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
            />
            {/* Selection Overlay */}
            {currentViewport && tool === 'select' && (
              <SelectionOverlay
                selectedAnnotations={getSelectedAnnotations()}
                viewport={currentViewport}
                currentPage={currentPage}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PDFViewer;

