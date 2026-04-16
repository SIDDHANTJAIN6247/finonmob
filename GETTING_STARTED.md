# � AutoFinance Web App - Getting Started

## ✅ What You Have

The AutoFinance web application—a complete finance management system for auto loans:

```
✨ Features:
├── Loan & Registration Management
├── EMI Schedule Tracking  
├── Partial Payment Recording
├── Refinance Calculations
├── PDF Receipt Generation
├── Excel Export
└── Settings & Customization

```

## 🎯 Start Development

### 1. **Start the Development Server**

```bash
cd c:\Users\siddh\AutoFinanceApp
npm run serve
```

Server runs at: **http://localhost:8000**

### 2. **Access the App**

Open your browser and go to `http://localhost:8000`

- **Default Credentials:**
  - Firm Name: `Demo`
  - Password: `admin`
  - Role: Admin

### 3. **Make Changes**

Edit `www/index.html` with your features. The server auto-refreshes when you save.

---

## 📝 Common Tasks

### Add a New Feature
1. Edit HTML/CSS in `www/index.html`
2. Refresh browser to see changes

### Export Data
- Click **Export Register** button
- Downloads Excel file all registrations

### Create PDF Receipt
- Open any registration
- Click **Print** to generate PDF

### Customize Branding
- Open **Settings** (⚙️ icon)
- Upload logo
- Change colors
- Update firm name

---

## 💾 Data Storage

- **Saved Locally** in browser (localStorage)

2. **Google Sheets Sync**
   - Settings → Paste Web App URL
   - Create new loan
   - Check your Google Sheet - data appears! ✓

3. **All Features Same as Web**
   - Partial payments
   - Refinance calculations
   - PDF receipts
   - Dark mode
   - Settings

---

## 🔄 After Testing: Make Changes

If you need to modify the app:

1. **Edit HTML/CSS/JS:**
   ```bash
   # Edit www/index.html
   # Make your changes
   ```

2. **Sync & Rebuild:**
   ```bash
   cd c:\Users\siddh\AutoFinanceApp
   npm run sync
   npm run open:android  # or open:ios
   ```

- Data persists between sessions
- Clear localStorage from browser Dev Tools to reset

---

## 🎮 Feature Walkthrough

### Create a Loan
1. Click **Register New** on home screen
2. Fill in vehicle registration number and customer details
3. Enter loan amount and EMI terms
4. Click **Save**

### Track EMI Payments
1. Click on a registration card
2. View the EMI schedule
3. Record partial payments
4. View payment history

### Generate Reports
- **Dashboard:** View all registrations and their status
- **Excel Export:** Download entire register
- **PDF Receipts:** Print individual transactions

### Manage Settings
- Upload firm logo
- Customize colors  
- Change firm name
- Set preferences

---

## 🐛 Troubleshooting

**App won't load:**
- Clear browser cache (Ctrl+Shift+Delete)
- Refresh the page (F5)
- Check console for errors (F12)

**Data lost after refresh:**
- Check if localStorage is enabled in browser
- Some private/incognito modes disable it

**Changes not showing:**
- Hard refresh (Ctrl+Shift+R)
- Close and reopen browser tab

---

## 📂 Project Files

- **Main app:** `www/index.html` - Contains all HTML, CSS, and JavaScript
- **Config:** `package.json` - Dependencies and scripts

---

## 🚀 Next Steps

Ready to customize? Start editing `www/index.html` and make this app your own!

**Happy building! 🎉**
