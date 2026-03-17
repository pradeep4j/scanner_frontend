import React, { useState, useEffect, useLayoutEffect, useRef, useCallback, useMemo } from 'react';
import { View, Alert, StyleSheet, TouchableOpacity, Text, Linking, AppState, ImageBackground } from 'react-native';
import { useNavigation, useRoute, useIsFocused } from '@react-navigation/native';
import {
  Camera,
  useCameraDevice,
  useCodeScanner,
  useCameraPermission,
  useCameraFormat,
} from 'react-native-vision-camera';
import axios from 'axios';
import NetInfo from '@react-native-community/netinfo';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '../config';

const capitalize = (str) => {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
};

/**
 * ✅ Extract ticket code from scanned QR code:
 * - If QR contains JSON => use ticketCode (best) OR ticketId
 * - If QR contains a URL => take last path segment
 * - Else => raw value
 */
const extractTicketCodeFromQR = (raw) => {
  const value = (raw || '').trim();
  if (!value) return '';

  // If looks like JSON
  if (value.startsWith('{') && value.endsWith('}')) {
    try {
      const obj = JSON.parse(value);
      // Prefer ticketCode (UUID)
      if (obj.ticketCode) return String(obj.ticketCode).trim();
      if (obj.ticketId) return String(obj.ticketId).trim();

      // If there is a checkInUrl, extract last segment
      if (obj.checkInUrl && typeof obj.checkInUrl === 'string') {
        const url = obj.checkInUrl.trim();
        const parts = url.split('?')[0].split('/').filter(Boolean);
        return parts[parts.length - 1] || value;
      }

      // fallback
      return value;
    } catch (e) {
      // Not valid JSON, fall through
    }
  }

  // If looks like URL
  if (value.startsWith('http://') || value.startsWith('https://')) {
    const parts = value.split('?')[0].split('/').filter(Boolean);
    return parts[parts.length - 1] || value;
  }

  return value;
};

const ScannerScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const isFocused = useIsFocused();

  const { event_id, username } = route.params || {};
  const userName = capitalize(username) || 'Scanner';

  const SERVER_URL = `${API_URL}/scan-barcode`;

  const [torchOn, setTorchOn] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [statusType, setStatusType] = useState('success');

  // Locks to prevent duplicate scans
  const isProcessingRef = useRef(false);
  const lastScannedRef = useRef({ value: null, ts: 0 });

  // App state
  const [appState, setAppState] = useState(AppState.currentState);

  const { hasPermission, requestPermission } = useCameraPermission();

  // ✅ Back camera
  const device = useCameraDevice('back');

  /**
   * ✅ High-quality format for dense QRs (JSON)
   * Try 4K first; if not supported it falls back to best match.
   */
  const format = useCameraFormat(device, [
    { videoResolution: { width: 3840, height: 2160 } }, // Prefer 4K (if available)
    { fps: 30 },
  ]);

  /**
   * ✅ Important: neutralZoom prevents “ultra-wide” feeling on some devices.
   * Ultra-wide makes QR tiny and MLKit struggles.
   */
  const initialZoom = useMemo(() => {
    return device?.neutralZoom ?? 1;
  }, [device]);

  const cameraActive = useMemo(() => {
    return isFocused && appState === 'active' && !!hasPermission;
  }, [isFocused, appState, hasPermission]);

  useLayoutEffect(() => {
    navigation.setOptions({
      title: userName,
      headerStyle: { backgroundColor: '#0D6EFD' },
      headerTitleStyle: { color: 'white', fontWeight: 'bold' },
      headerTintColor: 'white',
      headerRight: () => (
        <TouchableOpacity onPress={async () => {
          await AsyncStorage.removeItem('@user_session');
          navigation.replace('Login');
        }}>
          <Text style={{ color: 'white', fontWeight: 'bold', marginRight: 15 }}>
            Logout
          </Text>
        </TouchableOpacity>
      ),
    });
  }, [navigation, userName]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => setAppState(next));
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!hasPermission) {
      (async () => {
        const status = await requestPermission();
        if (status !== 'granted') {
          Alert.alert(
            'Camera Permission Required',
            'Go to settings and enable camera access.',
            [{ text: 'Open Settings', onPress: () => Linking.openSettings() }]
          );
        }
      })();
    }
  }, [hasPermission, requestPermission]);

  const showStatus = useCallback((type, message, ms = 2500) => {
    setStatusType(type);
    setStatusMessage(message);
    setTimeout(() => setStatusMessage(''), ms);
  }, []);

  const saveScanOffline = useCallback(async (barcode, eid) => {
    const existing = await AsyncStorage.getItem('offline_scans');
    const scans = existing ? JSON.parse(existing) : [];

    const alreadyExists = scans.some((s) => s.barcode === barcode && s.event_id === eid);
    if (alreadyExists) {
      showStatus('warning', 'Already saved offline.', 2000);
      return;
    }

    scans.push({ barcode, event_id: eid, timestamp: Date.now() });
    await AsyncStorage.setItem('offline_scans', JSON.stringify(scans));
    showStatus('warning', 'Offline: saved locally. Will sync when online.', 2500);
  }, [showStatus]);

  const syncScans = useCallback(async () => {
    try {
      const connection = await NetInfo.fetch();
      if (!connection.isConnected) return;

      const data = await AsyncStorage.getItem('offline_scans');
      if (!data) return;

      const scans = JSON.parse(data);
      const remaining = [];

      for (const scan of scans) {
        try {
          await axios.post(SERVER_URL, scan);
        } catch (err) {
          remaining.push(scan);
        }
      }

      if (remaining.length > 0) {
        await AsyncStorage.setItem('offline_scans', JSON.stringify(remaining));
      } else {
        await AsyncStorage.removeItem('offline_scans');
      }
    } catch (err) {
      // silent
    }
  }, [SERVER_URL]);

  useEffect(() => {
    const interval = setInterval(syncScans, 10000);
    return () => clearInterval(interval);
  }, [syncScans]);

  const processScan = useCallback(
    async (ticketCode) => {
      if (!ticketCode || !event_id) {
        showStatus('error', 'Missing QR code data or event id.', 2500);
        return;
      }

      try {
        const connection = await NetInfo.fetch();

        if (!connection.isConnected) {
          await saveScanOffline(ticketCode, event_id);
          return;
        }

        // API expects 'barcode' field name for compatibility
        const response = await axios.post(SERVER_URL, { barcode: ticketCode, event_id });
        const res = response.data;

        const type = res.status || 'success';

        if (type === 'error' || type === 'warning') {
          showStatus(type, res.message || 'Scan blocked', 2500);
          return;
        }

        let fullMessage = res.message || 'SUCCESS';

        if (res.buyer) {
          // QR Code (ticketCode UUID)
          fullMessage += `\n\nQR Code: ${res.buyer.barcode || ticketCode}`;

          // Holder Name
          fullMessage += `\nName: ${res.buyer.holderName || ''}`;

          // Ticket Types (bulleted if multiple)
          if (res.buyer.ticketTypes && res.buyer.ticketTypes.length > 0) {
            if (res.buyer.ticketTypes.length === 1) {
              fullMessage += `\nTicket: ${res.buyer.ticketTypes[0]}`;
            } else {
              fullMessage += `\nTickets:`;
              res.buyer.ticketTypes.forEach(tt => {
                fullMessage += `\n  • ${tt}`;
              });
            }
          }

          // Venue
          // if (res.buyer.venue) {
          //   fullMessage += `\nVenue: ${res.buyer.venue}`;
          // }

          // Legacy fields - commented out but kept for future use
          // if (res.buyer.fan_zone_name) {
          //   fullMessage += `\nFan Zone: ${res.buyer.fan_zone_name}`;
          // }
          // fullMessage += `\nRow: ${res.buyer.row_name || ''}`;
          // fullMessage += `\nPlace: ${res.buyer.place_name || ''}`;
          // fullMessage += `\nEntry: ${res.buyer.entry_point || ''}`;
        } else {
          fullMessage += `\n\nQR Code scanned successfully`;
        }

        showStatus('success', fullMessage, 5000);
      } catch (err) {
        await saveScanOffline(ticketCode, event_id);
        showStatus('error', 'Could not verify. Saved offline.', 2500);
      }
    },
    [event_id, SERVER_URL, saveScanOffline, showStatus]
  );

  const codeScanner = useCodeScanner({
    codeTypes: ['qr'],
    onCodeScanned: async (codes) => {
      if (!codes?.length) return;

      // Prefer QR code that actually has value
      const best = codes.find(c => (c?.value || '').trim().length > 0) || codes[0];
      const raw = (best?.value || '').trim();
      if (!raw) return;

      // Extract ticket code from QR JSON/URL/raw
      const ticketCode = extractTicketCodeFromQR(raw);
      if (!ticketCode) return;

      // prevent duplicate
      if (isProcessingRef.current) return;

      const now = Date.now();
      if (lastScannedRef.current.value === ticketCode && now - lastScannedRef.current.ts < 1500) {
        return;
      }
      lastScannedRef.current = { value: ticketCode, ts: now };

      isProcessingRef.current = true;

      try {
        await processScan(ticketCode);
      } finally {
        setTimeout(() => {
          isProcessingRef.current = false;
        }, 900);
      }
    },
  });

  if (!hasPermission || !device) {
    return (
      <ImageBackground
        style={styles.backgroundImage}
        source={require('../../assets/bg_modern.jpg')}
        resizeMode="cover"
      >
        <View style={styles.overlay}>
          <View style={styles.permissionCard}>
            <Text style={styles.permissionIcon}>📷</Text>
            <Text style={styles.permissionTitle}>Camera Access Required</Text>
            <Text style={styles.permissionText}>
              Please grant camera permission to scan QR codes
            </Text>
            <TouchableOpacity
              style={styles.permissionButton}
              onPress={() => Linking.openSettings()}
            >
              <Text style={styles.permissionButtonText}>Open Settings</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ImageBackground>
    );
  }

  const getStatusStyle = (type) => {
    switch (type) {
      case 'warning':
        return { backgroundColor: '#E4A11B' };
      case 'error':
        return { backgroundColor: '#DC3545' };
      case 'success':
      default:
        return { backgroundColor: '#198754' };
    }
  };

  return (
    <View style={styles.container}>
      <Camera
        style={StyleSheet.absoluteFill}
        device={device}
        isActive={cameraActive}
        torch={torchOn ? 'on' : 'off'}
        codeScanner={codeScanner}
        enableZoomGesture={true}
        zoom={initialZoom}
        format={format}
        pixelFormat="yuv"
        onError={(error) => console.log('Camera Error:', error.code, error.message)}
      />

      {/* Bigger scan box helps dense QR */}
      <View style={styles.scanBoxWrap}>
        <View style={styles.scanBox} />
        {/* <Text style={styles.scanHint}>Align QR inside box (move closer if JSON QR)</Text> */}
      </View>

      <View style={styles.controls}>
        <TouchableOpacity style={styles.flashButton} onPress={() => setTorchOn((v) => !v)}>
          <Text style={styles.flashText}>{torchOn ? 'Flash OFF' : 'Flash ON'}</Text>
        </TouchableOpacity>
      </View>

      {statusMessage !== '' && (
        <View style={[styles.statusOverlay, getStatusStyle(statusType)]}>
          <Text style={styles.statusText}>{statusMessage}</Text>
        </View>
      )}
    </View>
  );
};

