import React, { useMemo, useState, useEffect } from "react";
import {
  View, Text, StyleSheet, TextInput, Pressable,
  KeyboardAvoidingView, Platform, ScrollView, StatusBar,
  ImageBackground, Image, Alert, ActivityIndicator,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RootStackParamList } from '../navigation/AppNavigation';
import Fonts from '../constants/Fonts';
import { fbLogin, fbRegister, fbForgotPassword } from "../services/firebaseAuth";
import { GoogleSignin, statusCodes } from "@react-native-google-signin/google-signin";
import auth from "@react-native-firebase/auth";
import { useAppTheme } from '../theme/ThemeContext';

type Props = {
  initialTab?: "login" | "signup";
  onLogin?: (email: string, password: string) => void;
  onForgotPassword?: () => void;
  onGoogle?: () => void;
  onRegister?: (payload: { email: string; password: string }) => void;
};

type Nav = NativeStackNavigationProp<RootStackParamList, "Login">;

// Bunlar artık sabit değil, tema ile override edeceğiz ama durabilirler
const CARD_BG = "rgba(16,24,32,0.85)";
const GoogleIcon = require("../assets/icons/google.png");
const FIELD_BG = "#1d2a3a";
const PRIMARY = "#14a5a3ff";

const EMAIL_RE = /^\S+@\S+\.\S+$/;
const emailFormatErr = (v: string) =>
  v.trim().length === 0 ? "Email is required." :
  (!EMAIL_RE.test(v.trim()) ? "Enter a valid email." : "");
