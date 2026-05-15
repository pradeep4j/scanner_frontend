# Context: Google Play Store — New App (com.tixmojo.eventscanner)

## Date: 2026-03-18

## Current State
Code is configured for the **new** Play Store app:
- Package: `com.tixmojo.eventscanner`
- App Name: `TixMojo Event Scanner`
- API: `https://tixmojo.com/api-scanner` (Apache proxy → MongoDB backend on port 9920)
- Version: versionCode 12, versionName "1.0.12"

---

## All Changes Made (from original)

### A. Package Rename (Android)

| # | File | Original | Changed To |
|---|------|----------|------------|
| 1 | `android/app/build.gradle` (line 84) | `namespace "com.tixmojo.scanner"` | `namespace "com.tixmojo.eventscanner"` |
| 2 | `android/app/build.gradle` (line 86) | `applicationId "com.tixmojo.scanner"` | `applicationId "com.tixmojo.eventscanner"` |
| 3 | `android/app/src/main/AndroidManifest.xml` (line 1) | `package="com.tixmojo.scanner"` | `package="com.tixmojo.eventscanner"` |
| 4 | `android/app/src/main/AndroidManifest.xml` (line 12) | `android:label="Tixmojo Scanner"` | `android:label="TixMojo Event Scanner"` |
| 5 | `android/app/src/main/res/values/strings.xml` (line 2) | `<string name="app_name">TixmojoScanner</string>` | `<string name="app_name">TixMojo Event Scanner</string>` |
| 6 | `MainActivity.kt` (line 1) | `package com.tixmojo.scanner` | `package com.tixmojo.eventscanner` |
| 7 | `MainApplication.kt` (line 1) | `package com.tixmojo.scanner` | `package com.tixmojo.eventscanner` |
| 8 | Directory | `java/com/tixmojo/scanner/` | `java/com/tixmojo/eventscanner/` |

### B. API URL (Frontend)

| # | File | Original | Changed To |
|---|------|----------|------------|
| 9 | `src/config.js` | `export const API_URL = 'http://147.79.70.30:9920/api'` | `export const API_URL = 'https://tixmojo.com/api-scanner'` |

### C. Login.js — Password Eye Icon Toggle

| # | File | Change |
|---|------|--------|
| 10 | `src/screens/Login.js` | Added `Pressable` import, `showPassword` state, eye icon toggle button on password field |

**Original password field:**
```jsx
<TextInput
  value={password}
  onChangeText={setPassword}
  placeholder="Enter your password"
  placeholderTextColor="white"
  secureTextEntry={true}
  style={styles.inputText}
/>
```

**New password field:**
```jsx
<View style={styles.passwordContainer}>
  <TextInput
    value={password}
    onChangeText={setPassword}
    placeholder="Enter your password"
    placeholderTextColor="white"
    secureTextEntry={!showPassword}
    style={styles.passwordInput}
  />
  <Pressable onPress={() => setShowPassword(!showPassword)} style={styles.eyeButton}>
    <Text style={styles.eyeIcon}>{showPassword ? '🙈' : '👁️'}</Text>
  </Pressable>
</View>
```

**New styles added:**
```js
passwordContainer: {
  marginTop: 40,
  flexDirection: 'row',
  alignItems: 'center',
  borderColor: '#fff',
  borderRadius: 10,
  borderWidth: 0.5,
  width: '90%',
  alignSelf: 'center',
},
passwordInput: {
  flex: 1,
  fontSize: 12,
  fontWeight: '800',
  color: '#fff',
  padding: 12,
},
eyeButton: {
  paddingHorizontal: 12,
  paddingVertical: 10,
},
eyeIcon: {
  fontSize: 18,
},
```

### D. Deleted Files

| # | File | Reason |
|---|------|--------|
| 11 | `src/screens/Register.js` | Dead code — not imported anywhere, hardcoded emulator URL `http://10.0.2.2:3000/register` |