export default ScannerScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  // Modern ImageBackground styles
  backgroundImage: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  permissionCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 24,
    padding: 32,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 15,
    maxWidth: 320,
  },
  permissionIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  permissionTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1a1a2e',
    marginBottom: 12,
    textAlign: 'center',
  },
  permissionText: {
    fontSize: 15,
    color: '#666',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  permissionButton: {
    backgroundColor: '#0D6EFD',
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 12,
    shadowColor: '#0D6EFD',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  permissionButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },

  controls: {
    position: 'absolute',
    bottom: 40,
    alignSelf: 'center',
    alignItems: 'center',
  },
  flashButton: {
    backgroundColor: 'rgba(0,0,0,0.75)',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
  },
  flashText: { color: 'white', fontSize: 16, fontWeight: '700' },

  scanBoxWrap: {
    position: 'absolute',
    top: 120,
    left: 0,
    right: 0,
    alignItems: 'center',
  },

  // ✅ Larger box = easier for dense QR
  scanBox: {
    width: 300,
    height: 300,
    borderRadius: 16,
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.92)',
    backgroundColor: 'rgba(0,0,0,0.05)',
  },
  scanHint: {
    marginTop: 10,
    color: 'white',
    fontWeight: '700',
    backgroundColor: 'rgba(0,0,0,0.45)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },

  statusOverlay: {
    position: 'absolute',
    bottom: 240,
    left: 20,
    right: 20,
    paddingVertical: 18,
    paddingHorizontal: 18,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 150,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  statusText: {
    color: 'white',
    fontWeight: '800',
    fontSize: 16,
    textAlign: 'center',
  },
});
