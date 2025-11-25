import { create } from 'zustand';
import type { PDFAnnotation } from '../types';

interface PageInfo {
  width: number;
  height: number;
  viewportWidth: number;
  viewportHeight: number;
  zoom: number;
  viewportTransform?: number[]; // PDF.js transform matrix for coordinate conversion
  baseViewport?: any; // Base viewport at scale 1.0
}

interface PDFStore {
  annotations: PDFAnnotation[];
  currentPage: number;
  zoom: number;
  tool: 'text' | 'draw' | 'highlight' | 'signature' | 'select';
  color: string;
  history: {
    past: PDFAnnotation[][];
    future: PDFAnnotation[][];
  };
  pageInfo: Map<number, PageInfo>;
  // Selection state
  selectedAnnotationIds: string[];
  // Actions
  setPageInfo: (page: number, info: PageInfo) => void;
  getPageInfo: (page: number) => PageInfo | null;
  addAnnotation: (annotation: PDFAnnotation, normalized?: boolean) => void;
  removeAnnotation: (id: string) => void;
  updateAnnotation: (id: string, updates: Partial<PDFAnnotation>) => void;
  setCurrentPage: (page: number) => void;
  setZoom: (zoom: number) => void;
  setTool: (tool: 'text' | 'draw' | 'highlight' | 'signature' | 'select') => void;
  setColor: (color: string) => void;
  // Selection actions
  selectAnnotation: (id: string, multiSelect?: boolean) => void;
  deselectAnnotation: (id: string) => void;
  clearSelection: () => void;
  toggleSelection: (id: string) => void;
  getSelectedAnnotations: () => PDFAnnotation[];
  undo: () => void;
  redo: () => void;
  reset: () => void;
  clearAnnotations: () => void;
}

export const usePDFStore = create<PDFStore>((set, get) => ({
  annotations: [],
  currentPage: 1,
  zoom: 1,
  tool: 'select',
  color: '#000000',
  history: {
    past: [],
    future: [],
  },
  pageInfo: new Map<number, PageInfo>(),
  selectedAnnotationIds: [],

  setPageInfo: (page, info) => set((state) => {
    const newPageInfo = new Map(state.pageInfo);
    newPageInfo.set(page, info);
    return { pageInfo: newPageInfo };
  }),

  getPageInfo: (page) => {
    const state = get();
    return state.pageInfo.get(page) || null;
  },

  addAnnotation: (annotation, normalized = false) => set((state) => {
    let finalAnnotation = annotation;
    
    // If annotation is not normalized and we have page info, normalize it
    if (!normalized) {
      const pageInfo = state.pageInfo.get(annotation.pageNumber);
      if (pageInfo && pageInfo.width > 0 && pageInfo.height > 0) {
        // Normalize to base PDF dimensions (like zoom = 1.0)
        const baseWidth = pageInfo.width;
        const baseHeight = pageInfo.height;
        const currentWidth = pageInfo.viewportWidth;
        const currentHeight = pageInfo.viewportHeight;
        
        const scaleX = baseWidth / currentWidth;
        const scaleY = baseHeight / currentHeight;
        
        finalAnnotation = {
          ...annotation,
          x: annotation.x * scaleX,
          y: annotation.y * scaleY,
          width: annotation.width ? annotation.width * scaleX : undefined,
          height: annotation.height ? annotation.height * scaleY : undefined,
        };
      }
    }
    
    return {
      annotations: [...state.annotations, finalAnnotation],
      history: {
        past: [...state.history.past, state.annotations],
        future: [],
      },
    };
  }),

  removeAnnotation: (id) => set((state) => ({
    annotations: state.annotations.filter((ann) => ann.id !== id),
    history: {
      past: [...state.history.past, state.annotations],
      future: [],
    },
  })),

  updateAnnotation: (id, updates) => set((state) => ({
    annotations: state.annotations.map((ann) =>
      ann.id === id ? { ...ann, ...updates } : ann
    ),
    history: {
      past: [...state.history.past, state.annotations],
      future: [],
    },
  })),

  setCurrentPage: (page) => set({ currentPage: page }),

  setZoom: (zoom) => set({ zoom }),

  setTool: (tool) => set({ tool }),

  setColor: (color) => set({ color }),

  // Selection actions
  selectAnnotation: (id, multiSelect = false) => set((state) => {
    if (multiSelect) {
      // Add to selection if not already selected
      if (state.selectedAnnotationIds.includes(id)) {
        return state; // Already selected
      }
      return {
        selectedAnnotationIds: [...state.selectedAnnotationIds, id],
      };
    } else {
      // Single select - replace selection
      return {
        selectedAnnotationIds: [id],
      };
    }
  }),

  deselectAnnotation: (id) => set((state) => ({
    selectedAnnotationIds: state.selectedAnnotationIds.filter((selectedId) => selectedId !== id),
  })),

  clearSelection: () => set({ selectedAnnotationIds: [] }),

  toggleSelection: (id) => set((state) => {
    if (state.selectedAnnotationIds.includes(id)) {
      return {
        selectedAnnotationIds: state.selectedAnnotationIds.filter((selectedId) => selectedId !== id),
      };
    } else {
      return {
        selectedAnnotationIds: [...state.selectedAnnotationIds, id],
      };
    }
  }),

  getSelectedAnnotations: () => {
    const state = get();
    return state.annotations.filter((ann) =>
      state.selectedAnnotationIds.includes(ann.id)
    );
  },

  undo: () => set((state) => {
    if (state.history.past.length === 0) return state;
    const previous = state.history.past[state.history.past.length - 1];
    const newPast = state.history.past.slice(0, -1);
    return {
      annotations: previous,
      history: {
        past: newPast,
        future: [state.annotations, ...state.history.future],
      },
    };
  }),

  redo: () => set((state) => {
    if (state.history.future.length === 0) return state;
    const next = state.history.future[0];
    const newFuture = state.history.future.slice(1);
    return {
      annotations: next,
      history: {
        past: [...state.history.past, state.annotations],
        future: newFuture,
      },
    };
  }),

  reset: () => set({
    annotations: [],
    history: { past: [], future: [] },
    selectedAnnotationIds: [],
  }),

  clearAnnotations: () => set({ annotations: [] }),
}));

