import React, { useMemo, useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  ImageBackground,
  Image,
  Alert,
  ActivityIndicator,
} from "react-native";
import EulaModal from '../constants/modals/EulaModals';

import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../navigation/AppNavigation";
import Fonts from "../constants/Fonts";
import {
  fbLogin,
  fbRegister,
  fbForgotPassword,
} from "../services/firebaseAuth";
import {
  GoogleSignin,
  statusCodes,
} from "@react-native-google-signin/google-signin";
import auth from "@react-native-firebase/auth";
import { useAppTheme } from "../theme/ThemeContext";
import { useTranslation } from "react-i18next";

type Props = {
  initialTab?: "login" | "signup";
  onLogin?: (email: string, password: string) => void;
  onForgotPassword?: () => void;
  onGoogle?: () => void;
  onRegister?: (payload: { email: string; password: string }) => void;
};

type Nav = NativeStackNavigationProp<RootStackParamList, "Login">;

const CARD_BG = "rgba(16,24,32,0.85)";
const GoogleIcon = require("../assets/icons/google.png");
const FIELD_BG = "#1d2a3a";
const PRIMARY = "#14a5a3ff";

const EMAIL_RE = /^\S+@\S+\.\S+$/;

const LoginScreen: React.FC<Props> = ({
  initialTab = "login",
  onLogin,
  onForgotPassword,
  onGoogle,
  onRegister,
}) => {
  const navigation = useNavigation<Nav>();
  const { theme, colors } = useAppTheme();
  const { t } = useTranslation();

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

  // 🔹 EULA / KVKK durumu
  const [termsAccepted, setTermsAccepted] = useState(false);
const [showEula, setShowEula] = useState(true); 

  const emailFormatErr = useCallback(
    (v: string) => {
      return v.trim().length === 0
        ? t("emailRequired")
        : !EMAIL_RE.test(v.trim())
        ? t("emailInvalid")
        : "";
    },
    [t]
  );

  const passwordErr = useCallback(
    (v: string) => {
      if (v.length === 0) return t("passwordRequired");
      if (v.length < 6) return t("passwordMinLength");

      const hasNumber = /\d/.test(v);
      const hasSymbol = /[!@#$%^&*(),.?":{}|<>]/.test(v);

      if (!hasNumber && !hasSymbol) return t("passwordNumberSymbol");
      if (!hasNumber) return t("passwordNumber");
      if (!hasSymbol) return t("passwordSymbol");

      return "";
    },
    [t]
  );

  const confirmErr = useCallback(
    (p: string, c: string) => {
      return c.length === 0
        ? t("confirmPasswordRequired")
        : p !== c
        ? t("passwordsNotMatch")
        : "";
    },
    [t]
  );

  useEffect(() => {
    const err = emailFormatErr(email);
    setEmailError(err);

    if (tab === "signup" && emailTouched && !err && email.trim()) {
      setEmailBusy(true);
      setEmailTaken(null);
      const timeout = setTimeout(async () => {
        try {
          const methods = await auth().fetchSignInMethodsForEmail(
            email.trim()
          );
          setEmailTaken(methods.length > 0);
        } catch {
          setEmailTaken(null);
        } finally {
          setEmailBusy(false);
        }
      }, 350);
      return () => clearTimeout(timeout);
    } else {
      setEmailBusy(false);
      setEmailTaken(null);
    }
  }, [email, tab, emailTouched, emailFormatErr]);

  useEffect(() => {
    setPasswordError(passwordErr(password));
  }, [password, passwordErr]);

  useEffect(() => {
    if (tab === "signup") {
      setConfirmError(confirmErr(password, confirm));
    } else {
      setConfirmError("");
    }
  }, [confirm, password, tab, confirmErr]);

  // 🔹 İlk açılışta EULA kabul edilmiş mi kontrolü
 
  const canLogin = useMemo(() => {
    return !emailFormatErr(email) && !passwordErr(password);
  }, [email, password, emailFormatErr, passwordErr]);

  const canSignup = useMemo(() => {
    const okFormat = !emailError;
    const okNotTaken = emailTaken === false || emailTaken === null;
    const okPass = !passwordError;
    const okConfirm = !confirmError && confirm.length > 0;
    return okFormat && okNotTaken && okPass && okConfirm && !emailBusy;
  }, [emailError, emailTaken, passwordError, confirmError, confirm, emailBusy]);

  const mapFirebaseError = useCallback(
    (e: any) => {
      const code = e?.code ?? "";
      if (code.includes("invalid-credential") || code.includes("wrong-password"))
        return t("errorInvalidCredentials");
      if (code.includes("user-not-found")) return t("errorUserNotFound");
      if (code.includes("network-request-failed")) return t("errorNetwork");
      if (code.includes("too-many-requests"))
        return t("errorTooManyRequests");
      if (code.includes("email-already-in-use"))
        return t("errorEmailInUse");
      return e?.message ?? t("errorUnknown");
    },
    [t]
  );

  const goToWelcome = useCallback(
    (displayName?: string) => {
      const name =
        displayName?.trim() ||
        (email.trim().includes("@")
          ? email.trim().split("@")[0]
          : t("defaultUser"));

      navigation.reset({
        index: 0,
        routes: [{ name: "Welcome", params: { name, next: "MainTabs" } } as any],
      });
    },
    [email, navigation, t]
  );

  const ensureTermsAccepted = () => {
    if (!termsAccepted) {
      Alert.alert(
        t("warning"),
        "Uygulamayı kullanmadan önce kullanım şartlarını ve KVKK aydınlatma metnini kabul etmelisiniz."
      );
      setShowEula(true);
      return false;
    }
    return true;
  };

  const handleLogin = async () => {
    if (!ensureTermsAccepted()) return;
    if (loading || !canLogin) return;
    try {
      setLoading(true);
      onLogin?.(email.trim(), password);
      await fbLogin({ email: email.trim(), password });
      goToWelcome();
    } catch (e: any) {
      Alert.alert(t("loginError"), mapFirebaseError(e));
      console.log("fbLogin error", e);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    if (!ensureTermsAccepted()) return;
    if (!canSignup || loading) return;
    try {
      setLoading(true);
      onRegister?.({ email: email.trim(), password });

      if (!EMAIL_RE.test(email.trim())) {
        Alert.alert(t("signUpError"), t("emailInvalid"));
        return;
      }
      const methods = await auth().fetchSignInMethodsForEmail(email.trim());
      if (methods.length > 0) {
        Alert.alert(t("signUpError"), t("emailAlreadyRegistered"));
        setEmailTaken(true);
        return;
      }

      await fbRegister({ email: email.trim(), password });
      goToWelcome();
    } catch (e: any) {
      Alert.alert(t("signUpError"), mapFirebaseError(e));
      console.log("fbRegister error", e);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    try {
      if (!EMAIL_RE.test(email.trim())) {
        Alert.alert(t("warning"), t("enterValidEmailReset"));
        return;
      }
      await fbForgotPassword(email.trim());
      onForgotPassword?.();
      Alert.alert(t("sent"), t("passwordResetSent"));
    } catch (e: any) {
      Alert.alert(t("error"), mapFirebaseError(e));
    }
  };

  const handleGoogle = async () => {
    if (!ensureTermsAccepted()) return;
    if (loadingGoogle) return;
    try {
      setLoadingGoogle(true);
      onGoogle?.();

      await GoogleSignin.hasPlayServices({
        showPlayServicesUpdateDialog: true,
      });
      await GoogleSignin.signIn();

      const { idToken } = await GoogleSignin.getTokens();
      if (!idToken) throw new Error(t("errorGoogleToken"));

      const credential = auth.GoogleAuthProvider.credential(idToken);
      const userCred = await auth().signInWithCredential(credential);

      const displayName =
        userCred?.user?.displayName ||
        (userCred?.additionalUserInfo as any)?.profile?.name;
      goToWelcome(displayName);
    } catch (err: any) {
      if (err?.code === statusCodes.SIGN_IN_CANCELLED) {
        // user cancelled
      } else if (err?.code === statusCodes.IN_PROGRESS) {
        Alert.alert(t("info"), t("signInProgress"));
      } else if (err?.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        Alert.alert(t("error"), t("playServicesNotAvailable"));
      } else {
        Alert.alert(t("error"), err?.message ?? t("googleSignInFailed"));
        console.log("Google sign-in error:", err);
      }
    } finally {
      setLoadingGoogle(false);
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <StatusBar
        barStyle={theme === "dark" ? "light-content" : "dark-content"}
      />

      <ImageBackground
        source={{ uri: "https://cdn.tua.gov.tr/60c9fb9bdfff6.jpg" }}
        resizeMode="cover"
        style={StyleSheet.absoluteFill}
        blurRadius={18}
      />

      <View
        style={[
          styles.backdrop,
          { backgroundColor: colors.background + "77" },
        ]}
      />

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
                  tab === "login" && {
                    backgroundColor: colors.card,
                    borderColor: colors.card,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.tabText,
                    { color: colors.text },
                    tab === "login" && { color: colors.primary },
                  ]}
                >
                  {t("login")}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setTab("signup")}
                style={[
                  styles.tabbtn,
                  tab === "signup" && {
                    backgroundColor: colors.card,
                    borderColor: colors.card,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.tabText,
                    { color: colors.text },
                    tab === "signup" && { color: colors.primary },
                  ]}
                >
                  {t("signUp")}
                </Text>
              </Pressable>
            </View>

            <Text style={[styles.title, { color: colors.text }]}>
              {tab === "login" ? t("login") : t("signUp")}
            </Text>
            <Text style={[styles.subtitle, { color: colors.text }]}>
              {tab === "login"
                ? t("startComparingPrices")
                : t("joinAndStartComparing")}
            </Text>

            <View style={styles.inputWrapper}>
              <TextInput
                value={email}
                onChangeText={(text) => {
                  if (!emailTouched) setEmailTouched(true);
                  setEmail(text);
                }}
                placeholder={t("email")}
                placeholderTextColor={colors.text + "66"}
                autoCapitalize="none"
                keyboardType="email-address"
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.card,
                    color: colors.text,
                    borderColor: colors.card,
                  },
                  emailTouched &&
                    (!!emailError || emailTaken) &&
                    styles.inputError,
                ]}
                returnKeyType="next"
              />
              {emailTouched && !!emailError && (
                <Text style={styles.errText}>{emailError}</Text>
              )}
              {tab === "signup" && emailTouched && (
                <>
                  {emailBusy && (
                    <Text style={styles.infoText}>
                      {t("checkingEmail")}
                    </Text>
                  )}
                  {emailTaken === true && !emailError && (
                    <Text style={styles.errText}>
                      {t("emailAlreadyRegistered")}
                    </Text>
                  )}
                  {emailTaken === false && !emailError && (
                    <Text style={styles.okText}>{t("emailAvailable")}</Text>
                  )}
                </>
              )}
            </View>

            <View style={styles.inputWrapper}>
              <TextInput
                value={password}
                onChangeText={(text) => {
                  if (!passwordTouched) setPasswordTouched(true);
                  setPassword(text);
                }}
                placeholder={t("password")}
                placeholderTextColor={colors.text + "66"}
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

            {tab === "signup" && (
              <View style={styles.inputWrapper}>
                <TextInput
                  value={confirm}
                  onChangeText={(text) => {
                    if (!confirmTouched) setConfirmTouched(true);
                    setConfirm(text);
                  }}
                  placeholder={t("confirmPassword")}
                  placeholderTextColor={colors.text + "66"}
                  secureTextEntry
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.card,
                      color: colors.text,
                      borderColor: colors.card,
                    },
                    confirmTouched &&
                      !!confirmError &&
                      styles.inputError,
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
              <Pressable
                hitSlop={8}
                onPress={handleForgotPassword}
                style={styles.forgotRow}
              >
                <Text style={[styles.link, { color: colors.primary }]}>
                  {loading ? "..." : t("forgotPassword")}
                </Text>
              </Pressable>
            )}

            {tab === "login" ? (
              <Pressable
                onPress={handleLogin}
                disabled={loading || !canLogin || !termsAccepted}
                style={({ pressed }) => [
                  styles.primaryBtn,
                  { backgroundColor: colors.primary },
                  (!canLogin || loading || !termsAccepted) && {
                    opacity: 0.5,
                  },
                  pressed && { opacity: 0.9 },
                ]}
              >
                <Text style={styles.primaryBtnText}>
                  {loading ? "..." : t("login")}
                </Text>
              </Pressable>
            ) : (
              <Pressable
                onPress={handleRegister}
                disabled={!canSignup || loading || !termsAccepted}
                style={({ pressed }) => [
                  styles.primaryBtn,
                  { backgroundColor: colors.primary },
                  (!canSignup || loading || !termsAccepted) && {
                    opacity: 0.5,
                  },
                  pressed && { opacity: 0.9 },
                ]}
              >
                <Text style={styles.primaryBtnText}>
                  {loading ? "..." : t("signUp")}
                </Text>
              </Pressable>
            )}

            <View
              style={[styles.separator, { backgroundColor: colors.card }]}
            />

            <Pressable
              onPress={handleGoogle}
              style={[
                styles.googleBtn,
                { backgroundColor: colors.card, borderColor: colors.card },
              ]}
              disabled={loadingGoogle || !termsAccepted}
            >
              <Image source={GoogleIcon} style={styles.googleIcon} />
              <Text style={[styles.googleText, { color: colors.text }]}>
                {tab === "login"
                  ? t("loginWithGoogle")
                  : t("signUpWithGoogle")}
              </Text>
              {loadingGoogle && (
                <ActivityIndicator
                  style={{ marginLeft: 8 }}
                  color={colors.primary}
                />
              )}
            </Pressable>

            {tab === "login" && <View style={styles.footerRow} />}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* 🔹 EULA / KVKK Modal */}
      <EulaModal
        visible={showEula}
        onAccepted={() => {
          setTermsAccepted(true);
          setShowEula(false);
        }}
      />
    </View>
  );
};

