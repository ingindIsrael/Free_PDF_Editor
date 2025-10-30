# Quick Start Guide

## Installation

Run the setup script to install all dependencies:

```bash
./setup.sh
```

Or manually install:

```bash
# Root dependencies
npm install

# Backend dependencies
cd backend && npm install && cd ..

# Frontend dependencies
cd frontend && npm install && cd ..
```

## Running the Application

### Development Mode

**Option 1: Run both frontend and backend together**
```bash
npm run dev
```

**Option 2: Run separately**

Terminal 1 - Backend:
```bash
npm run dev:backend
```
Backend runs at `http://localhost:3000`

Terminal 2 - Frontend:
```bash
npm run dev:frontend
```
Frontend runs at `http://localhost:5173`

### Production Mode

1. Build the frontend:
```bash
npm run build:frontend
```

2. Build the backend:
```bash
cd backend
npm run build
cd ..
```

3. Start the server:
```bash
cd backend
npm start
```

## Docker Deployment

Build and run with Docker:
```bash
docker-compose up --build
```

Access at `http://localhost:3000`

## Environment Configuration

### Backend (.env)

Create `backend/.env`:
```env
PORT=3000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
LOG_LEVEL=info
```

### Frontend (.env)

Create `frontend/.env`:
```env
VITE_API_URL=http://localhost:3000/api
```

## Testing the Application

1. Open `http://localhost:5173` in your browser
2. Click "Start Editing" on the homepage
3. Wait for the 5-second ad modal to close
4. Upload a PDF file in the editor
5. Use the toolbar to add text, draw, highlight, or add signatures
6. Click "Download PDF" to get your edited file

## Troubleshooting

### Port Already in Use

If port 3000 or 5173 is already in use:

**Backend:** Set `PORT=3001` in `backend/.env`
**Frontend:** Vite will automatically use the next available port

### Module Not Found Errors

Clear node_modules and reinstall:
```bash
rm -rf node_modules frontend/node_modules backend/node_modules
./setup.sh
```

### TypeScript Errors

Rebuild the project:
```bash
cd backend && npm run build && cd ..
```

## Next Steps

- Configure your ad space in `frontend/src/components/AdModal.tsx`
- Customize the UI theme in `frontend/tailwind.config.js`
- Add more PDF tools as needed
- Set up deployment to your hosting provider

## Project Structure

```
.
├── frontend/          # React frontend
│   ├── src/
│   │   ├── components/  # React components
│   │   ├── pages/       # Page components
│   │   ├── store/       # State management
│   │   ├── i18n/        # Translations
│   │   └── utils/       # Utilities
│   └── package.json
├── backend/           # Node.js backend
│   ├── src/
│   │   ├── controllers/ # API controllers
│   │   ├── services/    # Business logic
│   │   ├── routes/      # API routes
│   │   └── utils/       # Helpers
│   └── package.json
├── Dockerfile
├── docker-compose.yml
└── README.md
```

For more information, see the main [README.md](README.md)

