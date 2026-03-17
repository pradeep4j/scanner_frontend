# Context: Scanner APK Fixes & Persistent Login — 2026-02-12

## Overview
Multiple issues were identified and fixed in the TixMojo QR Scanner APK and its backend during this session.

---

## Issue 1: APK Was Hitting MySQL Backend Instead of MongoDB

### Root Cause
A stale `android/app/src/main/assets/index.android.bundle` contained a hardcoded URL `https://tixmojo.com/api` (MySQL/Production). When `./gradlew assembleDebug` ran, React Native's Gradle plugin **skips JS bundling for debug variants by default** and reused this stale bundle.

### Fix
**File:** `android/app/build.gradle`
- Added `debuggableVariants = []` inside the `react {}` block
- This forces Gradle to bundle fresh JS for debug builds (same as release)
- Release/AAB builds for Play Store are NOT affected

### Revert
In `android/app/build.gradle`, remove these 3 lines from the `react {}` block:
```gradle
    // Force JS bundling for debug builds (so standalone debug APKs work without Metro)
    // Release/AAB builds already bundle JS by default — this does NOT affect them
    debuggableVariants = []
```

---

## Issue 2: "Unable to Load Script" Red Screen After `./gradlew clean`

### Root Cause
After `./gradlew clean` deleted the stale bundle, `assembleDebug` still skipped bundling (debug default behavior), so the APK shipped with no JS at all.

### Fix
Same as Issue 1 — `debuggableVariants = []` ensures JS is always bundled.

---

## Issue 3: Login Failed — "Invalid credentials or inactive user"

### Root Cause
The scan user "pradeep" was created via the **local** web dashboard (`localhost:5174`) which wrote to the **local** MongoDB. But the APK hits `147.79.70.30:9920` (server), and the scanner backend on the server reads from the **server's** MongoDB where the scan user didn't exist.

### Fix
Create the scan user on the **server** via the production web dashboard at `https://147.79.70.30.nip.io:8443` or via MongoDB shell on the server. No code change needed.

---

## Issue 4: Some Event Images Not Showing

### Root Cause
Two issues:
1. Some events simply don't have `media.coverImage` in MongoDB (expected — no bug)
2. Scanner backend `.env` had `IMAGE_BASE_URL=http://147.79.70.30` (missing port `:8777`). The main MERN backend serves images on port 8777, so relative path images resolved to port 80 which doesn't serve uploads.

### Fix (Server-side .env)
Change on server at `/var/www/tixmojo_mongo_backend_MERN_scanner/.env`:
```
IMAGE_BASE_URL=http://147.79.70.30:8777
```
Then restart the scanner backend. No code change, no APK rebuild needed.

### Revert
Change `IMAGE_BASE_URL` back to `http://147.79.70.30` in the server `.env`.

---

## Issue 5: Persistent Login Session (User Must Stay Logged In)

### Problem
When the scanner APK was closed and reopened, the user was forced to login again every time. Login session data (`userId`, `name`, `organizer_id`) was only stored in React Navigation route params, which are lost when the app is killed.

### Solution
Use `@react-native-async-storage/async-storage` (already installed) to persist the login session:
1. **On login success** — save user data to AsyncStorage key `@user_session`
2. **On app launch (Splash)** — check AsyncStorage for saved session, skip login if found
3. **On logout** — clear `@user_session` from AsyncStorage, then navigate to Login

### Files Changed

#### `src/screens/Splash.js`
- Added `AsyncStorage` import
- Replaced hardcoded `navigation.navigate('Login')` with session check
- If `@user_session` exists → parse JSON → navigate to `Event` with saved user
- If not → navigate to `Login`

#### `src/screens/Login.js`
- Added `AsyncStorage` import
- After successful login response, saves `response.data` to `@user_session` before navigating

#### `src/screens/Event.js`
- Added `AsyncStorage` import
- Logout button now calls `AsyncStorage.removeItem('@user_session')` before `navigation.replace('Login')`

