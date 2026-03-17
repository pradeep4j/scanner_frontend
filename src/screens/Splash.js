import {View, Text, StyleSheet} from 'react-native';
import React, {useEffect} from 'react';
import {useNavigation} from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const Splash = () => {
  const navigation = useNavigation();

  useEffect(() => {
    const checkSession = async () => {
      try {
        const savedUser = await AsyncStorage.getItem('@user_session');
        if (savedUser) {
          const user = JSON.parse(savedUser);
          navigation.replace('Event', { user });
        } else {
          navigation.replace('Login');
        }
      } catch (e) {
        navigation.replace('Login');
      }
    };

    setTimeout(checkSession, 2000);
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
