import React from 'react';
import { View, StyleSheet, Platform, StatusBar } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/constants/colors';

interface AndroidSafeWrapperProps {
  children: React.ReactNode;
  includeStatusBar?: boolean;
  includeNavigationBar?: boolean;
  hasCustomHeader?: boolean;
}

export function AndroidSafeWrapper({ 
  children, 
  includeStatusBar = true, 
  includeNavigationBar = true,
  hasCustomHeader = false
}: AndroidSafeWrapperProps) {
  const insets = useSafeAreaInsets();

  if (Platform.OS !== 'android') {
    return <>{children}</>;
  }

  const statusBarHeight = StatusBar.currentHeight || 24;
  const topPadding = includeStatusBar && !hasCustomHeader ? Math.max(insets.top, statusBarHeight) : 0;
  const bottomPadding = includeNavigationBar ? Math.max(insets.bottom, 0) : 0;

  return (
    <View style={[
      styles.wrapper,
      {
        paddingTop: topPadding,
        paddingBottom: bottomPadding,
      }
    ]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: colors.background,
  },
});