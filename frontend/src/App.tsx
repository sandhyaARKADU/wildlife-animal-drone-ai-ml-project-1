import React from 'react';
import { Routes, Route } from 'react-router-dom';
import HomePage from './pages/HomePage';
import DocsPage from './pages/DocsPage';
import StoragePage from './pages/StoragePage';
import NotFoundPage from './pages/NotFoundPage';

const App: React.FC = () => {
  return (
    <Routes>
      {/* Main App */}
      <Route path="/" element={<HomePage />} />
      
      {/* Cloud Storage */}
      <Route path="/storage" element={<StoragePage />} />
      
      {/* Documentation */}
      <Route path="/docs/*" element={<DocsPage />} />
      
      {/* 404 */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
};

export default App;
