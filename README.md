# David Abolade — Portfolio (`david-abolade-2026`)

Modern personal portfolio built with Next.js (App Router), React, Tailwind CSS v4, and Heroicons.

## Features

- **Next.js App Router**: Optimized performance, metadata, and modern React 19 architecture.
- **Tailwind CSS v4**: Theme tokens with CSS custom properties and modern aesthetic styling.
- **Dark / Light / Tecno Mode**: Seamless theme switching with local storage persistence and zero-flicker hydration.
- **Interactive Projects Showcase**: Selected production builds with live links and stack breakdowns.
- **Forms & Guestbook**: Contact, Idea Box, and persistent Guestbook backed by Firebase Firestore and Gmail SMTP notifications.

## Getting Started

First, copy `.env.example` to `.env.local` and fill in your credentials, then run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Gmail SMTP Setup

Contact, Idea Box, and Guestbook submissions send email notifications to `a.believer001@gmail.com` via Gmail SMTP. Form endpoints fail with HTTP `503` if `SMTP_USER` or `SMTP_PASS` are missing.

1. Enable **2-Step Verification** on the Google account (`a.believer001@gmail.com`).
2. Generate a **Google App Password** at [Google Account App Passwords](https://myaccount.google.com/apppasswords).
3. Add these variables to `.env.local` (for local development) and to **Vercel Project Settings -> Environment Variables**:
   - `NOTIFICATION_EMAIL=a.believer001@gmail.com`
   - `SMTP_HOST=smtp.gmail.com`
   - `SMTP_PORT=465`
   - `SMTP_USER=a.believer001@gmail.com`
   - `SMTP_PASS=<your-16-char-app-password>`

## Firebase Firestore Setup

Guestbook signatures (newest first), contact logs, idea submissions, and leaderboard scores are stored in Firebase Firestore using `firebase-admin` on the server.

1. Create a Firebase project and enable **Cloud Firestore**.
2. Keep client-side Firestore access locked down with strict rules since all reads/writes go through Next.js server routes:
   ```text
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /{document=**} {
         allow read, write: if false;
       }
     }
   }
   ```
3. In Firebase Console -> **Project Settings -> Service Accounts**, click **Generate new private key**.
4. Add either `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY` (or the full JSON in `FIREBASE_SERVICE_ACCOUNT_KEY`) to `.env.local` and **Vercel Project Settings -> Environment Variables**.

## Build for Production

```bash
npm run build
npm run start
```
