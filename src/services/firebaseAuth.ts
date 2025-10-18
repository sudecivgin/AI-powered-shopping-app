import auth from '@react-native-firebase/auth';

type EmailPass = { email: string; password: string };

export const fbLogin = async ({ email, password }: EmailPass) => {
  const cred = await auth().signInWithEmailAndPassword(email, password);
  const idToken = await cred.user.getIdToken();
  return { user: cred.user, idToken };
};

export const fbRegister = async ({ email, password }: EmailPass) => {
  const cred = await auth().createUserWithEmailAndPassword(email, password);
  const idToken = await cred.user.getIdToken();
  return { user: cred.user, idToken };
};

export const fbForgotPassword = async (email: string) => {
  return auth().sendPasswordResetEmail(email);
};

export const fbGetIdToken = async () => {
  const u = auth().currentUser;
  return u ? u.getIdToken() : null;
};
