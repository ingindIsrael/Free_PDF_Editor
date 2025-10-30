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
- **PDF.js** - PDF rendering in the browser
- **pdf-lib** - PDF manipulation and editing

### Backend
- **Node.js + Express** - RESTful API server
- **TypeScript** - Type-safe backend code
- **Multer** - File upload handling
- **Helmet** - Security middleware
- **Rate Limiting** - Prevent abuse
- **Winston** - Logging

### Key Components

1. **Ad Modal** - 5-second countdown with non-intrusive ad display
2. **PDF Viewer** - Interactive PDF rendering with page navigation
3. **Toolbar** - Tools for text, drawing, highlighting, and signatures
4. **Editor** - Full-featured PDF editing workspace
5. **Download** - Export edited PDFs instantly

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
│   │   ├── components/       # React components
│   │   ├── pages/           # Page components
│   │   ├── store/           # Zustand state management
│   │   ├── utils/           # Utility functions
│   │   ├── i18n/            # Internationalization config
│   │   └── types/           # TypeScript types
│   ├── public/              # Static assets
│   └── package.json
├── backend/                 # Node.js backend server
│   ├── src/
│   │   ├── controllers/     # Route controllers
│   │   ├── services/        # Business logic
│   │   ├── routes/          # API routes
│   │   ├── middleware/      # Express middleware
│   │   └── utils/           # Helper functions
│   ├── dist/                # Compiled TypeScript
│   └── package.json
├── Dockerfile               # Docker container config
├── docker-compose.yml      # Docker Compose configuration
└── package.json            # Root package.json
```

## API Endpoints

### POST `/api/pdf/process`
Process a PDF with annotations and return the edited version.

**Request:**
- `file`: PDF file (multipart/form-data)
- `annotations`: JSON array of annotations

**Response:** Edited PDF file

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

- [ ] Advanced PDF annotation tools
- [ ] Drag-and-drop page reordering
- [ ] OCR text extraction
- [ ] PDF encryption/decryption
- [ ] Batch processing
- [ ] Cloud storage integration
- [ ] Mobile responsive optimization
- [ ] Undo/redo history improvement
- [ ] Collaborative editing features

## Support

For issues, questions, or suggestions, please open an issue on the GitHub repository.

## Acknowledgments

- PDF.js team for browser-based PDF rendering
- pdf-lib for PDF manipulation
- React team for the amazing framework
- All contributors and users of this project
