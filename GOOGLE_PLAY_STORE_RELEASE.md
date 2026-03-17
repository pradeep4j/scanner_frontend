# Google Play Store Release Guide - TixMojo Event Scanner (NEW APP)

## Overview

This is a **NEW app** to be published on Google Play Store alongside the existing `Tixmojo Scanner` app.

### Existing vs New App

| | Existing App | New App (This One) |
|--|--------------|---------------------|
| App Name | Tixmojo Scanner | TixMojo Event Scanner |
| Package | `com.tixmojo.scanner` | `com.tixmojo.eventscanner` |
| Backend | MySQL | MongoDB |
| Status | Production (5 installs) | Pending deployment |

---

## Prerequisites

### 1. Google Play Developer Account
- Already have: **Tixmojo** (Account ID: 6364234325343300167)

### 2. App Requirements

| Requirement | Status |
|-------------|--------|
| Google Play Developer Account | ✅ Already have |
| Signed AAB/APK | Required |
| App Icon (512x512 PNG) | Required |
| Feature Graphic (1024x500 PNG) | Required |
| Screenshots (min 2) | Required |
| Privacy Policy URL | Required |
| App Description | Required |

---

## New App Configuration

| Field | Value |
|-------|-------|
| Package Name | `com.tixmojo.eventscanner` |
| App Name | TixMojo Event Scanner |
| Version Code | `12` |
| Version Name | `1.0.12` |

---

## Step 1: Update Package Name (REQUIRED)

Since `com.tixmojo.scanner` is already on Play Store, update to new package:

### 1.1 Update build.gradle
```gradle
namespace "com.tixmojo.eventscanner"
defaultConfig {
    applicationId "com.tixmojo.eventscanner"
}
```

### 1.2 Update AndroidManifest.xml
```xml
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="com.tixmojo.eventscanner">
```

### 1.3 Rename Java folder
```bash
mv android/app/src/main/java/com/tixmojo/scanner \
   android/app/src/main/java/com/tixmojo/eventscanner
```

### 1.4 Update MainActivity.java & MainApplication.java
```java
package com.tixmojo.eventscanner;
```

---

## Step 2: Create Keystore (First Time Only)

If you don't have a keystore yet, create one:

```bash
cd /mnt/d/newscan/scanner/android/app

keytool -genkeypair -v \
  -storetype PKCS12 \
  -keystore my-release-key.jks \
  -alias my-key-alias \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000
```

**You will be prompted for:**
- Keystore password
- Key password
- Name, Organization, City, Country

> **CRITICAL:** Save this keystore and passwords securely. You need them for ALL future updates.

---

## Step 3: Configure Signing

Already configured in `android/app/build.gradle`:

```gradle
signingConfigs {
    release {
        storeFile file('my-release-key.jks')
        storePassword 'YOUR_PASSWORD'
        keyAlias 'my-key-alias'
        keyPassword 'YOUR_PASSWORD'
    }
}

buildTypes {
    release {
        signingConfig signingConfigs.release
        minifyEnabled true
        shrinkResources true
        proguardFiles getDefaultProguardFile("proguard-android.txt"), "proguard-rules.pro"
    }
}
```

---

## Step 4: Prepare App Assets

### A. App Icon
- Size: 512 x 512 pixels
- Format: PNG (32-bit with alpha)
- Location: Create and save for Play Store upload

### B. Feature Graphic
- Size: 1024 x 500 pixels
- Format: PNG or JPEG
- Used for Play Store header

### C. Screenshots (Required)
Minimum 2 screenshots per device type:

| Device Type | Size |
|-------------|------|
| Phone | 1080 x 1920 px (or 16:9) |
| 7" Tablet | 1200 x 1920 px |
| 10" Tablet | 1600 x 2560 px |

**Recommended Screenshots:**
1. Login screen
2. Event list screen
3. QR Scanner screen
4. Scan success screen

### D. Privacy Policy
- Host a privacy policy page online
- Example: `https://tixmojo.com/privacy-policy`
- Required for apps that access camera

---

## Step 5: Build the AAB

```bash
# Navigate to project
cd /mnt/d/newscan/scanner

# Clean previous builds
cd android && ./gradlew clean

# Build AAB (Android App Bundle)
./gradlew bundleRelease
```

### Output Location:
```
android/app/build/outputs/bundle/release/app-release.aab
```

---

## Step 6: Create App on Google Play Console

