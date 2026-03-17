import React, { useEffect, useLayoutEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Alert,
} from 'react-native';
import FastImage from 'react-native-fast-image';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation, useRoute } from '@react-navigation/native';
import { API_URL } from '../config'; // adjust path if needed
const Event = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { user } = route.params;

  const capitalize = (str) => {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
  };

  const userName = capitalize(user?.name) || 'Scanner';

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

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
          <Text style={{ color: 'white', fontWeight: 'bold', marginRight: 15 }}>
            Logout
          </Text>
        </TouchableOpacity>
      ),
    });
  }, [navigation, userName]);

  useEffect(() => {
    const timeout = setTimeout(fetchEvents, 100);
    return () => clearTimeout(timeout);
  }, []);

  const fetchEvents = async () => {
    try {
      const response = await axios.get(`${API_URL}/events`);
      const sortedEvents = (response.data || []).sort((a, b) => a.date_from - b.date_from); // Ascending order
      setEvents(sortedEvents);
    } catch (error) {
      console.error('Error fetching events:', error);
      Alert.alert('Error', 'Failed to fetch events from server.');
    } finally {
      setLoading(false);
    }
  };

  const handleEventSelect = (event) => {
    navigation.navigate('Buyerinfo', {
      event_id: event.id,
      username: user.name,
    });
  };

  const renderEventItem = ({ item }) => {
    // Use img_src directly from backend (already full URL)
    const eventImage = item.img_src || null;

    // Format price with currency
    const formatPrice = () => {
      if (item.price_from === null && item.price_to === null) {
        return 'Price: TBA';
      }
      const currency = item.currency || 'AUD';
      if (item.price_from === item.price_to || item.price_to === null) {
        return `Price: ${item.price_from} ${currency}`;
      }
      return `Price: ${item.price_from} - ${item.price_to} ${currency}`;
    };

    // Show venue only once (hall_name and hall_adress are same)
    const venue = item.hall_name || item.hall_adress || '';

    return (
      <TouchableOpacity style={styles.eventCard} onPress={() => handleEventSelect(item)}>
        {eventImage && (
          <FastImage
            source={{ uri: eventImage, priority: FastImage.priority.normal }}
            style={styles.eventImage}
            resizeMode={FastImage.resizeMode.cover}
          />
        )}
        <Text style={styles.eventTitle}>{item.title}</Text>
        {venue ? <Text style={styles.eventInfo}>Venue: {venue}</Text> : null}
        <Text style={styles.eventInfo}>
          From: {item.event_start_time}
        </Text>
        <Text style={styles.eventInfo}>{formatPrice()}</Text>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color="#0000ff" />
        <Text style={{ color: '#000' }}>Loading events...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Select Event</Text>
      <FlatList
        data={events}
        extraData={events} // Ensures re-render when list updates
        renderItem={renderEventItem}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={{ paddingBottom: 20 }}
        refreshing={loading}
        onRefresh={fetchEvents}
        initialNumToRender={3}
        maxToRenderPerBatch={3}
        windowSize={5}
        removeClippedSubviews={true}
        getItemLayout={(data, index) => (
          { length: 270, offset: 270 * index, index }
        )}
      />
    </View>
  );
};

export default Event;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 30,
    paddingHorizontal: 16,
    backgroundColor: '#f0f0f0',
  },
  header: {
    fontSize: 23,
    fontWeight: 'bold',
    marginBottom: 10,
    marginTop: 0,
    alignSelf: 'center',
  },
  eventCard: {
    backgroundColor: '#fff',
    padding: 16,
    marginVertical: 8,
    borderRadius: 12,
    elevation: 2,
  },
  eventTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 4,
  },
  eventInfo: {
    fontSize: 14,
    color: '#333',
  },
  loaderContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eventImage: {
    width: '100%',
    aspectRatio: 3 / 2,
    borderRadius: 10,
    marginBottom: 10,
    backgroundColor: '#eee',
  },
});
