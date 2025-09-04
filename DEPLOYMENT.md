# Deployment Guide

## Prerequisites

### System Requirements
- Node.js 18.0 or higher
- npm 9.0 or higher
- Git
- Firebase CLI (optional)
- Vercel CLI (optional)

### Accounts Required
- Firebase Account (Google)
- Vercel Account (recommended for deployment)
- GitHub Account (for repository hosting)

## Environment Setup

### 1. Firebase Project Setup

#### Create Firebase Project
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Create a project"
3. Enter project name: `edubook-appointment-system`
4. Enable Google Analytics (optional)
5. Create project

#### Enable Required Services
1. **Authentication**
   - Go to Authentication → Sign-in method
   - Enable "Email/Password" provider
   - Configure authorized domains

2. **Firestore Database**
   - Go to Firestore Database
   - Create database in production mode
   - Choose region closest to your users

3. **Security Rules**
   \`\`\`javascript
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       // Users can read/write their own data
       match /users/{userId} {
         allow read, write: if request.auth != null && request.auth.uid == userId;
       }
       
       // Appointments - students can create, teachers can approve
       match /appointments/{appointmentId} {
         allow read: if request.auth != null;
         allow create: if request.auth != null && resource.data.studentId == request.auth.uid;
         allow update: if request.auth != null && 
           (resource.data.teacherId == request.auth.uid || 
            resource.data.studentId == request.auth.uid);
       }
       
       // Time slots - only teachers can manage
       match /timeSlots/{slotId} {
         allow read: if request.auth != null;
         allow write: if request.auth != null && resource.data.teacherId == request.auth.uid;
       }
       
       // Messages - between student and teacher only
       match /messages/{messageId} {
         allow read, write: if request.auth != null && 
           (resource.data.studentId == request.auth.uid || 
            resource.data.teacherId == request.auth.uid);
       }
     }
   }
   \`\`\`

### 2. Environment Variables

Create `.env.local` file in project root:
\`\`\`env
# Firebase Configuration
NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSyC...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789
NEXT_PUBLIC_FIREBASE_APP_ID=1:123456789:web:abc123

# Optional: Development URLs
NEXT_PUBLIC_DEV_URL=http://localhost:3000
\`\`\`

## Local Development

### 1. Clone and Install
\`\`\`bash
# Clone repository
git clone <your-repository-url>
cd edubook-appointment-system

# Install dependencies
npm install

# Start development server
npm run dev
\`\`\`

### 2. Verify Setup
1. Open http://localhost:3000
2. Register a new admin user
3. Test basic functionality
4. Check browser console for errors

## Production Deployment

### Option 1: Vercel Deployment (Recommended)

#### Using Vercel CLI
\`\`\`bash
# Install Vercel CLI
npm i -g vercel

# Login to Vercel
vercel login

# Deploy to production
vercel --prod
\`\`\`

#### Using Vercel Dashboard
1. Go to [Vercel Dashboard](https://vercel.com/dashboard)
2. Click "New Project"
3. Import from GitHub repository
4. Configure environment variables
5. Deploy

#### Environment Variables in Vercel
1. Go to Project Settings → Environment Variables
2. Add all Firebase configuration variables
3. Ensure they're available for Production, Preview, and Development

### Option 2: Manual Deployment

#### Build Application
\`\`\`bash
# Create production build
npm run build

# Test production build locally
npm start
\`\`\`

#### Deploy to Hosting Provider
1. Upload `out` folder to your hosting provider
2. Configure environment variables on hosting platform
3. Set up custom domain (optional)

## Post-Deployment Configuration

### 1. Firebase Configuration
1. Add production domain to Firebase authorized domains
2. Update CORS settings if needed
3. Monitor Firebase usage and quotas

### 2. Domain Configuration
\`\`\`bash
# Add custom domain in Vercel
vercel domains add yourdomain.com

# Configure DNS records
# A record: @ → 76.76.19.19
# CNAME record: www → cname.vercel-dns.com
\`\`\`

### 3. SSL Certificate
- Vercel automatically provides SSL certificates
- For custom hosting, configure SSL/TLS certificates

## Monitoring & Maintenance

### 1. Performance Monitoring
\`\`\`bash
# Check build performance
npm run build -- --analyze

# Monitor Core Web Vitals
# Use Vercel Analytics or Google PageSpeed Insights
\`\`\`

### 2. Error Monitoring
- Monitor Vercel Function logs
- Check Firebase console for errors
- Set up error alerting

### 3. Database Maintenance
\`\`\`javascript
// Regular cleanup script (run monthly)
const cleanupOldLogs = async () => {
  const cutoffDate = new Date();
  cutoffDate.setMonth(cutoffDate.getMonth() - 3);
  
  // Delete logs older than 3 months
  const oldLogs = await db.collection('logs')
    .where('timestamp', '<', cutoffDate)
    .get();
    
  const batch = db.batch();
  oldLogs.docs.forEach(doc => batch.delete(doc.ref));
  await batch.commit();
};
\`\`\`

## Backup & Recovery

### 1. Database Backup
\`\`\`bash
# Export Firestore data
firebase firestore:export gs://your-bucket/backups/$(date +%Y%m%d)

# Schedule regular backups
# Use Firebase scheduled functions or external cron jobs
\`\`\`

### 2. Code Backup
- Ensure code is backed up in GitHub
- Tag releases for version control
- Maintain deployment documentation

## Troubleshooting

### Common Deployment Issues

#### 1. Environment Variables Not Loading
\`\`\`bash
# Check if variables are properly set
vercel env ls

# Add missing variables
vercel env add NEXT_PUBLIC_FIREBASE_API_KEY
\`\`\`

#### 2. Firebase Connection Issues
\`\`\`javascript
// Add connection test
const testFirebaseConnection = async () => {
  try {
    await db.collection('test').add({ timestamp: new Date() });
    console.log('Firebase connection successful');
  } catch (error) {
    console.error('Firebase connection failed:', error);
  }
};
\`\`\`

#### 3. Build Failures
\`\`\`bash
# Clear cache and rebuild
rm -rf .next node_modules
npm install
npm run build
\`\`\`

### Performance Issues
1. **Slow Loading**: Optimize images and enable compression
2. **High Memory Usage**: Check for memory leaks in components
3. **Database Queries**: Add proper indexing in Firestore

## Security Checklist

- [ ] Environment variables secured
- [ ] Firebase security rules configured
- [ ] HTTPS enabled
- [ ] Authentication properly implemented
- [ ] Input validation in place
- [ ] Error messages don't expose sensitive data
- [ ] Regular security updates applied

## Scaling Considerations

### Traffic Growth
- Monitor Vercel function usage
- Consider upgrading Vercel plan if needed
- Implement caching strategies

### Database Scaling
- Monitor Firestore read/write operations
- Implement pagination for large datasets
- Consider data archiving strategies

---

This deployment guide ensures a secure, scalable, and maintainable production environment for the EduBook appointment system.
