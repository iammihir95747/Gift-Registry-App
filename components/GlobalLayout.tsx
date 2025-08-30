import React, { useEffect, useState, useRef } from 'react'
import { View, StyleSheet, Platform, Text, Keyboard, Dimensions, Animated, Pressable } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useRouter, usePathname } from 'expo-router'
import { TouchableOpacity } from 'react-native'
import { Home, Gift, Plus, UserCircle, Settings } from 'lucide-react-native'
import { colors } from '@/constants/colors'
import { useUserStore } from '@/store/userStore'
import { useSafeAreaHelper } from '@/utils/useSafeAreaHelper'

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window')

// Responsive size helper
const scale = (size: number) => (SCREEN_WIDTH / 375) * size // 375 is iPhone X width

// Custom TabBarButton with smooth scale animation
function AnimatedTabBarButton({ children, onPress, accessibilityState, style }) {
  const isFocused = accessibilityState?.selected
  const scaleAnim = useRef(new Animated.Value(0.9)).current

  React.useEffect(() => {
    Animated.timing(scaleAnim, {
      toValue: isFocused ? 1 : 0.9,
      duration: 99,
      useNativeDriver: true,
    }).start()
  }, [isFocused, scaleAnim])

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      speed: 18,
      bounciness: 6,
    }).start()
  }

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: isFocused ? 1 : 0.9,
      useNativeDriver: true,
      speed: 18,
      bounciness: 6,
    }).start()
  }

  return (
    <Pressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={({ pressed }) => [
        style,
        {
          backgroundColor: "transparent",
        },
      ]}
      android_ripple={null}
      {...(Platform.OS === "web"
        ? { tabIndex: 0, style: { outline: "none", ...style } }
        : {})}
    >
      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
        {children}
      </Animated.View>
    </Pressable>
  )
}

