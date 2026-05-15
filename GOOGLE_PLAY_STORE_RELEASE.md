# Google Play Store Release Guide - Tixmojo QR Scanner

## Overview

This is a **NEW app** to be published on Google Play Store alongside the existing `Tixmojo Scanner` app.
The old MySQL scanner will be unpublished after this new MongoDB scanner is live.

### Existing vs New App

| | Existing App (OLD - to be unpublished) | New App (This One) |
|--|----------------------------------------|---------------------|
| App Name | Tixmojo Scanner | **Tixmojo QR Scanner** |
| Package | `com.tixmojo.scanner` | `com.tixmojo.eventscanner` |
| Backend | MySQL | MongoDB |
| API URL | Legacy | `https://tixmojo.com/api-scanner` (port 9920) |
| Status | Production (5 installs) — unpublish after new app is live | **Ready to deploy** |

---

## What's Already Done (No Action Needed)

These steps are **already completed** — listed here for reference only:

| Item | Status | Details |
|------|--------|---------|
| Package name | ✅ Done | `com.tixmojo.eventscanner` in build.gradle, AndroidManifest.xml, Kotlin files |
| Keystore | ✅ Done | `android/app/my-release-key.jks` exists |
| Signing config | ✅ Done | Configured in `android/app/build.gradle` |
| AAB built | ✅ Done | `android/app/build/outputs/bundle/release/app-release.aab` (18MB) |
| API URL | ✅ Done | `https://tixmojo.com/api-scanner` in `src/config.js` |
| App icons (in-app) | ✅ Done | All 5 mipmap densities present |
| Version | ✅ Done | versionCode: 12, versionName: 1.0.12 |

---

## Release Strategy: Direct to Production

Since we already have a working scanner on Play Store (MySQL version), we **skip all testing tracks** and deploy directly to Production:

```
❌ Internal testing  — SKIP
❌ Closed testing    — SKIP
❌ Open testing      — SKIP
✅ Production        — Upload AAB directly here
```

Google still reviews the app (1-7 days) before it goes live — but no testing track is required.

---

## Prerequisites — Prepare Before Starting

### Google Play Developer Account
- Already have: **Tixmojo** (Account ID: 6364234325343300167)

### Assets Needed

| Asset | Size | Format | Status |
|-------|------|--------|--------|
| App icon (Play Store) | 512 × 512 px | PNG (32-bit with alpha) | Export from `ic_launcher.psd` in mipmap-xxxhdpi |
| Feature graphic | 1024 × 500 px | PNG or JPG | Ask designer — TixMojo branded banner |
| Screenshots (min 2, phone only) | 1080 × 1920 px | PNG or JPG (static images, NOT videos) | Take on phone: Power + Volume Down |
| Privacy policy | Live URL | — | `https://tixmojo.com/privacy-policy` |
| AAB file | — | .aab | ✅ Already built: `android/app/build/outputs/bundle/release/app-release.aab` |

### How to Take Screenshots

Screenshots are **static images** (PNG/JPG), NOT videos:

1. Install the app on your Android phone (use debug APK or release APK)
2. Open the app
3. On each screen, press **Power + Volume Down** simultaneously
4. Capture these screens:
   - Login screen
   - Event list screen
   - QR Scanner screen
   - Scan success/result screen

### Icon Source Files

Located at `/mnt/d/Pradeeps_documents/tixmojo/mipmap-hdpi/`:
- PSD source files available in each density folder
- Export 512×512 PNG from the xxxhdpi PSD for Play Store icon

---

## Step 1: Create New App on Google Play Console — ✅ DONE

App "Tixmojo QR Scanner" has been created. You are now on the Dashboard.

---

## Dashboard Navigation — What to Skip

The Dashboard shows 4 sections. Here's what to do:

| Dashboard Section | Action |
|---|---|
| **"Start testing now"** (Internal testing) | **SKIP — ignore entirely** |
| **"Set up your app"** | **START HERE — click "View tasks"** |
| "Test your app with a target group" (Closed testing) | **SKIP** |
| "Let anyone sign up to test" (Open testing) | **SKIP** |
| "Build excitement with pre-registration" | **SKIP** |
| **"Create and publish a release"** | **DO THIS AFTER Step 4** |

