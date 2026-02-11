import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Login from './screens/Login';
import Event from './screens/Event';
import Buyerinfo from './screens/Buyerinfo';
import ScannerScreen from './screens/ScannerScreen'; // ✅ Import ScannerScreen
import Manualentry from './screens/Manualentry'; 
import Splash from './screens/Splash'; 
const AppNavigator = () => {
  const Stack = createNativeStackNavigator();

  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Splash"
        screenOptions={{
          headerStyle: { backgroundColor: '#0D6EFD' },
          headerTitleStyle: {
            color: 'white', // Sets header title color to white
            fontWeight: 'bold',
          },
        }}
      >
        <Stack.Screen
          name="Splash"
          component={Splash}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="Login"
          component={Login}
          options={{ headerShown: false }} // Hides header for login screen
        />
        <Stack.Screen name="Event" component={Event} />
        <Stack.Screen name="Buyerinfo" component={Buyerinfo} />
        <Stack.Screen name="Manualentry" component={Manualentry} />
        <Stack.Screen name="ScannerScreen" component={ScannerScreen} />
        {/* <Stack.Screen name="Detail" component={DetailScreen} /> */}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;
