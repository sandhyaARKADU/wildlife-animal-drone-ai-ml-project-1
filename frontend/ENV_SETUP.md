# Environment Variables Setup

## Required API Keys

To run the EcoScan frontend application, you need two API keys:

### 1. Google Gemini AI API Key
Used for wildlife detection and image analysis.

**Get your key at:** https://aistudio.google.com/app/apikey

### 2. Google Maps JavaScript API Key
Used for displaying the interactive location map.

**Get your key at:** https://console.cloud.google.com/google/maps-apis

---

## Setup Instructions

### Step 1: Create `.env` file

In the `frontend` directory, create a file named `.env`:

```bash
cd frontend
touch .env
```

### Step 2: Add your API keys

Open the `.env` file and add:

```env
# Google Gemini AI API Key (for wildlife detection)
VITE_GEMINI_API_KEY=your_gemini_api_key_here

# Google Maps API Key (for location mapping)
VITE_GOOGLE_MAPS_API_KEY=your_google_maps_api_key_here
```

**Replace** `your_gemini_api_key_here` and `your_google_maps_api_key_here` with your actual API keys.

---

## Getting Your Google Maps API Key

### Step-by-Step:

1. **Go to Google Cloud Console**
   - Visit: https://console.cloud.google.com/

2. **Create a Project** (if you don't have one)
   - Click "Select a project" → "New Project"
   - Name it (e.g., "EcoScan Wildlife Tracker")
   - Click "Create"

3. **Enable the Maps JavaScript API**
   - Go to: https://console.cloud.google.com/apis/library
   - Search for "Maps JavaScript API"
   - Click on it and click "Enable"

4. **Create API Key**
   - Go to: https://console.cloud.google.com/apis/credentials
   - Click "Create Credentials" → "API Key"
   - Copy the generated API key

5. **Secure Your API Key (Recommended)**
   - Click "Edit API key" (pencil icon)
   - Under "Application restrictions":
     - Select "HTTP referrers (web sites)"
     - Add: `http://localhost:*` (for development)
     - Add your production domain when deploying
   - Under "API restrictions":
     - Select "Restrict key"
     - Choose "Maps JavaScript API"
   - Click "Save"

---

## Getting Your Gemini AI API Key

### Step-by-Step:

1. **Go to Google AI Studio**
   - Visit: https://aistudio.google.com/app/apikey

2. **Sign in with your Google account**

3. **Create API Key**
   - Click "Create API Key"
   - Select a Google Cloud project (or create new)
   - Copy the generated API key

4. **Note Usage Limits**
   - Free tier: 60 requests per minute
   - Check current limits at: https://ai.google.dev/pricing

---

## Example `.env` File

```env
# Google Gemini AI API Key
VITE_GEMINI_API_KEY=AIzaSyABC123XYZ456_example_gemini_key

# Google Maps API Key
VITE_GOOGLE_MAPS_API_KEY=AIzaSyDEF789UVW012_example_maps_key
```

---

## Troubleshooting

### Issue: "Google Maps API Key Missing" error

**Solution:**
1. Check that `.env` file exists in the `frontend` directory
2. Verify the variable name is exactly: `VITE_GOOGLE_MAPS_API_KEY`
3. Make sure there are no spaces around the `=` sign
4. Restart the dev server after adding the key: `npm run dev`

### Issue: Map shows "For development purposes only" watermark

**Solution:**
1. Enable billing in Google Cloud Console
2. Go to: https://console.cloud.google.com/billing
3. Link a billing account to your project

### Issue: "This API key is not authorized to use this service"

**Solution:**
1. Make sure Maps JavaScript API is enabled
2. Check API key restrictions (HTTP referrers)
3. Add `http://localhost:*` to allowed referrers
4. Wait a few minutes for changes to propagate

### Issue: Gemini API returns errors

**Solution:**
1. Check you haven't exceeded rate limits (60 req/min)
2. Verify API key is valid at: https://aistudio.google.com/app/apikey
3. Make sure you accepted terms of service

---

## Security Best Practices

### ✅ DO:
- Keep `.env` file in `.gitignore` (already done)
- Use API key restrictions (HTTP referrers, API restrictions)
- Rotate keys regularly
- Use different keys for dev/staging/production
- Monitor API usage in Google Cloud Console

### ❌ DON'T:
- Never commit `.env` to version control
- Don't share API keys publicly
- Don't use production keys in development
- Don't skip HTTP referrer restrictions

---

## Cost Information

### Google Maps JavaScript API
- **Free tier:** $200/month credit (enough for ~28,000 map loads)
- **After free tier:** $7 per 1,000 map loads
- **More info:** https://cloud.google.com/maps-platform/pricing

### Google Gemini AI API
- **Free tier:** 60 requests per minute, 1,500 per day
- **Paid tier:** Available with higher limits
- **More info:** https://ai.google.dev/pricing

---

## Verification

To verify your setup is correct:

1. Start the dev server:
   ```bash
   npm run dev
   ```

2. Open the app in your browser

3. Check that:
   - ✅ Map loads without errors
   - ✅ No "API Key Missing" message
   - ✅ Can analyze images with Gemini AI
   - ✅ Markers appear on the map after detection

---

## Need Help?

- **Google Maps Documentation:** https://developers.google.com/maps/documentation
- **Gemini AI Documentation:** https://ai.google.dev/docs
- **Google Cloud Support:** https://cloud.google.com/support

---

**Last Updated:** December 18, 2025

