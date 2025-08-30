import React, { useState } from "react"
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert
} from "react-native"
import { Stack, useRouter } from "expo-router"
import { Input } from "@/components/Input"
import { Button } from "@/components/Button"
import { colors } from "@/constants/colors"
import { useUserStore } from "@/store/userStore"
import { Lock, Eye, EyeOff, Shield } from "lucide-react-native"
import { triggerHaptic } from "@/utils/helpers"
import { CustomHeader } from "@/components/backButton"

export default function ChangePasswordScreen() {
  const router = useRouter()
  const { user, changePassword } = useUserStore()

  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isLoading, setIsLoading] = useState(false)
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  if (!user) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>
          You need to be logged in to change your password.
        </Text>
        <Button
          title="Go to Login"
          onPress={() => router.replace("/login")}
          style={styles.loginButton}
        />
      </View>
    )
  }

  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    if (!currentPassword.trim()) {
      newErrors.currentPassword = "Current password is required"
    }

    if (!newPassword.trim()) {
      newErrors.newPassword = "New password is required"
    } else if (newPassword.length < 8) {
      newErrors.newPassword = "Password must be at least 8 characters"
    }

    if (!confirmPassword.trim()) {
      newErrors.confirmPassword = "Please confirm your new password"
    } else if (confirmPassword !== newPassword) {
      newErrors.confirmPassword = "Passwords do not match"
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleChangePassword = () => {
    if (!validateForm()) {
      return
    }

    triggerHaptic()
    setIsLoading(true)

    // Simulate API call
    setTimeout(() => {
      try {
        changePassword(currentPassword, newPassword)

        Alert.alert(
          "Password Changed",
          "Your password has been successfully updated.",
          [
            {
              text: "OK",
              onPress: () => router.back()
            }
          ]
        )
      } catch (error) {
        setErrors({
          submit: "Failed to change password. Please try again."
        })
      } finally {
        setIsLoading(false)
      }
    }, 1000)
  }

  return (
    <>
      <Stack.Screen options={{ title: "Change Password" }} />

      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={100}
      >
        <ScrollView contentContainerStyle={styles.contentContainer}>
          <CustomHeader onPress={router.back} style={{ marginTop: 20 }} />

          <View style={styles.headerContainer}>
            <Shield size={48} color={colors.primary} />
            <Text style={styles.title}>Change Password</Text>
            <Text style={styles.subtitle}>
              Create a strong password to keep your account secure
            </Text>
          </View>

          <Input
            label="Current Password"
            placeholder="Enter your current password"
            value={currentPassword}
            onChangeText={(text) => {
              setCurrentPassword(text)
              if (errors.currentPassword) {
                setErrors({ ...errors, currentPassword: "" })
              }
            }}
            secureTextEntry={!showCurrentPassword}
            error={errors.currentPassword}
            leftIcon={<Lock size={20} color={colors.textSecondary} />}
            rightIcon={
              <TouchableOpacity
                onPress={() => setShowCurrentPassword(!showCurrentPassword)}
              >
                {showCurrentPassword ? (
                  <EyeOff size={20} color={colors.textSecondary} />
                ) : (
                  <Eye size={20} color={colors.textSecondary} />
                )}
              </TouchableOpacity>
            }
          />

          <Input
            label="New Password"
            placeholder="Enter your new password"
            value={newPassword}
            onChangeText={(text) => {
              setNewPassword(text)
              if (errors.newPassword) {
                setErrors({ ...errors, newPassword: "" })
              }
            }}
            secureTextEntry={!showNewPassword}
            error={errors.newPassword}
            leftIcon={<Lock size={20} color={colors.textSecondary} />}
            rightIcon={
              <TouchableOpacity
                onPress={() => setShowNewPassword(!showNewPassword)}
              >
                {showNewPassword ? (
                  <EyeOff size={20} color={colors.textSecondary} />
                ) : (
                  <Eye size={20} color={colors.textSecondary} />
                )}
              </TouchableOpacity>
            }
          />

          <Input
            label="Confirm New Password"
            placeholder="Confirm your new password"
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
                onPress={() => setShowConfirmPassword(!showConfirmPassword)}
              >
                {showConfirmPassword ? (
                  <EyeOff size={20} color={colors.textSecondary} />
                ) : (
                  <Eye size={20} color={colors.textSecondary} />
                )}
              </TouchableOpacity>
            }
          />

          <View style={styles.passwordTipsContainer}>
            <Text style={styles.passwordTipsTitle}>Password Tips:</Text>
            <Text style={styles.passwordTip}>• Use at least 8 characters</Text>
            <Text style={styles.passwordTip}>
              • Include uppercase and lowercase letters
            </Text>
            <Text style={styles.passwordTip}>
              • Include numbers and special characters
            </Text>
            <Text style={styles.passwordTip}>
              • Avoid using easily guessable information
            </Text>
          </View>

          {errors.submit && (
            <Text style={styles.submitError}>{errors.submit}</Text>
          )}

          <Button
            title="Change Password"
            onPress={handleChangePassword}
            loading={isLoading}
            disabled={isLoading}
            style={styles.submitButton}
          />

          <Button
            title="Cancel"
            onPress={() => router.back()}
            variant="outline"
            style={[
              styles.cancelButton,
              {
                elevation: 0
              }
            ]}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background
  },
  contentContainer: {
    padding: 24
  },
  headerContainer: {
    alignItems: "center",
    marginBottom: 32
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: colors.text,
    marginTop: 16,
    marginBottom: 8
  },
  subtitle: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: "center"
  },
  passwordTipsContainer: {
    backgroundColor: colors.lightGray,
    padding: 16,
    borderRadius: 8,
    marginTop: 16,
    marginBottom: 24
  },
  passwordTipsTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 8
  },
  passwordTip: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 4,
    lineHeight: 20
  },
  submitError: {
    color: colors.error,
    fontSize: 14,
    textAlign: "center",
    marginBottom: 16
  },
  submitButton: {
    marginBottom: 16
  },
  cancelButton: {
    marginBottom: 24
  },
  errorText: {
    fontSize: 16,
    color: colors.error,
    textAlign: "center",
    marginTop: 24,
    marginBottom: 16
  },
  loginButton: {
    alignSelf: "center",
    width: 200
  }
})
