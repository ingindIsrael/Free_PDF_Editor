import { Request, Response } from 'express';
import multer from 'multer';
import { PDFService } from '../services/pdf.service';
import { logger } from '../utils/logger';

const pdfService = new PDFService();

// Configure multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'));
    }
  },
});

export const uploadPDF = upload.single('file');

export async function processPDF(req: Request, res: Response) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    let annotations = [];
    try {
      // Multer with multipart/form-data stores non-file fields in req.body
      if (req.body.annotations) {
        annotations = typeof req.body.annotations === 'string' 
          ? JSON.parse(req.body.annotations) 
          : req.body.annotations;
      }
    } catch (error) {
      logger.warn('Failed to parse annotations, using empty array');
      annotations = [];
    }
    
    const fileBuffer = req.file.buffer;

    const processedPDF = await pdfService.processPDF(fileBuffer, annotations);
    const filename = req.file.originalname.replace('.pdf', '') + '_edited.pdf';

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', processedPDF.length);

    res.send(processedPDF);
  } catch (error) {
    logger.error(`Error processing PDF: ${error}`);
    res.status(500).json({ error: 'Failed to process PDF' });
  }
}

export async function compressPDF(req: Request, res: Response) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const fileBuffer = req.file.buffer;
    const compressedPDF = await pdfService.compressPDF(fileBuffer);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="compressed.pdf"');
    res.setHeader('Content-Length', compressedPDF.length);

    res.send(compressedPDF);
  } catch (error) {
    logger.error(`Error compressing PDF: ${error}`);
    res.status(500).json({ error: 'Failed to compress PDF' });
  }
}

export async function mergePDFs(req: Request, res: Response) {
  try {
    if (!req.files || !Array.isArray(req.files)) {
      return res.status(400).json({ error: 'No files uploaded' });
    }

    const fileBuffers = req.files.map((file: Express.Multer.File) => file.buffer);
    const mergedPDF = await pdfService.mergePDFs(fileBuffers);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="merged.pdf"');
    res.setHeader('Content-Length', mergedPDF.length);

    res.send(mergedPDF);
  } catch (error) {
    logger.error(`Error merging PDFs: ${error}`);
    res.status(500).json({ error: 'Failed to merge PDFs' });
  }
}

