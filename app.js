
import 'dotenv/config';

import express from 'express';
import makeWASocket, {
  DisconnectReason,
  useMultiFileAuthState
} from '@whiskeysockets/baileys';
import { Boom } from '@hapi/boom';
import path from 'path';

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;
const PAIRING_NUMBER = process.env.PAIRING_NUMBER;
const AUTH_DIR =
  process.env.AUTH_DIR || '/data/auth_info_baileys';

const WEBSITE =
  'https://tinevimbomatthew-beep.github.io/PaMusika-Zim/';

let currentSocket;
let reconnecting = false;

const MAIN_MENU =
  'Welcome to PaMusika Zimbabwe! 🇿🇼🛒\n\n' +
  'Your marketplace for products and services across Zimbabwe.\n\n' +
  'Reply with:\n\n' +
  '1 - Find Products 🛍️\n' +
  '2 - Find Services 🔧\n' +
  '3 - Become a Seller 🏪\n' +
  '4 - How PaMusika Works ℹ️\n' +
  '5 - Contact Support 📞\n\n' +
  'Type MENU at any time to return here.';

async function handleMessage(sock, message) {
  if (!message.message || message.key.fromMe) return;

  const jid = message.key.remoteJid;

  // Ignore groups and broadcast messages
  if (!jid || jid.endsWith('@g.us') || jid === 'status@broadcast') {
    return;
  }

  const text =
    message.message.conversation ||
    message.message.extendedTextMessage?.text ||
    '';

  const input = text.trim().toLowerCase();

  if (!input) return;

  console.log(`Incoming message from ${jid}: ${input}`);

  let reply;

  if (['hi', 'hello', 'hey', 'hie', 'start', 'menu', '0'].includes(input)) {
    reply = MAIN_MENU;
  }

  else if (input === '1') {
    reply =
      '🛍️ FIND PRODUCTS\n\n' +
      'What product are you looking for?\n\n' +
      'Examples: tomatoes, phones, clothes, furniture or groceries.\n\n' +
      'Our live product search is still being connected.\n\n' +
      'Visit PaMusika: ' + WEBSITE +
      '\nReply MENU for the main menu.';
  }

  else if (input === '2') {
    reply =
      '🔧 FIND SERVICES\n\n' +
      'What service do you need?\n\n' +
      'Examples: plumbing, hairdressing, transport, cleaning or repairs.\n\n' +
      'Our live service search is still being connected.\n\n' +
      'Reply MENU for the main menu.';
  }

  else if (input === '3') {
    reply =
      '🏪 SELL ON PAMUSIKA!\n\n' +
      'Do you have products or services to sell?\n\n' +
      'Register your store through our website:\n' +
      WEBSITE +
      '\n\n' +
      'Reach customers across Zimbabwe with PaMusika!\n\n' +
      'Reply MENU for the main menu.';
  }

  else if (input === '4') {
    reply =
      'ℹ️ HOW PAMUSIKA WORKS\n\n' +
      '1. Buyers discover products and services.\n' +
      '2. They find businesses and sellers.\n' +
      '3. Buyers contact sellers directly.\n' +
      '4. Sellers advertise their products and services.\n\n' +
      'PaMusika connects Zimbabwean buyers and sellers! 🇿🇼\n\n' +
      'Reply MENU for the main menu.';
  }

  else if (input === '5') {
    reply =
      '📞 PAMUSIKA SUPPORT\n\n' +
      'Please describe the help you need. Our team will assist you.\n\n' +
      'Reply MENU for the main menu.';
  }

  else {
    reply =
      'Thanks for your message! 😊\n\n' +
      'Live marketplace search is not connected yet.\n' +
      'Visit our website: ' + WEBSITE +
      '\n\nType MENU to see the available options.';
  }

  await sock.sendMessage(jid, { text: reply });
}

async function connectWhatsApp() {
  if (reconnecting) return;
  reconnecting = true;

  try {
    const { state, saveCreds } =
      await useMultiFileAuthState(AUTH_DIR);

    const sock = makeWASocket({
      auth: state,
      printQRInTerminal: false,
      markOnlineOnConnect: false,
      syncFullHistory: false,
      browser: ['PaMusika', 'Chrome', '1.0.0']
    });

    currentSocket = sock;

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', async (update) => {
      const { connection, lastDisconnect } = update;

      if (connection === 'open') {
        console.log('✅ PaMusika WhatsApp connected!');
      }

      if (connection === 'close') {
        const statusCode =
          new Boom(lastDisconnect?.error)?.output?.statusCode;

        console.log('WhatsApp connection closed:', statusCode);

        if (statusCode !== DisconnectReason.loggedOut) {
          console.log('Reconnecting to WhatsApp...');
          reconnecting = false;
          setTimeout(connectWhatsApp, 5000);
        } else {
          console.log(
            'WhatsApp session logged out. Clear the session and link again.'
          );
          reconnecting = false;
        }
      }
    });

    sock.ev.on('messages.upsert', async ({ messages, type }) => {
      if (type !== 'notify') return;

      for (const message of messages) {
        try {
          await handleMessage(sock, message);
        } catch (error) {
          console.error('Message handling error:', error.message);
        }
      }
    });

    // Request a pairing code only if this account is not linked
    if (!state.creds.registered) {
      if (!PAIRING_NUMBER) {
        console.error('Set PAIRING_NUMBER in Railway variables.');
      } else {
        const code = await sock.requestPairingCode(PAIRING_NUMBER);
        console.log('================================');
        console.log('PAMUSIKA WHATSAPP PAIRING CODE:');
        console.log(code);
        console.log('================================');
      }
    }

  } catch (error) {
    console.error('WhatsApp startup error:', error);
    reconnecting = false;
    setTimeout(connectWhatsApp, 10000);
    return;
  }

  reconnecting = false;
}

app.get('/', (req, res) => {
  res.send('PaMusika WhatsApp Bot is running 🇿🇼');
});

app.get('/health', (req, res) => {
  res.json({
    status: 'running',
    whatsappConnected:
      currentSocket?.user ? true : false
  });
});

app.listen(PORT, () => {
  console.log(`PaMusika server running on port ${PORT}`);
  connectWhatsApp();
});
