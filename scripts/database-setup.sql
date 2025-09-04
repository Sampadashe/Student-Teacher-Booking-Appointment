-- EduBook Database Setup Script
-- This script creates the necessary Firestore collections and indexes
-- Run this through Firebase CLI or console

console.log("[v0] Setting up EduBook Database Schema...")

// Firestore Collections Setup
const setupCollections = async () => {
  const collections = [
    'users',
    'appointments', 
    'timeSlots',
    'messages',
    'logs'
  ];

  console.log("[v0] Creating Firestore collections...")
  
  for (const collection of collections) {
    try {
      // Create a dummy document to initialize collection
      await db.collection(collection).add({
        _initialized: true,
        createdAt: new Date(),
        _temp: true
      });
      
      console.log(`[v0] ✅ Collection '${collection}' created`);
    } catch (error) {
      console.error(`[v0] ❌ Failed to create collection '${collection}':`, error);
    }
  }
};

// Create Firestore Indexes
const createIndexes = async () => {
  console.log("[v0] Setting up database indexes...");
  
  const indexes = [
    // Users collection indexes
    {
      collection: 'users',
      fields: [
        { field: 'role', order: 'ASCENDING' },
        { field: 'createdAt', order: 'DESCENDING' }
      ]
    },
    {
      collection: 'users', 
      fields: [
        { field: 'role', order: 'ASCENDING' },
        { field: 'registrationApproved', order: 'ASCENDING' }
      ]
    },
    
    // Appointments collection indexes
    {
      collection: 'appointments',
      fields: [
        { field: 'studentId', order: 'ASCENDING' },
        { field: 'createdAt', order: 'DESCENDING' }
      ]
    },
    {
      collection: 'appointments',
      fields: [
        { field: 'teacherId', order: 'ASCENDING' },
        { field: 'status', order: 'ASCENDING' },
        { field: 'createdAt', order: 'DESCENDING' }
      ]
    },
    {
      collection: 'appointments',
      fields: [
        { field: 'status', order: 'ASCENDING' },
        { field: 'date', order: 'ASCENDING' }
      ]
    },
    
    // TimeSlots collection indexes
    {
      collection: 'timeSlots',
      fields: [
        { field: 'teacherId', order: 'ASCENDING' },
        { field: 'date', order: 'ASCENDING' }
      ]
    },
    {
      collection: 'timeSlots',
      fields: [
        { field: 'isAvailable', order: 'ASCENDING' },
        { field: 'date', order: 'ASCENDING' }
      ]
    },
    
    // Messages collection indexes
    {
      collection: 'messages',
      fields: [
        { field: 'teacherId', order: 'ASCENDING' },
        { field: 'read', order: 'ASCENDING' },
        { field: 'createdAt', order: 'DESCENDING' }
      ]
    },
    {
      collection: 'messages',
      fields: [
        { field: 'studentId', order: 'ASCENDING' },
        { field: 'createdAt', order: 'DESCENDING' }
      ]
    }
  ];

  console.log("[v0] Note: Indexes should be created through Firebase Console");
  console.log("[v0] Go to Firestore → Indexes → Create Index");
  console.log("[v0] Required indexes:");
  
  indexes.forEach((index, i) => {
    console.log(`[v0] ${i + 1}. Collection: ${index.collection}`);
    index.fields.forEach(field => {
      console.log(`[v0]    - ${field.field}: ${field.order}`);
    });
  });
};

// Setup Security Rules
const setupSecurityRules = () => {
  console.log("[v0] Security Rules Setup");
  console.log("[v0] Copy the following rules to Firestore → Rules:");
  
  const rules = `
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Allow users to read/write their own user document
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
      allow read: if request.auth != null && 
        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }
    
    // Appointments - students can create, teachers and students can read their own
    match /appointments/{appointmentId} {
      allow read: if request.auth != null && 
        (resource.data.studentId == request.auth.uid || 
         resource.data.teacherId == request.auth.uid ||
         get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin');
      
      allow create: if request.auth != null && 
        request.resource.data.studentId == request.auth.uid;
      
      allow update: if request.auth != null && 
        (resource.data.teacherId == request.auth.uid || 
         resource.data.studentId == request.auth.uid ||
         get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin');
    }
    
    // Time slots - teachers can manage their own, others can read
    match /timeSlots/{slotId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && 
        (resource.data.teacherId == request.auth.uid ||
         get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin');
    }
    
    // Messages - between student and teacher only
    match /messages/{messageId} {
      allow read, write: if request.auth != null && 
        (resource.data.studentId == request.auth.uid || 
         resource.data.teacherId == request.auth.uid ||
         get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin');
    }
    
    // Logs - admin only
    match /logs/{logId} {
      allow read, write: if request.auth != null && 
        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }
  }
}`;

  console.log(rules);
};

// Create Initial Admin User
const createInitialAdmin = async () => {
  console.log("[v0] Creating initial admin user...");
  
  const adminData = {
    email: 'admin@edubook.com',
    name: 'System Administrator',
    role: 'admin',
    registrationApproved: true,
    createdAt: new Date(),
    isInitialAdmin: true
  };
  
  console.log("[v0] Initial admin credentials:");
  console.log("[v0] Email: admin@edubook.com");
  console.log("[v0] Password: (set during first login)");
  console.log("[v0] Note: Change password after first login");
};

// Main setup function
const setupDatabase = async () => {
  console.log("[v0] ========================================");
  console.log("[v0] EduBook Database Setup");
  console.log("[v0] ========================================");
  
  try {
    await setupCollections();
    await createIndexes();
    setupSecurityRules();
    await createInitialAdmin();
    
    console.log("[v0] ========================================");
    console.log("[v0] Database setup completed!");
    console.log("[v0] Next steps:");
    console.log("[v0] 1. Set up Firestore indexes in Firebase Console");
    console.log("[v0] 2. Configure security rules");
    console.log("[v0] 3. Create initial admin user");
    console.log("[v0] 4. Test the application");
    console.log("[v0] ========================================");
    
  } catch (error) {
    console.error("[v0] Database setup failed:", error);
  }
};

// Run setup
setupDatabase();
