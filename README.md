# Lumina AI Studio — AI Photo & Video Editor

A production-structured, full-stack mobile application built with **React Native (Expo SDK 52 + TypeScript + Expo Router)** on the frontend and **Firebase (Authentication, Cloud Firestore, Cloud Storage, Cloud Functions v2 TypeScript, Security Rules, and Emulator Suite)** on the backend.

---

## Architecture Overview

```text
├── mobile/                  # React Native + Expo + TypeScript frontend
│   ├── app/                 # Expo Router file-based navigation
│   │   ├── (auth)/          # Sign In & Create Account screens
│   │   ├── (tabs)/          # Studio Home, Projects Gallery, AI Suite, Creator Profile
│   │   └── editor/[id].tsx  # Full-featured Photo & Video AI Editor workspace
│   └── src/
│       ├── components/      # Reusable UI primitives, Media Picker, Editor Canvas & Panels
│       ├── config/          # Firebase JS SDK setup (Auth persistence + Emulator support)
│       ├── constants/       # Dark studio design tokens, Filter LUT presets, AI tool catalog
│       ├── context/         # AuthContext (Firebase Auth + automatic Demo Studio fallback)
│       ├── hooks/           # useProjects, useEditorState (undo/redo), useAIJob
│       ├── services/        # authService, projectService, storageService, aiService
│       └── utils/           # Pure formatters & form validators
├── backend/                 # Firebase Cloud Functions v2 (TypeScript)
│   └── src/
│       ├── functions/       # createAIJob, processAIJob, cancelAIJob, deleteProjectCascade,
│       │                    # initializeUserProfile, getUserUsageStats, onMediaUploaded
│       ├── schemas/         # Zod runtime request validation
│       └── services/        # Firebase Admin singleton, transactional quota service, AI engine
├── shared/types/            # Shared TypeScript domain contracts
├── firebase.json            # Firebase services + Local Emulator Suite configuration
├── firestore.rules          # Strict least-privilege Firestore security rules
├── firestore.indexes.json   # Composite indexes for user-scoped queries
└── storage.rules            # Strict user-scoped Storage rules (MIME & file size limits)
```

---

## Core Features

### React Native Frontend (`mobile/`)
- **Authentication & Profile**: Email/password sign-in & registration backed by Firebase Auth with `AsyncStorage` native session persistence, plus an **Instant Demo Studio** mode that runs smoothly even before connecting a Firebase project.
- **Media Import & Capture**: Import photos or videos from the device library (`expo-image-picker`), capture directly from the camera, or load curated sample photo/video projects.
- **Live Studio Editor Canvas**:
  - **Photo & Video Preview**: Real-time filter overlays, exposure/brightness/warmth/vignette simulation, rotation, horizontal/vertical flip, aspect-ratio framing (`Free`, `1:1`, `4:5`, `16:9`, `9:16`), and custom text overlays.
  - **Press-and-Hold Before/After Compare**: Instantly preview the unedited original while editing.
  - **Video Playback & Timeline**: `expo-av` playback, start/end trim bounds, playback speed (`0.5x`–`2x`), audio mute toggle, and live time-coded AI caption overlays.
  - **Full Undo / Redo History**: 30-step non-destructive edit recipe stack (`useEditorState`).
- **AI Studio Suite**:
  - **Photo & Video**: AI Auto Enhance, Cinema Color Grade, Neural Style Transfer (prompt-guided), Subject Isolate / Background Mask, Magic Low-Light Denoise, 4K Super Resolution.
  - **Video-Specific**: AI Smart Trim & AI Auto Captions.
- **Export & Cloud Sync**: On-device photo manipulation (`expo-image-manipulator`), device gallery export (`expo-media-library`), and resumable upload to Firebase Storage with Firestore sync.

### Firebase Backend (`backend/`)
- **Cloud Functions v2 (TypeScript)**:
  - `createAIJob` (`onCall`): Validates payload with Zod, checks project ownership, atomically deducts user AI credits in a Firestore transaction, and enqueues an AI job.
  - `processAIJob` (`onDocumentCreated`): Asynchronously processes `aiJobs/{jobId}` via an optional configured Gemini API provider or the built-in studio AI engine, writes results back to Firestore, and automatically refunds credits on failure.
  - `cancelAIJob` (`onCall`): Cancels queued jobs and refunds credits transactionally.
  - `deleteProjectCascade` (`onCall`): Deletes the project, associated AI job records, and Cloud Storage objects under `users/{uid}/projects/{projectId}/`.
  - `initializeUserProfile` & `getUserUsageStats` (`onCall`): Bootstraps user quotas and computes studio analytics.
  - `onMediaUploaded` (`onObjectFinalized`): Syncs verified file size and MIME type metadata after Storage uploads finish.
- **Security Rules**:
  - Firestore rules prevent client tampering with plans, credit balances, or other users' projects/jobs.
  - Storage rules enforce per-user path isolation and strict MIME/size caps (`25 MB` photos, `250 MB` videos).

---

## Quick Start

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Configure Environment Variables
Copy the template env files:
```bash
cp mobile/.env.example mobile/.env
cp backend/.env.example backend/.env
cp .firebaserc.example .firebaserc
```
- **To run with Firebase Local Emulators**: set `EXPO_PUBLIC_USE_FIREBASE_EMULATORS=true` in `mobile/.env`, build backend functions, and start emulators:
  ```bash
  npm run backend:build
  npm run emulators
  ```
- **To run with a live Firebase project**: paste your Firebase Web App config values into `mobile/.env` and update `.firebaserc` with your project ID.
- **To test immediately without Firebase keys**: leave `mobile/.env` blank and tap **Launch Instant Demo Studio** on the Sign In screen.

### 3. Start the Mobile App
```bash
npm run mobile:start
# Or directly target a platform:
npm run mobile:ios
npm run mobile:android
npm run mobile:web
```

### 4. Run Tests, Typecheck & Linting
```bash
npm run typecheck
npm test
npm run backend:lint
npm run mobile:lint
```

### 5. Deploy to Firebase
```bash
npm run deploy:rules
npm run deploy:functions
```