### Your path (only 2 sections matter):
```
1. "Set up your app"            → Complete all mandatory tasks (Steps 2-3)
2. "Create and publish a release" → Upload AAB to Production (Step 4)
```

---

## Step 2: Set Up Your App — Click "View tasks"

Click **"View tasks"** under "Set up your app". Complete each task until all show green checkmarks.

### 2A. Store Listing

Go to **Grow** → **Store presence** → **Main store listing**

### A. Text Content

**App name:** Tixmojo QR Scanner

**Short description (max 80 chars):**
```
Official QR scanner for TixMojo event ticket check-in
```

**Full description (max 4000 chars):**
```
Tixmojo QR Scanner is the official QR code scanning app for event organizers and staff.

Features:
- Fast QR code scanning for ticket validation
- Real-time check-in/check-out tracking
- Offline mode with automatic sync
- Search attendees by name, email, or ticket code
- Support for multiple events
- Secure login for authorized staff only

Perfect for:
- Concert venues
- Festivals
- Conferences
- Sporting events
- Private events

This app is designed for event staff and organizers using the TixMojo ticketing platform.
```

### B. Graphics

Upload these **static images** (NOT videos):

| Asset | Size | Notes |
|-------|------|-------|
| App icon | 512 × 512 px PNG | Export from PSD source |
| Feature graphic | 1024 × 500 px PNG/JPG | TixMojo branded banner |
| Phone screenshots | 1080 × 1920 px PNG/JPG | Minimum 2, recommended 4 |

### C. Categorization

- Category: **Events** or **Business**
- Tags: ticketing, scanner, events, QR code

Click **Save**

---

## Step 3: App Content (Still inside "Set up your app" tasks)

Go to **Policy** → **App content** and complete ALL sections:

### A. Privacy Policy
- Enter URL: `https://tixmojo.com/privacy-policy`

### B. App Access
- Select: **All or some functionality is restricted**
- Click "Manage" → Add new instructions:
```
Name: Test Account
Username/Email: demo
Password: demo123
Instructions: Use these credentials to log in and access the scanner functionality
```

### C. Ads
- Select: **No, my app does not contain ads**

### D. Content Rating
- Click "Start questionnaire"
- Answer honestly (no violence, no sexual content, etc.)
- Expected rating: **Everyone**
- Click "Submit"

### E. Target Audience
- Select: **18 and over** (business/staff app)

### F. News App
- Select: **No**

### G. COVID-19 Apps
- Select: **No**

### H. Data Safety

| Question | Answer |
|----------|--------|
| Does your app collect or share data? | Yes |
| Camera | Yes — for QR code scanning |
| Is data encrypted in transit? | Yes |
| Can users request data deletion? | Yes |
| Personal data types | Login credentials only |

---

## Step 4: Upload AAB — Direct to Production (under "Create and publish a release")

Once ALL tasks in "Set up your app" show green checkmarks, go back to Dashboard and click **"View tasks"** under **"Create and publish a release"**.

1. Go to **Release** → **Production**
2. Click **"Create new release"**

3. **App signing by Google Play:**
   - Select: **"Let Google manage and protect your app signing key"** (recommended)

4. **Upload App Bundle:**
   - Click "Upload"
   - Select file: `android/app/build/outputs/bundle/release/app-release.aab` (18MB)
   - Wait for upload and processing to complete

5. **Release name:** `1.0.12` (auto-filled from AAB)

6. **Release notes:**
```
Version 1.0.12

Initial release of Tixmojo QR Scanner.

Features:
- Fast QR code scanning for ticket validation
- Real-time attendee check-in/check-out
- Offline mode with automatic sync
- Event selection with images
- Attendee search by name, email, or ticket code
- Modern UI with 4K camera support
```

7. Click **"Save"**

---

## Step 5: Review & Publish

