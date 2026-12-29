import 'dotenv/config';
import express from 'express';
import cors from 'cors';

import slotsRender from './routes/client/slots';
import masterRender from './routes/master/master';
import roleRender from './routes/role';
import { config } from './types/config';
import { registerBotHandlers } from './telegram/handlers';
import { bot } from './telegram/bot';
import { sendDueBookingReminders } from './services/booking-reminders';

registerBotHandlers();

const app = express();

app.use(express.json());
app.use(
  cors({
    origin: config.CORS_ORIGINS,
  })
);
app.use('/slots', slotsRender);
app.use('/master', masterRender);
app.use('/role', roleRender);

app.get('/', (_, res) => {
  res.send('Server is working');
});

app.get('/health', (_, res) => {
  res.json({
    status: 'ok',
  });
});

app.post('/webhook', (req, res) => {
  const expectedSecret = config.TELEGRAM_WEBHOOK_SECRET;
  const providedSecret = req.get('X-Telegram-Bot-Api-Secret-Token');

  if (!expectedSecret || providedSecret !== expectedSecret) {
    res.sendStatus(401);
    return;
  }

  bot.processUpdate(req.body);
  res.sendStatus(200);
});

// Called by an external scheduler (see README) to send 24-hour booking reminders.
app.post('/cron/reminders', async (req, res) => {
  const expectedSecret = config.CRON_SECRET;
  const providedSecret = req.get('Authorization');

  if (!expectedSecret || providedSecret !== `Bearer ${expectedSecret}`) {
    res.sendStatus(401);
    return;
  }

  try {
    const result = await sendDueBookingReminders();
    res.json(result);
  } catch (error) {
    console.error('Failed to send booking reminders:', error);
    res.status(500).json({ error: 'Failed to send booking reminders' });
  }
});

const PORT = process.env.PORT || 2222;
app.listen(PORT, () => {
  console.log(`Server is processing on ${PORT} port`);
});
