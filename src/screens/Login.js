import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ImageBackground,
  ActivityIndicator,
  StyleSheet,
  Dimensions,
  Alert,
} from 'react-native';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import { API_URL } from '../config'; // adjust path if needed
const Login = () => {
  const navigation = useNavigation();
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [showLoading, setShowLoading] = useState(false);

  // const API_URL = 'https://tixmojo.com/api';

  const extractErrorMessage = (error) => {
    if (error.response && error.response.data) {
      const data = error.response.data;
      if (typeof data === 'string') return data;
      return data.error || JSON.stringify(data);
    } else if (error.request) {
      return 'No response from server: ' + error.message;
    } else {
      return 'Request setup error: ' + error.message;
    }
  };

  const handleLogin = async () => {
    if (login.trim() === '' || password.trim() === '') {
      Alert.alert('Error', 'All fields are required!');
      return;
    }

    // console.log('=== LOGIN DEBUG ===');
    // console.log('API_URL:', API_URL);
    // console.log('Full URL:', `${API_URL}/login`);
    // console.log('Login:', login.trim());

    setShowLoading(true);
    const startTime = Date.now();

    try {
      const response = await axios.post(`${API_URL}/login`, {
        login: login.trim(),
        password: password.trim(),
      });

      const elapsed = Date.now() - startTime;
      const remainingTime = Math.max(0, 5000 - elapsed); // Minimum 5s load screen

      setTimeout(async () => {
        setShowLoading(false);
        if (response.data.userId) {
          await AsyncStorage.setItem('@user_session', JSON.stringify(response.data));
          navigation.replace('Event', { user: response.data });
        } else {
          Alert.alert('Login Failed', 'Invalid credentials or server issue.');
        }
      }, remainingTime);
    } catch (error) {
      const errorMsg = extractErrorMessage(error);
      const elapsed = Date.now() - startTime;
      const remainingTime = Math.max(0, 5000 - elapsed);

      setTimeout(() => {
        setShowLoading(false);
        Alert.alert('Error', `Login failed: ${errorMsg}`);
      }, remainingTime);
    }
  };

  return (
    <ImageBackground style={styles.image} source={require('../../assets/img.jpg')}>
      <View style={styles.container}>
        <Text style={styles.title}>Login</Text>
        <View style={styles.formContainer}>
          <TextInput
            value={login}
            onChangeText={setLogin}
            placeholder="Enter your login"
            placeholderTextColor="white"
            style={styles.inputText}
          />
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder="Enter your password"
            placeholderTextColor="white"
            secureTextEntry={true}
            style={styles.inputText}
          />
          <TouchableOpacity style={styles.btn} onPress={handleLogin}>
            <Text style={styles.btntxt}>Login</Text>
          </TouchableOpacity>
        </View>
        {showLoading && (
          <View style={styles.activity}>
            <ActivityIndicator size="large" color="#0000ff" />
          </View>
        )}
      </View>
    </ImageBackground>
  );
};

export default Login;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    marginTop: 60,
    width: Dimensions.get('window').width,
    height: Dimensions.get('window').height,
    alignContent: 'center',
    justifyContent: 'center',
  },
  formContainer: {
    flex: 1,
  },
  title: {
    fontSize: 30,
    fontWeight: '800',
    padding: 12,
    color: '#fff',
    alignSelf: 'center',
  },
  inputText: {
    marginTop: 40,
    fontSize: 12,
    fontWeight: '800',
    color: '#fff',
    borderColor: '#fff',
    borderRadius: 10,
    borderWidth: 0.5,
    padding: 12,
    width: '90%',
    alignSelf: 'center',
    flexDirection: 'row',
  },
  image: {
    position: 'absolute',
    width: '100%',
    height: Dimensions.get('window').height,
    flex: 1,
    blurRadius: 1.5,
  },
  btn: {
    marginTop: 50,
    borderRadius: 10,
    padding: 8,
    width: '90%',
    alignSelf: 'center',
    backgroundColor: 'rgba(6, 5, 92, 0.712)',
  },
  btntxt: {
    fontSize: 30,
    fontWeight: '800',
    color: '#fff',
    textAlign: 'center',
  },
  activity: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  signup: {
    fontWeight: '400',
    fontSize: 18,
    color: '#fff',
    textDecorationLine: 'underline',
    alignSelf: 'center',
    marginTop: 30,
  },
});
