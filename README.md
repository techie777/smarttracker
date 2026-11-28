# MasterAdmin ERP

A comprehensive multi-vertical ERP system for managing personal finances, vehicle logistics, and document storage with scalable architecture for future business modules.

## Features

### Core Modules
- **Personal Expense & Loan Tracker**: Comprehensive EMI tracking with loan management
- **Vehicle & Driver Management**: Fleet management for cabs and bikes with document storage
- **Document Management**: Secure cloud storage with categorization
- **User Management**: Role-based access control (Admin/Driver)
- **Mobile-First Design**: Responsive interface optimized for drivers

### Technical Features
- **Next.js 14** with App Router
- **MongoDB** for flexible data storage
- **Cloudinary** for document storage
- **NextAuth.js** for secure authentication
- **Tailwind CSS + Shadcn/UI** for modern UI
- **TypeScript** for type safety

## Quick Start

### Prerequisites
- Node.js 18+ 
- MongoDB Atlas account (free tier)
- Cloudinary account (free tier)

### Setup

1. **Install dependencies**
```bash
npm install
```

2. **Environment Configuration**
Create `.env.local` file:
```env
# MongoDB
MONGODB_URI="mongodb+srv://username:password@cluster.mongodb.net/smarttracker?retryWrites=true&w=majority"

# NextAuth
NEXTAUTH_SECRET="your-secret-key-here"
NEXTAUTH_URL="http://localhost:3000"

# Cloudinary
CLOUDINARY_CLOUD_NAME="your-cloud-name"
CLOUDINARY_API_KEY="your-api-key"
CLOUDINARY_API_SECRET="your-api-secret"
```

3. **Database Setup**
- Create a MongoDB Atlas cluster
- Get your connection string
- Update `MONGODB_URI` in `.env.local`

4. **Cloudinary Setup**
- Create a Cloudinary account
- Get your cloud name, API key, and secret
- Update Cloudinary variables in `.env.local`

5. **Seed Database**
```bash
npm run seed
```

6. **Start Development Server**
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Default Login Credentials

After seeding the database:

### Admin Accounts
- **Username**: `admin`
- **Password**: `admin123`

- **Username**: `admin2` 
- **Password**: `admin123`

### Driver Accounts
- **Username**: `ramesh`
- **Password**: `driver123`

- **Username**: `suresh`
- **Password**: `driver123`

## Project Structure

```
src/
|-- app/
|   |-- (auth)/
|   |-- (dashboard)/
|   |-- api/
|   |-- driver/
|   |-- login/
|   |-- dashboard/
|   |-- layout.tsx
|   |-- page.tsx
|-- components/
|   |-- layout/
|   |-- providers/
|   |-- ui/
|-- lib/
|   |-- auth.ts
|   |-- db.ts
|   |-- cloudinary.ts
|   |-- utils.ts
|-- types/
|-- scripts/
```

## API Endpoints

### Authentication
- `POST /api/auth/[...nextauth]` - NextAuth authentication

### Users
- `GET /api/users` - Get all users
- `POST /api/users` - Create new user

### Loans
- `GET /api/loans` - Get all loans
- `POST /api/loans` - Create new loan

### Vehicles
- `GET /api/vehicles` - Get all vehicles
- `POST /api/vehicles` - Create new vehicle

### Documents
- `GET /api/documents` - Get all documents
- `POST /api/documents` - Create document metadata
- `POST /api/upload` - Upload file to Cloudinary

## Database Schema

### Users Collection
```javascript
{
  username: String,
  password: String, // hashed
  role: String, // 'admin' | 'driver'
  profile: {
    name: String,
    phone: String,
    email: String
  },
  createdAt: Date
}
```

### Loans Collection
```javascript
{
  loanAmount: Number,
  agreementNumber: String,
  startDate: Date,
  firstEmiDate: Date,
  lastEmiDate: Date,
  monthlyEmi: Number,
  totalPaid: Number,
  remainingBalance: Number,
  createdBy: String,
  createdAt: Date
}
```

### Vehicles Collection
```javascript
{
  type: String, // 'cab' | 'bike'
  registrationNumber: String,
  make: String,
  model: String,
  driverId: ObjectId,
  documents: Array,
  earningModel: String, // 'rental' | 'salary'
  createdAt: Date
}
```

## Deployment

### Vercel Deployment
1. Push code to GitHub
2. Connect repository to Vercel
3. Add environment variables in Vercel dashboard
4. Deploy

### Environment Variables for Production
- `MONGODB_URI`
- `NEXTAUTH_SECRET`
- `NEXTAUTH_URL` (your Vercel URL)
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`

## Features Roadmap

### Phase 1 (Completed)
- [x] Authentication system
- [x] Admin dashboard
- [x] Loan tracking
- [x] Vehicle management
- [x] Driver management
- [x] Document storage

### Phase 2 (Planned)
- [ ] Analytics dashboard
- [ ] Excel import/export
- [ ] Mobile app
- [ ] Bilingual support (English/Hindi)
- [ ] Advanced reporting

### Phase 3 (Future)
- [ ] Dynamic business verticals
- [ ] API integrations
- [ ] Advanced analytics
- [ ] Multi-tenant support

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is proprietary software.
