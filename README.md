# EduBook - Student-Teacher Appointment Booking System

A modern, web-based appointment booking system designed for educational institutions to streamline the process of scheduling appointments between students and teachers.

## 🎯 Project Overview

EduBook is a comprehensive appointment management system that allows:
- **Students** to search for teachers, book appointments, and send messages
- **Teachers** to manage their availability, approve/cancel appointments, and communicate with students
- **Administrators** to manage users, oversee appointments, and monitor system activity

## 🏗️ System Architecture

### Technology Stack
- **Frontend**: Next.js 15 with React 18, TypeScript
- **UI Framework**: Tailwind CSS v4 with shadcn/ui components
- **Backend**: Firebase (Firestore Database, Authentication)
- **Deployment**: Vercel Platform
- **Testing**: Custom JavaScript test suite

### Architecture Diagram
\`\`\`
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Client Side   │    │   Server Side   │    │    Database     │
│                 │    │                 │    │                 │
│  Next.js App    │◄──►│  Firebase Auth  │◄──►│   Firestore     │
│  - Admin UI     │    │  - JWT Tokens   │    │  - Users        │
│  - Teacher UI   │    │  - Role-based   │    │  - Appointments │
│  - Student UI   │    │    Access       │    │  - TimeSlots    │
│                 │    │                 │    │  - Messages     │
└─────────────────┘    └─────────────────┘    └─────────────────┘
\`\`\`

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- Firebase Project
- Vercel Account (for deployment)

### Environment Variables
Create a `.env.local` file with the following variables:
\`\`\`env
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
\`\`\`

### Installation & Setup

1. **Clone the repository**
   \`\`\`bash
   git clone <repository-url>
   cd edubook-appointment-system
   \`\`\`

2. **Install dependencies**
   \`\`\`bash
   npm install
   \`\`\`

3. **Configure Firebase**
   - Create a new Firebase project
   - Enable Firestore Database
   - Enable Authentication (Email/Password)
   - Add your Firebase config to environment variables

4. **Run development server**
   \`\`\`bash
   npm run dev
   \`\`\`

5. **Access the application**
   - Open [http://localhost:3000](http://localhost:3000)
   - Register as admin, teacher, or student

## 👥 User Roles & Features

### 🛡️ Administrator
- **User Management**: Add, update, delete teachers
- **Student Approval**: Approve student registrations
- **System Monitoring**: View all appointments and system logs
- **Analytics**: Monitor system usage and performance

### 👨‍🏫 Teacher
- **Schedule Management**: Set available time slots
- **Appointment Control**: Approve/cancel appointment requests
- **Communication**: View and respond to student messages
- **Dashboard**: Overview of pending and upcoming appointments

### 👨‍🎓 Student
- **Teacher Search**: Find teachers by name, subject, or department
- **Appointment Booking**: Book appointments with available teachers
- **Messaging**: Send messages to teachers
- **History**: View appointment history and status

## 🔧 System Modules

### Authentication Module
- Role-based access control (Admin, Teacher, Student)
- Firebase Authentication integration
- Registration approval workflow for students

### Appointment Management
- Time slot creation and management
- Appointment booking and approval workflow
- Status tracking (pending, approved, cancelled)

### Communication System
- Message exchange between students and teachers
- Appointment-related notifications
- Real-time updates

### Admin Panel
- User management interface
- System monitoring and logging
- Analytics and reporting

## 📊 Database Schema

### Collections Structure

#### Users Collection
\`\`\`typescript
{
  uid: string,
  email: string,
  name: string,
  role: 'admin' | 'teacher' | 'student',
  department?: string,
  subject?: string,
  registrationApproved?: boolean,
  createdAt: Timestamp
}
\`\`\`

#### Appointments Collection
\`\`\`typescript
{
  studentId: string,
  teacherId: string,
  studentName: string,
  teacherName: string,
  date: string,
  time: string,
  purpose: string,
  status: 'pending' | 'approved' | 'cancelled',
  createdAt: Timestamp
}
\`\`\`

#### TimeSlots Collection
\`\`\`typescript
{
  teacherId: string,
  teacherName: string,
  date: string,
  startTime: string,
  endTime: string,
  isAvailable: boolean,
  createdAt: Timestamp
}
\`\`\`

#### Messages Collection
\`\`\`typescript
{
  studentId: string,
  teacherId: string,
  studentName: string,
  content: string,
  read: boolean,
  appointmentId?: string,
  createdAt: Timestamp
}
\`\`\`

## 🧪 Testing

### Running Tests
\`\`\`bash
# Run the comprehensive test suite
npm run test

# Or execute the test script directly
node scripts/test-suite.js
\`\`\`

### Test Coverage
- **Authentication Tests**: User registration, login, role validation
- **Admin Dashboard Tests**: Teacher management, student approval
- **Teacher Interface Tests**: Time slot management, appointment approval
- **Student Portal Tests**: Teacher search, appointment booking, messaging
- **Data Integrity Tests**: Database consistency, relationship validation
- **Performance Tests**: Bulk operations, query optimization

## 📈 Performance Optimizations

### Code Level Optimizations
- **Component Lazy Loading**: Dynamic imports for large components
- **State Management**: Efficient React state updates
- **Database Queries**: Indexed queries and pagination
- **Caching**: Local storage for frequently accessed data

### Architecture Level Optimizations
- **Modular Design**: Separation of concerns across components
- **Firebase Rules**: Security rules for data protection
- **Error Handling**: Comprehensive error logging and recovery
- **Responsive Design**: Mobile-first approach with Tailwind CSS

## 🚀 Deployment

### Vercel Deployment (Recommended)
1. **Connect Repository**
   \`\`\`bash
   vercel --prod
   \`\`\`

2. **Configure Environment Variables**
   - Add all Firebase environment variables in Vercel dashboard
   - Ensure proper domain configuration

3. **Deploy**
   \`\`\`bash
   vercel deploy --prod
   \`\`\`

### Manual Deployment
1. **Build the application**
   \`\`\`bash
   npm run build
   \`\`\`

2. **Deploy to your hosting provider**
   \`\`\`bash
   npm start
   \`\`\`

## 🔒 Security Features

- **Authentication**: Firebase Auth with JWT tokens
- **Authorization**: Role-based access control
- **Data Validation**: Input sanitization and validation
- **Security Rules**: Firestore security rules
- **Logging**: Comprehensive audit trail

## 📝 API Documentation

### Authentication Endpoints
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration
- `POST /api/auth/logout` - User logout

### Appointment Endpoints
- `GET /api/appointments` - Get user appointments
- `POST /api/appointments` - Create new appointment
- `PUT /api/appointments/:id` - Update appointment status
- `DELETE /api/appointments/:id` - Cancel appointment

### User Management Endpoints
- `GET /api/users` - Get users (admin only)
- `PUT /api/users/:id` - Update user (admin only)
- `DELETE /api/users/:id` - Delete user (admin only)

## 🐛 Troubleshooting

### Common Issues

1. **Firebase Connection Issues**
   - Verify environment variables
   - Check Firebase project configuration
   - Ensure Firestore rules are properly set

2. **Authentication Problems**
   - Clear browser cache and localStorage
   - Verify user role assignments
   - Check Firebase Auth configuration

3. **Deployment Issues**
   - Ensure all environment variables are set
   - Verify build process completes successfully
   - Check Vercel function limits

## 📞 Support

For technical support or questions:
- Create an issue in the GitHub repository
- Check the troubleshooting section
- Review the test suite for expected behavior

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run the test suite
5. Submit a pull request
                
## 📋 Project Checklist

- ✅ Firebase Database & Authentication Setup
- ✅ Admin Dashboard with User Management
- ✅ Teacher Interface with Appointment Management
- ✅ Student Portal with Teacher Search & Booking
- ✅ Comprehensive Logging System
- ✅ Complete Test Suite
- ✅ Documentation & Deployment Guide
- ✅ Security Implementation
- ✅ Performance Optimization
- ✅ Responsive Design

---

**EduBook** - Streamlining educational appointment management with modern web technologies.
