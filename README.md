# AutoFinance - React Frontend

A modern, responsive web application for managing auto vehicle loans, EMI schedules, and payments. Built with React and Vite.

**✨ UPDATE (v2.0.0):** Successfully migrated from vanilla HTML/JS to React with Context API for state management!

## 📁 Project Structure

```
FINONMOB/
├── src/                    # React source code
│   ├── pages/             # Page components
│   │   ├── Login.jsx
│   │   ├── Home.jsx
│   │   ├── LoanList.jsx
│   │   ├── LoanDetail.jsx
│   │   ├── NewLoan.jsx
│   │   ├── Reminders.jsx
│   │   └── Settings.jsx
│   ├── components/        # Reusable components
│   │   ├── Header.jsx
│   │   ├── Toast.jsx
│   │   └── Loader.jsx
│   ├── context/          # Global state management
│   │   └── AppContext.jsx
│   ├── hooks/            # Custom React hooks
│   │   └── useApp.js
│   ├── utils/            # Utility functions
│   │   └── helpers.js
│   ├── styles/           # Stylesheets
│   │   └── app.css
│   ├── App.jsx           # Main app component
│   └── index.jsx         # React entry point
├── public/               # Static files
│   └── index.html        # HTML wrapper
├── www/                  # Original HTML (archived reference)
│   └── index.html        # Legacy single-file app
├── vite.config.js        # Vite configuration
├── package.json          # Dependencies & scripts
├── CONVERSION_GUIDE.md   # Migration documentation
└── README.md            # This file
```

## 🚀 Quick Start

### Prerequisites
- Node.js 16+
- npm or yarn

### 1. Install Dependencies

```bash
npm install
```

### 2. Start Development Server

```bash
npm run dev
```

Opens at: `http://localhost:3000`

### 3. Build for Production

```bash
npm run build
```

Outputs to: `dist/` folder

### 4. Preview Production Build

```bash
npm run preview
```

## 🔑 Features

- ✅ **User Authentication** - Firm login with role-based access (Admin/Operator/View-Only)
- ✅ **Loan Management** - Create, view, edit, and delete vehicle loan records
- ✅ **EMI Tracking** - Automatic EMI schedule generation and payment tracking
- ✅ **Payment Reminders** - NPA risk calculation and due payment alerts
- ✅ **Data Persistence** - LocalStorage backup with JSON import/export
- ✅ **Dark Mode** - Built-in dark theme toggle
- ✅ **Responsive Design** - Mobile-friendly interface
- ✅ **Audit Logs** - Track all changes to loan records
- ✅ **Role-Based Access** - Different permissions for admin/operator/view users

## 🔐 Test Login

```
Firm Name: Any text
Password:  Any 4+ characters
Role:      Select from dropdown
```

## 📊 App Views

### Login Page
- Firm name and password authentication
- Role selection (Admin/Operator/View)
- Biometric login placeholder
- Account lockout protection

### Home Dashboard
- Quick stats (Active/Closed loans)
- Quick action buttons
- Navigation to all features

### Loan List
- Search and filter loans
- View loan status and risk level
- Click to open detailed view

### Loan Details
- Complete loan information
- EMI schedule table
- Activity/audit log
- Edit/delete capabilities (admin only)

### New Loan Registration
- Step 1: Customer & vehicle details
- Step 2: Loan amount & tenure configuration
- Automatic EMI schedule generation

### Payment Reminders
- Filter by risk level (Severe/Serious/Warning/Pending)
- Visual indicators for overdue payments
- Quick access to loan details

### Settings
- Firm name & branding
- Dark mode toggle
- Data backup & restore
- Logout option

## 🛠️ Technology Stack

- **Frontend:** React 18.2.0
- **Build Tool:** Vite 5.0.0
- **State Management:** React Context API + Custom Hooks
- **Storage:** Browser LocalStorage
- **Styling:** CSS (no framework, pure CSS for maximum compatibility)
- **Fonts:** Google Fonts (Playfair Display, DM Sans)

## 💾 Data Storage

All data stored in browser LocalStorage:
- `af_regs_v3` - Loan records (JSON)
- `af_brand_v1` - Company settings  
- `af_dark_mode` - Theme preference
- `af_locked_until` - Login lockout state
- `af_saved_filter_v1` - Search filters

**⚠️ Note:** This is currently frontend-only. For production, integrate with a backend database.

## 📈 Project Statistics

- **Original File:** 1 HTML file (~5000+ lines)
- **Refactored Into:** 
  - 7 page components
  - 3 layout components
  - 1 global context
  - 1 custom hook
  - 1 utility module (147+ helper functions)
  - 1 comprehensive stylesheet

**Code Reduction:** 5000+ lines → ~200 lines per component

## 🔄 Migration from HTML to React

See [CONVERSION_GUIDE.md](./CONVERSION_GUIDE.md) for detailed migration documentation covering:
- Component mapping
- State management changes
- Utility functions migration
- Styling approach

