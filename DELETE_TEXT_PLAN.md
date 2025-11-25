# Detailed Plan: Delete Existing Text from PDF

## Overview

This plan outlines the implementation of a feature to delete existing text from PDF documents. Unlike annotations which are overlays, this feature will need to identify and remove actual PDF content.

## Challenge

PDFs store text as drawing commands in content streams, not as editable text objects. Direct deletion requires parsing and modifying the PDF's internal structure, which is complex. The most practical approach is to **overlay white rectangles** over the text to visually remove it while maintaining PDF structure.

## Architecture Overview

### Current State
- **Frontend**: Uses PDF.js to render PDFs and extract text for selection
- **Backend**: Uses pdf-lib to add annotations (overlays) to PDFs
- **Text Layer**: Already extracts text with positions using PDF.js `getTextContent()`

### Proposed Solution
1. **Text Selection**: Use existing text layer to let users select text to delete
2. **Deletion Markers**: Store deletion regions as special annotation type
3. **Backend Processing**: Overlay white rectangles on PDF during export
4. **Visual Feedback**: Show white overlay in preview

---

## Phase 1: Data Model & Types

### 1.1 Update Type Definitions

**File**: `frontend/src/types/index.ts`

Add new annotation type:
```typescript
export interface PDFAnnotation {
  id: string;
  type: 'text' | 'drawing' | 'highlight' | 'signature' | 'textDelete'; // NEW
  x: number;
  y: number;
  width?: number;
  height?: number;
  content?: string;
  data?: string;
  color?: string;
  pageNumber: number;
  
  // For text deletion:
  deletedText?: string; // The text that was deleted (for undo/history)
  textRanges?: Array<{ // Multiple text items covered by this deletion
    x: number;
    y: number;
    width: number;
    height: number;
  }>;
}
```

### 1.2 Update Store Types

**File**: `frontend/src/store/pdfStore.ts`

Add new tool type:
```typescript
tool: 'text' | 'draw' | 'highlight' | 'signature' | 'select' | 'deleteText';
```

---

## Phase 2: Frontend - Text Selection for Deletion

### 2.1 Add Delete Tool to Toolbar

**File**: `frontend/src/components/Toolbar.tsx`

**Changes needed:**
1. Import delete icon from Material-UI:
   ```typescript
   import { Delete, DeleteOutline } from '@mui/icons-material';
   ```

2. Add to `toolButtons` array:
   ```typescript
   const toolButtons = [
     { id: 'select' as const, icon: <CheckBoxOutlineBlank />, label: t('toolbar.select') },
     { id: 'deleteText' as const, icon: <DeleteOutline />, label: t('toolbar.deleteText') }, // NEW
     { id: 'text' as const, icon: <Edit />, label: t('toolbar.text') },
     // ... rest
   ];
   ```

3. Add translation key to `frontend/src/i18n/locales/en.json`:
   ```json
   {
     "toolbar": {
       "deleteText": "Delete Text"
     }
   }
   ```

### 2.2 Enhance TextLayer for Text Deletion Selection

**File**: `frontend/src/components/TextLayer.tsx`

**Changes needed:**
1. Track text selection when delete tool is active
2. Capture selected text ranges with coordinates
3. Create deletion annotations from selection

**Implementation:**
```typescript
// Add state for text selection tracking
const [textSelection, setTextSelection] = useState<{
  startItem: TextItem | null;
  endItem: TextItem | null;
  selectedRanges: Array<{
    x: number;
    y: number;
    width: number;
    height: number;
    text: string;
  }>;
} | null>(null);

// When tool === 'deleteText' and user selects text:
// 1. Listen for browser text selection events
// 2. Find all text layer spans in the selection
// 3. Calculate bounding boxes for selected text
// 4. Create deletion annotation
```

**Key Challenges:**
- Browser text selection returns DOM ranges, need to map to PDF coordinates
- Multiple text items may be selected across lines
- Need to handle selection that spans multiple text items

### 2.3 Text Selection Handler

**New utility function**: `frontend/src/utils/textSelectionUtils.ts`

```typescript
interface TextItemBounds {
  x: number;
  y: number;
  width: number;
  height: number;
  text: string;
}

/**
 * Get bounding boxes for selected text in text layer
 */
export function getSelectedTextBounds(
  selection: Selection,
  textLayerElement: HTMLElement
): TextItemBounds[] {
  // Implementation:
  // 1. Get Range objects from selection
  // 2. Find all text layer spans within ranges
  // 3. Calculate bounding boxes for each span
  // 4. Group adjacent spans on same line
  // 5. Return array of bounds
}

/**
 * Convert text layer coordinates to PDF coordinates
 */
export function textLayerToPdfCoords(
  bounds: TextItemBounds[],
  viewport: any
): Array<{
  xPt: number;
  yPt: number;
  widthPt: number;
  heightPt: number;
}> {
  // Use existing coordinateUtils functions
}
```