const GlobalLayout = ({ children }: { children: React.ReactNode }) => {
  const insets = useSafeAreaInsets()
  const { safeTop, safeBottom, footerHeight } = useSafeAreaHelper()
  const router = useRouter()
  const pathname = usePathname()
  const { isAuthenticated, user, refreshSession } = useUserStore()
  const [isAuthChecked, setIsAuthChecked] = useState(false)
  const [keyboardVisible, setKeyboardVisible] = useState(false)
  const footerAnimation = useRef(new Animated.Value(1)).current

  // Keyboard detection
  useEffect(() => {
    const keyboardWillShowListener = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', 
      (e) => {
        if (e.endCoordinates.height > 100) {
          setKeyboardVisible(true)
          Animated.spring(footerAnimation, {
            toValue: 0,
            useNativeDriver: true,
            tension: 100,
            friction: 8,
          }).start()
        }
      }
    )
    const keyboardWillHideListener = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => {
        setKeyboardVisible(false)
        Animated.spring(footerAnimation, {
          toValue: 1,
          useNativeDriver: true,
          tension: 100,
          friction: 8,
        }).start()
      }
    )

    return () => {
      keyboardWillShowListener?.remove()
      keyboardWillHideListener?.remove()
    }
  }, [])

  // Refresh session when layout loads
  useEffect(() => {
    const checkAuth = async () => {
      try {
        await refreshSession()
        setIsAuthChecked(true)
      } catch (error) {
        console.error("Error refreshing session:", error)
        setIsAuthChecked(true)
      }
    }
    checkAuth()
  }, [refreshSession])

  // Check if user is authenticated
  useEffect(() => {
    try {
      const timer = setTimeout(() => {
        if (!isAuthenticated && isAuthChecked) {
          console.log("Not authenticated, redirecting to login")
          router.replace("/login")
        }
      }, 500)
      return () => clearTimeout(timer)
    } catch (error) {
      console.error("Authentication check error:", error)
    }
  }, [isAuthenticated, router, user?.id, isAuthChecked])

  // Hide footer on login/register screens
  const hideFooter = pathname.includes('/login') || 
                    pathname.includes('/register') || 
                    pathname.includes('/onboarding') ||
                    pathname.includes('/ForgetPassword')

  const isActive = (route: string) => {
    if (route === '/' && (pathname === '/' || pathname === '/(tabs)/' || pathname === '/index')) return true
    if (route === '/registries' && (pathname === '/registries' || pathname === '/(tabs)/registries')) return true
    if (route === '/create' && (pathname === '/create' || pathname === '/(tabs)/create')) return true
    if (route === '/profile' && (pathname === '/profile' || pathname === '/(tabs)/profile')) return true
    if (route === '/settings' && pathname === '/settings') return true
    return false
  }

  if (hideFooter) {
    return <>{children}</>
  }

  // Use consistent footer height from helper
  const FOOTER_HEIGHT = scale(70)
  const FOOTER_PADDING_BOTTOM = Math.max(safeBottom, scale(10))

  return (
    <View style={styles.container}>
      <View style={[styles.content, { 
        marginBottom: keyboardVisible ? 0 : FOOTER_HEIGHT + safeBottom,
      }]}>
        {children}
      </View>
      
      <Animated.View style={[
        styles.footer, 
        { 
          height: FOOTER_HEIGHT + safeBottom,
          paddingBottom: FOOTER_PADDING_BOTTOM,
          paddingTop: scale(10),
          paddingHorizontal: scale(2),
          bottom: 0,
          opacity: footerAnimation,
          transform: [{ translateY: footerAnimation.interpolate({
            inputRange: [0, 1],
            outputRange: [FOOTER_HEIGHT + safeBottom, 0]
          })}]
        }
      ]}>
        <AnimatedTabBarButton
          onPress={() => {
            Keyboard.dismiss()
            router.push('/(tabs)/')
          }}
          accessibilityState={{ selected: isActive('/') }}
          style={styles.footerItem}
        >
          <Home size={scale(28)} color={isActive('/') ? colors.primary : colors.textSecondary} />
          <Text style={[styles.footerText, { color: isActive('/') ? colors.primary : colors.textSecondary }]}>
            Home
          </Text>
        </AnimatedTabBarButton>

        <AnimatedTabBarButton
          onPress={() => {
            Keyboard.dismiss()
            router.push('/(tabs)/registries')
          }}
          accessibilityState={{ selected: isActive('/registries') }}
          style={styles.footerItem}
        >
          <Gift size={scale(28)} color={isActive('/registries') ? colors.primary : colors.textSecondary} />
          <Text style={[styles.footerText, { color: isActive('/registries') ? colors.primary : colors.textSecondary }]}>
            Registry
          </Text>
        </AnimatedTabBarButton>

        <AnimatedTabBarButton
          onPress={() => {
            Keyboard.dismiss()
            router.push('/(tabs)/create')
          }}
          accessibilityState={{ selected: isActive('/create') }}
          style={[styles.footerItem, styles.createFooterItem]}
        >
          <View style={styles.createButton}>
            <Plus size={scale(24)} color="white" />
          </View>
        </AnimatedTabBarButton>

        <AnimatedTabBarButton
          onPress={() => {
            Keyboard.dismiss()
            router.push('/(tabs)/profile')
          }}
          accessibilityState={{ selected: isActive('/profile') }}
          style={styles.footerItem}
        >
          <UserCircle size={scale(28)} color={isActive('/profile') ? colors.primary : colors.textSecondary} />
          <Text style={[styles.footerText, { color: isActive('/profile') ? colors.primary : colors.textSecondary }]}>
            Profile
          </Text>
        </AnimatedTabBarButton>

        <AnimatedTabBarButton
          onPress={() => {
            Keyboard.dismiss()
            router.push('/settings')
          }}
          accessibilityState={{ selected: isActive('/settings') }}
          style={styles.footerItem}
        >
          <Settings size={scale(28)} color={isActive('/settings') ? colors.primary : colors.textSecondary} />
          <Text style={[styles.footerText, { color: isActive('/settings') ? colors.primary : colors.textSecondary }]}>
            Settings
          </Text>
        </AnimatedTabBarButton>
      </Animated.View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    // Remove extra bottom padding to avoid white space
    paddingBottom: 0,
    // marginBottom will be set dynamically in the component to match the footer height
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    backgroundColor: colors.background,
    paddingHorizontal: scale(6),
    borderTopWidth: 1,
    borderTopColor: colors.border,
    zIndex: 1000,
    ...Platform.select({
      ios: {
        shadowColor: colors.text,
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.1,
        shadowRadius: 3,
      },
      android: {
        elevation: 8,
      },
      web: {
        boxShadow: '0px -2px 8px rgba(0, 0, 0, 0.1)',
      },
    }),
  },
  footerItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: scale(4),
    paddingHorizontal: scale(1),
    minHeight: scale(48),
  },
  footerText: {
    fontSize: scale(10),
    fontWeight: '500',
    marginTop: scale(4),
  },
  createButton: {
    backgroundColor: colors.primary,
    borderRadius: scale(23),
    width: scale(46),
    height: scale(46),
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: scale(0),
    ...Platform.select({
      ios: {
        shadowColor: colors.text,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
      },
      android: {
        elevation: 4,
      },
      web: {
        boxShadow: '0px 2px 8px rgba(0, 0, 0, 0.2)',
      },
    }),
  },
  createFooterItem: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 0,
  },
})

export default GlobalLayout