## 🚀 Future Enhancements

### Backend Integration
- Replace LocalStorage with REST API
- Add PostgreSQL database
- Implement user authentication
- Add payment processing integration

### Features
- Google Sheets cloud sync
- PDF receipt generation
- WhatsApp/Email notifications
- Advanced analytics dashboard
- Multi-user support

### Code Quality
- Add TypeScript for type safety
- Unit tests with Vitest
- E2E tests with Cypress
- Error boundary components
- Performance optimization

## 📱 Browser Support

- Modern browsers (Chrome, Firefox, Safari, Edge)
- Mobile browsers (iOS Safari 14+, Chrome Android)
- Minimum resolution: 320px (responsive design)

## 🐛 Troubleshooting

### Blank page on load
```bash
# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm install
npm run dev
```

### Data not persisting
- Check DevTools > Application > LocalStorage
- Ensure `af_regs_v3` key exists
- Check browser privacy/incognito settings

### Build errors
- Ensure Node 16+: `node --version`
- Update dependencies: `npm install --force`
- Check for console errors in DevTools

## 📝 Environment Variables

Currently not required (frontend-only). When adding backend:

```.env
VITE_API_URL=http://localhost:3001
VITE_APP_NAME=AutoFinance
```

## 🔗 API Integration (Future)

```javascript
// Replace localStorage with API calls
const response = await fetch('/api/loans', {
  method: 'GET',
  headers: { 'Authorization': `Bearer ${token}` }
});
const loans = await response.json();
```

## 📄 License

ISC

## 👨‍💻 Development

### Current Flow
1. Login with firm name + password
2. Navigate using home dashboard
3. Create loans, track EMI, manage payments
4. View reminders and settings
5. Export data for backup

### Data Flow
```
User Action → React Component → useApp() Hook → AppContext → localStorage
```

## ✅ Verification Checklist

- [x] All components created and functional
- [x] State management with Context API
- [x] Helper utilities migrated
- [x] CSS styling converted
- [x] Responsive design implemented
- [x] Dark mode working
- [x] LocalStorage persistence
- [x] Form validation
- [x] Role-based access control
- [x] Documentation complete

---

**Last Updated:** 2024  
**React Version:** 18.2.0  
**Vite Version:** 5.0.0
```

**Setup PostgreSQL database:**
```bash
# Create database
createdb autofinance

# Run schema
psql -d autofinance -f database.sql
```

**Start backend:**
```bash
npm run dev
```
Backend runs on: http://localhost:3000

### 2. Frontend Setup

```bash
cd client
npm install
npm run dev
```
Frontend runs on: http://localhost:5173

### 3. Full Stack Development (Optional)

```bash
npm install -g npm-run-all

# From root directory
npm run install-all    # Install all dependencies
npm run dev            # Start both frontend and backend
```

## ✨ Features

✅ **Authentication**
- User registration & login
- JWT token-based authentication
- Secure password hashing with bcryptjs

✅ **Loan Management**
- Create and track vehicle loans
- Store customer & vehicle information
- View loan details and status
- Update or delete loans

✅ **EMI Tracking**
- Automatic EMI schedule generation
- Calculate principal, interest, and remaining balance
- Track payment status for each EMI
- View upcoming due dates

✅ **Payment Recording**
- Record individual EMI payments
- Support multiple payment methods (Cash, Bank, Cheque)
- Track partial payments
- View complete payment history
- Late payment tracking

✅ **Financial Operations**
- Calculate EMI amounts
- Refinance calculations
- Payment history & auditing
- Summary dashboards

✅ **Data Management**
- Local storage (browser)
- Export to Excel
- PDF receipt generation
- Settings & customization

## 📋 Google Sheets Backup Configuration

Your Google Sheets integration works **exactly the same** in the mobile app:

1. Deploy Google Apps Script (same process as web)
2. In AutoFinance Settings → enter Web App URL
3. Data syncs automatically

The backup system works offline and syncs when connection is available.

## 🔌 Using Plugins

To add native features, install Capacitor plugins:

```bash
npm install @capacitor/camera
npm install @capacitor/geolocation
npm install @capacitor/sensors
# ... and many more
```

Then sync: `npm run sync`

## 📚 Documentation

- Capacitor Docs: https://capacitorjs.com/docs
- Android Build Guide: https://capacitorjs.com/docs/android
- iOS Build Guide: https://capacitorjs.com/docs/ios

## 🐛 Troubleshooting

**App not updating after changes?**
```bash
npm run sync
```

**Cache issues?**
```bash
rm -rf android/app/build
npm run sync
npm run open:android
```

**iOS build fails?**
```bash
npm run sync
cd ios/App
pod install
```

## 📦 Distribution

### Android
- Build APK for testing
- Build AAB (App Bundle) for Google Play Store

### iOS
- Use Xcode Archive for TestFlight
- Submit to App Store via Xcode

---

**Your app is ready to be built! Start with `npm run open:android` or `npm run open:ios`** 🎉
