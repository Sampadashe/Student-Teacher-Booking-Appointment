"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { useAuth } from "@/lib/auth-context"
import { logger } from "@/lib/logger"
import { Calendar, AlertCircle, CheckCircle } from "lucide-react"
import AdminDashboard from "@/components/admin-dashboard"
import TeacherDashboard from "@/components/teacher-dashboard"
import StudentDashboard from "@/components/student-dashboard"

export default function HomePage() {
  const { user, userData, login, register, logout, loading } = useAuth()
  const [loginForm, setLoginForm] = useState({ email: "", password: "" })
  const [registerForm, setRegisterForm] = useState({
    email: "",
    password: "",
    name: "",
    role: "student" as "admin" | "teacher" | "student",
    department: "",
    subject: "",
  })

  const [loginError, setLoginError] = useState("")
  const [registerError, setRegisterError] = useState("")
  const [registerSuccess, setRegisterSuccess] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoginError("")
    setIsSubmitting(true)

    try {
      await login(loginForm.email, loginForm.password)
      logger.info("User logged in", loginForm.email)
    } catch (error: any) {
      logger.error("Login failed", loginForm.email, error)
      if (error.code === "auth/user-not-found") {
        setLoginError("No account found with this email address.")
      } else if (error.code === "auth/wrong-password") {
        setLoginError("Incorrect password. Please try again.")
      } else if (error.code === "auth/invalid-email") {
        setLoginError("Please enter a valid email address.")
      } else if (error.code === "auth/too-many-requests") {
        setLoginError("Too many failed attempts. Please try again later.")
      } else {
        setLoginError("Login failed. Please check your credentials and try again.")
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setRegisterError("")
    setRegisterSuccess("")
    setIsSubmitting(true)

    try {
      await register(registerForm.email, registerForm.password, {
        name: registerForm.name,
        role: registerForm.role,
        department: registerForm.department,
        subject: registerForm.subject,
      })
      logger.info("User registered", registerForm.email, { role: registerForm.role })
      setRegisterSuccess("Registration successful! Please wait for admin approval if you're a teacher or admin.")
      setRegisterForm({
        email: "",
        password: "",
        name: "",
        role: "student",
        department: "",
        subject: "",
      })
    } catch (error: any) {
      logger.error("Registration failed", registerForm.email, error)
      if (error.code === "auth/email-already-in-use") {
        setRegisterError("An account with this email already exists. Please use a different email or try logging in.")
      } else if (error.code === "auth/weak-password") {
        setRegisterError("Password is too weak. Please use at least 6 characters.")
      } else if (error.code === "auth/invalid-email") {
        setRegisterError("Please enter a valid email address.")
      } else if (error.code === "auth/operation-not-allowed") {
        setRegisterError("Registration is currently disabled. Please contact support.")
      } else {
        setRegisterError("Registration failed. Please try again or contact support.")
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleLogout = async () => {
    try {
      await logout()
      logger.info("User logged out", userData?.uid)
    } catch (error) {
      logger.error("Logout failed", userData?.uid, error)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (user && userData) {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b bg-card">
          <div className="container mx-auto px-4 py-4 flex justify-between items-center">
            <div className="flex items-center space-x-2">
              <Calendar className="h-8 w-8 text-primary" />
              <h1 className="text-2xl font-bold font-sans">EduBook</h1>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-muted-foreground">
                Welcome, {userData.name} ({userData.role})
              </span>
              <Button variant="outline" onClick={handleLogout}>
                Logout
              </Button>
            </div>
          </div>
        </header>

        <main className="container mx-auto px-4 py-8">
          {userData.role === "admin" && <AdminDashboard />}
          {userData.role === "teacher" && <TeacherDashboard />}
          {userData.role === "student" && <StudentDashboard />}
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center space-x-2 mb-4">
            <Calendar className="h-12 w-12 text-primary" />
            <h1 className="text-4xl font-bold font-sans">EduBook</h1>
          </div>
          <p className="text-muted-foreground">Modern appointment booking system for educational institutions</p>
        </div>

        <Tabs defaultValue="login" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="login">Login</TabsTrigger>
            <TabsTrigger value="register">Register</TabsTrigger>
          </TabsList>

          <TabsContent value="login">
            <Card>
              <CardHeader>
                <CardTitle>Login</CardTitle>
                <CardDescription>Enter your credentials to access your account</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleLogin} className="space-y-4">
                  {loginError && (
                    <Alert variant="destructive">
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription>{loginError}</AlertDescription>
                    </Alert>
                  )}

                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      value={loginForm.email}
                      onChange={(e) => {
                        setLoginForm({ ...loginForm, email: e.target.value })
                        setLoginError("") // Clear error when user types
                      }}
                      required
                      disabled={isSubmitting}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="password">Password</Label>
                    <Input
                      id="password"
                      type="password"
                      value={loginForm.password}
                      onChange={(e) => {
                        setLoginForm({ ...loginForm, password: e.target.value })
                        setLoginError("") // Clear error when user types
                      }}
                      required
                      disabled={isSubmitting}
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={isSubmitting}>
                    {isSubmitting ? "Logging in..." : "Login"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="register">
            <Card>
              <CardHeader>
                <CardTitle>Register</CardTitle>
                <CardDescription>Create a new account to get started</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleRegister} className="space-y-4">
                  {registerError && (
                    <Alert variant="destructive">
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription>{registerError}</AlertDescription>
                    </Alert>
                  )}

                  {registerSuccess && (
                    <Alert>
                      <CheckCircle className="h-4 w-4" />
                      <AlertDescription>{registerSuccess}</AlertDescription>
                    </Alert>
                  )}

                  <div className="space-y-2">
                    <Label htmlFor="reg-email">Email</Label>
                    <Input
                      id="reg-email"
                      type="email"
                      value={registerForm.email}
                      onChange={(e) => {
                        setRegisterForm({ ...registerForm, email: e.target.value })
                        setRegisterError("") // Clear error when user types
                      }}
                      required
                      disabled={isSubmitting}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="reg-password">Password</Label>
                    <Input
                      id="reg-password"
                      type="password"
                      value={registerForm.password}
                      onChange={(e) => {
                        setRegisterForm({ ...registerForm, password: e.target.value })
                        setRegisterError("") // Clear error when user types
                      }}
                      required
                      disabled={isSubmitting}
                      minLength={6}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="name">Full Name</Label>
                    <Input
                      id="name"
                      value={registerForm.name}
                      onChange={(e) => setRegisterForm({ ...registerForm, name: e.target.value })}
                      required
                      disabled={isSubmitting}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="role">Role</Label>
                    <Select
                      value={registerForm.role}
                      onValueChange={(value: any) => setRegisterForm({ ...registerForm, role: value })}
                      disabled={isSubmitting}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="student">Student</SelectItem>
                        <SelectItem value="teacher">Teacher</SelectItem>
                        <SelectItem value="admin">Admin</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {(registerForm.role === "teacher" || registerForm.role === "admin") && (
                    <>
                      <div className="space-y-2">
                        <Label htmlFor="department">Department</Label>
                        <Input
                          id="department"
                          value={registerForm.department}
                          onChange={(e) => setRegisterForm({ ...registerForm, department: e.target.value })}
                          disabled={isSubmitting}
                        />
                      </div>
                      {registerForm.role === "teacher" && (
                        <div className="space-y-2">
                          <Label htmlFor="subject">Subject</Label>
                          <Input
                            id="subject"
                            value={registerForm.subject}
                            onChange={(e) => setRegisterForm({ ...registerForm, subject: e.target.value })}
                            disabled={isSubmitting}
                          />
                        </div>
                      )}
                    </>
                  )}
                  <Button type="submit" className="w-full" disabled={isSubmitting}>
                    {isSubmitting ? "Registering..." : "Register"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
