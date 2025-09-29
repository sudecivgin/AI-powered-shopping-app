import React, { useMemo, useState } from "react";
import { View,Text, StyleSheet, TextInput,
 Pressable, KeyboardAvoidingView, Platform, ScrollView, StatusBar, ImageBackground,
} from "react-native";

type Props = {
  initialTab?: "login" | "signup";
  onLogin?: (email: string, password: string) => void;
  onForgotPassword?: () => void;

  onGoogle?: () => void;
  onRegister?: (payload: { email: string; password: string }) => void;
};

const CARD_BG = "rgba(16,24,32,0.85)";

const FIELD_BG = "#1d2a3a";

const PRIMARY = "#14a5a3ff";

const LoginScreen: React.FC<Props> = ({
  initialTab = "login",
  onLogin,
  onForgotPassword,

  onGoogle,
  onRegister,
}) => {
  const [tab, setTab] = useState<"login" | "signup"> (initialTab);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");

  const canSignup = useMemo(() =>
      /^\S+@\S+\.\S+$/.test(email.trim()) &&

      password.length >= 6 &&
      confirm === password,
    [email, password, confirm]
  );

  const handleLogin = () => onLogin?.(email.trim(), password);
  const handleRegister = () =>
    canSignup && onRegister?.({ email: email.trim(), password });

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />
   <ImageBackground
        source={{
          uri: "https://cdn.tua.gov.tr/60c9fb9bdfff6.jpg", }}

        resizeMode="cover"
        style={StyleSheet.absoluteFill}
        blurRadius={18}/>

   <View style={styles.backdrop} />

  <KeyboardAvoidingView
        behavior={Platform.select({ ios: "padding", android: undefined })}
        style={styles.flex}>

  <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled">
      <View style={styles.card}>

      <View style={styles.tabs}>
          <Pressable
                onPress={() => setTab("login")}
                style={[styles.tabbtn, tab === "login" && styles.tabBtnActive]}>
                <Text
                  style={[styles.tabText, tab === "login" && styles.tabTextActive]}>Login</Text>
              </Pressable>

              <Pressable
                onPress={() => setTab("signup")}
                style={[styles.tabbtn, tab === "signup" && styles.tabBtnActive]}>

                <Text
                  style={[styles.tabText, tab === "signup" && styles.tabTextActive]}>Sign Up</Text>

              </Pressable>
            </View>

      <Text style={styles.title}>
              {tab === "login" ? "Login" : "Sign Up"}
        </Text>
       <Text style={styles.subtitle}>
        
            {tab === "login"
            ? "Start comparing prices!"
             : "Join and start comparing prices!"}
     </Text>

       <View style={styles.inputWrapper}>
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="Email"
                placeholderTextColor="#93a4b8"
                autoCapitalize="none"
                keyboardType="email-address"
                style={styles.input}
                returnKeyType="next"/>

      </View>

   <View style={styles.inputWrapper}>
           <TextInput
             value={password}
                onChangeText={setPassword}
              placeholder="Password"
                placeholderTextColor="#93a4b8"
                secureTextEntry
                style={styles.input}
              returnKeyType={tab === "login" ? "done" : "next"}
                onSubmitEditing={tab === "login" ? handleLogin : undefined}/>
            </View>

    {tab === "signup" && (
     <View style={styles.inputWrapper}>
            <TextInput
                  value={confirm}
              onChangeText={setConfirm}
                  placeholder="Confirm password"
             placeholderTextColor="#93a4b8"
                secureTextEntry
                  style={styles.input}
                  returnKeyType="done"
                  onSubmitEditing={handleRegister}/>

              </View>)}

         {tab === "login" && (
              <Pressable
                hitSlop={8}
                onPress={onForgotPassword}
                style={styles.forgotRow}>

                <Text style={styles.link}>Forgot password</Text>
              </Pressable>)}
      {tab === "login" ? (
              <Pressable
                onPress={handleLogin}
                style={({ pressed }) => [
                  styles.primaryBtn,
                  pressed && { opacity: 0.9 },
                ]} >
                <Text style={styles.primaryBtnText}>Login</Text>
              </Pressable>
    ) : (
              <Pressable
                onPress={handleRegister}
                disabled={!canSignup}
                style={({ pressed }) => [
                  styles.primaryBtn,
                  !canSignup && { opacity: 0.5 },
                  pressed && { opacity: 0.9 }, ]}>

                <Text style={styles.primaryBtnText}>Sign Up</Text>
              </Pressable>
            )}

        <View style={styles.separator} />
            <Pressable
              onPress={onGoogle}
              style={({ pressed }) => [
                styles.googleBtn,
                pressed && { opacity: 0.9 },
              ]}>

              <Text style={styles.google}>G</Text>
              <Text style={styles.googleText}>
                {tab === "login" ? "Log in with Google" : "Sign up with Google"}
              </Text>
            </Pressable>

            {tab === "login" && (
     <View style={styles.footerRow}>
            
              </View> )}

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
     backgroundColor: "#0a1118" ,

  },

  backdrop: { 
    ...StyleSheet.absoluteFillObject, 
    backgroundColor: "rgba(7, 12, 16, 0.45)" ,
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
     fontWeight: "700" ,
    },

  tabTextActive: { 
    color: PRIMARY,
   },

  title: {
    color: "#e6eef7",
    fontSize: 28,
    fontWeight: "800",
    textAlign: "center",
    fontFamily: "Helvetica",
  },

  subtitle: {
     marginTop: 6, 
     color: "#9fb2c8",
      textAlign: "center",
     },

  inputWrapper: { 
    marginTop: 18 ,
  },

  input: {

    backgroundColor: FIELD_BG,
    color: "#e6eef7",
    paddingHorizontal: 16,
    paddingVertical: Platform.select({ ios: 14, android: 12 }),
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
    fontSize: 15,
  },

  forgotRow: {
     alignSelf: "flex-end",
      marginTop: 10 ,
    },

  link: { 
    color: PRIMARY, 
    fontSize: 13 ,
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
     fontWeight: "700",
      fontSize: 16 },

 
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
   marginTop: 18 ,
    },

  google: {
    width: 26,
    height: 26,
    borderRadius: 13,
    textAlign: "center",
    textAlignVertical: "center",
    lineHeight: 26,
    backgroundColor: "#0b1118",
    color: "#ffffff",
    fontWeight: "800",
    marginRight: 4,
  },

  googleText: { color: "#e6eef7",
     fontWeight: "600" ,
    },

 

  footerMuted: { 
    color: "#9fb2c8",
   },

  footerLink: {
     color: PRIMARY,
      fontWeight: "700" ,
    },

     footerRow: { 
    flexDirection: "row", 
    justifyContent: "center",
     marginTop: 18 
    },
});
