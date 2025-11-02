// AuthContext.tsx
import React, { createContext, useState, useContext, useEffect, ReactNode } from "react"
import api from "../utils/api" // <-- preserved import (no changes to backend integration)

export interface User {
  _id?: string;
  id?:string;
  email?: string;
  password?: string;
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  dateOfBirth?: string | Date;
  gender?: "male" | "female" | "other" | "prefer-not-to-say";
  country?: string;
  city?: string;
  occupation?: string;
  interests?: string[];
  name?: string;
  avatar?: string;
  bio?: string;
  socialMedia?: {
    twitter?: string;
    facebook?: string;
    instagram?: string;
    linkedin?: string;
  };
  theme?: string;
  customTheme?: {
    primaryColor?: string;
    secondaryColor?: string;
    fontFamily?: string;
  };
  notifications?: {
    email?: boolean;
    push?: boolean;
    comments?: boolean;
    likes?: boolean;
  };
  isEmailVerified?: boolean;
  isActive?: boolean;
  lastLoginDate?: string | Date;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

export interface LoginResponse {
  token: string
  user: User
}

export interface RegisterResponse {
  // if your signup returns user or message, add fields here; kept generic
  [key: string]: any
}

export interface AuthContextType {
  currentUser: User | null
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>
  register: (userData: Record<string, any>) => Promise<{ success: boolean; error?: string; details?: any[] }>
  logout: () => void
  token: string | null
  loading: boolean
  updateCurrentUser: (updatedUser: User) => void
  fetchCurrentUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const useAuth = (): AuthContextType => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used within AuthProvider")
  return ctx
}

interface AuthProviderProps {
  children: ReactNode
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [token, setToken] = useState<string | null>(() => localStorage.getItem("token"))

  useEffect(() => {
    if (token) {
      fetchCurrentUser()
    } else {
      setLoading(false)
    }
    // We intentionally depend on token only. (!important - do not change fetch logic)
  }, [token])

  /**
   * Fetch current user from backend
   * BACKEND PRESERVED: this function uses `api.get("/api/v1/auth/me")` exactly as in original.
   */
  const fetchCurrentUser = async (): Promise<void> => {
    try {
      const response = await api.get("/api/v1/auth/me") // <-- backend endpoint preserved
      // assume response.data contains user object (kept same as original)
      setCurrentUser(response.data)
    } catch (error: any) {
      if (error.response?.status === 401 || error.response?.status === 403) {
        // preserve behavior of removing token on auth errors
        localStorage.removeItem("token")
        setToken(null)
        setCurrentUser(null)
      }
      // keep original error logging behavior
      console.error("Error fetching current user:", error)
    } finally {
      setLoading(false)
    }
  }

  /**
   * Login (preserve backend API call and response handling)
   * BACKEND PRESERVED: POST to "/api/v1/auth/login" and token handling preserved.
   */
  const login = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const response = await api.post("/api/v1/auth/login", {
        email,
        password,
      }) // <-- preserved API call and payload

      const { token: respToken, user } = response.data as LoginResponse
      localStorage.setItem("token", respToken) // preserve localStorage key
      setToken(respToken)
      setCurrentUser(user)

      return { success: true }
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.error || "Login failed",
      }
    }
  }

  /**
   * Register (preserve backend API call and error extraction)
   * BACKEND PRESERVED: POST to "/api/v1/auth/signup"
   */
  const register = async (userData: Record<string, any>): Promise<{ success: boolean; error?: string; details?: any[] }> => {
    try {
      await api.post("/api/v1/auth/signup", userData) // <-- preserved API call
      return { success: true }
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.error || "Registration failed",
        details: error.response?.data?.details || [],
      }
    }
  }

  const logout = (): void => {
    localStorage.removeItem("token") // preserve token clearing behavior
    setToken(null)
    setCurrentUser(null)
  }

  const updateCurrentUser = (updatedUser: User): void => {
    setCurrentUser(updatedUser)
  }

  const value: AuthContextType = {
    currentUser,
    login,
    register,
    logout,
    token,
    loading,
    updateCurrentUser,
    fetchCurrentUser,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