#### `src/screens/ScannerScreen.js`
- Logout button now calls `AsyncStorage.removeItem('@user_session')` before `navigation.replace('Login')`

#### `src/screens/Buyerinfo.js`
- Logout button now calls `AsyncStorage.removeItem('@user_session')` before `navigation.replace('Login')`

### AsyncStorage Key
- Key: `@user_session`
- Value: JSON string of `{ message, userId, name, organizer_id }`

### Revert Instructions

#### Revert `src/screens/Splash.js`
Replace entire file content with:
```jsx
import {View, Text, StyleSheet} from 'react-native';
import React, {useEffect} from 'react';
import {useNavigation} from '@react-navigation/native';

const Splash = () => {
  const navigation = useNavigation();
  const logins = () => {
    navigation.navigate('Login');
  };
  useEffect(() => {
    setTimeout(() => {
      logins();
    }, 3000);
  }, []);

  return (
    <View style={styles.container}>
      {/* <Text style={styles.logo}>Register</Text> */}
      <Text style={styles.title}> Tixmojo QR code Scanner!</Text>
    </View>
  );
};

export default Splash;
const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logo: {
    fontSize: 30,
    fontWeight: '800',
    color: '#ad1b02',
    alignItems: 'center',
    alignSelf: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: 'red',
  },
});
```

#### Revert `src/screens/Login.js`
1. Remove `import AsyncStorage from '@react-native-async-storage/async-storage';`
2. Replace the setTimeout callback in handleLogin:
```jsx
// Change this:
setTimeout(async () => {
  setShowLoading(false);
  if (response.data.userId) {
    await AsyncStorage.setItem('@user_session', JSON.stringify(response.data));
    navigation.replace('Event', { user: response.data });
  } else {
    Alert.alert('Login Failed', 'Invalid credentials or server issue.');
  }
}, remainingTime);

// Back to:
setTimeout(() => {
  setShowLoading(false);
  if (response.data.userId) {
    navigation.replace('Event', { user: response.data });
  } else {
    Alert.alert('Login Failed', 'Invalid credentials or server issue.');
  }
}, remainingTime);
```

#### Revert `src/screens/Event.js`, `ScannerScreen.js`, `Buyerinfo.js`
1. Remove `import AsyncStorage from '@react-native-async-storage/async-storage';`
2. Replace all logout handlers:
```jsx
// Change this:
onPress={async () => {
  await AsyncStorage.removeItem('@user_session');
  navigation.replace('Login');
}}

// Back to:
onPress={() => navigation.replace('Login')}
```

#### Revert `android/app/build.gradle`
Remove these 3 lines from the `react {}` block:
```gradle
    // Force JS bundling for debug builds (so standalone debug APKs work without Metro)
    // Release/AAB builds already bundle JS by default — this does NOT affect them
    debuggableVariants = []
```

---

## Pending (Not Yet Implemented)

### Organizer Event Filtering
Scanner backend `/api/events` currently returns ALL published events. Should filter by `organizer_id` so each scan user only sees their organizer's events.
- **Backend:** `server.js` — add `organizer_id` query param to `/api/events`
- **Frontend:** `Event.js` — pass `organizer_id` from login response when fetching events

---

## Full File Change Summary

| File | Change | Type |
|------|--------|------|
| `android/app/build.gradle` | Added `debuggableVariants = []` | Build config |
| `src/screens/Splash.js` | Session check on app launch | Frontend |
| `src/screens/Login.js` | Save session to AsyncStorage | Frontend |
| `src/screens/Event.js` | Clear session on logout | Frontend |
| `src/screens/ScannerScreen.js` | Clear session on logout | Frontend |
| `src/screens/Buyerinfo.js` | Clear session on logout | Frontend |
| Server `.env` | `IMAGE_BASE_URL` add `:8777` | Server config (manual) |

## Rebuild APK
```bash
cd /mnt/d/newscan/scanner/android
./gradlew clean && ./gradlew assembleDebug --no-daemon --max-workers=2
```
