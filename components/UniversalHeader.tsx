import React from 'react'
import { View, Text, TouchableOpacity, StyleSheet, Platform, StatusBar } from 'react-native'
import { ArrowLeft } from 'lucide-react-native'
import { colors } from '@/constants/colors'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

interface UniversalHeaderProps {
  title: string
  onBack?: () => void
  rightComponent?: React.ReactNode
  showBackButton?: boolean
}

export function UniversalHeader({ 
  title, 
  onBack, 
  rightComponent, 
  showBackButton = true 
}: UniversalHeaderProps) {
  const insets = useSafeAreaInsets()
  const statusBarHeight = Platform.OS === 'android' ? StatusBar.currentHeight || 24 : 0
  
  // Fixed dimensions for consistency
  const HEADER_HEIGHT = 56
  const TOTAL_HEIGHT = HEADER_HEIGHT + (Platform.OS === 'android' ? Math.max(insets.top, statusBarHeight) : insets.top)
  
  return (
    <View style={[
      styles.container,
      { 
        height: TOTAL_HEIGHT,
        paddingTop: Platform.OS === 'android' ? Math.max(insets.top, statusBarHeight) : insets.top
      }
    ]}>
      <View style={styles.headerContent}>
        {showBackButton && onBack && (
          <TouchableOpacity
            onPress={onBack}
            style={styles.backButton}
            accessibilityLabel="Back"
            hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
          >
            <ArrowLeft size={24} color={colors.primary} />
          </TouchableOpacity>
        )}
        
        <View style={styles.titleContainer}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
        </View>
        
        <View style={styles.rightContainer}>
          {rightComponent}
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.background,
    borderBottomWidth: 0,
    ...Platform.select({
      android: {
        elevation: 4,
      },
      ios: {
        shadowColor: colors.shadow,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
      },
    }),
  },
  headerContent: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  titleContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
    textAlign: 'center',
  },
  rightContainer: {
    width: 48,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
})