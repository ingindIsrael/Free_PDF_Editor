import React from 'react';
import { useTranslation } from 'react-i18next';
import { usePDFStore } from '../store';
import {
  FormatColorText,
  Brush,
  Highlight,
  Create,
  Undo,
  Redo,
  Refresh,
  ZoomIn,
  ZoomOut,
  CheckBoxOutlineBlank,
  Edit,
} from '@mui/icons-material';

const Toolbar: React.FC = () => {
  const { t } = useTranslation();
  const { tool, setTool, undo, redo, reset, zoom, setZoom, color, setColor } = usePDFStore();

  const toolButtons = [
    { id: 'select' as const, icon: <CheckBoxOutlineBlank />, label: t('toolbar.select') },
    { id: 'text' as const, icon: <Edit />, label: t('toolbar.text') },
    { id: 'draw' as const, icon: <Brush />, label: t('toolbar.draw') },
    { id: 'highlight' as const, icon: <Highlight />, label: t('toolbar.highlight') },
    { id: 'signature' as const, icon: <FormatColorText />, label: t('toolbar.signature') },
  ];

  return (
    <div className="bg-white shadow-md border-b border-gray-200 px-4 py-3">
      <div className="max-w-7xl mx-auto flex items-center justify-between flex-wrap gap-4">
        {/* Left: Tools */}
        <div className="flex items-center gap-2">
          {toolButtons.map(({ id, icon, label }) => (
            <button
              key={id}
              onClick={() => setTool(id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                tool === id
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
              title={label}
            >
              {icon}
              <span className="hidden sm:inline">{label}</span>
            </button>
          ))}
          
          {/* Color Picker */}
          {(tool === 'draw' || tool === 'text' || tool === 'signature') && (
            <div className="flex items-center gap-2 ml-4">
              <label className="text-sm text-gray-600">Color:</label>
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="w-10 h-8 rounded cursor-pointer"
                title="Choose color"
              />
            </div>
          )}
        </div>

        {/* Center: History */}
        <div className="flex items-center gap-2">
          <button
            onClick={undo}
            className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700"
            title={t('toolbar.undo')}
          >
            <Undo />
          </button>
          <button
            onClick={redo}
            className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700"
            title={t('toolbar.redo')}
          >
            <Redo />
          </button>
          <button
            onClick={reset}
            className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700"
            title={t('toolbar.reset')}
          >
            <Refresh />
          </button>
        </div>

        {/* Right: Zoom */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setZoom(Math.max(0.5, zoom - 0.25))}
            className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700"
            title={t('toolbar.zoomOut')}
          >
            <ZoomOut />
          </button>
          <span className="text-gray-700 font-medium min-w-[4rem] text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            onClick={() => setZoom(Math.min(3, zoom + 0.25))}
            className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700"
            title={t('toolbar.zoomIn')}
          >
            <ZoomIn />
          </button>
        </div>
      </div>
    </div>
  );
};

export default Toolbar;