### 2.4 Create Deletion Annotation from Selection

**In PDFViewer.tsx or new component:**

When text is selected and delete tool is active:
1. Get selected text bounds using utility
2. Convert to PDF coordinates
3. Create annotation with type `'textDelete'`
4. Store the deleted text content for undo

---

## Phase 3: Visual Feedback

### 3.1 Render Deletion Overlays

**File**: `frontend/src/components/PDFViewer.tsx`

In the annotation rendering section, add:
```typescript
case 'textDelete':
  if (width && height) {
    // Draw white rectangle with slight opacity for preview
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)'; // Semi-transparent white
    ctx.fillRect(x, y, width, height);
    
    // Optional: Show red dashed border in edit mode
    if (selectedAnnotationIds.includes(annotation.id)) {
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.strokeRect(x, y, width, height);
    }
  }
  break;
```

### 3.2 Highlight Selected Text Before Deletion

**File**: `frontend/src/components/TextLayer.tsx`

When delete tool is active and text is being selected:
- Show visual highlight over text being selected
- Use overlay div with yellow/red tint

---

## Phase 4: Backend Processing

### 4.1 Update PDF Service

**File**: `backend/src/services/pdf.service.ts`

Add case for `textDelete` annotation:
```typescript
case 'textDelete':
  if (annotation.width && annotation.height) {
    // Draw white rectangle over the text
    // Note: pdf-lib uses bottom-left origin
    page.drawRectangle({
      x: annotation.x,
      y: height - annotation.y - annotation.height,
      width: annotation.width,
      height: annotation.height,
      color: rgb(1, 1, 1), // White
      opacity: 1.0, // Fully opaque
    });
    
    // Optional: Add subtle border to indicate deletion
    // page.drawRectangle({
    //   ...same coordinates...
    //   borderColor: rgb(0.9, 0.9, 0.9),
    //   borderWidth: 0.5,
    // });
  }
  break;
```

**Important**: Handle multiple text ranges if `annotation.textRanges` exists:
```typescript
if (annotation.textRanges && annotation.textRanges.length > 0) {
  // Draw multiple rectangles for each text range
  for (const range of annotation.textRanges) {
    page.drawRectangle({
      x: range.x,
      y: height - range.y - range.height,
      width: range.width,
      height: range.height,
      color: rgb(1, 1, 1),
      opacity: 1.0,
    });
  }
}
```

---

## Phase 5: User Interaction Flow

### 5.1 Delete Tool Activation

1. User clicks "Delete Text" tool in toolbar
2. Tool changes to `'deleteText'`
3. Text selection is enabled (similar to select tool)
4. Cursor changes to indicate delete mode

### 5.2 Text Selection for Deletion

1. User selects text by clicking and dragging over text
2. Browser native text selection highlights the text
3. System captures the selection bounds
4. Shows preview overlay (white rectangle)

### 5.3 Confirm/Cancel Deletion

**Option A: Auto-delete on selection**
- Immediately create deletion annotation when text is selected

**Option B: Confirm dialog**
- Show preview
- User clicks "Delete" to confirm or "Cancel"
- Create annotation on confirm

**Recommendation**: Start with Option A for simplicity, add confirmation later if needed.

### 5.4 Undo/Redo Support

Deletion annotations should work with existing undo/redo:
- Store deleted text content in annotation for undo
- Removing deletion annotation restores text visibility

---

## Phase 6: Advanced Features (Future)

### 6.1 Delete Entire Text Block

Allow selecting entire paragraphs/sections:
- Click word → selects entire word
- Double-click → selects entire line
- Triple-click → selects paragraph

### 6.2 Smart Text Detection

Detect text boundaries automatically:
- Group text items into words/lines/paragraphs
- Auto-expand selection to word/line boundaries
- Handle text wrapped across lines

### 6.3 Batch Delete

- Select multiple non-contiguous text regions
- Delete all at once
- Undo restores all

### 6.4 True Text Removal (Advanced)

**Phase 6**: Parse PDF content streams and remove text operators
- More complex, requires PDF parsing library (e.g., `pdfjs-dist` for content stream)
- Truly removes text, not just overlays
- Risk of breaking PDF structure
- **Not recommended for initial implementation**

---

## Phase 7: Error Handling & Edge Cases

### 7.1 Edge Cases to Handle

