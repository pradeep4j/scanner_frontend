import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,ImageBackground
} from 'react-native';
import auth from '@react-native-firebase/auth';
import {useNavigation} from '@react-navigation/native';
const Home = () => {
  const navigation = useNavigation();
  // Set an initializing state whilst Firebase connects
  const [initializing, setInitializing] = useState(true);
  const [user, setUser] = useState();
  // Handle user state changes
  const onAuthStateChanged = (user) => {
    setUser(user);
    console.log(user);
    if (initializing) setInitializing(false);
  };
  const logout = () => {
    auth()
      .signOut()
      .then(() => console.warn('User signed out successfully!'));
      navigation.navigate('Login');
  };
  useEffect(() => {
    const subscriber = auth().onAuthStateChanged(onAuthStateChanged);
    return subscriber; // unsubscribe on unmount
  }, []);

  if (initializing) return null;

  if (!user) {
    navigation.navigate('Login');
  }

  return (
    <ImageBackground
      style={styles.image}
      source={require('../../assets/img.jpg')}>
      <View style={styles.container}>
        <Text style={styles.title}>Welcome {user.email}</Text>
        <TouchableOpacity style={styles.btn} onPress={logout}>
          <Text style={styles.btntxt}>Logout</Text>
        </TouchableOpacity>
      </View>
    </ImageBackground>
  );
};

export default Home;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  title: {
    fontSize: 30,
    fontWeight: '800',
    marginTop: 150,
    padding: 12,
    color: '#fff',
    alignContent: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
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
});
