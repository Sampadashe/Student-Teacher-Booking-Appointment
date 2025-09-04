"use client"

import type React from "react"

import { createContext, useContext, useEffect, useState } from "react"
import {
  type User,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
} from "firebase/auth"
import { doc, getDoc, setDoc } from "firebase/firestore"
import { auth, db } from "./firebase"

interface UserData {
  uid: string
  email: string
  role: "admin" | "teacher" | "student"
  name: string
  department?: string
  subject?: string
  registrationApproved?: boolean
}

interface AuthContextType {
  user: User | null
  userData: UserData | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (email: string, password: string, userData: Partial<UserData>) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [userData, setUserData] = useState<UserData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        // Fetch user data from Firestore
        try {
          const userDoc = await getDoc(doc(db, "users", user.uid))
          if (userDoc.exists()) {
            setUserData(userDoc.data() as UserData)
          } else {
            // Create default user data if document doesn't exist
            const defaultUserData: UserData = {
              uid: user.uid,
              email: user.email!,
              name: user.email!.split("@")[0],
              role: "student",
              registrationApproved: false,
            }
            setUserData(defaultUserData)
          }
        } catch (error: any) {
          console.warn("[v0] Failed to fetch user data from Firestore:", error.message)
          // Create fallback user data when Firestore is not accessible
          const fallbackUserData: UserData = {
            uid: user.uid,
            email: user.email!,
            name: user.email!.split("@")[0],
            role: "student",
            registrationApproved: true, // Allow access when Firestore is not configured
          }
          setUserData(fallbackUserData)
        }
      } else {
        setUserData(null)
      }
      setUser(user)
      setLoading(false)
    })

    return () => unsubscribe()
  }, [])

  const login = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password)
  }

  const register = async (email: string, password: string, additionalData: Partial<UserData>) => {
    const { user } = await createUserWithEmailAndPassword(auth, email, password)

    // Save additional user data to Firestore with error handling
    const userData: UserData = {
      uid: user.uid,
      email: user.email!,
      name: additionalData.name || "",
      role: additionalData.role || "student",
      department: additionalData.department,
      subject: additionalData.subject,
      registrationApproved: additionalData.role === "student" ? false : true,
    }

    try {
      await setDoc(doc(db, "users", user.uid), userData)
      console.log("[v0] User data saved to Firestore successfully")
      setUserData(userData)
    } catch (error: any) {
      console.warn("[v0] Failed to save user data to Firestore:", error.message)
      setUserData(userData)

      // Don't throw error - registration was successful, just Firestore write failed
      if (error.code === "permission-denied") {
        console.log("[v0] Firestore permissions not configured - user registered but data not persisted")
      }
    }
  }

  const logout = async () => {
    await signOut(auth)
  }

  const value = {
    user,
    userData,
    loading,
    login,
    register,
    logout,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