1. Click **"Review release"**
2. Fix any errors/warnings:
   - Missing store listing fields → go back to Step 2
   - Missing app content sections → go back to Step 3
   - Missing screenshots → upload in Step 2
3. Once all green, click **"Start rollout to Production"**
4. Confirm in the dialog

---

## Step 6: Wait for Google Review

- New apps: **1-7 days** review period
- You'll get email notification when approved or rejected
- Check Play Console dashboard for status updates

---

## Step 7: Post-Launch

### After Approval
1. **Test** — Search "Tixmojo QR Scanner" on Play Store, download, verify scanning works against MongoDB backend
2. **Share** — Send Play Store link to organizers/staff
3. **Unpublish old app** — Go to "Tixmojo Scanner" (MySQL) → unpublish (do NOT delete, preserves package name)
4. **Monitor** — Check Statistics, Ratings, Android Vitals for crashes

### For Future Updates
1. Increment `versionCode` in `android/app/build.gradle`
2. Update `versionName`
3. Build new AAB: `cd android && ./gradlew clean && ./gradlew bundleRelease`
4. Upload to Play Console → Production → Create new release
5. Add release notes
6. Publish (updates typically reviewed faster than new apps)

---

## Checklist

### Before Submission
- [ ] 512×512 app icon PNG exported from PSD
- [ ] 1024×500 feature graphic created by designer
- [ ] 2-4 phone screenshots (static images, NOT videos) taken from device
- [ ] Privacy policy page live at `https://tixmojo.com/privacy-policy`
- [ ] Test credentials ready (demo / demo123)
- [ ] AAB file ready: `android/app/build/outputs/bundle/release/app-release.aab` (18MB)

### On Play Console
- [ ] App created as "Tixmojo QR Scanner" → Free → App
- [ ] Store listing complete (name, descriptions, icon, feature graphic, screenshots)
- [ ] All App Content sections completed (privacy, rating, ads, data safety, etc.)
- [ ] AAB uploaded directly to **Production** release (skip all testing tracks)
- [ ] Release notes written
- [ ] All errors/warnings resolved
- [ ] "Start rollout to Production" clicked

### After Approval
- [ ] Downloaded and tested from Play Store
- [ ] Old MySQL scanner ("Tixmojo Scanner") unpublished
- [ ] Play Store link shared with organizers

---

## Troubleshooting

### "Package name already exists"
- `com.tixmojo.scanner` is already used by the old app
- This new app uses `com.tixmojo.eventscanner` — no conflict

### "App rejected"
- Read rejection reason in Play Console
- Common issues: missing privacy policy, restricted access without test credentials

### "Signing key mismatch" (for future updates)
- Must use same keystore (`my-release-key.jks`) for all updates
- If using Play App Signing, Google manages the key after first upload

---

## Important Files

| File | Purpose |
|------|---------|
| `android/app/build/outputs/bundle/release/app-release.aab` | **Upload this to Play Store** |
| `android/app/my-release-key.jks` | Signing keystore — NEVER lose this |
| `android/app/build.gradle` | Package name, version & signing config |
| `src/config.js` | API URL: `https://tixmojo.com/api-scanner` |
| `android/app/src/main/AndroidManifest.xml` | Package name & permissions |
| `android/app/src/main/java/com/tixmojo/eventscanner/` | Kotlin source files |

---

## Backend Configuration (VPS - already running)

PM2 process `scanners` on port 9920:

```
MONGO_URI=mongodb://localhost:27017/tixmojo
PORT=9920
IMAGE_BASE_URL=http://147.79.70.30
```

Accessed via: `https://tixmojo.com/api-scanner` (Apache/Nginx proxy)

---

## Quick Commands (for future rebuilds)

```bash
# Clean build
cd /mnt/d/newscan/scanner/android && ./gradlew clean

# Build debug APK (for testing on device)
./gradlew assembleDebug --no-daemon --max-workers=2

# Build release APK
./gradlew assembleRelease --no-daemon --max-workers=2

# Build release AAB (for Play Store upload)
./gradlew bundleRelease

# Check AAB info
bundletool dump manifest --bundle=app/build/outputs/bundle/release/app-release.aab
```
