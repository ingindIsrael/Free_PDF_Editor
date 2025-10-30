import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import AdModal from '../components/AdModal';
import { Edit, FolderOpen, Image } from '@mui/icons-material';

const HomePage: React.FC = () => {
  const [showAdModal, setShowAdModal] = useState(false);
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();

  const handleStartEditing = () => {
    setShowAdModal(true);
  };

  const handleCloseAdModal = () => {
    setShowAdModal(false);
    navigate('/editor');
  };

  const changeLanguage = (lang: string) => {
    i18n.changeLanguage(lang);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <AdModal isOpen={showAdModal} onClose={handleCloseAdModal} />

      {/* Language Switcher */}
      <div className="absolute top-4 right-4 flex gap-2">
        <button
          onClick={() => changeLanguage('en')}
          className={`px-3 py-1 rounded ${
            i18n.language === 'en'
              ? 'bg-blue-600 text-white'
              : 'bg-white text-gray-700 hover:bg-gray-100'
          }`}
        >
          EN
        </button>
        <button
          onClick={() => changeLanguage('es')}
          className={`px-3 py-1 rounded ${
            i18n.language === 'es'
              ? 'bg-blue-600 text-white'
              : 'bg-white text-gray-700 hover:bg-gray-100'
          }`}
        >
          ES
        </button>
        <button
          onClick={() => changeLanguage('fr')}
          className={`px-3 py-1 rounded ${
            i18n.language === 'fr'
              ? 'bg-blue-600 text-white'
              : 'bg-white text-gray-700 hover:bg-gray-100'
          }`}
        >
          FR
        </button>
      </div>

      {/* Header */}
      <header className="text-center pt-16 pb-8 px-4">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <h1 className="text-5xl font-bold text-gray-800 mb-4">
            Free PDF Editor
          </h1>
          <p className="text-xl text-gray-600 mb-8">
            {t('adModal.message')}
          </p>
        </motion.div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.5 }}
        >
          <div className="bg-white rounded-2xl shadow-xl p-12 text-center mb-12">
            <Edit className="text-6xl text-blue-600 mx-auto mb-6" />
            <h2 className="text-3xl font-bold text-gray-800 mb-4">
              {t('editor.title')}
            </h2>
            <p className="text-gray-600 mb-8 text-lg">
              {t('about.description')}
            </p>
            <button
              onClick={handleStartEditing}
              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold text-lg py-4 px-12 rounded-lg transition-colors shadow-lg"
            >
              {t('common.start')}
            </button>
          </div>
        </motion.div>

        {/* Features */}
        <div className="grid md:grid-cols-3 gap-6 mb-12">
          <FeatureCard
            icon={<FolderOpen className="text-4xl" />}
            title="Easy Upload"
            description="Simply drag and drop or choose your PDF file"
          />
          <FeatureCard
            icon={<Edit className="text-4xl" />}
            title="Full Editing"
            description="Add text, drawings, highlights, and signatures"
          />
          <FeatureCard
            icon={<Image className="text-4xl" />}
            title="Free Download"
            description="Download your edited PDF instantly"
          />
        </div>

        {/* About Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.5 }}
          className="bg-white rounded-2xl shadow-xl p-8 mb-12"
        >
          <h2 className="text-2xl font-bold text-gray-800 mb-4">
            {t('about.title')}
          </h2>
          <p className="text-gray-600 mb-4">
            {t('about.description')}
          </p>
          <p className="text-gray-600 mb-4">
            {t('about.privacy')}
          </p>
          <p className="text-gray-600">
            {t('about.sustainable')}
          </p>
        </motion.div>
      </main>
    </div>
  );
};

interface FeatureCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
}

const FeatureCard: React.FC<FeatureCardProps> = ({ icon, title, description }) => {
  return (
    <motion.div
      whileHover={{ scale: 1.05 }}
      className="bg-white rounded-xl shadow-lg p-6 text-center"
    >
      <div className="text-blue-600 mb-4 flex justify-center">{icon}</div>
      <h3 className="text-xl font-semibold text-gray-800 mb-2">{title}</h3>
      <p className="text-gray-600">{description}</p>
    </motion.div>
  );
};

export default HomePage;

