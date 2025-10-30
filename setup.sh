#!/bin/bash

echo "🚀 Setting up Free PDF Editor..."

# Install root dependencies
echo "📦 Installing root dependencies..."
npm install

# Install backend dependencies
echo "📦 Installing backend dependencies..."
cd backend
npm install
cd ..

# Install frontend dependencies
echo "📦 Installing frontend dependencies..."
cd frontend
npm install
cd ..

echo "✅ Setup complete!"
echo ""
echo "To start developing:"
echo "  - Backend: npm run dev:backend"
echo "  - Frontend: npm run dev:frontend"
echo "  - Both: npm run dev"
echo ""
echo "To build for production:"
echo "  npm run build:frontend"
echo ""
echo "To start backend in production:"
echo "  npm run start:backend"

