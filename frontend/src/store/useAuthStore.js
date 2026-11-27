import axios from "axios";
import { create } from "zustand";
import toast from "react-hot-toast";

const authApi = axios.create({
  baseURL: "/api/v1/auth",
  withCredentials: true,
});

const getErrorMessage = (error) =>
  error.response?.data?.message || "Something went wrong. Please try again.";

export const useAuthStore = create((set) => ({
  user: null,
  isSigningUp: false,
  isLoggingIn: false,
  isCheckingAuth: true,

  signup: async (credentials) => {
    set({ isSigningUp: true });
    try {
      const { data } = await authApi.post("/signup", credentials);
      set({ user: data.user });
      toast.success("Account created successfully.");
      return true;
    } catch (error) {
      toast.error(getErrorMessage(error));
      return false;
    } finally {
      set({ isSigningUp: false });
    }
  },

  signin: async (credentials) => {
    set({ isLoggingIn: true });
    try {
      const { data } = await authApi.post("/signin", credentials);
      set({ user: data.user });
      toast.success("Signed in successfully.");
      return true;
    } catch (error) {
      toast.error(getErrorMessage(error));
      return false;
    } finally {
      set({ isLoggingIn: false });
    }
  },

  signout: async () => {
    try {
      await authApi.post("/logout");
      set({ user: null });
      toast.success("Signed out successfully.");
      return true;
    } catch (error) {
      toast.error(getErrorMessage(error));
      return false;
    }
  },

  authCheck: async () => {
    try {
      const { data } = await authApi.get("/me");
      set({ user: data.user });
    } catch (error) {
      set({ user: null });
      if (error.response?.status !== 401) {
        toast.error(getErrorMessage(error));
      }
    } finally {
      set({ isCheckingAuth: false });
    }
  },
}));
