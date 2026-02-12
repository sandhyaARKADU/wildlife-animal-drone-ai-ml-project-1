import React from 'react';
import { Routes, Route } from 'react-router-dom';
import ErrorBoundary from './components/ErrorBoundary';
import HomePage from './pages/HomePage';
import DocsPage from './pages/DocsPage';
import TrainingPage from './pages/TrainingPage';
import BatchUploadPage from './pages/BatchUploadPage';
import StoragePage from './pages/StoragePage';
import NotFoundPage from './pages/NotFoundPage';

const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <Routes>
        {/* Main App */}
        <Route path="/" element={
          <ErrorBoundary>
            <HomePage />
          </ErrorBoundary>
        } />
        
        {/* Bulk Upload (legacy route - redirects functionality now in home) */}
        <Route path="/batch" element={
          <ErrorBoundary>
            <BatchUploadPage />
          </ErrorBoundary>
        } />
        
        {/* Cloud Storage */}
        <Route path="/storage" element={
          <ErrorBoundary>
            <StoragePage />
          </ErrorBoundary>
        } />
        
        {/* Model Training */}
        <Route path="/training" element={
          <ErrorBoundary>
            <TrainingPage />
          </ErrorBoundary>
        } />
        
        {/* Documentation */}
        <Route path="/docs/*" element={
          <ErrorBoundary>
            <DocsPage />
          </ErrorBoundary>
        } />
        
        {/* 404 */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </ErrorBoundary>
  );
};

export default App;
