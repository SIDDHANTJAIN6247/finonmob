// Payment Reminders System Utility
import { buildWhatsAppMessage } from './whatsappIntegration';

const REMINDER_SETTINGS_KEY = 'af_reminder_settings_v1';
const REMINDER_HISTORY_KEY = 'af_reminder_history_v1';

export function getReminders(regs, reminderSettings = {}) {
  const reminders = [];
  const daysBeforeDue = reminderSettings.daysBeforeDue || 3;

  regs.forEach(reg => {
    if (reg.status === 'closed') return;
    if (!reg.emiSchedule || reg.emiSchedule.length === 0) return;

    reg.emiSchedule.forEach((emi, idx) => {
      if (emi.paid && emi.paid !== 'Pending') return;

      const isOverdue = emi.dateOfPayment && emi.dateOfPayment !== 'Pending';
      const dueDate = calculateDueDate(emi.label, reg.dueDay);
      const today = new Date();
      const daysUntilDue = Math.ceil((dueDate - today) / (1000 * 60 * 60 * 24));

      // Overdue reminder
      if (isOverdue && daysUntilDue < -1) {
        reminders.push({
          type: 'overdue',
          regNo: reg.regNo,
          customerName: reg.custName,
          phone: reg.custPhone,
          amount: emi.emiAmount,
          label: '🔴 OVERDUE',
          detail: `EMI for ${emi.label} is ${Math.abs(daysUntilDue)} days overdue`,
          month: emi.label,
          emitIndex: idx,
          priority: 5,
        });
      }
      // Due today
      else if (daysUntilDue === 0) {
        reminders.push({
          type: 'due-today',
          regNo: reg.regNo,
          customerName: reg.custName,
          phone: reg.custPhone,
          amount: emi.emiAmount,
          label: '📅 Due Today',
          detail: `Payment due today for ${emi.label}`,
          month: emi.label,
          emiIndex: idx,
          priority: 4,
        });
      }
      // Due soon
      else if (daysUntilDue > 0 && daysUntilDue <= daysBeforeDue) {
        reminders.push({
          type: 'due-soon',
          regNo: reg.regNo,
          customerName: reg.custName,
          phone: reg.custPhone,
          amount: emi.emiAmount,
          label: `📌 Due in ${daysUntilDue} days`,
          detail: `EMI for ${emi.label} is due in ${daysUntilDue} days`,
          month: emi.label,
          emiIndex: idx,
          priority: 3,
        });
      }
    });
  });

  // Sort by priority
  reminders.sort((a, b) => b.priority - a.priority);
  return reminders;
}

function calculateDueDate(monthLabel, dueDay) {
  const parts = monthLabel.split(' ');
  const monthName = parts[0];
  const year = parseInt(parts[1]);
  
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const month = monthNames.indexOf(monthName);
  
  return new Date(year, month, dueDay || 5);
}

export function saveReminderSettings(settings) {
  localStorage.setItem(REMINDER_SETTINGS_KEY, JSON.stringify(settings));
}

export function getReminderSettings() {
  try {
    return JSON.parse(localStorage.getItem(REMINDER_SETTINGS_KEY) || '{}');
  } catch {
    return { daysBeforeDue: 3, enablePush: true, enableSMS: false, enableEmail: false };
  }
}

export function addReminderToHistory(regNo, emiMonth) {
  const history = getReminderHistory();
  const today = new Date().toISOString().split('T')[0];
  history.push({ regNo, emiMonth, sentDate: today, timestamp: Date.now() });
  
  // Keep only last 1000 entries
  if (history.length > 1000) history.shift();
  localStorage.setItem(REMINDER_HISTORY_KEY, JSON.stringify(history));
}

export function getReminderHistory() {
  try {
    return JSON.parse(localStorage.getItem(REMINDER_HISTORY_KEY) || '[]');
  } catch {
    return [];
  }
}

export function hasReminderBeenSent(regNo, emiMonth) {
  const history = getReminderHistory();
  const today = new Date().toISOString().split('T')[0];
  return history.some(h => h.regNo === regNo && h.emiMonth === emiMonth && h.sentDate === today);
}

export function sendPaymentReminder(reg, emi, daysUntilDue, reminderSettings) {
  const settings = reminderSettings || getReminderSettings();
  
  // Determine reminder type
  let reminderType = 'friendly';
  if (daysUntilDue === 0) reminderType = 'formal';
  if (daysUntilDue < 0) reminderType = 'urgent';

  const message = buildWhatsAppMessage(reg, emi, 0, 'en', reminderType);

  // Send based on enabled methods
  if (settings.enablePush) {
    sendPushNotification(reg.custName, `Payment reminder: ₹${emi.emiAmount} due`);
  }
  if (settings.enableSMS) {
    // SMS logic would go here
    console.log('SMS would be sent:', message);
  }
  if (settings.enableEmail) {
    // Email logic would go here
    console.log('Email would be sent:', message);
  }

  addReminderToHistory(reg.regNo, emi.label);
}

function sendPushNotification(title, body) {
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification(title, {
      body,
      icon: '🚗',
    });
  }
}

export function requestNotificationPermission() {
  if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission();
  }
}
