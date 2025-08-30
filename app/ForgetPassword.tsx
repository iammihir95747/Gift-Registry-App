import React, { useState } from "react";
import {
  View,
  Text,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Dimensions,
  SafeAreaView,
  ActivityIndicator,
  TouchableOpacity,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Input } from "@/components/Input";
import { Button } from "@/components/Button";
import { colors } from "@/constants/colors";
import { verifyOtp } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { CustomHeader } from "@/components/backButton";
import { Lock, Key } from "lucide-react-native";

const windowWidth = Dimensions.get("window").width;

export default function ForgetPassword() {
  const { email } = useLocalSearchParams<{ email: string }>();
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{
    otp?: string;
    newPassword?: string;
    confirmPassword?: string;
    submit?: string;
  }>({});
  const router = useRouter();

  const validateForm = () => {
    let valid = true;
    let newErrors: typeof errors = {};
    if (!otp.trim()) {
      newErrors.otp = "OTP is required.";
      valid = false;
    }
    if (!newPassword.trim()) {
      newErrors.newPassword = "New password is required.";
      valid = false;
    }
    if (!confirmPassword.trim()) {
      newErrors.confirmPassword = "Please confirm your new password.";
      valid = false;
    }
    if (
      newPassword.trim() &&
      confirmPassword.trim() &&
      newPassword !== confirmPassword
    ) {
      newErrors.confirmPassword = "Passwords do not match.";
      valid = false;
    }
    setErrors(newErrors);
    return valid;
  };

  const handleConfirmOtp = async () => {
    if (!validateForm()) return;

    setLoading(true);
    setErrors({});
    try {
      const res = await verifyOtp(email, otp);

      if (!res.success) {
        setErrors({ submit: res.message || "Invalid OTP." });
        setLoading(false);
        return;
      }

      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (updateError) throw updateError;

      Alert.alert("Success", "Password updated successfully!");
      router.replace("/");
    } catch (err: any) {
      console.error(err);
      setErrors({ submit: err.message || "Failed to reset password." });
    } finally {
      setLoading(false);
    }
  };

  const togglePasswordVisibility = () => setShowPassword((prev) => !prev);

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Back button from components at top left */}
      <View style={styles.backButtonContainer}>
        <CustomHeader />
      </View>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={0}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            windowWidth < 380 ? styles.scrollContentSmall : null,
          ]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.logoContainer}>
            <Key size={64} color={colors.primary} />
            <Text style={styles.logoText}>GiftSync</Text>
          </View>

          <Text style={styles.title}>Reset Password</Text>
          <Text style={styles.subtitle}>Enter the OTP sent to your email and set a new password</Text>

          <Input
            label="OTP"
            placeholder="Enter OTP"
            value={otp}
            onChangeText={(text) => {
              setOtp(text);
              if (errors.otp || errors.submit) setErrors({ ...errors, otp: "", submit: "" });
            }}
            keyboardType="numeric"
            error={errors.otp}
            leftIcon={<Key size={20} color={colors.textSecondary} />}
          />

          <Input
            label="New Password"
            placeholder="Enter new password"
            value={newPassword}
            onChangeText={(text) => {
              setNewPassword(text);
              if (errors.newPassword || errors.submit) setErrors({ ...errors, newPassword: "", submit: "" });
            }}
            secureTextEntry={!showPassword}
            error={errors.newPassword}
            leftIcon={<Lock size={20} color={colors.textSecondary} />}
            rightIcon={
              <TouchableOpacity onPress={togglePasswordVisibility} style={styles.eyeButton}>
                {showPassword ? (
                  <Lock size={20} color={colors.textSecondary} />
                ) : (
                  <Lock size={20} color={colors.textSecondary} />
                )}
              </TouchableOpacity>
            }
          />

          <Input
            label="Confirm Password"
            placeholder="Re-enter new password"
            value={confirmPassword}
            onChangeText={(text) => {
              setConfirmPassword(text);
              if (errors.confirmPassword || errors.submit) setErrors({ ...errors, confirmPassword: "", submit: "" });
            }}
            secureTextEntry={!showPassword}
            error={errors.confirmPassword}
            leftIcon={<Lock size={20} color={colors.textSecondary} />}
            rightIcon={
              <TouchableOpacity onPress={togglePasswordVisibility} style={styles.eyeButton}>
                {showPassword ? (
                  <Lock size={20} color={colors.textSecondary} />
                ) : (
                  <Lock size={20} color={colors.textSecondary} />
                )}
              </TouchableOpacity>
            }
          />

          {errors.submit ? (
            <Text style={styles.errorText}>{errors.submit}</Text>
          ) : null}

          <Button
            title={loading ? "Submitting..." : "Confirm & Reset"}
            onPress={handleConfirmOtp}
            disabled={loading}
            style={styles.button}
          />

          {loading && (
            <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 16 }} />
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  backButtonContainer: {
    position: "absolute",
    top: 55,
    left: 20,
    zIndex: 20,
    width: "100%",
    // backgroundColor: "transparent", // optional
  },
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 24,
  },
  scrollContentSmall: {
    padding: 12,
  },
  logoContainer: {
    alignItems: "center",
    marginBottom: 24,
  },
  logoText: {
    fontSize: 28,
    fontWeight: "bold",
    color: colors.primary,
    marginTop: 8,
    marginBottom: 8,
  },
  title: {
    fontSize: 22,
    fontWeight: "600",
    marginBottom: 8,
    textAlign: "center",
    color: colors.text,
  },
  subtitle: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: "center",
    marginBottom: 24,
  },
  errorText: {
    color: "#d32f2f",
    fontSize: 14,
    marginTop: 8,
    marginBottom: 8,
    textAlign: "center",
  },
  button: {
    marginTop: 16,
  },
  eyeButton: {
    padding: 4,
  },
});
