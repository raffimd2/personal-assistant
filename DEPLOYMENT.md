# Firebase Deployment Guide

## Prerequisites

1. Firebase CLI installed: `npm install -g firebase-tools`
2. Logged into Firebase: `firebase login`
3. Project configured: `firebase use assistant-raffi`

---

## Step 1: Enable Firebase Authentication

1. Go to [Firebase Console](https://console.firebase.google.com/project/assistant-raffi/authentication)
2. Click "Get started"
3. Enable **Google** sign-in provider
4. Add your domains to authorized domains:
   - `localhost`
   - `assistant-raffi.web.app`
   - `assistant-raffi.firebaseapp.com`

---

## Step 2: Configure Functions Environment Variables

Create/edit the `functions/.env` file with your credentials:

```env
# Anthropic API Key
ANTHROPIC_API_KEY=your_anthropic_api_key_here

# Google OAuth Credentials
GOOGLE_CLIENT_ID=your_google_client_id_here
GOOGLE_CLIENT_SECRET=your_google_client_secret_here
```

**Note:** The `.env` file is automatically deployed with your functions but excluded from git.

---

## Step 3: Update Google OAuth Redirect URIs

In [Google Cloud Console](https://console.cloud.google.com/apis/credentials):

Add these **Authorized redirect URIs**:
- `https://assistant-raffi.web.app/api/auth/google/callback`
- `https://us-central1-assistant-raffi.cloudfunctions.net/googleCallback`

---

## Step 4: Install Functions Dependencies

```bash
cd functions
npm install
cd ..
```

---

## Step 5: Build and Deploy

### Build the Next.js app:
```bash
npm run build
```

### Deploy everything:
```bash
firebase deploy
```

Or deploy individually:
```bash
# Deploy only functions
firebase deploy --only functions

# Deploy only hosting
firebase deploy --only hosting

# Deploy only Firestore rules
firebase deploy --only firestore:rules
```

---

## Step 6: Verify Deployment

1. Visit https://assistant-raffi.web.app
2. Sign in with Google
3. Configure your API key in Settings
4. Test the chat functionality

---

## Security Configuration Summary

| Component | Security Measure |
|-----------|-----------------|
| Authentication | Firebase Auth with Google provider |
| API Routes | Cloud Functions with token verification |
| Database | Firestore rules require authenticated user |
| API Keys | Stored in Firebase Functions config (server-side) |
| HTTPS | Automatic via Firebase Hosting |
| Headers | X-Frame-Options, X-Content-Type-Options, X-XSS-Protection |

---

## Troubleshooting

### "Not authenticated" errors
- Clear browser cache and cookies
- Sign out and sign in again
- Check Firebase Auth is enabled in console

### Functions not deploying
- Check Node.js version is 20+
- Run `cd functions && npm install`
- Check `firebase functions:log` for errors

### OAuth redirect errors
- Verify redirect URIs match exactly
- Check Google OAuth consent screen is configured
- Ensure authorized domains include your Firebase domains

### CORS errors
- Functions include CORS headers
- Check browser console for specific errors
- Verify the function is handling OPTIONS requests

---

## Local Development vs Production

| Feature | Local (`npm run dev`) | Production (Firebase) |
|---------|----------------------|----------------------|
| API Routes | Next.js API routes | Cloud Functions |
| Auth | Optional (uses default-user) | Required |
| Database | Local file + Firestore | Firestore only |
| URL | http://localhost:3000 | https://assistant-raffi.web.app |

---

## Costs Consideration

Firebase has a free tier (Spark plan) that includes:
- 50K function invocations/month
- 1GB Firestore storage
- 10GB hosting bandwidth

For higher usage, upgrade to Blaze (pay-as-you-go) plan.

Monitor usage at: https://console.firebase.google.com/project/assistant-raffi/usage

---

## Quick Commands Reference

```bash
# Login to Firebase
firebase login

# Set active project
firebase use assistant-raffi

# Build Next.js
npm run build

# Deploy all
firebase deploy

# Deploy functions only
firebase deploy --only functions

# View function logs
firebase functions:log

# Emulate locally
firebase emulators:start
```
