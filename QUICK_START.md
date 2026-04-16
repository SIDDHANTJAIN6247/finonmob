# 🚀 Quick Start Guide - AutoFinance React

Get the app running in 3 simple steps!

## Step 1: Install Dependencies

```bash
npm install
```

This installs React, Vite, and other required packages.

## Step 2: Start Development Server

```bash
npm run dev
```

The app opens automatically at **http://localhost:3000**

## Step 3: Test Login

Use any of the following test credentials:

```
Firm Name: AutoFinance
Password:  password1234
Role:      Admin
```

Or simply use:
```
Any text for Firm Name
Any 4+ characters for Password
Select a Role
```

## ✨ What You Can Do Now

### Create a New Loan
1. Click "New Registration" on home page
2. Enter customer & vehicle details (Step 1)
3. Enter loan amount & configuration (Step 2)
4. EMI schedule auto-generates
5. Click "Create Loan"

### View Loans
1. Click "View All Loans" or "Active Loans"
2. Search by registration number or name
3. Click a loan to see details
4. View EMI schedule, activity log

### Track Payments
1. Go to "Payment Reminders"
2. Filter by risk level
3. See overdue and pending payments
4. Click loan to update payment status

### Settings
1. Go to Settings (⚙️ button)
2. Toggle Dark Mode
3. Export data as JSON backup
4. Import previously exported backup
5. Logout

## 🔧 Development Commands

```bash
# Start dev server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## 📁 What Each Folder Does

```
src/
├── pages/       - Main application pages (7 pages)
├── components/  - Reusable UI components (Header, Toast, Loader)
├── context/     - Global state management
├── hooks/       - Custom React hooks
├── utils/       - Helper functions (formatting, calculations)
└── styles/      - CSS styling

public/
└── index.html   - HTML wrapper for React app
```

## 🔑 Key Features

| Feature | How to Access |
|---------|---------------|
| **New Loan** | Home page or sidebar |
| **View Loans** | "Active Loans" card |
| **Closed Loans** | Filter dropdown |
| **Reminders** | Main navigation |
| **Dark Mode** | Header button 🌙 |
| **Backup** | Settings page |
| **Settings** | ⚙️ header button |

## 🎯 Test Scenarios

### Scenario 1: Complete Loan Workflow
1. Login (any firm name + password)
2. Create new loan
3. View in loan list
4. Click to open details
5. Check EMI schedule
6. Mark EMI as paid

### Scenario 2: Search & Filter
1. Create 2-3 test loans
2. Go to loans page
3. Use search box
4. Use filter dropdown
5. See loans update in real-time

### Scenario 3: Risk Management
1. Create multiple loans
2. Go to Reminders
3. See NPA risk status
4. Check visual indicators
5. Filter by risk level

## 🐛 Something Not Working?

### Issue: Blank page
```bash
# Try clearing cache
npm install
npm run dev
```

### Issue: Data not saving
- Check DevTools → Application → LocalStorage
- Should see `af_regs_v3` key

### Issue: Styles look wrong
- Hard refresh browser: `Ctrl+Shift+R` (Windows) or `Cmd+Shift+R` (Mac)
- Check NetworkDevTools to ensure CSS loaded

## 📱 Using on Mobile

The app is fully responsive and works on:
- ✅ iPhone/iPad (Safari)
- ✅ Android (Chrome)
- ✅ Any modern mobile browser

Just visit on your phone's browser (no installation needed when deployed)

## 🔐 Test Roles

Try each role to see permissions:

1. **Admin Role** ✅
   - Edit loans
   - Delete loans
   - Full access

2. **Operator Role** ⚙️
   - Record payments
   - View all data
   - Edit EMI status

3. **View Only Role** 👁️
   - See all data
   - No editing
   - No actions

## 💾 Data & Backup

All data is saved in browser's **LocalStorage**:

### Export Data
1. Go to Settings
2. Click "Export Backup"
3. JSON file downloads

### Import Data
1. Go to Settings
2. Click "Import Backup"
3. Select previously exported JSON file
4. App reloads with imported data

## 📚 Learn More

- **Full Conversion Guide**: See `CONVERSION_GUIDE.md`
- **Project Summary**: See `MIGRATION_SUMMARY.md`
- **Main README**: See `README.md`

## 🎓 File Structure Overview

```
Key Files You'll Use:

src/App.jsx
  ↓ houses all pages

src/pages/Login.jsx
  ↓ handles authentication

src/context/AppContext.jsx
  ↓ manages all app state

src/utils/helpers.js
  ↓ has all utility functions

src/styles/app.css
  ↓ all styling
```

## 🚀 Next Steps

1. **Explore the code** - All files are well-commented
2. **Build a feature** - Try adding a new component
3. **Connect backend** - Use API template in `src/utils/api.js`
4. **Deploy** - Use `npm run build` and deploy `dist/` folder
5. **Add tests** - Use Vitest for unit tests

## ❓ Common Questions

**Q: Where is my data stored?**
A: In browser's LocalStorage. See "Data & Backup" section.

**Q: Can I use this on multiple devices?**
A: Currently no. After backend integration, yes.

**Q: How do I add users/accounts?**
A: Currently test login accepts any firm name. Implement backend auth.

**Q: Can I customize the firm name/logo?**
A: Yes, in Settings page. Changes persist in LocalStorage.

**Q: How do I deploy this?**
A: Run `npm run build`, upload `dist/` folder to any web host.

## 🎉 You're Ready!

Your AutoFinance app is now a modern React application!

```
npm install       # One time
npm run dev       # Every time you want to code
npm run build     # When ready to deploy
```

Happy coding! 🚀

---

**Questions?** Check the docs or review the code - it's all well-commented!

**Version:** 2.0.0 (React)  
**Last Updated:** 2024