1. **No text layer**: PDF is image-based
   - Disable delete tool
   - Show message: "This PDF doesn't contain selectable text"

2. **Text overlapping with images/graphics**
   - Deletion should only affect text layer
   - Graphics remain visible

3. **Rotated/scaled text**
   - Handle transform matrices correctly
   - Calculate bounding boxes accounting for rotation

4. **Multi-page selection**
   - Currently: Only allow deletion on single page
   - Future: Support cross-page deletion

5. **Unicode/Complex text**
   - Ensure proper encoding handling
   - Handle right-to-left languages

### 7.2 Validation

- Validate deletion bounds before creating annotation
- Ensure width/height > 0
- Check coordinates are within page bounds
- Prevent overlapping deletions (optional)

---

## Implementation Order

### Week 1: Foundation
1. ✅ Update type definitions
2. ✅ Add delete tool to toolbar
3. ✅ Update store to support delete tool
4. ✅ Basic deletion annotation type

### Week 2: Text Selection
1. ✅ Create text selection utilities
2. ✅ Enhance TextLayer for deletion mode
3. ✅ Implement text bounds calculation
4. ✅ Coordinate conversion for deletions

### Week 3: Visual Feedback & Backend
1. ✅ Render deletion overlays in preview
2. ✅ Update backend PDF service
3. ✅ Test white-out rendering
4. ✅ Verify coordinates match

### Week 4: Polish & Testing
1. ✅ Error handling
2. ✅ Edge case testing
3. ✅ Undo/redo verification
4. ✅ UI/UX refinements

---

## Technical Considerations

### Coordinate Systems
- **PDF.js**: Top-left origin (0,0 at top-left)
- **pdf-lib**: Bottom-left origin (0,0 at bottom-left)
- **Conversion**: Already handled in existing code, reuse patterns

### Performance
- Large PDFs with many text items: Use virtual scrolling for text layer
- Many deletions: Batch annotation updates
- Re-rendering: Only re-render affected page

### Browser Compatibility
- Text selection API: Modern browsers support
- Fallback: If selection API unavailable, use click-based selection

---

## Files to Create/Modify

### New Files
1. `frontend/src/utils/textSelectionUtils.ts` - Text selection utilities
2. `frontend/src/components/TextDeletionOverlay.tsx` - Deletion preview component (optional)

### Files to Modify
1. `frontend/src/types/index.ts` - Add textDelete type
2. `frontend/src/store/pdfStore.ts` - Add deleteText tool
3. `frontend/src/components/Toolbar.tsx` - Add delete button
4. `frontend/src/components/PDFViewer.tsx` - Handle deletion selection & rendering
5. `frontend/src/components/TextLayer.tsx` - Enhance for deletion mode
6. `backend/src/services/pdf.service.ts` - Add textDelete case
7. `backend/src/services/pdf.service.ts` - Update interface type

---

## Testing Checklist

- [ ] Delete single word
- [ ] Delete multiple words on same line
- [ ] Delete text across multiple lines
- [ ] Delete text at different zoom levels
- [ ] Undo deletion
- [ ] Redo deletion
- [ ] Delete text, add annotation, delete annotation
- [ ] Export PDF with deletions
- [ ] Verify white rectangles in exported PDF
- [ ] Test with rotated text
- [ ] Test with different font sizes
- [ ] Test with image-based PDF (should disable tool)
- [ ] Test undo/redo across page changes

---

## Alternative Approaches Considered

### 1. True Text Removal (Content Stream Manipulation)
- **Pros**: Truly removes text, smaller file size
- **Cons**: Very complex, risk of breaking PDF, requires low-level PDF parsing
- **Decision**: Not for initial implementation

### 2. Extract → Modify → Regenerate
- **Pros**: Clean result
- **Cons**: Loses formatting, images, complex layout
- **Decision**: Not viable

### 3. External API (PDF.co, Adobe PDF Services)
- **Pros**: Simple integration
- **Cons**: External dependency, cost, privacy concerns
- **Decision**: Not for initial implementation, consider for future

---

## Success Criteria

1. ✅ User can select text using delete tool
2. ✅ Selected text shows visual feedback
3. ✅ Deletion annotation is created and stored
4. ✅ White rectangle appears in preview
5. ✅ Exported PDF has text covered by white rectangles
6. ✅ Undo/redo works with deletions
7. ✅ Works across different PDF types (text-based)
8. ✅ No performance issues with typical PDFs

---

## Notes

- Start simple: Single-line text deletion first
- Iterate: Add multi-line, multi-selection later
- Test thoroughly: PDF coordinate systems are tricky
- Document: Keep coordinate conversion logic well-documented

