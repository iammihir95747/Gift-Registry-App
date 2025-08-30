import React, { useState, useEffect } from "react"
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Image,
  KeyboardAvoidingView,
  Platform,
  Alert,
  BackHandler,
  Dimensions,
  SafeAreaView,
  ActivityIndicator
} from "react-native"
import { Stack, useRouter } from "expo-router"
import { Input } from "@/components/Input"
import { Button } from "@/components/Button"
import { colors } from "@/constants/colors"
import { useUserStore } from "@/store/userStore"
import { User, Camera, Mail, AtSign, X, ArrowLeft } from "lucide-react-native"
import * as ImagePicker from "expo-image-picker"
import { triggerHaptic } from "@/utils/helpers"
import { CustomHeader } from "@/components/backButton"
import { supabase } from "@/lib/supabase"
import { uploadAvatar } from "@/utils/avatarUpload"

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window")

// Responsive scale helper
const scale = (size: number) => (SCREEN_WIDTH / 375) * size

export default function EditProfileScreen() {
  const router = useRouter()
  const { user, updateUser, isAuthenticated } = useUserStore()

  const [name, setName] = useState(user?.name || "")
  const [email, setEmail] = useState(user?.email || "")
  const [username, setUsername] = useState(user?.username || "")
  const [bio, setBio] = useState(user?.bio || "")
  const [avatar, setAvatar] = useState<string | undefined>(user?.avatar)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isLoading, setIsLoading] = useState(false)
  const [uploadingAvatar, setUploadingAvatar] = useState(false)

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      router.replace("/login")
    }
  }, [isAuthenticated, router])

  // Handle Android back button
  useEffect(() => {
    const backHandler = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        // Allow normal back navigation
        return false
      }
    )

    return () => backHandler.remove()
  }, [])

  // Update state when user changes
  useEffect(() => {
    if (user) {
      setName(user.name || "")
      setEmail(user.email || "")
      setUsername(user.username || "")
      setBio(user.bio || "")
      setAvatar(user.avatar)
    }
  }, [user])

  if (!user) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>
          You need to be logged in to edit your profile.
        </Text>
        <Button
          title="Go to Login"
          onPress={() => router.replace("/login")}
          style={styles.loginButton}
        />
      </View>
    )
  }

  const pickImage = async () => {
    try {
      setUploadingAvatar(true);
      const avatarUrl = await uploadAvatar(user.id);
      if (avatarUrl) {
        setAvatar(avatarUrl);
        await updateUser({ ...user, avatar: avatarUrl });
        Alert.alert('Success', 'Avatar uploaded!');
      }
    } catch (error) {
      Alert.alert('Error', 'Upload failed');
    } finally {
      setUploadingAvatar(false);
    }
  }

  const removeAvatar = () => {
    setAvatar(undefined)
  }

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

    if (username && username.length < 3) {
      newErrors.username = "Username must be at least 3 characters"
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSaveProfile = async () => {
    if (!validateForm()) {
      return
    }

    if (Platform.OS !== "web") {
      try {
        triggerHaptic()
      } catch (error) {
        console.error("Error triggering haptic:", error)
      }
    }

    setIsLoading(true)

    try {
      // Update user profile
      await updateUser({
        ...user,
        name,
        email,
        username: username || undefined,
        bio: bio || undefined,
        avatar
      })

      Alert.alert(
        "Profile Updated",
        "Your profile has been successfully updated.",
        [
          {
            text: "OK",
            onPress: () => router.back()
          }
        ]
      )
    } catch (error) {
      console.error("Error updating profile:", error)
      setErrors({
        submit: "Failed to update profile. Please try again."
      })
    } finally {
      setIsLoading(false)
    }
  }

  // Calculate header height for proper offset
  const HEADER_HEIGHT = Platform.OS === "ios" ? scale(56) : scale(64)
  const FOOTER_HEIGHT = scale(64) // adjust if your footer is a different height

  return (
    <>
      <Stack.Screen
        options={{
          title: "Edit Profile",
          headerShown: false // Hide default header to use custom back button
        }}
      />

      <SafeAreaView style={styles.safeArea}>
        <View style={styles.headerRow}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <ArrowLeft size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Edit Profile</Text>
        </View>


        <KeyboardAvoidingView
          style={styles.keyboardAvoiding}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          keyboardVerticalOffset={Platform.OS === "ios" ? 100 : 0}
        >
          <ScrollView
            contentContainerStyle={styles.contentContainer}
            showsVerticalScrollIndicator={false}
            style={{ flex: 1 }}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.avatarContainer}>
              {avatar ? (
                <>
                  {uploadingAvatar ? (
                    <View style={[styles.avatarPlaceholder, { backgroundColor: colors.lightGray }]}>
                      <ActivityIndicator size="large" color={colors.primary} />
                    </View>
                  ) : avatar && avatar.startsWith('http') ? (
                    <Image
                      source={{ uri: avatar }}
                      style={styles.avatar}
                    />
                  ) : (
                    <View style={[styles.avatarPlaceholder, { backgroundColor: colors.primary }]}>
                      <Text style={{ color: 'white', fontSize: scale(40), fontWeight: 'bold' }}>
                        {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                      </Text>
                    </View>
                  )}
                  <TouchableOpacity
                    style={styles.removeAvatarButton}
                    onPress={removeAvatar}
                  >
                    <X size={scale(16)} color="white" />
                  </TouchableOpacity>
                </>
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <User size={scale(40)} color={colors.mediumGray} />
                </View>
              )}

              <TouchableOpacity
                style={styles.changeAvatarButton}
                onPress={pickImage}
              >
                <Camera size={scale(16)} color="white" />
                <Text style={styles.changeAvatarText}>
                  {avatar ? "Change Photo" : "Add Photo"}
                </Text>
              </TouchableOpacity>
            </View>

            <Input
              label="Name"
              placeholder="Enter your name"
              value={name}
              onChangeText={(text) => {
                setName(text)
                if (errors.name) {
                  setErrors({ ...errors, name: "" })
                }
              }}
              error={errors.name}
              leftIcon={<User size={scale(20)} color={colors.textSecondary} />}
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
              leftIcon={<Mail size={scale(20)} color={colors.textSecondary} />}
            />

            <Input
              label="Username (Optional)"
              placeholder="Enter a username"
              value={username}
              onChangeText={(text) => {
                setUsername(text)
                if (errors.username) {
                  setErrors({ ...errors, username: "" })
                }
              }}
              autoCapitalize="none"
              error={errors.username}
              leftIcon={<AtSign size={scale(20)} color={colors.textSecondary} />}
            />

            <Input
              label="Bio (Optional)"
              placeholder="Tell us about yourself"
              value={bio}
              onChangeText={setBio}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              style={styles.bioInput}
            />

            {errors.submit && (
              <Text style={styles.submitError}>{errors.submit}</Text>
            )}

            <Button
              title="Save Profile"
              onPress={handleSaveProfile}
              loading={isLoading}
              disabled={isLoading}
              style={styles.saveButton}
            />

            <Button
              title="Cancel"
              onPress={() => router.back()}
              variant="outline"
              style={styles.cancelButton}
            />
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
    paddingTop: Platform.OS === "android" ? 24 : 0,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: Platform.OS === "ios" ? 8 : 12,
    paddingBottom: 12,
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backButton: {
    padding: 8,
    marginRight: 12,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: colors.text,
  },
  container: {
    flex: 1,
    backgroundColor: colors.background,
    minHeight: SCREEN_HEIGHT,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: scale(16)
  },
  keyboardAvoiding: {
    flex: 1
  },

  contentContainer: {
    padding: scale(16),
    paddingBottom: scale(200),
    width: "100%",
    maxWidth: 480,
    alignSelf: "center"
  },
  avatarContainer: {
    alignItems: "center",
    marginBottom: scale(32)
  },
  avatar: {
    width: scale(120),
    height: scale(120),
    borderRadius: scale(60)
  },
  avatarPlaceholder: {
    width: scale(120),
    height: scale(120),
    borderRadius: scale(60),
    backgroundColor: colors.lightGray,
    justifyContent: "center",
    alignItems: "center"
  },
  removeAvatarButton: {
    position: "absolute",
    top: 0,
    right: 0,
    backgroundColor: colors.error,
    width: scale(28),
    height: scale(28),
    borderRadius: scale(14),
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: colors.background
  },
  changeAvatarButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.primary,
    paddingHorizontal: scale(16),
    paddingVertical: scale(8),
    borderRadius: scale(20),
    marginTop: scale(16)
  },
  changeAvatarText: {
    color: "white",
    fontWeight: "500",
    marginLeft: scale(8),
    fontSize: scale(15)
  },
  bioInput: {
    minHeight: scale(100),
    textAlignVertical: "top",
    paddingTop: scale(12)
  },
  submitError: {
    color: colors.error,
    fontSize: scale(14),
    textAlign: "center",
    marginBottom: scale(16)
  },
  saveButton: {
    marginTop: scale(16),
    marginBottom: scale(16)
  },
  cancelButton: {
    marginBottom: scale(10),
    borderWidth: 1,
    borderRadius: scale(8),
    backgroundColor: "white"
  },
  errorText: {
    fontSize: scale(16),
    color: colors.error,
    textAlign: "center",
    marginTop: scale(24),
    marginBottom: scale(16)
  },
  loginButton: {
    alignSelf: "center",
    width: scale(200)
  }
})
