import express from 'express';
import { uploadPDF, processPDF, compressPDF, mergePDFs } from '../controllers/pdf.controller';
import multer from 'multer';

const router = express.Router();
const storage = multer.memoryStorage();
const uploadMultiple = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'));
    }
  },
});

// POST /api/pdf/process - Process PDF with annotations
router.post('/process', uploadPDF, processPDF);

// POST /api/pdf/compress - Compress PDF
router.post('/compress', uploadPDF, compressPDF);

// POST /api/pdf/merge - Merge multiple PDFs
router.post('/merge', uploadMultiple.array('files', 10), mergePDFs);

export default router;

