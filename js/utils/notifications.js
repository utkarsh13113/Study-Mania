/**
 * STUDY MANIA — BROWSER NOTIFICATIONS UTILITY
 * Manages Web Notifications API safely with fallback user guidance.
 */

window.NotificationManager = {
  isSupported() {
    return 'Notification' in window;
  },

  getPermissionState() {
    if (!this.isSupported()) return 'unsupported';
    return Notification.permission;
  },

  async requestPermission() {
    if (!this.isSupported()) {
      return {
        granted: false,
        message: 'Browser notifications are unsupported on this device/browser.'
      };
    }

    try {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        return { granted: true, message: 'Notification permission granted.' };
      } else if (permission === 'denied') {
        return {
          granted: false,
          message: 'Notifications are blocked in your browser settings. Please enable them in your browser site permissions to receive timer alerts.'
        };
      } else {
        return { granted: false, message: 'Notification request dismissed.' };
      }
    } catch (err) {
      return { granted: false, message: 'Error requesting permissions: ' + err.message };
    }
  },

  send(title, options = {}) {
    if (!this.isSupported() || Notification.permission !== 'granted') {
      return false;
    }

    try {
      const defaultOptions = {
        icon: 'https://cdn-icons-png.flaticon.com/512/3258/3258525.png',
        badge: 'https://cdn-icons-png.flaticon.com/512/3258/3258525.png',
        silent: false,
        ...options
      };

      const notification = new Notification(title, defaultOptions);
      notification.onclick = function () {
        window.focus();
        notification.close();
      };
      return true;
    } catch (err) {
      console.warn('Failed to send browser notification:', err);
      return false;
    }
  }
};