export default LoginScreen;

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#0a1118",
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(7, 12, 16, 0.45)",
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingVertical: 28,
    justifyContent: "center",
  },
  card: {
    backgroundColor: CARD_BG,
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 12,
  },
  tabs: {
    flexDirection: "row",
    backgroundColor: "#0f1820",
    borderRadius: 14,
    padding: 4,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
    marginBottom: 14,
  },
  tabbtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    borderRadius: 10,
  },
  tabBtnActive: {
    backgroundColor: "#121c26",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
  },
  tabText: {
    color: "#9fb2c8",
    fontFamily: Fonts.bold,
  },
  tabTextActive: {
    color: PRIMARY,
  },
  title: {
    color: "#e6eef7",
    fontSize: 28,
    textAlign: "center",
    fontFamily: Fonts.bold,
  },
  subtitle: {
    marginTop: 6,
    color: "#14a5a3ff",
    textAlign: "center",
    fontFamily: Fonts.bold,
  },
  inputWrapper: {
    marginTop: 18,
  },
  input: {
    backgroundColor: FIELD_BG,
    color: "#e6eef7",
    paddingHorizontal: 16,
    paddingVertical: Platform.select({ ios: 14, android: 12 }),
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
    fontFamily: Fonts.bold,
  },
  inputError: {
    borderColor: "#e86a6a",
  },
  errText: {
    marginTop: 6,
    color: "#e86a6a",
    fontFamily: Fonts.bold,
    fontSize: 12,
  },
  okText: {
    marginTop: 6,
    color: "#35d0a3",
    fontFamily: Fonts.bold,
    fontSize: 12,
  },
  infoText: {
    marginTop: 6,
    color: "#9fb2c8",
    fontFamily: Fonts.bold,
    fontSize: 12,
  },
  forgotRow: {
    alignSelf: "flex-end",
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
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: {
    color: "#00131f",
    fontFamily: Fonts.bold,
    fontSize: 16,
  },
  googleBtn: {
    marginTop: 24,
    backgroundColor: "#131c26",
    borderRadius: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  separator: {
    height: 1,
    backgroundColor: "rgba(255,255,255,0.08)",
    marginTop: 18,
  },
  googleText: {
    color: "#e6eef7",
    fontFamily: Fonts.bold,
  },
  footerRow: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 18,
  },
  googleIcon: {
    width: 24,
    height: 24,
    marginRight: 8,
    resizeMode: "contain",
  },
});
