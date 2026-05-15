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
  Pressable,
  Modal,
  FlatList,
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
  const [showPassword, setShowPassword] = useState(false);

  // Organizer selection state
  const [showOrgPicker, setShowOrgPicker] = useState(false);
  const [organizerList, setOrganizerList] = useState([]);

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

  const handleLogin = async (selectedOrganizerId = null) => {
    if (login.trim() === '' || password.trim() === '') {
      Alert.alert('Error', 'All fields are required!');
      return;
    }

    setShowLoading(true);
    const startTime = Date.now();

    try {
      const payload = {
        login: login.trim(),
        password: password.trim(),
      };
      if (selectedOrganizerId) {
        payload.organizer_id = selectedOrganizerId;
      }

      const response = await axios.post(`${API_URL}/login`, payload);

      const elapsed = Date.now() - startTime;
      const remainingTime = Math.max(0, 5000 - elapsed);

      // Check if backend asks for organizer selection
      if (response.data.status === 'select_organizer') {
        setShowLoading(false);
        setOrganizerList(response.data.organizers || []);
        setShowOrgPicker(true);
        return;
      }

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

  const handleOrganizerSelect = (organizer) => {
    setShowOrgPicker(false);
    setOrganizerList([]);
    handleLogin(organizer.id);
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
          <TouchableOpacity style={styles.btn} onPress={() => handleLogin()}>
            <Text style={styles.btntxt}>Login</Text>
          </TouchableOpacity>
        </View>
        {showLoading && (
          <View style={styles.activity}>
            <ActivityIndicator size="large" color="#0000ff" />
          </View>
        )}

        {/* Organizer Selection Modal */}
        <Modal
          visible={showOrgPicker}
          transparent={true}
          animationType="slide"
          onRequestClose={() => setShowOrgPicker(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Select Organization</Text>
              <Text style={styles.modalSubtitle}>
                Multiple organizations found. Please select yours:
              </Text>
              <FlatList
                data={organizerList}
                keyExtractor={(item) => item.id.toString()}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={styles.orgItem}
                    onPress={() => handleOrganizerSelect(item)}
                  >
                    <Text style={styles.orgName}>{item.name}</Text>
                  </TouchableOpacity>
                )}
                style={styles.orgList}
              />
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setShowOrgPicker(false)}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#1a1a2e',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxHeight: '60%',
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 8,
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#aaa',
    textAlign: 'center',
    marginBottom: 20,
  },
  orgList: {
    maxHeight: 300,
  },
  orgItem: {
    backgroundColor: 'rgba(13, 110, 253, 0.3)',
    borderRadius: 10,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(13, 110, 253, 0.5)',
  },
  orgName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
    textAlign: 'center',
  },
  cancelBtn: {
    marginTop: 16,
    padding: 12,
    alignItems: 'center',
  },
  cancelBtnText: {
    fontSize: 16,
    color: '#aaa',
    fontWeight: '600',
  },
});