const passwordErr = (v: string) => {
  if (v.length === 0) return "Password is required.";
  if (v.length < 6) return "Minimum 6 characters.";

  const hasNumber = /\d/.test(v);
  const hasSymbol = /[!@#$%^&*(),.?":{}|<>]/.test(v);

  if (!hasNumber && !hasSymbol)
    return "Password must include at least one number and one symbol.";
  if (!hasNumber)
    return "Password must include at least one number.";
  if (!hasSymbol)
    return "Password must include at least one symbol.";

  return "";
};

const confirmErr = (p: string, c: string) =>
  c.length === 0 ? "Please re-enter password." :
  (p !== c ? "Passwords do not match." : "");

const LoginScreen: React.FC<Props> = ({
  initialTab = "login",
  onLogin,
  onForgotPassword,
  onGoogle,
  onRegister,
}) => {
  const navigation = useNavigation<Nav>();
  const { theme, colors } = useAppTheme(); // 🔹 HOOK BURADA OLMALI

  const [tab, setTab] = useState<"login" | "signup">(initialTab);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingGoogle, setLoadingGoogle] = useState(false);

  const [emailError, setEmailError] = useState<string>("");
  const [passwordError, setPasswordError] = useState<string>("");
  const [confirmError, setConfirmError] = useState<string>("");

  const [emailBusy, setEmailBusy] = useState(false);
  const [emailTaken, setEmailTaken] = useState<boolean | null>(null);

  const [emailTouched, setEmailTouched] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);
  const [confirmTouched, setConfirmTouched] = useState(false);

  useEffect(() => {
    const err = emailFormatErr(email);
    setEmailError(err);

    if (tab === "signup" && emailTouched && !err && email.trim()) {
      setEmailBusy(true);
      setEmailTaken(null);
      const t = setTimeout(async () => {
        try {
          const methods = await auth().fetchSignInMethodsForEmail(email.trim());
          setEmailTaken(methods.length > 0);
        } catch {
          setEmailTaken(null);
        } finally {
          setEmailBusy(false);
        }
      }, 350);
      return () => clearTimeout(t);
    } else {
      setEmailBusy(false);
      setEmailTaken(null);
    }
  }, [email, tab, emailTouched]);

  useEffect(() => {
    setPasswordError(passwordErr(password));
  }, [password]);

  useEffect(() => {
    if (tab === "signup") {
      setConfirmError(confirmErr(password, confirm));
    } else {
      setConfirmError("");
    }
  }, [confirm, password, tab]);

  const canLogin = useMemo(() => {
    return !emailFormatErr(email) && !passwordErr(password);
  }, [email, password]);

  const canSignup = useMemo(() => {
    const okFormat = !emailError;
    const okNotTaken = emailTaken === false || emailTaken === null;
    const okPass = !passwordError;
    const okConfirm = !confirmError && confirm.length > 0;
    return okFormat && okNotTaken && okPass && okConfirm && !emailBusy;
  }, [emailError, emailTaken, passwordError, confirmError, confirm, emailBusy]);

  const mapFirebaseError = (e: any) => {
    const code = e?.code ?? "";
    if (code.includes("invalid-credential") || code.includes("wrong-password"))
      return "Email or password is incorrect.";
    if (code.includes("user-not-found"))
      return "No user found with this email.";
    if (code.includes("network-request-failed"))
      return "Network error. Please check your internet connection.";
    if (code.includes("too-many-requests"))
      return "Too many attempts. Please try again later.";
    if (code.includes("email-already-in-use"))
      return "This email is already registered.";
    return e?.message ?? "An unknown error occurred.";
  };

  const goToWelcome = (displayName?: string) => {
    const name =
      displayName?.trim() ||
      (email.trim().includes("@") ? email.trim().split("@")[0] : "User");

    navigation.reset({
      index: 0,
      routes: [{ name: "Welcome", params: { name, next: "MainTabs" } } as any],
    });
  };

  const handleLogin = async () => {
    if (loading || !canLogin) return;
    try {
      setLoading(true);
      onLogin?.(email.trim(), password);
      await fbLogin({ email: email.trim(), password });
      goToWelcome();
    } catch (e: any) {
      Alert.alert("Login Error", mapFirebaseError(e));
      console.log("fbLogin error", e);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    if (!canSignup || loading) return;
    try {
      setLoading(true);
      onRegister?.({ email: email.trim(), password });

      if (!EMAIL_RE.test(email.trim())) {
        Alert.alert("Sign Up Error", "Enter a valid email.");
        return;
      }
      const methods = await auth().fetchSignInMethodsForEmail(email.trim());
      if (methods.length > 0) {
        Alert.alert("Sign Up Error", "This email is already registered.");
        setEmailTaken(true);
        return;
      }

      await fbRegister({ email: email.trim(), password });
      goToWelcome();
    } catch (e: any) {
      Alert.alert("Sign Up Error", mapFirebaseError(e));
      console.log("fbRegister error", e);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    try {
      if (!EMAIL_RE.test(email.trim())) {
        Alert.alert("Warning", "Please enter a valid email to reset your password.");
        return;
      }
      await fbForgotPassword(email.trim());
      onForgotPassword?.();
      Alert.alert("Sent", "A password reset link has been sent to your email.");
    } catch (e: any) {
      Alert.alert("Error", mapFirebaseError(e));
    }
  };

  const handleGoogle = async () => {
    if (loadingGoogle) return;
    try {
      setLoadingGoogle(true);
      onGoogle?.();

      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      await GoogleSignin.signIn();

      const { idToken } = await GoogleSignin.getTokens();
      if (!idToken) throw new Error("Failed to get Google idToken.");

      const credential = auth.GoogleAuthProvider.credential(idToken);
      const userCred = await auth().signInWithCredential(credential);

      const displayName =
        userCred?.user?.displayName || (userCred?.additionalUserInfo as any)?.profile?.name;
      goToWelcome(displayName);
    } catch (err: any) {
      if (err?.code === statusCodes.SIGN_IN_CANCELLED) {
        // user cancelled
      } else if (err?.code === statusCodes.IN_PROGRESS) {
        Alert.alert("Info", "A sign-in operation is already in progress.");
      } else if (err?.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        Alert.alert("Error", "Google Play Services is not available or needs update.");
      } else {
        Alert.alert("Error", err?.message ?? "Google sign-in failed.");
        console.log("Google sign-in error:", err);
      }
    } finally {
      setLoadingGoogle(false);
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={theme === 'dark' ? 'light-content' : 'dark-content'} />

      <ImageBackground
        source={{ uri: "https://cdn.tua.gov.tr/60c9fb9bdfff6.jpg" }}
        resizeMode="cover"
        style={StyleSheet.absoluteFill}
        blurRadius={18}
      />

      <View style={[styles.backdrop, { backgroundColor: colors.background + '77' }]} />

      <KeyboardAvoidingView
        behavior={Platform.select({ ios: "padding", android: undefined })}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View
            style={[
              styles.card,
              {
                backgroundColor: colors.card,
                borderColor: colors.card,
              },
            ]}
          >
            {/* Tabs */}
            <View
              style={[
                styles.tabs,
                { backgroundColor: colors.background, borderColor: colors.card },
              ]}
            >
              <Pressable
                onPress={() => setTab("login")}
                style={[
                  styles.tabbtn,
                  tab === "login" && { backgroundColor: colors.card, borderColor: colors.card },
                ]}
              >
                <Text
                  style={[
                    styles.tabText,
                    { color: colors.text },
                    tab === "login" && { color: colors.primary },
                  ]}
                >
                  Login
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setTab("signup")}
                style={[
                  styles.tabbtn,
                  tab === "signup" && { backgroundColor: colors.card, borderColor: colors.card },
                ]}
              >
                <Text
                  style={[
                    styles.tabText,
                    { color: colors.text },
                    tab === "signup" && { color: colors.primary },
                  ]}
                >
                  Sign Up
                </Text>
              </Pressable>
            </View>

            <Text style={[styles.title, { color: colors.text }]}>
              {tab === "login" ? "Login" : "Sign Up"}
            </Text>
            <Text style={[styles.subtitle, { color: colors.text }]}>
              {tab === "login"
                ? "Start comparing prices!"
                : "Join and start comparing prices!"}
            </Text>

            {/* EMAIL */}
            <View style={styles.inputWrapper}>
              <TextInput
                value={email}
                onChangeText={(t) => {
                  if (!emailTouched) setEmailTouched(true);
                  setEmail(t);
                }}
                placeholder="Email"
                placeholderTextColor={colors.text + '66'}
                autoCapitalize="none"
                keyboardType="email-address"
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.card,
                    color: colors.text,
                    borderColor: colors.card,
                  },
                  emailTouched && (!!emailError || emailTaken) && styles.inputError,
                ]}
                returnKeyType="next"
              />
              {emailTouched && !!emailError && (
                <Text style={styles.errText}>{emailError}</Text>
              )}
              {tab === "signup" && emailTouched && (
                <>
                  {emailBusy && <Text style={styles.infoText}>Checking email…</Text>}
                  {emailTaken === true && !emailError && (
                    <Text style={styles.errText}>This email is already registered.</Text>
                  )}
                  {emailTaken === false && !emailError && (
                    <Text style={styles.okText}>This email is available.</Text>
                  )}
                </>
              )}
            </View>

            {/* PASSWORD */}
            <View style={styles.inputWrapper}>
              <TextInput
                value={password}
                onChangeText={(t) => {
                  if (!passwordTouched) setPasswordTouched(true);
                  setPassword(t);
                }}
                placeholder="Password"
                placeholderTextColor={colors.text + '66'}
                secureTextEntry
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.card,
                    color: colors.text,
                    borderColor: colors.card,
                  },
                  passwordTouched && !!passwordError && styles.inputError,
                ]}
                returnKeyType={tab === "login" ? "done" : "next"}
                onSubmitEditing={tab === "login" ? handleLogin : undefined}
              />
              {passwordTouched && !!passwordError && (
                <Text style={styles.errText}>{passwordError}</Text>
              )}
            </View>

            {/* CONFIRM PASSWORD */}
            {tab === "signup" && (
              <View style={styles.inputWrapper}>
                <TextInput
                  value={confirm}
                  onChangeText={(t) => {
                    if (!confirmTouched) setConfirmTouched(true);
                    setConfirm(t);
                  }}
                  placeholder="Confirm password"
                  placeholderTextColor={colors.text + '66'}
                  secureTextEntry
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.card,
                      color: colors.text,
                      borderColor: colors.card,
                    },
                    confirmTouched && !!confirmError && styles.inputError,
                  ]}
                  returnKeyType="done"
                  onSubmitEditing={handleRegister}
                />
                {confirmTouched && !!confirmError && (
                  <Text style={styles.errText}>{confirmError}</Text>
                )}
              </View>
            )}

            {tab === "login" && (
              <Pressable hitSlop={8} onPress={handleForgotPassword} style={styles.forgotRow}>
                <Text style={[styles.link, { color: colors.primary }]}>
                  {loading ? "..." : "Forgot password"}
                </Text>
              </Pressable>
            )}

            {/* PRIMARY BUTTON */}
            {tab === "login" ? (
              <Pressable
                onPress={handleLogin}
                disabled={loading || !canLogin}
                style={({ pressed }) => [
                  styles.primaryBtn,
                  { backgroundColor: colors.primary },
                  (!canLogin || loading) && { opacity: 0.5 },
                  pressed && { opacity: 0.9 },
                ]}
              >
                <Text style={styles.primaryBtnText}>
                  {loading ? "..." : "Login"}
                </Text>
              </Pressable>
            ) : (
              <Pressable
                onPress={handleRegister}
                disabled={!canSignup || loading}
                style={({ pressed }) => [
                  styles.primaryBtn,
                  { backgroundColor: colors.primary },
                  (!canSignup || loading) && { opacity: 0.5 },
                  pressed && { opacity: 0.9 },
                ]}
              >
                <Text style={styles.primaryBtnText}>
                  {loading ? "..." : "Sign Up"}
                </Text>
              </Pressable>
            )}

            <View style={[styles.separator, { backgroundColor: colors.card }]} />

            {/* GOOGLE BUTTON */}
            <Pressable
              onPress={handleGoogle}
              style={[
                styles.googleBtn,
                { backgroundColor: colors.card, borderColor: colors.card },
              ]}
              disabled={loadingGoogle}
            >
              <Image source={GoogleIcon} style={styles.googleIcon} />
              <Text style={[styles.googleText, { color: colors.text }]}>
                {tab === "login" ? "Log in with Google" : "Sign up with Google"}
              </Text>
              {loadingGoogle && <ActivityIndicator style={{ marginLeft: 8 }} color={colors.primary} />}
            </Pressable>

            {tab === "login" && <View style={styles.footerRow} />}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

