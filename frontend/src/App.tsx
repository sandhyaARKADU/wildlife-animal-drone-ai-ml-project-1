import React from 'react';
import { Routes, Route } from 'react-router-dom';
import HomePage from './pages/HomePage';
import DocsPage from './pages/DocsPage';
import MangrovePage from './pages/MangrovePage';
import MangroveComparePage from './pages/MangroveComparePage';
import StoragePage from './pages/StoragePage';
import NotFoundPage from './pages/NotFoundPage';

const App: React.FC = () => {
  return (
    <Routes>
      {/* Main App */}
      <Route path="/" element={<HomePage />} />
      
      {/* Mangrove Features */}
      <Route path="/mangrove" element={<MangrovePage />} />
      <Route path="/mangrove/compare" element={<MangroveComparePage />} />
      
      {/* Storage */}
      <Route path="/storage" element={<StoragePage />} />
      
      {/* Documentation */}
      <Route path="/docs/*" element={<DocsPage />} />
      
      {/* 404 */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
};

export default App;
