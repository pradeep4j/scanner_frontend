# QR Scanner Fix - Context Document
**Date:** 2026-02-10 (Updated: 2026-02-11)
**Status:** Implemented & Production Ready

---

## Problem Statement

The React Native Scanner app was not reading QR codes from ticket PDFs, even though:
1. A standard QR reader app could read the tickets
2. Simple QR codes (like "TEST123") worked
3. Linear barcodes were detected

### Root Causes Identified

1. **Camera Configuration Issue**: Missing `pixelFormat="yuv"` which is critical for Android QR scanning
2. **Dense QR Codes**: Ticket QR codes contain ~450 characters of JSON, creating very dense codes
3. **Camera Resolution**: 720p was insufficient for dense QR codes
4. **Backend Field Mismatch**: The `ticketCode` from QR wasn't matching the database field being searched

---

## Solution Implemented

### Frontend Changes (`/mnt/d/newscan/scanner/src/screens/ScannerScreen.js`)

#### Key Fixes:
1. **Added `pixelFormat="yuv"`** - Critical for Android MLKit barcode scanning
2. **4K Camera Resolution** - For dense QR code detection
3. **`extractTicketCodeFromQR()` function** - Parses JSON QR and extracts `ticketCode`
4. **`neutralZoom`** - Prevents ultra-wide camera issues
5. **Proper camera lifecycle** - `useIsFocused` + `AppState` tracking
6. **Anti-duplicate logic** - Prevents same QR being scanned repeatedly
7. **ImageBackground** - Modern UI for permission request screen

#### Code Structure:
```javascript
// Extract ticketCode from JSON QR
const extractTicketCodeFromQR = (raw) => {
  if (value.startsWith('{') && value.endsWith('}')) {
    const obj = JSON.parse(value);
    if (obj.ticketCode) return String(obj.ticketCode).trim();
    // ... fallbacks
  }
  return value;
};

// Camera configuration
<Camera
  pixelFormat="yuv"           // Critical for Android
  format={format}             // 4K resolution
  zoom={initialZoom}          // neutralZoom
  codeScanner={codeScanner}
  enableZoomGesture={true}
/>
```

### Backend Changes (`/mnt/d/newscan/login_full/tixmojo_mongo_backend_MERN_scanner/server.js`)

#### Key Fixes:
1. **Multi-field ticket lookup** - Searches `qrCode.code`, `ticketNumber`, and `_id`
2. **Debug endpoint** - `/api/debug-ticket/:code` for troubleshooting
3. **Better logging** - Shows which field matched
4. **IMAGE_BASE_URL** - Configurable via .env for event images

#### Code Structure:
```javascript
// Try multiple fields to find ticket
let ticket = await Ticket.findOne({ 'qrCode.code': ticketCode, payment_status: 1 });

if (!ticket) {
  ticket = await Ticket.findOne({ ticketNumber: ticketCode, payment_status: 1 });
}

if (!ticket && mongoose.Types.ObjectId.isValid(ticketCode)) {
  ticket = await Ticket.findOne({ _id: ticketCode, payment_status: 1 });
}
```

---

## Production Configuration

### Frontend API URL (`src/config.js`)
```javascript
// Production
export const API_URL = 'http://147.79.70.30:9920/api';
```

### Backend .env (`/var/www/tixmojo_mongo_backend_MERN_scanner/.env`)
```
MONGO_URI=mongodb://localhost:27017/tixmojo
PORT=9920
IMAGE_BASE_URL=http://147.79.70.30
```

---

## Files Modified

### Frontend
- `/mnt/d/newscan/scanner/src/screens/ScannerScreen.js` - QR scanning, display, ImageBackground
- `/mnt/d/newscan/scanner/src/screens/Buyerinfo.js` - QR Code display, commented unused fields
- `/mnt/d/newscan/scanner/src/config.js` - Production API URL
- `/mnt/d/newscan/scanner/babel.config.js` - Added reanimated plugin
- `/mnt/d/newscan/scanner/android/app/build.gradle` - MLKit, signing, version

### Backend
- `/mnt/d/newscan/login_full/tixmojo_mongo_backend_MERN_scanner/server.js`

### Assets
- `/mnt/d/newscan/scanner/assets/bg_modern.jpg` - Permission screen background

---

## Build Configuration

### Version Info (`android/app/build.gradle`)
```gradle
versionCode 12
versionName "1.0.12"
```

### Signing Config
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

### Build Commands
```bash
# Clean
cd android && ./gradlew clean

# Debug APK
./gradlew assembleDebug

# Release APK
./gradlew assembleRelease

# Release AAB (Play Store)
./gradlew bundleRelease
```

### Output Locations
- Debug APK: `android/app/build/outputs/apk/debug/app-debug.apk`
- Release APK: `android/app/build/outputs/apk/release/app-release.apk`
- Release AAB: `android/app/build/outputs/bundle/release/app-release.aab`

---

## Display Information

### Scan Success Message
```
Welcome!

QR Code: 92b06b70-74e4-4f99-a643-71bb7d8c4c50
Name: John Doe
Ticket: VIP Package
```

### Buyer Info Screen
- Shows: Name, Email, QR Code
- Commented out: Phone, Fan Zone, Entry Point, Row Name, Place Name

---

## Update History

### 2026-02-11: Latest Changes