export default LoginScreen;

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0a1118', // override ediliyor
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(7, 12, 16, 0.45)', // override ediliyor
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingVertical: 28,
    justifyContent: 'center',
  },
  card: {
    backgroundColor: CARD_BG,
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 12,
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: '#0f1820',
    borderRadius: 14,
    padding: 4,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    marginBottom: 14,
  },
  tabbtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 10,
  },
  tabBtnActive: {
    backgroundColor: '#121c26',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  tabText: {
    color: '#9fb2c8',
    fontFamily: Fonts.bold,
  },
  tabTextActive: {
    color: PRIMARY,
  },
  title: {
    color: '#e6eef7',
    fontSize: 28,
    textAlign: 'center',
    fontFamily: Fonts.bold,
  },
  subtitle: {
    marginTop: 6,
    color:'#14a5a3ff',
    textAlign: 'center',
    fontFamily: Fonts.bold,
  },
  inputWrapper: {
    marginTop: 18,
  },
  input: {
    backgroundColor: FIELD_BG,
    color: '#e6eef7',
    paddingHorizontal: 16,
    paddingVertical: Platform.select({ ios: 14, android: 12 }),
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    fontFamily: Fonts.bold,
  },
  inputError: {
    borderColor: '#e86a6a',
  },
  errText: {
    marginTop: 6,
    color: '#e86a6a',
    fontFamily: Fonts.bold,
    fontSize: 12,
  },
  okText: {
    marginTop: 6,
    color: '#35d0a3',
    fontFamily: Fonts.bold,
    fontSize: 12,
  },
  infoText: {
    marginTop: 6,
    color: '#9fb2c8',
    fontFamily: Fonts.bold,
    fontSize: 12,
  },
  forgotRow: {
    alignSelf: 'flex-end',
    marginTop: 10,
  },
  link: {
    color: PRIMARY,
    fontFamily: Fonts.bold,
  },
  primaryBtn: {
    marginTop: 14,
    backgroundColor: PRIMARY,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: '#00131f',
    fontFamily: Fonts.bold,
    fontSize: 16,
  },
  googleBtn: {
    marginTop: 24,
    backgroundColor: '#131c26',
    borderRadius: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  separator: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.08)',
    marginTop: 18,
  },
  googleText: {
    color: '#e6eef7',
    fontFamily: Fonts.bold,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 18,
  },
  googleIcon: {
    width: 24,
    height: 24,
    marginRight: 8,
    resizeMode: 'contain',
  },
});
