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
import { collection, addDoc, getDocs, updateDoc, deleteDoc, doc, query, where, orderBy } from "firebase/firestore"
import { db } from "@/lib/firebase"
import { logger } from "@/lib/logger"
import { useAuth } from "@/lib/auth-context"
import { Calendar, BookOpen, Clock, MessageSquare, Plus, Check, X, Eye } from "lucide-react"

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
  createdAt: any
}

interface TimeSlot {
  id: string
  teacherId: string
  date: string
  startTime: string
  endTime: string
  isAvailable: boolean
  createdAt: any
}

interface Message {
  id: string
  studentId: string
  teacherId: string
  studentName: string
  content: string
  appointmentId?: string
  createdAt: any
  read: boolean
}

export default function TeacherDashboard() {
  const { userData } = useAuth()
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([])
  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading] = useState(true)

  // Time slot form state
  const [slotForm, setSlotForm] = useState({
    date: "",
    startTime: "",
    endTime: "",
  })

  // Message dialog state
  const [selectedMessage, setSelectedMessage] = useState<Message | null>(null)
  const [messageDialogOpen, setMessageDialogOpen] = useState(false)

  useEffect(() => {
    if (userData?.uid) {
      fetchData()
    }
  }, [userData])

  const fetchData = async () => {
    if (!userData?.uid) return

    try {
      // Fetch appointments for this teacher
      const appointmentsQuery = query(
        collection(db, "appointments"),
        where("teacherId", "==", userData.uid),
        orderBy("createdAt", "desc"),
      )
      const appointmentsSnapshot = await getDocs(appointmentsQuery)
      const appointmentsData = appointmentsSnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Appointment[]
      setAppointments(appointmentsData)

      // Fetch time slots for this teacher
      const slotsQuery = query(
        collection(db, "timeSlots"),
        where("teacherId", "==", userData.uid),
        orderBy("date", "desc"),
      )
      const slotsSnapshot = await getDocs(slotsQuery)
      const slotsData = slotsSnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as TimeSlot[]
      setTimeSlots(slotsData)

      // Fetch messages for this teacher
      const messagesQuery = query(
        collection(db, "messages"),
        where("teacherId", "==", userData.uid),
        orderBy("createdAt", "desc"),
      )
      const messagesSnapshot = await getDocs(messagesQuery)
      const messagesData = messagesSnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Message[]
      setMessages(messagesData)

      setLoading(false)
      logger.info("Teacher dashboard data fetched", userData.uid)
    } catch (error) {
      logger.error("Failed to fetch teacher dashboard data", userData.uid, error)
      setLoading(false)
    }
  }

  const handleAddTimeSlot = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!userData?.uid) return

    try {
      await addDoc(collection(db, "timeSlots"), {
        teacherId: userData.uid,
        teacherName: userData.name,
        date: slotForm.date,
        startTime: slotForm.startTime,
        endTime: slotForm.endTime,
        isAvailable: true,
        createdAt: new Date(),
      })

      logger.info("Time slot added", userData.uid, slotForm)
      setSlotForm({ date: "", startTime: "", endTime: "" })
      fetchData()
    } catch (error) {
      logger.error("Failed to add time slot", userData.uid, error)
    }
  }

  const handleApproveAppointment = async (appointmentId: string) => {
    if (!userData?.uid) return

    try {
      await updateDoc(doc(db, "appointments", appointmentId), {
        status: "approved",
        approvedAt: new Date(),
        approvedBy: userData.uid,
      })

      logger.info("Appointment approved", userData.uid, { appointmentId })
      fetchData()
    } catch (error) {
      logger.error("Failed to approve appointment", userData.uid, error)
    }
  }

  const handleCancelAppointment = async (appointmentId: string) => {
    if (!userData?.uid) return

    try {
      await updateDoc(doc(db, "appointments", appointmentId), {
        status: "cancelled",
        cancelledAt: new Date(),
        cancelledBy: userData.uid,
      })

      logger.info("Appointment cancelled", userData.uid, { appointmentId })
      fetchData()
    } catch (error) {
      logger.error("Failed to cancel appointment", userData.uid, error)
    }
  }

  const handleDeleteTimeSlot = async (slotId: string) => {
    if (!userData?.uid) return

    try {
      await deleteDoc(doc(db, "timeSlots", slotId))
      logger.info("Time slot deleted", userData.uid, { slotId })
      fetchData()
    } catch (error) {
      logger.error("Failed to delete time slot", userData.uid, error)
    }
  }

  const handleMarkMessageAsRead = async (messageId: string) => {
    if (!userData?.uid) return

    try {
      await updateDoc(doc(db, "messages", messageId), {
        read: true,
        readAt: new Date(),
      })

      logger.info("Message marked as read", userData.uid, { messageId })
      fetchData()
    } catch (error) {
      logger.error("Failed to mark message as read", userData.uid, error)
    }
  }

  const openMessageDialog = (message: Message) => {
    setSelectedMessage(message)
    setMessageDialogOpen(true)
    if (!message.read) {
      handleMarkMessageAsRead(message.id)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  const pendingAppointments = appointments.filter((apt) => apt.status === "pending")
  const upcomingAppointments = appointments.filter((apt) => apt.status === "approved")
  const unreadMessages = messages.filter((msg) => !msg.read)

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-3xl font-bold font-sans mb-2">Teacher Dashboard</h2>
        <p className="text-muted-foreground">Manage your appointments, schedule, and student communications</p>
        <div className="mt-2 text-sm text-muted-foreground">
          {userData?.department && `${userData.department} Department`}
          {userData?.subject && ` • ${userData.subject}`}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Requests</CardTitle>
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
            <p className="text-xs text-muted-foreground">Approved appointments</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Available Slots</CardTitle>
            <BookOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{timeSlots.filter((slot) => slot.isAvailable).length}</div>
            <p className="text-xs text-muted-foreground">Open time slots</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Messages</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{unreadMessages.length}</div>
            <p className="text-xs text-muted-foreground">Unread messages</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="appointments" className="space-y-4">
        <TabsList>
          <TabsTrigger value="appointments">Appointments</TabsTrigger>
          <TabsTrigger value="schedule">Schedule</TabsTrigger>
          <TabsTrigger value="messages">Messages</TabsTrigger>
        </TabsList>

        <TabsContent value="appointments" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Pending Appointments */}
            <Card>
              <CardHeader>
                <CardTitle>Pending Requests</CardTitle>
                <CardDescription>Appointment requests awaiting your approval</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {pendingAppointments.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">No pending appointment requests</p>
                  ) : (
                    pendingAppointments.map((appointment) => (
                      <div key={appointment.id} className="border rounded-lg p-4 space-y-2">
                        <div className="flex justify-between items-start">
                          <div>
                            <h4 className="font-medium">{appointment.studentName}</h4>
                            <p className="text-sm text-muted-foreground">
                              {appointment.date} at {appointment.time}
                            </p>
                            <p className="text-sm mt-1">{appointment.purpose}</p>
                          </div>
                          <Badge variant="secondary">Pending</Badge>
                        </div>
                        <div className="flex space-x-2">
                          <Button size="sm" onClick={() => handleApproveAppointment(appointment.id)}>
                            <Check className="h-4 w-4 mr-1" />
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleCancelAppointment(appointment.id)}
                          >
                            <X className="h-4 w-4 mr-1" />
                            Decline
                          </Button>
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
                            <h4 className="font-medium">{appointment.studentName}</h4>
                            <p className="text-sm text-muted-foreground">
                              {appointment.date} at {appointment.time}
                            </p>
                            <p className="text-sm mt-1">{appointment.purpose}</p>
                          </div>
                          <Badge>Approved</Badge>
                        </div>
                        <Button size="sm" variant="outline" onClick={() => handleCancelAppointment(appointment.id)}>
                          Cancel
                        </Button>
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
              <CardTitle>All Appointments</CardTitle>
              <CardDescription>Complete history of your appointments</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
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

        <TabsContent value="schedule" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Add Time Slot */}
            <Card>
              <CardHeader>
                <CardTitle>Add Available Time Slot</CardTitle>
                <CardDescription>Set your availability for student appointments</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleAddTimeSlot} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="slot-date">Date</Label>
                    <Input
                      id="slot-date"
                      type="date"
                      value={slotForm.date}
                      onChange={(e) => setSlotForm({ ...slotForm, date: e.target.value })}
                      required
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="start-time">Start Time</Label>
                      <Input
                        id="start-time"
                        type="time"
                        value={slotForm.startTime}
                        onChange={(e) => setSlotForm({ ...slotForm, startTime: e.target.value })}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="end-time">End Time</Label>
                      <Input
                        id="end-time"
                        type="time"
                        value={slotForm.endTime}
                        onChange={(e) => setSlotForm({ ...slotForm, endTime: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                  <Button type="submit" className="w-full">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Time Slot
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* Current Schedule */}
            <Card>
              <CardHeader>
                <CardTitle>Your Schedule</CardTitle>
                <CardDescription>Manage your available time slots</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {timeSlots.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">No time slots scheduled</p>
                  ) : (
                    timeSlots.map((slot) => (
                      <div key={slot.id} className="border rounded-lg p-4 space-y-2">
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="font-medium">{slot.date}</p>
                            <p className="text-sm text-muted-foreground">
                              {slot.startTime} - {slot.endTime}
                            </p>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Badge variant={slot.isAvailable ? "default" : "secondary"}>
                              {slot.isAvailable ? "Available" : "Booked"}
                            </Badge>
                            <Button size="sm" variant="destructive" onClick={() => handleDeleteTimeSlot(slot.id)}>
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="messages" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Student Messages</CardTitle>
              <CardDescription>Messages from students regarding appointments</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {messages.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">No messages received</p>
                ) : (
                  messages.map((message) => (
                    <div
                      key={message.id}
                      className={`border rounded-lg p-4 cursor-pointer hover:bg-muted/50 ${
                        !message.read ? "border-primary bg-primary/5" : ""
                      }`}
                      onClick={() => openMessageDialog(message)}
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <div className="flex items-center space-x-2">
                            <h4 className="font-medium">{message.studentName}</h4>
                            {!message.read && (
                              <Badge variant="default" className="text-xs">
                                New
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{message.content}</p>
                          <p className="text-xs text-muted-foreground mt-2">
                            {new Date(message.createdAt?.toDate()).toLocaleDateString()}
                          </p>
                        </div>
                        <Eye className="h-4 w-4 text-muted-foreground" />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Message Dialog */}
      <Dialog open={messageDialogOpen} onOpenChange={setMessageDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Message from {selectedMessage?.studentName}</DialogTitle>
            <DialogDescription>
              {selectedMessage?.createdAt &&
                `Received on ${new Date(selectedMessage.createdAt.toDate()).toLocaleDateString()}`}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="bg-muted p-4 rounded-lg">
              <p className="text-sm">{selectedMessage?.content}</p>
            </div>
            {selectedMessage?.appointmentId && (
              <p className="text-xs text-muted-foreground">
                Related to appointment ID: {selectedMessage.appointmentId}
              </p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
