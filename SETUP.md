# EcoScan Drone AI - Setup & Deployment Guide

**EcoScan Drone AI** is a React-based application that leverages Google's Gemini 3 Pro Vision model to detect, track, and analyze wildlife from drone footage or aerial imagery.

## 📋 Prerequisites

Before you begin, ensure you have the following installed:

*   **Node.js** (v18 or higher)
*   **npm** or **yarn**
*   A **Google Cloud Project** with the **Gemini API** enabled.
*   A valid **Gemini API Key**.

---

## 💻 Local Development Setup

Since the source code uses TypeScript (`.tsx`) and modern ES modules, the best way to run this locally is using **Vite**.

### 1. Initialize the Project

Open your terminal and create a new project directory:

```bash
npm create vite@latest ecoscan-ai -- --template react-ts
cd ecoscan-ai
npm install
```

### 2. Install Dependencies

Install the required libraries used in the application:

```bash
npm install @google/genai recharts uuid
npm install -D tailwindcss postcss autoprefixer
```

### 3. Configure Tailwind CSS

Initialize Tailwind:

```bash
npx tailwindcss init -p
```

Update `tailwind.config.js` to scan your files:

```javascript
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}
```

Add the Tailwind directives to your `src/index.css`:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

/* Custom Scrollbar & Glass Effects */
::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}
::-webkit-scrollbar-track {
  background: #1f2937; 
}
::-webkit-scrollbar-thumb {
  background: #4b5563; 
  border-radius: 4px;
}
::-webkit-scrollbar-thumb:hover {
  background: #6b7280; 
}
.glass-panel {
  background: rgba(17, 24, 39, 0.7);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(75, 85, 99, 0.4);
}
```

### 4. Organize Project Files

Move the provided source files into the `src/` folder of your new Vite project:

*   `App.tsx` -> `src/App.tsx`
*   `types.ts` -> `src/types.ts`
*   `services/` -> `src/services/`
*   `components/` -> `src/components/`

Ensure `src/main.tsx` (created by Vite) imports your `App`:

```tsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
```

### 5. Configure Environment Variables

1.  Create a file named `.env` in the root directory.
2.  Add your Google Gemini API Key:

```env
VITE_API_KEY=your_actual_api_key_here
```

3.  **Crucial Step**: The application code uses `process.env.API_KEY`. To make this work in Vite (which uses `import.meta.env`), update your `vite.config.ts`:

```typescript
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react()],
    define: {
      'process.env.API_KEY': JSON.stringify(env.VITE_API_KEY),
    },
  }
})
```

### 6. Run the Application

Start the local development server:

```bash
npm run dev
```

Open your browser to the local URL (usually `http://localhost:5173`).

---

## ☁️ Cloud Deployment

The easiest way to deploy this application is using **Vercel** or **Netlify**.

### Option A: Deploy to Vercel

1.  **Push to GitHub**: Initialize a git repository and push your project to GitHub.
2.  **Import Project**: Go to [Vercel](https://vercel.com), click "Add New", and select "Project". Import your GitHub repository.
3.  **Environment Variables**:
    *   In the "Environment Variables" section of the Vercel setup screen, add:
    *   **Name**: `VITE_API_KEY`
    *   **Value**: Your Google Gemini API Key.
4.  **Deploy**: Click "Deploy". Vercel will detect Vite, build the project, and host it.

### Option B: Deploy to Netlify

1.  **Push to GitHub**.
2.  **New Site from Git**: Go to [Netlify](https://netlify.com), click "Add new site", and select "Import an existing project".
3.  **Build Settings**:
    *   **Build Command**: `npm run build`
    *   **Publish directory**: `dist`
4.  **Environment Variables**:
    *   Go to "Site settings" > "Environment variables".
    *   Add `VITE_API_KEY` with your API key value.
5.  **Deploy**: Click "Deploy site".

---

## ⚠️ Troubleshooting

*   **"Process is not defined"**: Ensure you updated `vite.config.ts` as shown in Step 5 to define `process.env.API_KEY`.
*   **API Errors**:
    *   Check the browser console (F12).
    *   Ensure your API Key has the **Generative Language API** (Gemini) enabled in Google Cloud Console.
    *   Ensure you have billing enabled if using paid tiers (though the free tier is available for testing).
*   **Module not found**: Ensure all file paths in `src/` are correct and TypeScript is happy. You might need to add `"esModuleInterop": true` to `tsconfig.json` if you encounter specific import issues.
