import React from 'react'
import { TouchableOpacity, StyleSheet, Platform } from 'react-native'
import { ArrowLeft } from 'lucide-react-native'
import { colors } from '@/constants/colors'

interface CustomHeaderProps {
  title: string
  onBack: () => void
}

// Consistent CustomHeader for all Android phones
export function CustomHeader({ title, onBack }: CustomHeaderProps) {
  // Fixed dimensions for consistency across all devices
  const HEADER_HEIGHT = 56
  const FONT_SIZE = 18
  const ICON_SIZE = 24
  
  return {
    headerLeft: () => (
      <TouchableOpacity
        onPress={onBack}
        style={styles.backButton}
        accessibilityLabel="Back"
        hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
      >
        <ArrowLeft size={ICON_SIZE} color={colors.primary} />
      </TouchableOpacity>
    ),
    title,
    headerStyle: {
      backgroundColor: colors.background,
      height: HEADER_HEIGHT,
      elevation: Platform.OS === 'android' ? 4 : 0,
      shadowColor: Platform.OS === 'android' ? 'transparent' : colors.shadow,
      shadowOffset: Platform.OS === 'ios' ? { width: 0, height: 1 } : { width: 0, height: 0 },
      shadowOpacity: Platform.OS === 'ios' ? 0.1 : 0,
      shadowRadius: Platform.OS === 'ios' ? 2 : 0,
      borderBottomWidth: 0,
    },
    headerTintColor: colors.text,
    headerTitleStyle: {
      fontWeight: '600',
      fontSize: FONT_SIZE,
      color: colors.text,
    },
    headerTitleAlign: 'center' as const,
    headerBackVisible: false,
  }
}

const styles = StyleSheet.create({
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: Platform.OS === 'android' ? 4 : 0,
  },
})