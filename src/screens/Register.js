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
  Alert
} from 'react-native';
import axios from 'axios';
import { useNavigation } from '@react-navigation/native';

const Register = () => {
  const navigation = useNavigation();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showLoading, setShowLoading] = useState(false);

  const register = async () => {
    if (name.trim() === '' || email.trim() === '' || password.trim() === '') {
      Alert.alert('Error', 'All fields are required!');
      return;
    }

    setShowLoading(true);

    try {
      const response = await axios.post('http://10.0.2.2:3000/register', {
        name: name.trim(),
        email: email.trim(),
        password: password.trim()
      });

      setShowLoading(false);

      // If registration is successful
      if (response.data.userId) {
        Alert.alert('Success', 'Registration Successful');
        navigation.navigate('Login');
      }
    } catch (error) {
      setShowLoading(false);
      Alert.alert('Error', error.response?.data?.error || 'Registration failed. Try again.');
    }
  };

  return (
    <ImageBackground style={styles.image} source={require('../../assets/img.jpg')}>
      <View style={styles.container}>
        <Text style={styles.title}>Register</Text>
        <View style={styles.formContainer}>
          <TextInput
            name="name"
            value={name}
            onChangeText={setName}
            placeholder="Enter your Name"
            placeholderTextColor="white"
            style={styles.inputText}
          />
          <TextInput
            name="email"
            value={email}
            onChangeText={setEmail}
            placeholder="Enter your Email"
            placeholderTextColor="white"
            style={styles.inputText}
          />
          <TextInput
            name="password"
            value={password}
            onChangeText={setPassword}
            placeholder="Enter your password"
            placeholderTextColor="white"
            secureTextEntry={true}
            style={styles.inputText}
          />
          <TouchableOpacity style={styles.btn} onPress={register}>
            <Text style={styles.btntxt}>Sign Up</Text>
          </TouchableOpacity>
          <Text style={styles.signup} onPress={() => navigation.navigate('Login')}>
            Already have an account? Click here to Login
          </Text>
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

export default Register;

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
    alignContent: 'center',
    justifyContent: 'center',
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
    alignContent: 'center',
    justifyContent: 'center',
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
    fontSize: 30,
    fontWeight: '800',
    borderRadius: 10,
    padding: 12,
    width: '90%',
    alignContent: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    flexDirection: 'row',
    backgroundColor: 'rgba(6, 5, 92, 0.712)',
  },
  btntxt: {
    fontSize: 30,
    fontWeight: '800',
    color: '#fff',
  },
  activity: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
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
