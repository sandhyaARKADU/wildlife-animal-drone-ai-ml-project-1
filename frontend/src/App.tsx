import React, { Suspense, lazy } from 'react';
import { Routes, Route } from 'react-router-dom';
import ErrorBoundary from './components/ErrorBoundary';
import FullPageLoader from './components/FullPageLoader';

const LandingPage = lazy(() => import('./pages/LandingPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const HomePage = lazy(() => import('./pages/HomePage'));
const DocsPage = lazy(() => import('./pages/DocsPage'));
const TrainingPage = lazy(() => import('./pages/TrainingPage'));
const BatchUploadPage = lazy(() => import('./pages/BatchUploadPage'));
const StoragePage = lazy(() => import('./pages/StoragePage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <Suspense fallback={<FullPageLoader />}>
        <Routes>
          <Route path="/" element={<ErrorBoundary><LandingPage /></ErrorBoundary>} />
          <Route path="/login" element={<ErrorBoundary><LoginPage /></ErrorBoundary>} />
          <Route path="/app" element={<ErrorBoundary><HomePage /></ErrorBoundary>} />
          <Route path="/batch" element={<ErrorBoundary><BatchUploadPage /></ErrorBoundary>} />
          <Route path="/storage" element={<ErrorBoundary><StoragePage /></ErrorBoundary>} />
          <Route path="/training" element={<ErrorBoundary><TrainingPage /></ErrorBoundary>} />
          <Route path="/docs/*" element={<ErrorBoundary><DocsPage /></ErrorBoundary>} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
};

export default App;
