import React, { useEffect, useState, useRef } from "react"
import { Tabs } from "expo-router"
import { Gift, Home, User, Search, Plus, Calendar, Users, Sparkles, UserCircle, Heart, Settings } from "lucide-react-native"
import { colors } from "@/constants/colors"
import { useRouter } from "expo-router"
import { useUserStore } from "@/store/userStore"
import {
  Platform,
  View,
  ActivityIndicator,
  StyleSheet,
  StatusBar,
  Animated,
  Pressable,
  Text,
} from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { useSafeAreaHelper } from "@/utils/useSafeAreaHelper"

// Custom TabBarButton with smooth scale animation from 0.9 to 1
function AnimatedTabBarButton({ children, onPress, accessibilityState, style }) {
  const isFocused = accessibilityState?.selected
  const scaleAnim = useRef(new Animated.Value(0.9)).current

  // Animate scale to 1 when focused, 0.9 when not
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

export default function TabLayout() {
  const router = useRouter()
  const { isAuthenticated, user, refreshSession } = useUserStore()
  const [isAuthChecked, setIsAuthChecked] = useState(false)
  const insets = useSafeAreaInsets()
  const { headerHeight, safeTop } = useSafeAreaHelper()

  // Refresh session when tabs are loaded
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
        if (!isAuthenticated) {
          console.log("Not authenticated in tabs, redirecting to login")
          router.replace("/login")
        }
        setIsAuthChecked(true)
      }, 500)

      return () => clearTimeout(timer)
    } catch (error) {
      console.error("Authentication check error:", error)
      router.replace("/login")
      setIsAuthChecked(true)
    }
  }, [isAuthenticated, router, user?.id])

  if (!isAuthChecked) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    )
  }



  return (
    <>
      <StatusBar
        backgroundColor={
          Platform.OS === "android" ? colors.background : undefined
        }
        barStyle="dark-content"
        translucent={false}
      />
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.textSecondary,
          tabBarStyle: {
            display: 'none',
          },
          headerStyle: {
            backgroundColor: colors.background,
            height: 56,
            ...Platform.select({
              ios: {
                shadowColor: colors.shadow,
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: 0.1,
                shadowRadius: 2,
              },
              android: {
                elevation: 4,
              },
              web: {
                boxShadow: "0px 1px 3px rgba(0, 0, 0, 0.1)",
              },
            }),
          },
          headerTintColor: colors.text,
          headerTitleStyle: {
            fontWeight: "600",
            fontSize: 18,
            color: colors.text,
          },
          headerShown: true,
          tabBarLabelStyle: {
            fontSize: 10,
            fontWeight: '500',
            marginTop: 6,
          },
          tabBarIconStyle: {
            marginBottom: 2,
          },
          tabBarItemStyle: {
            height: 90,
            justifyContent: 'center',
            alignItems: 'center',
            paddingVertical: 10,
            flex: 1,
            gap: 0,
          },
          tabBarButton: (props) => (
            <AnimatedTabBarButton
              {...props}
              onPress={props.onPress}
              accessibilityState={props.accessibilityState}
              style={props.style}
            >
              {props.children}
            </AnimatedTabBarButton>
          ),
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: "Home",
            headerTitle: "Home",
            tabBarIcon: ({ color, focused }) => (
              <Home size={28} color={focused ? colors.primary : colors.textSecondary} />
            ),
          }}
        />

        <Tabs.Screen
          name="registries"
          options={{
            title: "Registry",
            headerTitle: "Registries",
            tabBarIcon: ({ color, focused }) => (
              <Calendar size={28} color={focused ? colors.primary : colors.textSecondary} />
            ),
          }}
        />

        <Tabs.Screen
          name="create"
          options={{
            title: "",
            headerTitle: "Create",
            tabBarIcon: ({ color, focused }) => (
              <View style={{ backgroundColor: colors.primary, borderRadius: 23, width: 46, height: 46, alignItems: 'center', justifyContent: 'center', marginTop: -8 }}>
                <Plus size={24} color="white" />
              </View>
            ),
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            title: "Profile",
            headerTitle: "Profile",
            tabBarIcon: ({ color, focused }) => (
              <UserCircle size={28} color={focused ? colors.primary : colors.textSecondary} />
            ),
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{
            title: "Settings",
            headerTitle: "Settings",
            tabBarIcon: ({ color, focused }) => (
              <Settings size={28} color={focused ? colors.primary : colors.textSecondary} />
            ),
          }}
        />




      </Tabs>
    </>
  )
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.background,
  },
})
