import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Upload, Download, ArrowBack } from '@mui/icons-material';
import Toolbar from '../components/Toolbar';
import PDFViewer from '../components/PDFViewer';
import { usePDFStore } from '../store';
import api from '../utils/api';

const EditorPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { annotations, tool, currentPage } = usePDFStore();
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const handleFileUpload = useCallback(async (uploadedFile: File) => {
    if (uploadedFile.type !== 'application/pdf') {
      alert('Please upload a valid PDF file');
      return;
    }

    setIsUploading(true);
    setFile(uploadedFile);
    setUploadProgress(100);
    setIsUploading(false);
  }, []);

  const handleDownload = async () => {
    if (!file) return;

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('annotations', JSON.stringify(annotations));

      const response = await api.post('/pdf/process', formData, {
        responseType: 'blob',
      });

      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `edited-${file.name}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error downloading PDF:', error);
      alert('Error downloading PDF. Please try again.');
    }
  };

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile) {
        handleFileUpload(droppedFile);
      }
    },
    [handleFileUpload]
  );

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  }, []);

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const selectedFile = e.target.files?.[0];
      if (selectedFile) {
        handleFileUpload(selectedFile);
      }
    },
    [handleFileUpload]
  );

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-md border-b border-gray-200 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/')}
            className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700"
            title="Back to Home"
          >
            <ArrowBack />
          </button>
          <h1 className="text-xl font-bold text-gray-800">{t('editor.title')}</h1>
        </div>

        <div className="flex items-center gap-4">
          <input
            type="file"
            accept=".pdf"
            onChange={handleFileInput}
            className="hidden"
            id="pdf-upload"
          />
          <label
            htmlFor="pdf-upload"
            className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg font-medium cursor-pointer"
          >
            <Upload />
            <span className="hidden sm:inline">{t('common.upload')}</span>
          </label>

          <button
            onClick={handleDownload}
            disabled={!file}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Download />
            <span className="hidden sm:inline">{t('common.download')}</span>
          </button>
        </div>
      </div>

      {/* Toolbar */}
      <Toolbar />

      {/* Main Content */}
      <div className="flex-1 overflow-hidden" onDrop={handleDrop} onDragOver={handleDragOver}>
        {isUploading ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <div className="mb-4">
                <div className="w-64 bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
              <p className="text-gray-600">{t('editor.uploading')}</p>
            </div>
          </div>
        ) : (
          <PDFViewer file={file} />
        )}
      </div>

      {/* Active Tool Indicator */}
      {tool !== 'select' && (
        <div className="bg-yellow-100 border-t border-yellow-300 px-4 py-2 text-yellow-800 text-sm">
          Active Tool: {tool.charAt(0).toUpperCase() + tool.slice(1)}
        </div>
      )}
    </div>
  );
};

export default EditorPage;

