import React, { useState, useEffect } from "react";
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
  BackHandler,
  Dimensions
} from "react-native";
import { useRouter, useSegments } from "expo-router";
import { Input } from "@/components/Input";
import { Button } from "@/components/Button";
import { colors } from "@/constants/colors";
import { useUserStore } from "@/store/userStore";
import { Mail, Lock, Gift, Eye, EyeOff } from "lucide-react-native";
import { triggerHaptic } from "@/utils/helpers";
import { sendOtp } from "@/lib/auth"; // ✅ use sendOtp from auth.ts

export default function LoginScreen() {
  const router = useRouter();
  const segments = useSegments();
  const { login, isAuthenticated } = useUserStore();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [initialCheckDone, setInitialCheckDone] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const windowWidth = Dimensions.get("window").width;

  // Android back button
  useEffect(() => {
    const backHandler = BackHandler.addEventListener(
      "hardwareBackPress",
      () => (!isAuthenticated ? true : false)
    );
    return () => backHandler.remove();
  }, [isAuthenticated]);

  // Check auth redirect
  useEffect(() => {
    if (isAuthenticated && initialCheckDone && !isRedirecting) {
      setIsRedirecting(true);
      const returnTo = segments.includes("join") ? "/join" : "/";
      router.replace(returnTo);
    }
    if (!initialCheckDone) {
      const timer = setTimeout(() => setInitialCheckDone(true), 500);
      return () => clearTimeout(timer);
    }
  }, [isAuthenticated, segments, initialCheckDone, isRedirecting, router]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!email.trim()) newErrors.email = "Email is required";
    else if (!/\S+@\S+\.\S+/.test(email)) newErrors.email = "Please enter a valid email";
    if (!password) newErrors.password = "Password is required";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const togglePasswordVisibility = () => setShowPassword(!showPassword);

  // 🔹 Updated forgot password using sendOtp from auth.ts
  const handleForgotPassword = async () => {
    if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) {
      setErrors({ email: "Please enter a valid email" });
      return;
    }

    setIsLoading(true);
    const res = await sendOtp(email);
    setIsLoading(false);

    if (res.success) {
      Alert.alert("OTP Sent", "Check your email for the OTP.");
      router.push({ pathname: "/ForgetPassword", params: { email } });
    } else {
      Alert.alert("Error", res.message);
    }
  };

  const handleLogin = async () => {
    if (!validateForm()) return;
    if (Platform.OS !== "web") triggerHaptic();

    setIsLoading(true);
    try {
      const { error } = await login(email, password);
      setIsLoading(false);

      if (error) {
        setErrors({ submit: error.message || "Invalid email or password." });
        return;
      }

      setIsRedirecting(true);
      router.replace("/");
    } catch (err) {
      setIsLoading(false);
      console.error(err);
      setErrors({ submit: "An error occurred during login. Please try again." });
    }
  };

  if (!initialCheckDone || (isAuthenticated && isRedirecting)) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        {isAuthenticated && <Text style={styles.loadingText}>Redirecting...</Text>}
      </View>
    );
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

          <Text style={styles.title}>Welcome Back</Text>
          <Text style={styles.subtitle}>Log in to manage your gift registries</Text>

          <Input
            label="Email"
            placeholder="Enter your email"
            value={email}
            onChangeText={(text) => {
              setEmail(text);
              if (errors.email || errors.submit) setErrors({ ...errors, email: "", submit: "" });
            }}
            keyboardType="email-address"
            autoCapitalize="none"
            error={errors.email}
            leftIcon={<Mail size={20} color={colors.textSecondary} />}
          />

          <Input
            label="Password"
            placeholder="Enter your password"
            value={password}
            onChangeText={(text) => {
              setPassword(text);
              if (errors.password || errors.submit) setErrors({ ...errors, password: "", submit: "" });
            }}
            secureTextEntry={!showPassword}
            error={errors.password}
            leftIcon={<Lock size={20} color={colors.textSecondary} />}
            rightIcon={
              <TouchableOpacity onPress={togglePasswordVisibility} style={styles.eyeButton}>
                {showPassword ? <EyeOff size={20} color={colors.textSecondary} /> : <Eye size={20} color={colors.textSecondary} />}
              </TouchableOpacity>
            }
          />

          <View style={styles.rememberForgotContainer}>
            <TouchableOpacity style={styles.rememberMeContainer} onPress={() => setRememberMe(!rememberMe)}>
              <View style={[styles.checkbox, rememberMe && styles.checkboxChecked]}>
                {rememberMe && <View style={styles.checkboxInner} />}
              </View>
              <Text style={styles.rememberMeText}>Remember me</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.forgotPasswordContainer} onPress={handleForgotPassword}>
              <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
            </TouchableOpacity>
          </View>

          {errors.submit && <Text style={styles.submitError}>{errors.submit}</Text>}

          <Button
            title={isLoading ? "Processing..." : "Log In"}
            onPress={handleLogin}
            loading={isLoading}
            disabled={isLoading}
            style={styles.loginButton}
          />

          <View style={styles.registerContainer}>
            <Text style={styles.registerText}>Do not have an account? </Text>
            <TouchableOpacity onPress={() => router.push("/register")}>
              <Text style={styles.registerLink}>Sign Up</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { flexGrow: 1, padding: 24, justifyContent: "center", minHeight: "100%" },
  scrollContentSmall: { padding: 16 },
  logoContainer: { alignItems: "center", marginBottom: 32 },
  logoText: { fontSize: 28, fontWeight: "bold", color: colors.primary, marginTop: 8 },
  title: { fontSize: 24, fontWeight: "bold", color: colors.text, marginBottom: 8 },
  subtitle: { fontSize: 16, color: colors.textSecondary, marginBottom: 32 },
  rememberForgotContainer: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 24, flexWrap: "wrap" },
  rememberMeContainer: { flexDirection: "row", alignItems: "center", marginRight: 8, marginBottom: 8 },
  checkbox: { width: 20, height: 20, borderRadius: 4, borderWidth: 2, borderColor: colors.primary, marginRight: 8, justifyContent: "center", alignItems: "center" },
  checkboxChecked: { backgroundColor: colors.primary },
  checkboxInner: { width: 10, height: 10, backgroundColor: "white", borderRadius: 2 },
  rememberMeText: { fontSize: 14, color: colors.textSecondary },
  forgotPasswordContainer: { padding: 4, marginBottom: 8 },
  forgotPasswordText: { fontSize: 14, color: colors.primary },
  submitError: { color: colors.error, fontSize: 14, textAlign: "center", marginBottom: 16 },
  loginButton: { marginBottom: 24 },
  registerContainer: { flexDirection: "row", justifyContent: "center", marginBottom: 32, flexWrap: "wrap" },
  registerText: { fontSize: 14, color: colors.textSecondary },
  registerLink: { fontSize: 14, color: colors.primary, fontWeight: "500" },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: colors.background },
  loadingText: { fontSize: 16, color: colors.textSecondary, marginTop: 12 },
  eyeButton: { padding: 8 }
});
