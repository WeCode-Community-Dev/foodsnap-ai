import { api } from "./client";
import * as SecureStore from "expo-secure-store";

export async function register(email: string, password: string) {
  const response = await api.post("/api/auth/register", { email, password });
  const { access_token } = response.data;
  await SecureStore.setItemAsync("auth_token", access_token);
  return response.data;
}

export async function login(email: string, password: string) {
  const response = await api.post("/api/auth/login", { email, password });
  const { access_token } = response.data;
  await SecureStore.setItemAsync("auth_token", access_token);
  return response.data;
}

export async function logout() {
  await SecureStore.deleteItemAsync("auth_token");
}

export async function getToken(): Promise<string | null> {
  return await SecureStore.getItemAsync("auth_token");
}

export async function isAuthenticated(): Promise<boolean> {
  const token = await getToken();
  return token !== null;
}
