import React, { useEffect, useState, useLayoutEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
  TextInput,
} from 'react-native';
import axios from 'axios';
import NetInfo from '@react-native-community/netinfo';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation, useRoute } from '@react-navigation/native';
import { API_URL } from '../config'; // adjust path if needed
const capitalize = (str) => {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
};

const Buyerinfo = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { event_id, username } = route.params;

  const [buyers, setBuyers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isConnected, setIsConnected] = useState(true);

  const userName = capitalize(username) || 'Scanner';
  // const API_URL = 'https://tixmojo.com/api';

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
          <Text style={{ color: 'white', fontWeight: 'bold', marginRight: 15 }}>Logout</Text>
        </TouchableOpacity>
      ),
    });
  }, [navigation, userName]);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      setIsConnected(state.isConnected);
      if (state.isConnected) {
        syncOfflineManualEntries();
        fetchBuyerInfo(); // refresh buyer list when back online
      }
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const delayDebounce = setTimeout(() => {
      fetchBuyerInfo();
    }, 1000);
    return () => clearTimeout(delayDebounce);
  }, [searchTerm]);

  const fetchBuyerInfo = async () => {
    setLoading(true);
    try {
      const endpoint = searchTerm.trim()
        ? `${API_URL}/search-buyers?event_id=${event_id}&keyword=${encodeURIComponent(searchTerm)}`
        : `${API_URL}/buyers?event_id=${event_id}`;
      const response = await axios.get(endpoint);
      setBuyers(response.data || []);
    } catch (error) {
      console.error('Error fetching buyer info:', error.message);
    } finally {
      setLoading(false);
    }
  };

  const saveOfflineManualEntry = async (entry) => {
    try {
      const stored = await AsyncStorage.getItem('offline_manual_entries');
      const entries = stored ? JSON.parse(stored) : [];
      entries.push(entry);
      await AsyncStorage.setItem('offline_manual_entries', JSON.stringify(entries));
      Alert.alert('Offline Mode', 'Saved locally. Will sync when online.');
    } catch (err) {
      console.error('Error saving offline entry:', err.message);
    }
  };

  const syncOfflineManualEntries = async () => {
    try {
      const stored = await AsyncStorage.getItem('offline_manual_entries');
      if (stored) {
        const entries = JSON.parse(stored);
        const remaining = [];

        for (const entry of entries) {
          try {
            await axios.post(`${API_URL}/manual-entry`, entry, {
              headers: { 'Content-Type': 'application/json' },
            });
          } catch (err) {
            console.log(`Sync failed for barcode ${entry.barcode}:`, err.message);
            remaining.push(entry);
          }
        }

        if (remaining.length > 0) {
          await AsyncStorage.setItem('offline_manual_entries', JSON.stringify(remaining));
        } else {
          await AsyncStorage.removeItem('offline_manual_entries');
        }

        fetchBuyerInfo(); // reload updated data after sync
      }
    } catch (err) {
      console.error('Sync error:', err.message);
    }
  };

  const handleManualEntry = async (barcode, currentStatus) => {
    const action = currentStatus === 1 ? 'checkout' : 'checkin';
    const entry = { event_id, barcode, action };

    if (!isConnected) {
      await saveOfflineManualEntry(entry);
      return;
    }

    try {
      const response = await axios.post(`${API_URL}/manual-entry`, entry, {
        headers: { 'Content-Type': 'application/json' },
      });
      const res = response.data;
      Alert.alert(res.status === 'success' ? 'Success' : 'Info', res.message);
      fetchBuyerInfo(); // Refresh after update
    } catch (error) {
      console.error('Manual entry error:', error.message);
      Alert.alert('Error', 'Failed to process manual check-in/out.');
    }
  };

  const renderBuyerItem = ({ item }) => {
    const isScanned = item.scan_status === 1;

    return (
      <View style={styles.buyerCard}>
        <Text style={styles.buyerText}>Name: {item.buyer_names}</Text>
        <Text style={styles.buyerText}>Email: {item.emails}</Text>
        {/* <Text style={styles.buyerText}>Phone: {item.phone_numbers}</Text> */}

        {/* Legacy fields - commented out but kept for future use */}
        {/* {item.fan_zone_names ? (
          <Text style={styles.buyerText}>Fan Zone: {item.fan_zone_names}</Text>
        ) : (
          <>
            <Text style={styles.buyerText}>Entry Point: {item.entry_point || '-'}</Text>
            <Text style={styles.buyerText}>Row Name: {item.row_name || '-'}</Text>
            <Text style={styles.buyerText}>Place Name: {item.place_name || '-'}</Text>
          </>
        )} */}

        <Text style={styles.buyerText}>QR Code: {item.barcode}</Text>

        <TouchableOpacity
          style={[
            styles.manualEntryButton,
            { backgroundColor: isScanned ? '#dc3545' : '#28a745' },
          ]}
          onPress={() => handleManualEntry(item.barcode, item.scan_status)}
        >
          <Text style={styles.manualEntryText}>
            {isScanned ? 'Manual Check Out' : 'Manual Check In'}
          </Text>
        </TouchableOpacity>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color="#0000ff" />
        <Text>Loading buyer info...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Buyer Info</Text>
      <TextInput
        style={styles.searchBox}
        placeholder="Search by name, email, phone..."
        value={searchTerm}
        onChangeText={(text) => setSearchTerm(text)}
      />
      <FlatList
        data={buyers}
        renderItem={renderBuyerItem}
        keyExtractor={(item, index) => index.toString()}
        contentContainerStyle={{ paddingBottom: 20 }}
        refreshing={loading}
        onRefresh={fetchBuyerInfo}
      />
      <TouchableOpacity
        style={styles.scanButton}
        onPress={() => navigation.navigate('ScannerScreen', { event_id, username })}
      >
        <Text style={styles.scanButtonText}>SCAN QR CODE</Text>
      </TouchableOpacity>
    </View>
  );
};

export default Buyerinfo;

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 30, paddingHorizontal: 16, backgroundColor: '#f8f8f8' },
  header: { fontSize: 23, fontWeight: 'bold', marginBottom: 12, alignSelf: 'center' },
  searchBox: {
    borderColor: '#ccc',
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    marginBottom: 15,
    backgroundColor: '#fff',
  },
  buyerCard: {
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 10,
    marginBottom: 10,
    elevation: 2,
  },
  buyerText: { fontSize: 14, color: '#333', marginBottom: 4 },
  manualEntryButton: {
    padding: 10,
    marginTop: 10,
    borderRadius: 5,
    alignItems: 'center',
  },
  manualEntryText: { color: 'white', fontWeight: 'bold' },
  loaderContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scanButton: {
    backgroundColor: '#1e90ff',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 10,
  },
  scanButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
