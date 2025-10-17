// backend/utils/sms.js
let client = null;
function getClient() {
  if (!client) {
    const twilio = require('twilio');
    client = twilio(process.env.TWILIO_SID, process.env.TWILIO_TOKEN);
  }
  return client;
}
async function sendSMS({ to, body }) {
  if (!process.env.TWILIO_PHONE) throw new Error('TWILIO_PHONE missing');
  return getClient().messages.create({ from: process.env.TWILIO_PHONE, to, body });
}
module.exports = { sendSMS };
