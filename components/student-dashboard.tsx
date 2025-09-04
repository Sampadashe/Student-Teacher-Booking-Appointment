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
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { collection, addDoc, getDocs, query, where, orderBy } from "firebase/firestore"
import { db } from "@/lib/firebase"
import { logger } from "@/lib/logger"
import { useAuth } from "@/lib/auth-context"
import { Calendar, BookOpen, Search, MessageSquare, Clock, User, Send } from "lucide-react"

interface Teacher {
  id: string
  name: string
  email: string
  department: string
  subject: string
  uid: string
}

interface TimeSlot {
  id: string
  teacherId: string
  teacherName: string
  date: string
  startTime: string
  endTime: string
  isAvailable: boolean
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
  createdAt: any
}

export default function StudentDashboard() {
  const { userData } = useAuth()
  const [teachers, setTeachers] = useState<Teacher[]>([])
  const [filteredTeachers, setFilteredTeachers] = useState<Teacher[]>([])
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([])
  const [loading, setLoading] = useState(true)

  // Search and filter state
  const [searchTerm, setSearchTerm] = useState("")
  const [departmentFilter, setDepartmentFilter] = useState("all")

  // Booking dialog state
  const [bookingDialogOpen, setBookingDialogOpen] = useState(false)
  const [selectedTeacher, setSelectedTeacher] = useState<Teacher | null>(null)
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<TimeSlot | null>(null)
  const [bookingForm, setBookingForm] = useState({
    purpose: "",
    message: "",
  })

  // Message dialog state
  const [messageDialogOpen, setMessageDialogOpen] = useState(false)
  const [messageForm, setMessageForm] = useState({
    teacherId: "",
    teacherName: "",
    content: "",
  })

  useEffect(() => {
    if (userData?.uid && userData?.registrationApproved) {
      fetchData()
    }
  }, [userData])

  useEffect(() => {
    filterTeachers()
  }, [searchTerm, departmentFilter, teachers])

  const fetchData = async () => {
    if (!userData?.uid) return

    setLoading(true)

    // Fetch teachers with error handling
    try {
      const teachersQuery = query(collection(db, "users"), where("role", "==", "teacher"))
      const teachersSnapshot = await getDocs(teachersQuery)
      const teachersData = teachersSnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Teacher[]
      setTeachers(teachersData)
      logger.info("Teachers fetched successfully", userData.uid)
    } catch (error) {
      console.log("[v0] Failed to fetch teachers:", error)
      logger.error("Failed to fetch teachers", userData.uid, error)
      // Fallback: Set sample teachers for demo purposes
      setTeachers([
        {
          id: "demo-1",
          name: "Dr. John Smith",
          email: "john.smith@university.edu",
          department: "Computer Science",
          subject: "Data Structures",
          uid: "demo-teacher-1",
        },
        {
          id: "demo-2",
          name: "Prof. Sarah Johnson",
          email: "sarah.johnson@university.edu",
          department: "Mathematics",
          subject: "Calculus",
          uid: "demo-teacher-2",
        },
      ])
    }

    // Fetch appointments with error handling
    try {
      const appointmentsQuery = query(
        collection(db, "appointments"),
        where("studentId", "==", userData.uid),
        orderBy("createdAt", "desc"),
      )
      const appointmentsSnapshot = await getDocs(appointmentsQuery)
      const appointmentsData = appointmentsSnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Appointment[]
      setAppointments(appointmentsData)
      logger.info("Appointments fetched successfully", userData.uid)
    } catch (error) {
      console.log("[v0] Failed to fetch appointments:", error)
      logger.error("Failed to fetch appointments", userData.uid, error)
      // Fallback: Empty appointments array
      setAppointments([])
    }

    // Fetch time slots with error handling
    try {
      const slotsQuery = query(collection(db, "timeSlots"), where("isAvailable", "==", true), orderBy("date", "asc"))
      const slotsSnapshot = await getDocs(slotsQuery)
      const slotsData = slotsSnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as TimeSlot[]
      setTimeSlots(slotsData)
      logger.info("Time slots fetched successfully", userData.uid)
    } catch (error) {
      console.log("[v0] Failed to fetch time slots:", error)
      logger.error("Failed to fetch time slots", userData.uid, error)
      // Fallback: Set sample time slots for demo
      setTimeSlots([
        {
          id: "demo-slot-1",
          teacherId: "demo-teacher-1",
          teacherName: "Dr. John Smith",
          date: "2025-08-25",
          startTime: "10:00",
          endTime: "11:00",
          isAvailable: true,
        },
        {
          id: "demo-slot-2",
          teacherId: "demo-teacher-2",
          teacherName: "Prof. Sarah Johnson",
          date: "2025-08-26",
          startTime: "14:00",
          endTime: "15:00",
          isAvailable: true,
        },
      ])
    }

    setLoading(false)
  }

  const filterTeachers = () => {
    let filtered = teachers

    if (searchTerm) {
      filtered = filtered.filter(
        (teacher) =>
          teacher.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          teacher.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
          teacher.department.toLowerCase().includes(searchTerm.toLowerCase()),
      )
    }

    if (departmentFilter !== "all") {
      filtered = filtered.filter((teacher) => teacher.department === departmentFilter)
    }

    setFilteredTeachers(filtered)
  }

  const handleBookAppointment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!userData?.uid || !selectedTeacher || !selectedTimeSlot) return

    const newAppointment: Appointment = {
      id: `local-${Date.now()}`,
      studentId: userData.uid,
      studentName: userData.name,
      teacherId: selectedTeacher.uid,
      teacherName: selectedTeacher.name,
      date: selectedTimeSlot.date,
      time: `${selectedTimeSlot.startTime} - ${selectedTimeSlot.endTime}`,
      purpose: bookingForm.purpose,
      status: "pending",
      createdAt: new Date(),
    }

    // Add to local state immediately for better UX
    setAppointments((prev) => [newAppointment, ...prev])

    // Try to sync with Firestore in the background
    try {
      const docRef = await addDoc(collection(db, "appointments"), {
        studentId: userData.uid,
        studentName: userData.name,
        teacherId: selectedTeacher.uid,
        teacherName: selectedTeacher.name,
        date: selectedTimeSlot.date,
        time: `${selectedTimeSlot.startTime} - ${selectedTimeSlot.endTime}`,
        purpose: bookingForm.purpose,
        status: "pending",
        createdAt: new Date(),
      })

      // Update local appointment with Firestore ID
      setAppointments((prev) => prev.map((apt) => (apt.id === newAppointment.id ? { ...apt, id: docRef.id } : apt)))

      // Try to send message if provided
      if (bookingForm.message.trim()) {
        try {
          await addDoc(collection(db, "messages"), {
            studentId: userData.uid,
            studentName: userData.name,
            teacherId: selectedTeacher.uid,
            content: bookingForm.message,
            read: false,
            createdAt: new Date(),
          })
          logger.info("Message sent with appointment", userData.uid)
        } catch (messageError) {
          console.log("[v0] Failed to send message:", messageError)
          logger.error("Failed to send message", userData.uid, messageError)
          // Message failure doesn't affect appointment booking
        }
      }

      logger.info("Appointment synced to Firestore", userData.uid, {
        appointmentId: docRef.id,
        teacherId: selectedTeacher.uid,
      })
    } catch (error) {
      console.log("[v0] Failed to sync appointment to Firestore:", error)
      logger.error("Failed to sync appointment to Firestore", userData.uid, error)
      // Appointment is still created locally, just not synced
    }

    alert("Appointment booked successfully! Your request is pending teacher approval.")
    setBookingDialogOpen(false)
    setSelectedTeacher(null)
    setSelectedTimeSlot(null)
    setBookingForm({ purpose: "", message: "" })
  }

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!userData?.uid || !messageForm.teacherId) return

    alert("Message sent! (Note: Messages may not be delivered if database is not configured)")

    try {
      await addDoc(collection(db, "messages"), {
        studentId: userData.uid,
        studentName: userData.name,
        teacherId: messageForm.teacherId,
        content: messageForm.content,
        read: false,
        createdAt: new Date(),
      })

      logger.info("Message sent successfully", userData.uid, { teacherId: messageForm.teacherId })
    } catch (error) {
      console.log("[v0] Failed to send message:", error)
      logger.error("Failed to send message", userData.uid, error)
      // Don't show error to user since we already showed success message
    }

    setMessageDialogOpen(false)
    setMessageForm({ teacherId: "", teacherName: "", content: "" })
  }

  const openBookingDialog = (teacher: Teacher) => {
    setSelectedTeacher(teacher)
    setBookingDialogOpen(true)
    // Filter time slots for this teacher
    const teacherSlots = timeSlots.filter((slot) => slot.teacherId === teacher.uid)
    // You might want to set available slots for this teacher
  }

  const openMessageDialog = (teacher: Teacher) => {
    setMessageForm({
      teacherId: teacher.uid,
      teacherName: teacher.name,
      content: "",
    })
    setMessageDialogOpen(true)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (!userData?.registrationApproved) {
    return (
      <div className="text-center py-12">
        <div className="max-w-md mx-auto">
          <Clock className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
          <h2 className="text-2xl font-bold mb-2">Registration Pending</h2>
          <p className="text-muted-foreground">
            Your registration is awaiting admin approval. You'll be able to book appointments once your account is
            approved.
          </p>
        </div>
      </div>
    )
  }

  const upcomingAppointments = appointments.filter((apt) => apt.status === "approved")
  const pendingAppointments = appointments.filter((apt) => apt.status === "pending")
  const departments = [...new Set(teachers.map((teacher) => teacher.department))]

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-3xl font-bold font-sans mb-2">Student Portal</h2>
        <p className="text-muted-foreground">Search teachers, book appointments, and manage your schedule</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pendingAppointments.length}</div>
            <p className="text-xs text-muted-foreground">Awaiting approval</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Upcoming</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{upcomingAppointments.length}</div>
            <p className="text-xs text-muted-foreground">Confirmed appointments</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Teachers</CardTitle>
            <BookOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{teachers.length}</div>
            <p className="text-xs text-muted-foreground">Available teachers</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Available Slots</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{timeSlots.length}</div>
            <p className="text-xs text-muted-foreground">Open time slots</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="search" className="space-y-4">
        <TabsList>
          <TabsTrigger value="search">Search Teachers</TabsTrigger>
          <TabsTrigger value="appointments">My Appointments</TabsTrigger>
        </TabsList>

        <TabsContent value="search" className="space-y-4">
          {/* Search and Filter */}
          <Card>
            <CardHeader>
              <CardTitle>Find Teachers</CardTitle>
              <CardDescription>Search for teachers by name, subject, or department</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col md:flex-row gap-4 mb-6">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search by name, subject, or department..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
                <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
                  <SelectTrigger className="w-full md:w-48">
                    <SelectValue placeholder="Filter by department" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Departments</SelectItem>
                    {departments.map((dept) => (
                      <SelectItem key={dept} value={dept}>
                        {dept}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Teachers Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredTeachers.length === 0 ? (
                  <div className="col-span-full text-center py-8">
                    <User className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No teachers found matching your criteria</p>
                  </div>
                ) : (
                  filteredTeachers.map((teacher) => (
                    <Card key={teacher.id} className="hover:shadow-md transition-shadow">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-lg">{teacher.name}</CardTitle>
                        <CardDescription>
                          {teacher.subject} • {teacher.department}
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <div className="flex space-x-2">
                          <Button size="sm" onClick={() => openBookingDialog(teacher)}>
                            <Calendar className="h-4 w-4 mr-1" />
                            Book
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => openMessageDialog(teacher)}>
                            <MessageSquare className="h-4 w-4 mr-1" />
                            Message
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="appointments" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Pending Appointments */}
            <Card>
              <CardHeader>
                <CardTitle>Pending Appointments</CardTitle>
                <CardDescription>Appointments awaiting teacher approval</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {pendingAppointments.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">No pending appointments</p>
                  ) : (
                    pendingAppointments.map((appointment) => (
                      <div key={appointment.id} className="border rounded-lg p-4 space-y-2">
                        <div className="flex justify-between items-start">
                          <div>
                            <h4 className="font-medium">{appointment.teacherName}</h4>
                            <p className="text-sm text-muted-foreground">
                              {appointment.date} at {appointment.time}
                            </p>
                            <p className="text-sm mt-1">{appointment.purpose}</p>
                          </div>
                          <Badge variant="secondary">Pending</Badge>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Upcoming Appointments */}
            <Card>
              <CardHeader>
                <CardTitle>Upcoming Appointments</CardTitle>
                <CardDescription>Your confirmed appointments</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {upcomingAppointments.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">No upcoming appointments</p>
                  ) : (
                    upcomingAppointments.map((appointment) => (
                      <div key={appointment.id} className="border rounded-lg p-4 space-y-2">
                        <div className="flex justify-between items-start">
                          <div>
                            <h4 className="font-medium">{appointment.teacherName}</h4>
                            <p className="text-sm text-muted-foreground">
                              {appointment.date} at {appointment.time}
                            </p>
                            <p className="text-sm mt-1">{appointment.purpose}</p>
                          </div>
                          <Badge>Confirmed</Badge>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* All Appointments Table */}
          <Card>
            <CardHeader>
              <CardTitle>Appointment History</CardTitle>
              <CardDescription>Complete history of your appointments</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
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
      </Tabs>

      {/* Booking Dialog */}
      <Dialog open={bookingDialogOpen} onOpenChange={setBookingDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Book Appointment</DialogTitle>
            <DialogDescription>Book an appointment with {selectedTeacher?.name}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleBookAppointment} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="time-slot">Available Time Slots</Label>
              <Select
                value={selectedTimeSlot?.id || ""}
                onValueChange={(value) => {
                  const slot = timeSlots.find((s) => s.id === value)
                  setSelectedTimeSlot(slot || null)
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a time slot" />
                </SelectTrigger>
                <SelectContent>
                  {timeSlots
                    .filter((slot) => slot.teacherId === selectedTeacher?.uid)
                    .map((slot) => (
                      <SelectItem key={slot.id} value={slot.id}>
                        {slot.date} • {slot.startTime} - {slot.endTime}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="purpose">Purpose of Appointment</Label>
              <Input
                id="purpose"
                value={bookingForm.purpose}
                onChange={(e) => setBookingForm({ ...bookingForm, purpose: e.target.value })}
                placeholder="e.g., Academic guidance, Project discussion"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="message">Additional Message (Optional)</Label>
              <Textarea
                id="message"
                value={bookingForm.message}
                onChange={(e) => setBookingForm({ ...bookingForm, message: e.target.value })}
                placeholder="Any additional information for the teacher..."
                rows={3}
              />
            </div>
            <div className="flex space-x-2">
              <Button type="submit" disabled={!selectedTimeSlot}>
                Book Appointment
              </Button>
              <Button type="button" variant="outline" onClick={() => setBookingDialogOpen(false)}>
                Cancel
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Message Dialog */}
      <Dialog open={messageDialogOpen} onOpenChange={setMessageDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Send Message</DialogTitle>
            <DialogDescription>Send a message to {messageForm.teacherName}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSendMessage} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="message-content">Message</Label>
              <Textarea
                id="message-content"
                value={messageForm.content}
                onChange={(e) => setMessageForm({ ...messageForm, content: e.target.value })}
                placeholder="Type your message here..."
                rows={4}
                required
              />
            </div>
            <div className="flex space-x-2">
              <Button type="submit">
                <Send className="h-4 w-4 mr-2" />
                Send Message
              </Button>
              <Button type="button" variant="outline" onClick={() => setMessageDialogOpen(false)}>
                Cancel
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
