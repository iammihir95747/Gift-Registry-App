import React from 'react';
import { View, StyleSheet, Platform, StatusBar } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface ScreenWrapperProps {
  children: React.ReactNode;
}

export function ScreenWrapper({ children }: ScreenWrapperProps) {
  const insets = useSafeAreaInsets();
  
  return (
    <View style={[
      styles.container,
      {
        paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight || 0 : insets.top,
      }
    ]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});