### A. Login to Play Console
1. Go to [Google Play Console](https://play.google.com/console)
2. Click **Create app**

### B. App Details
Fill in the following:

| Field | Value |
|-------|-------|
| App name | TixMojo Event Scanner |
| Default language | English (United States) |
| App or game | App |
| Free or paid | Free |

3. Accept the declarations
4. Click **Create app**

---

## Step 7: Store Listing

### A. Main Store Listing

**Short Description (max 80 chars):**
```
Official QR scanner for TixMojo event ticket check-in
```

**Full Description (max 4000 chars):**
```
TixMojo Event Scanner is the official QR code scanning app for event organizers and staff.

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
Upload:
- App icon (512x512)
- Feature graphic (1024x500)
- Screenshots (minimum 2)

### C. Categorization
- Category: **Events** or **Business**
- Tags: ticketing, scanner, events, QR code

---

## Step 8: App Content

### A. Privacy Policy
- Add your privacy policy URL
- Example: `https://tixmojo.com/privacy-policy`

### B. App Access
- Select: **All or some functionality is restricted**
- Provide test credentials:
  ```
  Login: demo
  Password: demo123
  ```

### C. Ads
- Select: **No, my app does not contain ads**

### D. Content Rating
- Complete the questionnaire
- Likely rating: **Everyone**

### E. Target Audience
- Select: **18 and over** (business app)

### F. News App
- Select: **No**

### G. COVID-19 Apps
- Select: **No**

### H. Data Safety
Fill in the data safety form:
- Camera: Used for QR scanning
- Network: Used to verify tickets
- No personal data collected beyond login

---

## Step 9: Release App

### A. Create Production Release
1. Go to **Release** > **Production**
2. Click **Create new release**

### B. App Signing
- Choose **Let Google manage and protect your app signing key** (Recommended)
- Or upload your own key

### C. Upload AAB
- Upload `app-release.aab`
- Wait for processing

### D. Release Notes
```
Version 1.0.12

Initial release of TixMojo Event Scanner app.

Features:
- Fast QR code scanning for ticket validation
- Real-time attendee check-in/check-out
- Offline mode with automatic sync
- Event selection with images
- Attendee search by name, email, or ticket code
- Modern UI with 4K camera support
```

### E. Review and Publish
1. Click **Review release**
2. Fix any errors/warnings
3. Click **Start rollout to Production**

---

## Step 10: Review Process

- Google reviews new apps (typically 1-7 days)
- You'll receive email notification when approved
- App will be live on Play Store after approval

---

## Checklist Before Submission

### App Quality
- [ ] App tested on physical device
- [ ] QR scanning works correctly
- [ ] Login/logout works
- [ ] Event list loads with images
- [ ] Offline mode works
- [ ] No crashes

### Store Listing
- [ ] App name set
- [ ] Short description written
- [ ] Full description written
- [ ] App icon uploaded (512x512)
- [ ] Feature graphic uploaded (1024x500)
- [ ] Screenshots uploaded (min 2)
- [ ] Category selected
- [ ] Privacy policy URL added

### App Content
- [ ] Privacy policy completed
- [ ] App access instructions provided
- [ ] Content rating completed
- [ ] Target audience set
- [ ] Data safety form completed

### Release
- [ ] AAB uploaded
- [ ] Release notes written
- [ ] All errors resolved

---

## Post-Launch

### Monitor
- Check **Statistics** for downloads
- Check **Ratings and reviews** for feedback
- Check **Android vitals** for crashes

### Updates
For future updates:
1. Increment `versionCode` in `build.gradle`
2. Update `versionName`
3. Build new AAB
4. Upload to Play Console
5. Add release notes
6. Publish

---

## Troubleshooting

### "Package name already exists"
- `com.tixmojo.scanner` is already used by your existing app
- This new app uses `com.tixmojo.eventscanner`
- Ensure all files have the new package name before building

### "App rejected"
- Read rejection reason in Play Console
- Common issues: missing privacy policy, restricted access without instructions

### "Signing key mismatch" (for updates)
- Must use same keystore for all updates
- If using Play App Signing, upload key to Google

---

## Important Files

| File | Purpose |
|------|---------|
| `android/app/my-release-key.jks` | Signing keystore |
| `android/app/build.gradle` | Package name, version & signing config |
| `src/config.js` | API URL configuration |
| `android/app/src/main/AndroidManifest.xml` | Package name & permissions |
| `android/app/src/main/java/com/tixmojo/eventscanner/` | Java source files |

---

## Backend Configuration

Ensure production backend `.env` is set:

```
MONGO_URI=mongodb://localhost:27017/tixmojo
PORT=9920
IMAGE_BASE_URL=http://147.79.70.30
```

---

## Quick Commands

```bash
# Clean build
cd android && ./gradlew clean

# Build debug APK (for testing)
./gradlew assembleDebug --no-daemon --max-workers=2 

# Build release APK
./gradlew assembleRelease --no-daemon --max-workers=2 

# Build release AAB (for Play Store)
./gradlew bundleRelease

# Check APK/AAB info
bundletool dump manifest --bundle=app-release.aab
```

---

## Support

- [Google Play Console Help](https://support.google.com/googleplay/android-developer)
- [App Content Guidelines](https://support.google.com/googleplay/android-developer/answer/9878810)
- [Play App Signing](https://support.google.com/googleplay/android-developer/answer/9842756)
