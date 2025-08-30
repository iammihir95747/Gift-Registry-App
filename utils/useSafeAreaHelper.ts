import { Platform, StatusBar } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export function useSafeAreaHelper() {
  const insets = useSafeAreaInsets();
  const statusBarHeight = Platform.OS === 'android' ? StatusBar.currentHeight || 0 : 0;

  return {
    // Top safe area (status bar + notch/dynamic island)
    safeTop: Platform.OS === 'android' ? Math.max(insets.top, statusBarHeight) : insets.top,
    
    // Bottom safe area (home indicator + navigation bar)
    safeBottom: Math.max(insets.bottom, 0),
    
    // Header height including safe area
    headerHeight: Platform.OS === 'android' 
      ? 56 + Math.max(insets.top, statusBarHeight)
      : 44 + insets.top,
    
    // Footer height including safe area
    footerHeight: Platform.OS === 'android' 
      ? 70 + Math.max(insets.bottom, 0)
      : 80 + insets.bottom,
    
    // Content padding to avoid overlaps
    contentPaddingTop: Platform.OS === 'android' ? Math.max(insets.top, statusBarHeight) : insets.top,
    contentPaddingBottom: Math.max(insets.bottom, 10),
    
    // Raw insets for custom usage
    insets,
    statusBarHeight,
  };
}