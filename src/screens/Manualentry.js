// Manualentry.js
import React, { useEffect, useState, useLayoutEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import axios from 'axios';
import { useNavigation, useRoute } from '@react-navigation/native';
import { API_URL } from '../config';

const ManualEntry = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { event_id, booking_code, username } = route.params;

  const [ticketDetails, setTicketDetails] = useState(null);
  const [loading, setLoading] = useState(true);

  useLayoutEffect(() => {
    navigation.setOptions({
      title: username || 'Ticket Details',
      headerStyle: {
        backgroundColor: '#0D6EFD',
      },
      headerTitleStyle: {
        color: 'white',
        fontWeight: 'bold',
      },
      headerTintColor: 'white',
    });
  }, [navigation, username]);

  useEffect(() => {
    fetchDetails();
  }, []);

  const fetchDetails = async () => {
    try {
      const response = await axios.get(`${API_URL}/ticket-details?event_id=${event_id}&booking_code=${booking_code}`);
      setTicketDetails(response.data);
    } catch (error) {
      console.error('Failed to fetch ticket details:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCheckIn = async () => {
    // Example check-in logic
    alert('Check-in functionality not implemented yet');
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#0D6EFD" />
        <Text>Loading Ticket Info...</Text>
      </View>
    );
  }

  if (!ticketDetails) {
    return (
      <View style={styles.centered}>
        <Text>No ticket data available.</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>{ticketDetails.event_name}</Text>
        <Text style={styles.label}>Reg Number</Text>
        <Text style={styles.value}>{booking_code}</Text>

        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Ticket Details</Text>
          <Text style={styles.label}>Fan Zone</Text>
          <Text style={styles.value}>{ticketDetails.fan_zone_name}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Buyer Info</Text>
          <Text style={styles.label}>Name</Text>
          <Text style={styles.value}>{ticketDetails.name}</Text>
          <Text style={styles.label}>Email</Text>
          <Text style={styles.value}>{ticketDetails.email || 'N/A'}</Text>
          <Text style={styles.label}>Phone</Text>
          <Text style={styles.value}>{ticketDetails.tel || 'N/A'}</Text>
        </View>
      </View>

      <TouchableOpacity style={styles.checkInButton} onPress={handleCheckIn}>
        <Text style={styles.checkInText}>Check in</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

export default ManualEntry;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f4f4f4',
    padding: 16,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 12,
    marginBottom: 16,
    elevation: 3,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  section: {
    marginTop: 16,
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 6,
    color: '#0D6EFD',
  },
  label: {
    fontSize: 14,
    color: '#555',
  },
  value: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 8,
  },
  checkInButton: {
    backgroundColor: '#28a745',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  checkInText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
});