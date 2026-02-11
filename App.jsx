import React from 'react';
import { enableScreens } from 'react-native-screens';

enableScreens(); // ✅ Enable optimized native screens before using navigation

import AppNavigator from './src/AppNavigator';

const App = () => {
  return <AppNavigator />;
};

export default App;
