const parcelEvents = require('../events/parcelEvents');

let isRegistered = false;

function registerNotificationListeners() {
  if (isRegistered) return;
  isRegistered = true;

  parcelEvents.on('parcel-booked', ({ trackingId, destinationCity, customerEmail }) => {
    try {
      const startTime = new Date().toISOString();
      console.log(
        `[NOTIFY] start | ${startTime} | Sending SMS/email for ${trackingId} -> ${destinationCity} (${customerEmail})`
      );

      setTimeout(() => {
        try {
          const doneTime = new Date().toISOString();
          console.log(
            `[NOTIFY] done | ${doneTime} | Notification sent for ${trackingId} (${customerEmail})`
          );
        } catch (innerErr) {
          console.error('[NOTIFY] error during delayed notification:', innerErr.message);
        }
      }, 2000);
    } catch (err) {
      console.error('[NOTIFY] listener error:', err.message);
    }
  });
}

module.exports = registerNotificationListeners;
