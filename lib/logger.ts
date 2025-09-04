interface LogEntry {
  timestamp: string
  level: "info" | "warn" | "error" | "debug" | "success"
  action: string
  userId?: string
  details?: any
}

class Logger {
  private logs: LogEntry[] = []
  private maxLogs = 1000 // Prevent memory overflow
  private persistToStorage = true

  private createLogEntry(level: LogEntry["level"], action: string, userId?: string, details?: any): LogEntry {
    return {
      timestamp: new Date().toISOString(),
      level,
      action,
      userId,
      details,
    }
  }

  info(action: string, userId?: string, details?: any) {
    const entry = this.createLogEntry("info", action, userId, details)
    this.addLog(entry)
    console.log(`[INFO] ${entry.timestamp} - ${action}`, details || "")
  }

  warn(action: string, userId?: string, details?: any) {
    const entry = this.createLogEntry("warn", action, userId, details)
    this.addLog(entry)
    console.warn(`[WARN] ${entry.timestamp} - ${action}`, details || "")
  }

  error(action: string, userId?: string, details?: any) {
    const entry = this.createLogEntry("error", action, userId, details)
    this.addLog(entry)
    console.error(`[ERROR] ${entry.timestamp} - ${action}`, details || "")
  }

  debug(action: string, userId?: string, details?: any) {
    const entry = this.createLogEntry("debug", action, userId, details)
    this.addLog(entry)
    console.debug(`[DEBUG] ${entry.timestamp} - ${action}`, details || "")
  }

  success(action: string, userId?: string, details?: any) {
    const entry = this.createLogEntry("success", action, userId, details)
    this.addLog(entry)
    console.log(`[SUCCESS] ${entry.timestamp} - ${action}`, details || "")
  }

  private addLog(entry: LogEntry) {
    this.logs.push(entry)

    // Maintain max log limit
    if (this.logs.length > this.maxLogs) {
      this.logs = this.logs.slice(-this.maxLogs)
    }

    // Persist to localStorage if available
    if (this.persistToStorage && typeof window !== "undefined") {
      try {
        localStorage.setItem("edubook_logs", JSON.stringify(this.logs.slice(-100))) // Keep last 100 logs
      } catch (error) {
        console.warn("Failed to persist logs to localStorage:", error)
      }
    }
  }

  getLogs(): LogEntry[] {
    return [...this.logs]
  }

  getLogsByLevel(level: LogEntry["level"]): LogEntry[] {
    return this.logs.filter((log) => log.level === level)
  }

  getLogsByUser(userId: string): LogEntry[] {
    return this.logs.filter((log) => log.userId === userId)
  }

  getLogsByAction(action: string): LogEntry[] {
    return this.logs.filter((log) => log.action.toLowerCase().includes(action.toLowerCase()))
  }

  exportLogs(): string {
    return JSON.stringify(this.logs, null, 2)
  }

  clearLogs() {
    this.logs = []
    if (typeof window !== "undefined") {
      localStorage.removeItem("edubook_logs")
    }
  }

  getLogStats() {
    const stats = {
      total: this.logs.length,
      info: this.logs.filter((log) => log.level === "info").length,
      warn: this.logs.filter((log) => log.level === "warn").length,
      error: this.logs.filter((log) => log.level === "error").length,
      debug: this.logs.filter((log) => log.level === "debug").length,
      success: this.logs.filter((log) => log.level === "success").length,
      uniqueUsers: new Set(this.logs.map((log) => log.userId).filter(Boolean)).size,
      lastHour: this.logs.filter((log) => {
        const logTime = new Date(log.timestamp)
        const hourAgo = new Date(Date.now() - 60 * 60 * 1000)
        return logTime > hourAgo
      }).length,
    }
    return stats
  }
}

export const logger = new Logger()

export const logAuth = {
  login: (userId: string, email: string) => logger.success("User login successful", userId, { email }),
  logout: (userId: string) => logger.info("User logout", userId),
  register: (userId: string, role: string) => logger.success("User registration", userId, { role }),
  loginFailed: (email: string, error: any) => logger.error("Login failed", undefined, { email, error }),
  registerFailed: (email: string, error: any) => logger.error("Registration failed", undefined, { email, error }),
}

export const logAppointment = {
  booked: (studentId: string, teacherId: string, details: any) =>
    logger.success("Appointment booked", studentId, { teacherId, ...details }),
  approved: (teacherId: string, appointmentId: string) =>
    logger.success("Appointment approved", teacherId, { appointmentId }),
  cancelled: (userId: string, appointmentId: string, reason?: string) =>
    logger.info("Appointment cancelled", userId, { appointmentId, reason }),
  failed: (userId: string, error: any) => logger.error("Appointment operation failed", userId, error),
}

export const logAdmin = {
  teacherAdded: (adminId: string, teacherData: any) => logger.success("Teacher added by admin", adminId, teacherData),
  teacherUpdated: (adminId: string, teacherId: string) =>
    logger.info("Teacher updated by admin", adminId, { teacherId }),
  teacherDeleted: (adminId: string, teacherId: string) =>
    logger.warn("Teacher deleted by admin", adminId, { teacherId }),
  studentApproved: (adminId: string, studentId: string) =>
    logger.success("Student approved by admin", adminId, { studentId }),
}
