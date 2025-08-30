import React, { useState, useEffect } from "react"
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  SafeAreaView,
  ActivityIndicator,
  Dimensions
} from "react-native"
import { useRouter } from "expo-router"
import { Input } from "@/components/Input"
import { Button } from "@/components/Button"
import { colors } from "@/constants/colors"
import { useUserStore } from "@/store/userStore"
import { Mail, Lock, User, Eye, EyeOff, Gift } from "lucide-react-native"
import { triggerHaptic } from "@/utils/helpers"
import { trpcClient } from "@/lib/trpc"

export default function RegisterScreen() {
  const router = useRouter()
  const { register, isAuthenticated, isLoading } = useUserStore()

  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [agreeToTerms, setAgreeToTerms] = useState(false)
  const [isRedirecting, setIsRedirecting] = useState(false)
  const [initialCheckDone, setInitialCheckDone] = useState(false)
  const [isSettingUpDb, setIsSettingUpDb] = useState(false)
  const windowWidth = Dimensions.get("window").width

  // Check if user is already logged in
  useEffect(() => {
    if (isAuthenticated && initialCheckDone && !isRedirecting) {
      // If user is already logged in, redirect to home
      setIsRedirecting(true)
      router.replace("/")
    }

    if (!initialCheckDone) {
      // Add a small delay to ensure the store is fully loaded
      const timer = setTimeout(() => {
        setInitialCheckDone(true)
      }, 500) // Increased timeout for slower devices

      return () => clearTimeout(timer)
    }
  }, [isAuthenticated, initialCheckDone, isRedirecting, router])

  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    if (!name.trim()) {
      newErrors.name = "Name is required"
    }

    if (!email.trim()) {
      newErrors.email = "Email is required"
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      newErrors.email = "Please enter a valid email"
    }

    if (!password) {
      newErrors.password = "Password is required"
    } else if (password.length < 6) {
      newErrors.password = "Password must be at least 6 characters"
    }

    if (password !== confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match"
    }

    if (!agreeToTerms) {
      newErrors.terms = "You must agree to the Terms of Service"
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const setupDatabase = async () => {
    try {
      setIsSettingUpDb(true)

      // Try to use the direct helper function first if available
      try {
        const { createSupabaseTables } = await import("@/utils/helpers")
        const success = await createSupabaseTables()

        if (!success) {
          console.warn("Direct database setup failed, trying TRPC method")
          // Fall back to TRPC method
          try {
            const result = await trpcClient.database.setup.mutate()

            if (!result.success) {
              console.error("Database setup failed:", result.message)
              Alert.alert(
                "Database Setup Failed",
                "There was an error setting up the database. Please try again."
              )
              setIsSettingUpDb(false)
              return false
            }
          } catch (trpcError) {
            console.error("TRPC database setup error:", trpcError)
            Alert.alert(
              "Database Setup Failed",
              "There was an error connecting to the database service. Please try again later."
            )
            setIsSettingUpDb(false)
            return false
          }
        }
      } catch (directError) {
        console.error("Direct database setup error:", directError)

        // If direct method fails, try TRPC as fallback
        try {
          const result = await trpcClient.database.setup.mutate()

          if (!result.success) {
            console.error("Database setup failed:", result.message)
            Alert.alert(
              "Database Setup Failed",
              "There was an error setting up the database. Please try again."
            )
            setIsSettingUpDb(false)
            return false
          }
        } catch (trpcError) {
          console.error("TRPC database setup error:", trpcError)
          Alert.alert(
            "Database Setup Failed",
            "There was an error connecting to the database service. Please try again later."
          )
          setIsSettingUpDb(false)
          return false
        }
      }

      console.log("Database setup successful")
      setIsSettingUpDb(false)
      return true
    } catch (error) {
      console.error("Error setting up database:", error)
      Alert.alert(
        "Database Error",
        "There was an error setting up the database. Please try again later."
      )
      setIsSettingUpDb(false)
      return false
    }
  }

  // const handleRegister = async () => {
  //   if (!validateForm()) {
  //     return;
  //   }

  //   if (Platform.OS !== 'web') {
  //     try {
  //       triggerHaptic();
  //     } catch (error) {
  //       console.error("Error triggering haptic:", error);
  //     }
  //   }

  //   // Setup database tables first
  //   const dbSetupSuccess = await setupDatabase();
  //   if (!dbSetupSuccess) {
  //     // Continue with registration even if database setup fails
  //     console.warn("Continuing with registration despite database setup failure");
  //   }

  //   try {
  //     // Try to create a temporary RLS policy to allow profile creation
  //     try {
  //       const { supabase } = await import('@/lib/supabase');
  //       const { error: policyError } = await supabase.rpc('exec_sql', {
  //         sql: `
  //           -- Temporarily allow public inserts to profiles
  //           DROP POLICY IF EXISTS "Public can insert profiles during setup" ON public.profiles;
  //           CREATE POLICY "Public can insert profiles during setup" ON public.profiles
  //             FOR INSERT WITH CHECK (true);
  //         `
  //       });

  //       if (policyError) {
  //         console.warn("Error creating temporary policy:", policyError);
  //         // Continue anyway
  //       }
  //     } catch (policyError) {
  //       console.warn("Error updating policies:", policyError);
  //       // Continue anyway
  //     }

  //     const { error, session } = await register(email, password, name);

  //     if (error) {
  //       setErrors({
  //         submit: error.message || "Registration failed. Please try again."
  //       });
  //       return;
  //     }

  //     if (session) {
  //       // Navigate to onboarding after successful registration
  //       setIsRedirecting(true);
  //       router.replace('/onboarding');
  //     } else {
  //       // If no session, show confirmation message
  //       Alert.alert(
  //         'Registration Successful',
  //         'Please check your email to confirm your account before logging in.',
  //         [
  //           {
  //             text: 'OK',
  //             onPress: () => router.replace('/login')
  //           }
  //         ]
  //       );
  //     }
  //   } catch (error) {
  //     console.error("Registration error:", error);
  //     setErrors({
  //       submit: "An error occurred during registration. Please try again."
  //     });
  //   }
  // };
  const handleRegister = async () => {
    if (!validateForm()) return

    try {
      const { error, session } = await register(email, password, name)

      if (error) {
        setErrors({ submit: error.message || "Registration failed." })
        return
      }

      if (session) {
        router.replace("/onboarding")
      } else {
        Alert.alert("Success", "Please confirm your email.", [
          { text: "OK", onPress: () => router.replace("/login") }
        ])
      }
    } catch (err) {
      console.error("Register error:", err)
      setErrors({ submit: "Unexpected error. Try again." })
    }
  }

  const navigateToLogin = () => {
    router.push("/login")
  }

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword)
  }

  const toggleConfirmPasswordVisibility = () => {
    setShowConfirmPassword(!showConfirmPassword)
  }

  // Show loading indicator while checking authentication state
  if (!initialCheckDone) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    )
  }

  // Prevent showing register screen if already authenticated and redirecting
  if (isAuthenticated && isRedirecting) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Redirecting...</Text>
      </View>
    )
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={0}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            windowWidth < 380 ? styles.scrollContentSmall : null
          ]}
        >
          <View style={styles.logoContainer}>
            <Gift size={64} color={colors.primary} />
            <Text style={styles.logoText}>GiftSync</Text>
          </View>

          <Text style={styles.title}>Create Account</Text>
          <Text style={styles.subtitle}>
            Sign up to start managing gift registries
          </Text>

          <Input
            label="Full Name"
            placeholder="Enter your full name"
            value={name}
            onChangeText={(text) => {
              setName(text)
              if (errors.name) {
                setErrors({ ...errors, name: "" })
              }
            }}
            error={errors.name}
            leftIcon={<User size={20} color={colors.textSecondary} />}
          />

          <Input
            label="Email"
            placeholder="Enter your email"
            value={email}
            onChangeText={(text) => {
              setEmail(text)
              if (errors.email) {
                setErrors({ ...errors, email: "" })
              }
            }}
            keyboardType="email-address"
            autoCapitalize="none"
            error={errors.email}
            leftIcon={<Mail size={20} color={colors.textSecondary} />}
          />

          <Input
            label="Password"
            placeholder="Create a password"
            value={password}
            onChangeText={(text) => {
              setPassword(text)
              if (errors.password) {
                setErrors({ ...errors, password: "" })
              }
            }}
            secureTextEntry={!showPassword}
            error={errors.password}
            leftIcon={<Lock size={20} color={colors.textSecondary} />}
            rightIcon={
              <TouchableOpacity
                onPress={togglePasswordVisibility}
                style={styles.eyeButton}
              >
                {showPassword ? (
                  <EyeOff size={20} color={colors.textSecondary} />
                ) : (
                  <Eye size={20} color={colors.textSecondary} />
                )}
              </TouchableOpacity>
            }
          />

          <Input
            label="Confirm Password"
            placeholder="Confirm your password"
            value={confirmPassword}
            onChangeText={(text) => {
              setConfirmPassword(text)
              if (errors.confirmPassword) {
                setErrors({ ...errors, confirmPassword: "" })
              }
            }}
            secureTextEntry={!showConfirmPassword}
            error={errors.confirmPassword}
            leftIcon={<Lock size={20} color={colors.textSecondary} />}
            rightIcon={
              <TouchableOpacity
                onPress={toggleConfirmPasswordVisibility}
                style={styles.eyeButton}
              >
                {showConfirmPassword ? (
                  <EyeOff size={20} color={colors.textSecondary} />
                ) : (
                  <Eye size={20} color={colors.textSecondary} />
                )}
              </TouchableOpacity>
            }
          />

          <TouchableOpacity
            style={styles.termsContainer}
            onPress={() => setAgreeToTerms(!agreeToTerms)}
          >
            <View
              style={[styles.checkbox, agreeToTerms && styles.checkboxChecked]}
            >
              {agreeToTerms && <View style={styles.checkboxInner} />}
            </View>
            <Text style={styles.termsText}>
              I agree to the{" "}
              <Text style={styles.termsLink}>Terms of Service</Text> and{" "}
              <Text style={styles.termsLink}>Privacy Policy</Text>
            </Text>
          </TouchableOpacity>

          {errors.terms && (
            <Text style={styles.termsError}>{errors.terms}</Text>
          )}

          {errors.submit && (
            <Text style={styles.submitError}>{errors.submit}</Text>
          )}

          <Button
            title="Create Account"
            onPress={handleRegister}
            loading={isLoading || isSettingUpDb}
            disabled={isLoading || isSettingUpDb}
            style={styles.registerButton}
          />

          <View style={styles.loginContainer}>
            <Text style={styles.loginText}>Already have an account? </Text>
            <TouchableOpacity onPress={navigateToLogin}>
              <Text style={styles.loginLink}>Log In</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background
  },
  container: {
    flex: 1,
    backgroundColor: colors.background
  },
  scrollContent: {
    flexGrow: 1,
    padding: 24
  },
  scrollContentSmall: {
    padding: 16
  },
  logoContainer: {
    alignItems: "center",
    marginBottom: 24
  },
  logoText: {
    fontSize: 28,
    fontWeight: "bold",
    color: colors.primary,
    marginTop: 8
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: colors.text,
    marginBottom: 8
  },
  subtitle: {
    fontSize: 16,
    color: colors.textSecondary,
    marginBottom: 24
  },
  termsContainer: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 8
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: colors.primary,
    marginRight: 8,
    marginTop: 2,
    justifyContent: "center",
    alignItems: "center"
  },
  checkboxChecked: {
    backgroundColor: colors.primary
  },
  checkboxInner: {
    width: 10,
    height: 10,
    backgroundColor: "white",
    borderRadius: 2
  },
  termsText: {
    fontSize: 14,
    color: colors.textSecondary,
    flex: 1
  },
  termsLink: {
    color: colors.primary,
    fontWeight: "500"
  },
  termsError: {
    color: colors.error,
    fontSize: 14,
    marginBottom: 16
  },
  submitError: {
    color: colors.error,
    fontSize: 14,
    textAlign: "center",
    marginBottom: 16
  },
  registerButton: {
    marginTop: 16,
    marginBottom: 24
  },
  loginContainer: {
    flexDirection: "row",
    justifyContent: "center",
    marginBottom: 24,
    flexWrap: "wrap"
  },
  loginText: {
    fontSize: 14,
    color: colors.textSecondary
  },
  loginLink: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: "500"
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.background
  },
  loadingText: {
    fontSize: 16,
    color: colors.textSecondary,
    marginTop: 12
  },
  eyeButton: {
    padding: 8 // Increase touch target size
  }
})