1. **QR Code Display** - Changed from Booking Code to QR Code (ticketCode UUID)
   - `ScannerScreen.js`: Shows `QR Code: ${res.buyer.barcode || ticketCode}`
   - `Buyerinfo.js`: Shows `QR Code: {item.barcode}`

2. **ImageBackground** - Added modern permission request screen
   - New image: `assets/bg_modern.jpg`
   - Glassmorphism card design
   - "Open Settings" button

3. **Production Ready**
   - API URL: `http://147.79.70.30:9920/api`
   - Release signing configured
   - Version: 1.0.12

4. **Venue Commented Out** - Not displayed in scan result

---

## Revert Instructions

### Revert to Booking Code Display

**ScannerScreen.js:**
```javascript
// Change this:
fullMessage += `\n\nQR Code: ${res.buyer.barcode || ticketCode}`;

// To this:
fullMessage += `\n\nBooking: ${res.buyer.bookingCode || ''}`;
```

**Buyerinfo.js:**
```javascript
// Change this:
<Text style={styles.buyerText}>QR Code: {item.barcode}</Text>

// To this:
<Text style={styles.buyerText}>Booking Code: {item.booking_code || item.barcode}</Text>
```

### Revert ImageBackground

Remove ImageBackground and revert to simple view:
```javascript
if (!hasPermission || !device) {
  return (
    <View style={styles.centered}>
      <Text>Requesting camera permissions...</Text>
    </View>
  );
}
```

### Revert to Development API

**src/config.js:**
```javascript
export const API_URL = 'http://localhost:9920/api';
```

---

## Testing Checklist

- [ ] Simple QR code (TEST123) scans successfully
- [ ] Ticket QR code (JSON with ticketCode) scans successfully
- [ ] Backend finds ticket and returns success
- [ ] Offline mode saves scans locally
- [ ] Sync works when back online
- [ ] Event images load correctly
- [ ] Login/logout works
- [ ] Permission screen shows ImageBackground

---

## Troubleshooting

### QR not detected at all
1. Check `pixelFormat="yuv"` is set
2. Ensure 4K format is being used
3. Try zooming in (pinch gesture)
4. Ensure good lighting

### "Ticket not found" error
1. Use debug endpoint: `curl http://147.79.70.30:9920/api/debug-ticket/<code>`
2. Check which field the ticketCode is stored in
3. Verify `payment_status: 1` for the ticket

### Event images not loading
1. Check `IMAGE_BASE_URL` in backend .env
2. Ensure images are accessible at the URL
3. Check network connectivity

### Camera not starting
1. Check permissions in AndroidManifest.xml
2. Verify `hasPermission` is true
3. Check `device` is not null

---

## Dependencies

### babel.config.js
```javascript
plugins: ['react-native-reanimated/plugin']
```

### android/app/build.gradle
```gradle
implementation 'com.google.mlkit:barcode-scanning:17.2.0'
```

---

## Related Documentation

- `GOOGLE_PLAY_STORE_RELEASE.md` - Play Store submission guide

---

## Google Play Store - Two Apps Setup

### Existing App (Already on Play Store)
| Field | Value |
|-------|-------|
| App Name | Tixmojo Scanner |
| Package Name | `com.tixmojo.scanner` |
| Status | Production |
| Installs | 5 |
| Last Updated | Jul 6, 2025 |

### NEW App (To Be Deployed)
| Field | Value |
|-------|-------|
| App Name | TixMojo Event Scanner |
| Package Name | `com.tixmojo.eventscanner` |
| Version | 1.0.12 |
| Status | Pending deployment |

---

## Steps to Deploy New App

### Step 1: Change Package Name

Update these files:

**1. android/app/build.gradle**
```gradle
namespace "com.tixmojo.eventscanner"
defaultConfig {
    applicationId "com.tixmojo.eventscanner"
}
```

**2. android/app/src/main/AndroidManifest.xml**
```xml
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="com.tixmojo.eventscanner">
```

**3. Rename Java package folder**
```bash
mv android/app/src/main/java/com/tixmojo/scanner \
   android/app/src/main/java/com/tixmojo/eventscanner
```

**4. Update MainActivity.java**
```java
package com.tixmojo.eventscanner;
```

**5. Update MainApplication.java**
```java
package com.tixmojo.eventscanner;
```

### Step 2: Build AAB
```bash
cd android && ./gradlew clean && ./gradlew bundleRelease
```

**Output:** `android/app/build/outputs/bundle/release/app-release.aab`

### Step 3: Create New App on Play Console
1. Go to [Google Play Console](https://play.google.com/console)
2. Click **Create app**
3. Fill in:
   - App name: `TixMojo Event Scanner`
   - Language: English
   - App type: App
   - Free/Paid: Free
4. Complete store listing, content rating, etc.
5. Upload AAB

---

## Summary: Two Apps

| | Existing App | New App |
|--|--------------|---------|
| Name | Tixmojo Scanner | TixMojo Event Scanner |
| Package | `com.tixmojo.scanner` | `com.tixmojo.eventscanner` |
| Keystore | Original | `my-release-key.jks` |
| Backend | MySQL (old) | MongoDB (new) |
| API | tixmojo.com | 147.79.70.30:9920 |

---

## Notes

- The ticket QR contains full JSON data for offline verification
- Frontend extracts only `ticketCode` (UUID) to send to backend
- Backend searches multiple fields to maximize compatibility
- 4K resolution helps with dense QR codes but may use more battery
- Same keystore can be used for multiple apps
- ImageBackground only shows on permission request screen (camera covers main view)
