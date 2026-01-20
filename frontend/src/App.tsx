import React from 'react';
import { Routes, Route } from 'react-router-dom';
import HomePage from './pages/HomePage';
import DocsPage from './pages/DocsPage';
import TrainingPage from './pages/TrainingPage';
import NotFoundPage from './pages/NotFoundPage';

const App: React.FC = () => {
  return (
    <Routes>
      {/* Main App */}
      <Route path="/" element={<HomePage />} />
      
      {/* Model Training */}
      <Route path="/training" element={<TrainingPage />} />
      
      {/* Documentation */}
      <Route path="/docs/*" element={<DocsPage />} />
      
      {/* 404 */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
};

export default App;
