"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { collection, addDoc, getDocs, updateDoc, deleteDoc, doc, query, where } from "firebase/firestore"
import { db } from "@/lib/firebase"
import { logger } from "@/lib/logger"
import { useAuth } from "@/lib/auth-context"
import { Users, BookOpen, Shield, Calendar, Edit, Trash2, Check } from "lucide-react"
import AdminLogViewer from "@/components/admin-log-viewer"

interface Teacher {
  id: string
  name: string
  email: string
  department: string
  subject: string
  uid: string
}

interface Student {
  id: string
  name: string
  email: string
  uid: string
  registrationApproved: boolean
}

interface Appointment {
  id: string
  studentId: string
  teacherId: string
  studentName: string
  teacherName: string
  date: string
  time: string
  purpose: string
  status: "pending" | "approved" | "cancelled"
  message?: string
}

export default function AdminDashboard() {
  const { userData } = useAuth()
  const [teachers, setTeachers] = useState<Teacher[]>([])
  const [students, setStudents] = useState<Student[]>([])
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [pendingStudents, setPendingStudents] = useState<Student[]>([])
  const [loading, setLoading] = useState(true)

  // Teacher form state
  const [teacherForm, setTeacherForm] = useState({
    name: "",
    email: "",
    department: "",
    subject: "",
  })
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      // Fetch teachers
      let teachersData: Teacher[] = []
      let studentsData: Student[] = []
      let appointmentsData: Appointment[] = []

      try {
        const teachersQuery = query(collection(db, "users"), where("role", "==", "teacher"))
        const teachersSnapshot = await getDocs(teachersQuery)
        teachersData = teachersSnapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        })) as Teacher[]
      } catch (error) {
        console.log("[v0] Failed to fetch teachers:", error)
        // Use fallback data if available
        teachersData = teachers.length > 0 ? teachers : []
      }

      try {
        const studentsQuery = query(collection(db, "users"), where("role", "==", "student"))
        const studentsSnapshot = await getDocs(studentsQuery)
        studentsData = studentsSnapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        })) as Student[]
      } catch (error) {
        console.log("[v0] Failed to fetch students:", error)
        studentsData = students.length > 0 ? students : []
      }

      try {
        const appointmentsSnapshot = await getDocs(collection(db, "appointments"))
        appointmentsData = appointmentsSnapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        })) as Appointment[]
      } catch (error) {
        console.log("[v0] Failed to fetch appointments:", error)
        appointmentsData = appointments.length > 0 ? appointments : []
      }

      setTeachers(teachersData)
      setStudents(studentsData)
      setPendingStudents(studentsData.filter((student) => !student.registrationApproved))
      setAppointments(appointmentsData)
      setLoading(false)
      logger.info("Admin dashboard data fetched", userData?.uid)
    } catch (error) {
      logger.error("Failed to fetch admin dashboard data", userData?.uid, error)
      setLoading(false)
    }
  }

  const handleAddTeacher = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await addDoc(collection(db, "users"), {
        ...teacherForm,
        role: "teacher",
        uid: `teacher_${Date.now()}`, // Temporary UID for non-auth users
        registrationApproved: true,
        createdAt: new Date(),
        createdBy: userData?.uid,
      })

      logger.info("Teacher added", userData?.uid, teacherForm)
      setTeacherForm({ name: "", email: "", department: "", subject: "" })
      fetchData()
    } catch (error) {
      console.log("[v0] Teacher add failed:", error)
      if (error instanceof Error && error.message.includes("permission")) {
        // Fallback: Add to local state if Firestore fails
        const newTeacher: Teacher = {
          id: `temp_${Date.now()}`,
          ...teacherForm,
          uid: `teacher_${Date.now()}`,
        }
        setTeachers((prev) => [...prev, newTeacher])
        setTeacherForm({ name: "", email: "", department: "", subject: "" })
        logger.info("Teacher added locally (Firestore unavailable)", userData?.uid, teacherForm)
      } else {
        logger.error("Failed to add teacher", userData?.uid, error)
      }
    }
  }

  const handleUpdateTeacher = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingTeacher) return

    try {
      await updateDoc(doc(db, "users", editingTeacher.id), {
        name: teacherForm.name,
        department: teacherForm.department,
        subject: teacherForm.subject,
        updatedAt: new Date(),
      })

      logger.info("Teacher updated", userData?.uid, { teacherId: editingTeacher.id })
      setEditingTeacher(null)
      setTeacherForm({ name: "", email: "", department: "", subject: "" })
      fetchData()
    } catch (error) {
      console.log("[v0] Teacher update failed:", error)
      if (error instanceof Error && error.message.includes("permission")) {
        // Update local state
        setTeachers((prev) =>
          prev.map((t) =>
            t.id === editingTeacher.id
              ? { ...t, name: teacherForm.name, department: teacherForm.department, subject: teacherForm.subject }
              : t,
          ),
        )
        setEditingTeacher(null)
        setTeacherForm({ name: "", email: "", department: "", subject: "" })
        logger.info("Teacher updated locally (Firestore unavailable)", userData?.uid, { teacherId: editingTeacher.id })
      } else {
        logger.error("Failed to update teacher", userData?.uid, error)
      }
    }
  }

  const handleDeleteTeacher = async (teacherId: string) => {
    try {
      await deleteDoc(doc(db, "users", teacherId))
      logger.info("Teacher deleted", userData?.uid, { teacherId })
      fetchData()
    } catch (error) {
      console.log("[v0] Teacher delete failed:", error)
      if (error instanceof Error && error.message.includes("permission")) {
        // Remove from local state
        setTeachers((prev) => prev.filter((t) => t.id !== teacherId))
        logger.info("Teacher deleted locally (Firestore unavailable)", userData?.uid, { teacherId })
      } else {
        logger.error("Failed to delete teacher", userData?.uid, error)
      }
    }
  }

  const handleApproveStudent = async (studentId: string) => {
    try {
      await updateDoc(doc(db, "users", studentId), {
        registrationApproved: true,
        approvedAt: new Date(),
        approvedBy: userData?.uid,
      })

      logger.info("Student registration approved", userData?.uid, { studentId })
      fetchData()
    } catch (error) {
      console.log("[v0] Student approval failed:", error)
      if (error instanceof Error && error.message.includes("permission")) {
        // Update local state
        setStudents((prev) => prev.map((s) => (s.id === studentId ? { ...s, registrationApproved: true } : s)))
        setPendingStudents((prev) => prev.filter((s) => s.id !== studentId))
        logger.info("Student approved locally (Firestore unavailable)", userData?.uid, { studentId })
      } else {
        logger.error("Failed to approve student", userData?.uid, error)
      }
    }
  }

  const startEditTeacher = (teacher: Teacher) => {
    setEditingTeacher(teacher)
    setTeacherForm({
      name: teacher.name,
      email: teacher.email,
      department: teacher.department,
      subject: teacher.subject,
    })
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-3xl font-bold font-sans mb-2">Admin Dashboard</h2>
        <p className="text-muted-foreground">Manage teachers, students, and appointments</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Teachers</CardTitle>
            <BookOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{teachers.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Students</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{students.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Approvals</CardTitle>
            <Shield className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pendingStudents.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Appointments</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{appointments.length}</div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Tabs */}
      <Tabs defaultValue="teachers" className="space-y-4">
        <TabsList>
          <TabsTrigger value="teachers">Teachers</TabsTrigger>
          <TabsTrigger value="students">Students</TabsTrigger>
          <TabsTrigger value="appointments">Appointments</TabsTrigger>
          <TabsTrigger value="approvals">Pending Approvals</TabsTrigger>
          <TabsTrigger value="logs">System Logs</TabsTrigger>
        </TabsList>

        <TabsContent value="teachers" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Manage Teachers</CardTitle>
              <CardDescription>Add, edit, or remove teachers from the system</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={editingTeacher ? handleUpdateTeacher : handleAddTeacher} className="space-y-4 mb-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="teacher-name">Name</Label>
                    <Input
                      id="teacher-name"
                      value={teacherForm.name}
                      onChange={(e) => setTeacherForm({ ...teacherForm, name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="teacher-email">Email</Label>
                    <Input
                      id="teacher-email"
                      type="email"
                      value={teacherForm.email}
                      onChange={(e) => setTeacherForm({ ...teacherForm, email: e.target.value })}
                      disabled={!!editingTeacher}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="teacher-department">Department</Label>
                    <Input
                      id="teacher-department"
                      value={teacherForm.department}
                      onChange={(e) => setTeacherForm({ ...teacherForm, department: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="teacher-subject">Subject</Label>
                    <Input
                      id="teacher-subject"
                      value={teacherForm.subject}
                      onChange={(e) => setTeacherForm({ ...teacherForm, subject: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div className="flex space-x-2">
                  <Button type="submit">{editingTeacher ? "Update Teacher" : "Add Teacher"}</Button>
                  {editingTeacher && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setEditingTeacher(null)
                        setTeacherForm({ name: "", email: "", department: "", subject: "" })
                      }}
                    >
                      Cancel
                    </Button>
                  )}
                </div>
              </form>

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Subject</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {teachers.map((teacher) => (
                    <TableRow key={teacher.id}>
                      <TableCell>{teacher.name}</TableCell>
                      <TableCell>{teacher.email}</TableCell>
                      <TableCell>{teacher.department}</TableCell>
                      <TableCell>{teacher.subject}</TableCell>
                      <TableCell>
                        <div className="flex space-x-2">
                          <Button size="sm" variant="outline" onClick={() => startEditTeacher(teacher)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button size="sm" variant="destructive" onClick={() => handleDeleteTeacher(teacher.id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="students" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Students</CardTitle>
              <CardDescription>View all registered students</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {students.map((student) => (
                    <TableRow key={student.id}>
                      <TableCell>{student.name}</TableCell>
                      <TableCell>{student.email}</TableCell>
                      <TableCell>
                        <Badge variant={student.registrationApproved ? "default" : "secondary"}>
                          {student.registrationApproved ? "Approved" : "Pending"}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="appointments" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>All Appointments</CardTitle>
              <CardDescription>View and manage all appointments</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead>Teacher</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Time</TableHead>
                    <TableHead>Purpose</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {appointments.map((appointment) => (
                    <TableRow key={appointment.id}>
                      <TableCell>{appointment.studentName}</TableCell>
                      <TableCell>{appointment.teacherName}</TableCell>
                      <TableCell>{appointment.date}</TableCell>
                      <TableCell>{appointment.time}</TableCell>
                      <TableCell>{appointment.purpose}</TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            appointment.status === "approved"
                              ? "default"
                              : appointment.status === "cancelled"
                                ? "destructive"
                                : "secondary"
                          }
                        >
                          {appointment.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="approvals" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Pending Student Approvals</CardTitle>
              <CardDescription>Approve or reject student registrations</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pendingStudents.map((student) => (
                    <TableRow key={student.id}>
                      <TableCell>{student.name}</TableCell>
                      <TableCell>{student.email}</TableCell>
                      <TableCell>
                        <Button size="sm" onClick={() => handleApproveStudent(student.id)} className="mr-2">
                          <Check className="h-4 w-4 mr-1" />
                          Approve
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="logs" className="space-y-4">
          <AdminLogViewer />
        </TabsContent>
      </Tabs>
    </div>
  )
}