### E. Backend (on server 147.79.70.30)

| # | Change | Details |
|---|--------|---------|
| 12 | Apache VirtualHost (`tixmojo.com` SSL config) | Added 2 proxy lines: `ProxyPass /api-scanner http://127.0.0.1:9920/api` and `ProxyPassReverse /api-scanner http://127.0.0.1:9920/api` |

---

## How to FULLY REVERT to Original

### Step 1: Revert build.gradle
In `android/app/build.gradle`, change:
```gradle
namespace "com.tixmojo.eventscanner"
applicationId "com.tixmojo.eventscanner"
```
Back to:
```gradle
namespace "com.tixmojo.scanner"
applicationId "com.tixmojo.scanner"
```

### Step 2: Revert AndroidManifest.xml
In `android/app/src/main/AndroidManifest.xml`, change:
```xml
<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="com.tixmojo.eventscanner">
```
Back to:
```xml
<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="com.tixmojo.scanner">
```
And change:
```xml
android:label="TixMojo Event Scanner"
```
Back to:
```xml
android:label="Tixmojo Scanner"
```

### Step 3: Revert strings.xml
In `android/app/src/main/res/values/strings.xml`, change:
```xml
<string name="app_name">TixMojo Event Scanner</string>
```
Back to:
```xml
<string name="app_name">TixmojoScanner</string>
```

### Step 4: Revert Kotlin files
In both `MainActivity.kt` and `MainApplication.kt`, change:
```kotlin
package com.tixmojo.eventscanner
```
Back to:
```kotlin
package com.tixmojo.scanner
```

### Step 5: Rename directory back
```bash
mv android/app/src/main/java/com/tixmojo/eventscanner \
   android/app/src/main/java/com/tixmojo/scanner
```

### Step 6: Revert config.js
In `src/config.js`, comment out production and uncomment staging:
```js
// Production (MongoDB) - new event scanner app (Play Store)
// export const API_URL = 'https://tixmojo.com/api-scanner';

// Staging (MongoDB) - direct to server
export const API_URL = 'http://147.79.70.30:9920/api';
```

### Step 7: Revert Login.js password field
Replace the `<View style={styles.passwordContainer}>...</View>` block back to:
```jsx
<TextInput
  value={password}
  onChangeText={setPassword}
  placeholder="Enter your password"
  placeholderTextColor="white"
  secureTextEntry={true}
  style={styles.inputText}
/>
```
Remove `Pressable` from imports, remove `showPassword` state, and remove `passwordContainer`, `passwordInput`, `eyeButton`, `eyeIcon` styles.

### Step 8: Restore Register.js
Recreate `src/screens/Register.js` from git:
```bash
git checkout HEAD -- src/screens/Register.js
```

### Step 9: Revert backend (on server)
Remove these 2 lines from the `tixmojo.com` SSL VirtualHost:
```apache
ProxyPass /api-scanner http://127.0.0.1:9920/api
ProxyPassReverse /api-scanner http://127.0.0.1:9920/api
```
Then: `sudo systemctl reload apache2`

### Step 10: Clean and rebuild
```bash
cd android && ./gradlew clean
./gradlew assembleDebug --no-daemon --max-workers=2
```

---

## Build Commands (current new app state)
```bash
cd /mnt/d/newscan/scanner/android && ./gradlew clean
./gradlew bundleRelease
```

## Output AAB Location
```
android/app/build/outputs/bundle/release/app-release.aab
```

## Important Notes
- `getMainComponentName()` in MainActivity.kt returns `"scanner"` — this matches `AppRegistry.registerComponent` in JS and must NOT change regardless of package name.
- Keystore (`android/app/my-release-key.jks`) already exists with signing config in build.gradle.
- Version: versionCode 12, versionName "1.0.12".
- Backend proxy: `https://tixmojo.com/api-scanner` → Apache → `http://127.0.0.1:9920/api` → MongoDB Node.js backend.
