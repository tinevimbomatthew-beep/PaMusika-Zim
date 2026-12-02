const express = require('express');
const axios = require('axios');
const app = express();
app.use(express.json());

const TOKEN = process.env.TOKEN;
const PHONE_ID = process.env.PHONE_ID;
const VERIFY = process.env.VERIFY_TOKEN || "mypassword123";

async function send(to, text) {
  await axios.post(`https://graph.facebook.com/v21.0/${PHONE_ID}/messages`, {
    messaging_product: "whatsapp",
    to: to,
    text: { body: text }
  }, { headers: { Authorization: `Bearer ${TOKEN}` } });
}

app.post('/webhook', async (req, res) => {
  const msg = req.body.entry?.[0]?.changes?.[0]?.value?.messages?.[0];
  if (!msg) return res.sendStatus(200);
  const from = msg.from;
  const text = msg.text?.body?.trim();

  if (text === "Hi" || text === "hi" || text === "Hello") {
    await send(from, "Welcome! 👋\n\nReply with:\n1 - PaMusika 🛒\n2 - Chauffeur 🚗");
  } else if (text === "1") {
    await send(from, "Welcome to PaMusika 🛒\n\n1 - View Products\n2 - Place Order\n3 - Delivery Info\n0 - Back");
  } else if (text === "2") {
    await send(from, "Welcome to Chauffeur Services 🚗\n\n1 - Book a Ride\n2 - View Rates\n3 - Airport / Long Distance\n0 - Back");
  } else if (text === "0") {
    await send(from, "Welcome! 👋\n\nReply with:\n1 - PaMusika 🛒\n2 - Chauffeur 🚗");
  } else {
    await send(from, "Thanks! Message received ✅\n\nType 0 for Main Menu.");
  }
  res.sendStatus(200);
});

app.get('/webhook', (req, res) => {
  if (req.query['hub.verify_token'] === VERIFY) res.send(req.query['hub.challenge']);
  else res.sendStatus(403);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log("Bot running on " + PORT));
