# Free PDF Editor

A completely free, browser-based PDF editor that allows users to upload, edit, and download PDFs without any registration or authentication required.

## Overview

This project provides a modern, ad-supported PDF editing service that:
- Requires no user authentication or registration
- Shows a brief 5-second ad modal before editing begins
- Offers full PDF editing capabilities (text, drawings, highlights, signatures)
- Automatically deletes uploaded files after processing
- Is completely free to use

## Features

### Frontend
- **React + TypeScript** - Modern, type-safe React application
- **Tailwind CSS** - Utility-first CSS framework for styling
- **Material UI Icons** - Professional icon set
- **Framer Motion** - Smooth animations and transitions
- **Zustand** - Lightweight state management
- **i18next** - Internationalization (English, Spanish, French)
- **PDF.js** - PDF rendering in the browser with proper coordinate transformation
- **Vite** - Fast build tool and dev server

### Backend
- **Node.js + Express** - RESTful API server
- **TypeScript** - Type-safe backend code
- **Multer** - File upload handling
- **Helmet** - Security middleware
- **Rate Limiting** - Prevent abuse
- **Winston** - Logging

### Key Components

1. **Ad Modal** - 5-second countdown with non-intrusive ad display
2. **PDF Viewer** - Interactive PDF rendering with page navigation and zoom controls
3. **Toolbar** - Tools for text, drawing, highlighting, and signatures
4. **Editor** - Full-featured PDF editing workspace with coordinate system
5. **Download** - Export edited PDFs instantly with annotations burned in

### Technical Features

- **PDF Coordinate System** - Uses PDF.js transform matrices for accurate coordinate conversion between CSS pixels and PDF points, ensuring annotations are zoom-independent
- **Non-destructive Editing** - Annotations are stored in PDF coordinate space and properly converted during export
- **Zoom Support** - Annotations remain accurate across all zoom levels (0.5x - 3x)
- **Undo/Redo** - Full history support for annotation operations

## Getting Started

### Prerequisites

- Node.js 20+ 
- npm or yarn
- Docker (optional, for containerized deployment)

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd Free_PDF_Editor
```

2. Install root dependencies:
```bash
npm install
```

3. Install frontend dependencies:
```bash
cd frontend
npm install
cd ..
```

4. Install backend dependencies:
```bash
cd backend
npm install
cd ..
```

### Running Locally

#### Development Mode

1. Start the backend server:
```bash
npm run dev:backend
```
Server will run at `http://localhost:3000`

2. In a new terminal, start the frontend:
```bash
npm run dev:frontend
```
Frontend will run at `http://localhost:5173`

#### Production Mode

1. Build the application:
```bash
npm run build:frontend
npm run build:backend  # Or just use tsx watch in dev mode
```

2. Start the server:
```bash
npm run start:backend
```

### Docker Deployment

1. Build and run with Docker Compose:
```bash
docker-compose up --build
```

2. Access the application at `http://localhost:3000`

## Project Structure

```
Free_PDF_Editor/
├── frontend/                 # React frontend application
│   ├── src/
│   │   ├── components/       # React components (PDFViewer, Toolbar, AdModal)
│   │   ├── pages/           # Page components (HomePage, EditorPage)
│   │   ├── store/           # Zustand state management
│   │   ├── utils/           # Utility functions (coordinate conversion, API)
│   │   ├── i18n/            # Internationalization config
│   │   └── types/           # TypeScript types
│   ├── public/              # Static assets
│   └── package.json
├── backend/                 # Node.js backend server
│   ├── src/
│   │   ├── controllers/     # Route controllers
│   │   ├── services/        # Business logic (PDF processing)
│   │   ├── routes/          # API routes
│   │   └── utils/           # Helper functions (logger, file utils)
│   ├── dist/                # Compiled TypeScript
│   └── package.json
├── Dockerfile               # Docker container config
├── docker-compose.yml      # Docker Compose configuration
├── setup.sh                # Setup script for dependencies
├── QUICKSTART.md           # Quick start guide
└── package.json            # Root package.json
```

## API Endpoints

### POST `/api/pdf/process`
Process a PDF with annotations and return the edited version.

**Request:**
- `file`: PDF file (multipart/form-data)
- `annotations`: JSON array of annotations (with PDF coordinate points)

**Response:** Edited PDF file with annotations burned in

**Annotation Format:**
```typescript
{
  id: string;
  type: 'text' | 'drawing' | 'highlight' | 'signature';
  x: number;              // PDF points (not pixels)
  y: number;              // PDF points (not pixels)
  width?: number;        // PDF points
  height?: number;        // PDF points
  content?: string;       // For text annotations
  data?: string;          // For drawing paths or signature images
  color?: string;         // Hex color string
  pageNumber: number;     // 1-indexed page number
}
```

### POST `/api/pdf/compress`
Compress a PDF to reduce file size.

**Request:**
- `file`: PDF file (multipart/form-data)

**Response:** Compressed PDF file

### POST `/api/pdf/merge`
Merge multiple PDFs into a single file.

**Request:**
- `files`: Array of PDF files (multipart/form-data)

**Response:** Merged PDF file

### GET `/health`
Health check endpoint.

**Response:** `{ status: 'ok', timestamp: ... }`

## Configuration

### Backend Environment Variables

Create a `.env` file in the `backend` directory:

```env
PORT=3000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
LOG_LEVEL=info
```

### Frontend Environment Variables

Create a `.env` file in the `frontend` directory:

```env
VITE_API_URL=http://localhost:3000/api
```

## Security Features

- **Helmet.js** - Sets various HTTP headers for security
- **Rate Limiting** - Prevents API abuse
- **File Type Validation** - Only accepts PDF files
- **File Size Limits** - 50MB maximum file size
- **Temporary File Cleanup** - Automatic deletion after 24 hours
- **HTTPS Ready** - Configured for secure connections
- **CORS Protection** - Controlled cross-origin requests

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

MIT License - feel free to use this project for personal or commercial purposes.

## Roadmap

- [x] Basic PDF annotation tools (text, drawing, highlight, signature)
- [x] Proper PDF coordinate system with zoom support
- [x] Undo/redo history
- [ ] Advanced PDF annotation tools (sticky notes, arrows)
- [ ] Drag-and-drop page reordering
- [ ] OCR text extraction
- [ ] PDF encryption/decryption
- [ ] Batch processing
- [ ] Cloud storage integration
- [ ] Mobile responsive optimization
- [ ] Font embedding for custom text fonts
- [ ] Collaborative editing features

## Support

For issues, questions, or suggestions, please open an issue on the GitHub repository.

## Acknowledgments

- PDF.js team for browser-based PDF rendering
- pdf-lib for PDF manipulation
- React team for the amazing framework
- All contributors and users of this project
