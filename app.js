
require('dotenv').config();

const express = require('express');
const axios = require('axios');

const app = express();
app.use(express.json());

const TOKEN = process.env.TOKEN;
const PHONE_ID = process.env.PHONE_ID;
const VERIFY = process.env.VERIFY_TOKEN;

const PORT = process.env.PORT || 3000;

const MAIN_MENU =
  'Welcome to PaMusika Zimbabwe! 🇿🇼🛒\n\n' +
  'Your marketplace for products and services across Zimbabwe.\n\n' +
  'Reply with:\n\n' +
  '1 - Find Products 🛍️\n' +
  '2 - Find Services 🔧\n' +
  '3 - Become a Seller 🏪\n' +
  '4 - How PaMusika Works ℹ️\n' +
  '5 - Contact Support 📞';

async function send(to, message) {
  if (!TOKEN || !PHONE_ID) {
    throw new Error('Missing TOKEN or PHONE_ID.');
  }

  await axios.post(
    `https://graph.facebook.com/v21.0/${PHONE_ID}/messages`,
    {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to,
      type: 'text',
      text: {
        preview_url: false,
        body: message
      }
    },
    {
      headers: {
        Authorization: `Bearer ${TOKEN}`,
        'Content-Type': 'application/json'
      },
      timeout: 15000
    }
  );
}

app.post('/webhook', async (req, res) => {
  res.sendStatus(200);

  try {
    const msg =
      req.body.entry?.[0]?.changes?.[0]?.value?.messages?.[0];

    if (!msg) return;

    const from = msg.from;

    if (msg.type !== 'text') {
      await send(from, 'Please send a text message. 😊');
      return;
    }

    const text = msg.text?.body?.trim().toLowerCase();

    if (!text) return;

    console.log(`Message from ${from}: ${text}`);

    if (['hi', 'hello', 'hey', 'hie', 'start', 'menu'].includes(text)) {
      await send(from, MAIN_MENU);
    }

    else if (text === '1') {
      await send(
        from,
        '🛍️ FIND PRODUCTS ON PAMUSIKA\n\n' +
        'What product are you looking for?\n\n' +
        'For example:\n' +
        '- Tomatoes\n' +
        '- Phones\n' +
        '- Clothes\n' +
        '- Furniture\n' +
        '- Groceries\n\n' +
        'Type the product name you want.\n\n' +
        'Reply 0 for Main Menu.'
      );
    }

    else if (text === '2') {
      await send(
        from,
        '🔧 FIND SERVICES ON PAMUSIKA\n\n' +
        'What service do you need?\n\n' +
        'For example:\n' +
        '- Plumbing\n' +
        '- Hairdressing\n' +
        '- Transport\n' +
        '- Cleaning\n' +
        '- Repairs\n\n' +
        'Type the service you need.\n\n' +
        'Reply 0 for Main Menu.'
      );
    }

    else if (text === '3') {
      await send(
        from,
        '🏪 SELL ON PAMUSIKA!\n\n' +
        'Do you have products or services to sell?\n\n' +
        'PaMusika helps you reach customers across Zimbabwe.\n\n' +
        'Register your store and advertise what you sell.\n\n' +
        'Visit our website:\n' +
        'https://tinevimbomatthew-beep.github.io/PaMusika-Zim/\n\n' +
        'Reply 0 for Main Menu.'
      );
    }

    else if (text === '4') {
      await send(
        from,
        'ℹ️ HOW PAMUSIKA WORKS\n\n' +
        '1. Buyers search for products or services.\n' +
        '2. PaMusika helps them discover sellers.\n' +
        '3. Buyers contact sellers directly on WhatsApp.\n' +
        '4. Sellers can register and advertise their businesses.\n\n' +
        'PaMusika connects Zimbabwean buyers and sellers! 🇿🇼\n\n' +
        'Reply 0 for Main Menu.'
      );
    }

    else if (text === '5') {
      await send(
        from,
        '📞 PAMUSIKA SUPPORT\n\n' +
        'Thank you for contacting PaMusika.\n' +
        'Please describe the help you need and our team will assist you.\n\n' +
        'Reply 0 for Main Menu.'
      );
    }

    else if (text === '0') {
      await send(from, MAIN_MENU);
    }

    else {
      await send(
        from,
        'Thanks! 😊\n\n' +
        'To help you find what you need, type MENU to see our options or 0 to return to the main menu.'
      );
    }

  } catch (error) {
    console.error(
      'Webhook error:',
      error.response?.data || error.message
    );
  }
});

app.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === VERIFY && VERIFY) {
    return res.status(200).send(challenge);
  }

  return res.sendStatus(403);
});

app.get('/', (req, res) => {
  res.send('PaMusika Zimbabwe WhatsApp Bot is running! 🇿🇼');
});

app.listen(PORT, () => {
  console.log(`PaMusika bot running on port ${PORT}`);
});
