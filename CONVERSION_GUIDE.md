# AutoFinance React Conversion Guide

## Overview

The original HTML/JavaScript application has been successfully converted to a modern React application. This document outlines the conversion process, file structure, and how to run the application.

## What Changed

### From: Single HTML File with Embedded JavaScript
- Original: `www/index.html` (~5000+ lines)
- All logic, styling, and state management in one file
- Global variables and functions
- DOM manipulation with vanilla JavaScript

### To: React Component-Based Architecture
- **Modular Component Structure**: Separated into logical React components
- **Context API**: Centralized state management with `AppContext`
- **Custom Hooks**: Reusable logic with `useApp()` hook
- **Utility Functions**: Helper functions in `utils/helpers.js`
- **CSS Modules**: Organized styling in `src/styles/app.css`

## New Project Structure

```
FINONMOB/
├── src/
│   ├── components/           # Reusable UI components
│   │   ├── Header.jsx        # Main app header with navigation
│   │   ├── Toast.jsx         # Toast notifications
│   │   └── Loader.jsx        # Loading indicator screen
│   ├── pages/                # Page/view components
│   │   ├── Login.jsx         # Authentication page
│   │   ├── Home.jsx          # Dashboard home page
│   │   ├── LoanList.jsx      # Active/closed loans list
│   │   ├── LoanDetail.jsx    # Single loan details
│   │   ├── NewLoan.jsx       # New loan registration form
│   │   ├── Reminders.jsx     # Payment reminders
│   │   └── Settings.jsx      # App settings & backup
│   ├── context/              # Global state management
│   │   └── AppContext.jsx    # React Context for app state
│   ├── hooks/                # Custom React hooks
│   │   └── useApp.js         # Hook to access AppContext
│   ├── utils/                # Utility functions
│   │   └── helpers.js        # All helper functions (formatting, calculations, storage, etc.)
│   ├── styles/               # CSS styling
│   │   └── app.css           # Main stylesheet (converted from HTML styles)
│   ├── App.jsx               # Main app component with routing logic
│   └── index.jsx             # React entry point
├── public/
│   └── index.html            # HTML wrapper for React app
├── vite.config.js            # Vite configuration
├── package.json              # Dependencies & scripts
└── README.md                 # This file
```

## Key Features Implemented

### ✅ Authentication
- Firm name & password login
- Role-based access (Admin/Operator/View-Only)
- Account lockout after 3 failed attempts (15 min timeout)
- Biometric login placeholder

### ✅ Loan Management
- Create new loan registrations (2-step form)
- View active and closed loans
- Search loans by registration number or customer name
- Edit loan details  
- Delete loans (admin only)
- Export loan data as JSON backup

### ✅ EMI & Payment Tracking
- Automatic EMI schedule generation
- Track payment status
- Calculate late payment days and charges
- NPA (Non-Performing Asset) risk calculation
- Payment reminder system

### ✅ Data Management
- LocalStorage persistence
- JSON import/export functionality
- Audit log for all changes
- Filter and search capabilities

### ✅ UI/UX Features
- Dark mode support
- Responsive design (mobile-friendly)
- Toast notifications
- Loading indicators
- Form validation
- Role-based UI visibility

## How to Run

### Prerequisites
- Node.js 16+ installed
- npm or yarn package manager

### Installation

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

The app will open at `http://localhost:3000`

## State Management

### AppContext (`src/context/AppContext.jsx`)
Manages:
- `regs`: Array of loan registrations
- `isLoggedIn`: Authentication state
- `currentRole`: User role (admin/operator/view)
- `currentView`: Current page/view
- `selectedReg`: Selected loan for viewing
- `brandConfig`: Company branding settings
- `darkMode`: Dark mode toggle state
- `toastMessage`: Toast notification message

**Usage:**
```jsx
import { useApp } from './hooks/useApp';

function MyComponent() {
  const { regs, saveReg, showToast } = useApp();
  // Use context values...
}
```

## Key Utilities (`src/utils/helpers.js`)

### Normalization
- `normalizeText()` - Convert to uppercase, trim, normalize spaces
- `normalizePhone()` - Extract digits from phone number
- `normalizeRegNo()` - Normalize registration number

