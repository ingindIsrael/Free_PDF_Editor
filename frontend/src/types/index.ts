export interface PDFAnnotation {
  id: string;
  type: 'text' | 'drawing' | 'highlight' | 'signature';
  x: number;
  y: number;
  width?: number;
  height?: number;
  content?: string;
  data?: string; // For drawings or signatures
  color?: string;
  pageNumber: number;
}

export interface PDFDocument {
  file: File;
  pages: ArrayBuffer[];
  totalPages: number;
  annotations: PDFAnnotation[];
}

export interface EditorState {
  currentPage: number;
  zoom: number;
  tool: 'text' | 'draw' | 'highlight' | 'signature' | 'select';
  color: string;
}

export interface HistoryState {
  past: PDFAnnotation[][];
  present: PDFAnnotation[];
  future: PDFAnnotation[][];
}
