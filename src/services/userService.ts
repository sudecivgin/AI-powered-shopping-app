// services/userService.ts
import { api } from "../lib/api";

export async function registerUserToBackend(email: string) {
  try {
    const res = await api.post("/api/users/register", { email });
    console.log("✅ Backend kullanıcı kaydı:", res.data);
    return res.data;
  } catch (e: any) {
    console.log("❌ Backend kayıt hatası:", e?.response?.data);
  }
}