### Calculations
- `fmt()` - Format number with Indian locale formatting
- `calcNPARisk()` - Calculate loan risk status
- `calcDaysLate()` - Calculate days payment is overdue
- `calcLate()` - Calculate late payment charges

### Storage
- `getLockout()`, `setLockout()` - Manage login lockout state
- `getSavedFilter()`, `saveSavedFilter()` - Persist search filters
- `checkLockout()`, `recordFailedAttempt()` - Handle login security

### Permissions
- `canEdit()` - Check if user can edit
- `canDelete()` - Check if user can delete
- `canPay()` - Check if user can process payments

## Migration Details

### Components Mapped

| Original Function | New Component |
|---------|---------|
| `doLogin()` | `Login.jsx` |
| `render()` + `renderHome()` | `Home.jsx` + `App.jsx` |
| `renderOld()` | `LoanList.jsx` |
| `renderDetail()` | `LoanDetail.jsx` |
| `renderNewStep1/2()` | `NewLoan.jsx` |
| `renderReminders()` | `Reminders.jsx` |
| `openSettings()` | `Settings.jsx` |
| `app-hdr` HTML | `Header.jsx` |
| Toast notifications | `Toast.jsx` |
| Loader screen | `Loader.jsx` |

### State Migration

**Before:** Global variables
```javascript
let regs = [], view = "home", currentRole = "admin";
```

**After:** React Context + Hooks
```jsx
const { regs, currentView, currentRole } = useApp();
```

### Event Handlers

**Before:** Inline HTML onclick attributes
```html
<button onclick="doLogin()">Sign In</button>
```

**After:** React event handlers
```jsx
<button onClick={handleLogin}>Sign In</button>
```

### DOM Updates

**Before:** Direct DOM manipulation
```javascript
document.getElementById("main-content").innerHTML = html;
```

**After:** React state and re-renders
```jsx
{currentView === 'home' && <Home />}
```

## Data Storage

All data is stored in browser LocalStorage with these keys:
- `af_regs_v3` - Loan registrations (JSON array)
- `af_brand_v1` - Company branding settings
- `af_dark_mode` - Dark mode preference
- `af_locked_until` (previously) → Now uses `af_lockout_v1`
- `af_saved_filter_v1` - Saved search filters
- `af_cred_v1` - Cached credentials

## Future Enhancements

### Backend Integration
Replace LocalStorage with API calls:
```javascript
// Example API integration
const response = await fetch('/api/loans', {
  method: 'GET',
  headers: { 'Authorization': `Bearer ${token}` }
});
```

### Database
- Replace LocalStorage with proper database (PostgreSQL, MongoDB)
- API endpoints for CRUD operations

### Advanced Features
- Google Sheets integration for cloud sync
- PDF receipt generation
- WhatsApp integration for payment reminders
- Email notifications
- Multi-user support with user accounts
- Real analytics dashboard

### Code Improvements
- Add TypeScript for type safety
- Add unit tests (Jest, Vitest)
- Add E2E tests (Cypress, Playwright)
- Error boundary for crash handling
- Suspense for code splitting

## Troubleshooting

### Issue: Blank page on load
- Check browser console for errors
- Ensure `npm install` was run
- Clear browser cache

### Issue: Data not persisting
- Check if LocalStorage is enabled in browser
- Check DevTools > Application > LocalStorage
- Look for browser extensions blocking storage

### Issue: Dark mode not applying
- Ensure CSS is loaded (check Network tab)
- Check if `dark-mode` class is on `<html>` element

### Issue: Form validation not working
- Check helper text imports in components
- Verify validation functions in helpers.js

## Testing the App

### Test Account
- **Firm Name:** Any text
- **Password:** At least 4 characters
- **Role:** Choose any role

### Test Data
1. Create a new loan with sample data
2. View the loan list
3. Click on a loan to see details
4. Add EMI payment dates
5. Check NPA risk status
6. View reminders

## Performance

- **Code splitting:** Lazy load components via React Router (future)
- **Memoization:** Use `React.memo()` for expensive components
- **Bundle size:** Current ~45KB (gzipped)

## Browser Support

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- Mobile browsers (iOS Safari, Chrome Mobile)

## License

ISC

---

**Original HTML File:** `www/index.html` (Archived for reference)  
**React Migration Date:** 2024  
**React Version:** 18.2.0  
**Build Tool:** Vite 5.0.0
