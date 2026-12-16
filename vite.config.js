import { defineConfig } from 'vite';
import { resolve } from 'path';
import { isBookableSlot } from './shared/booking-dates.js';
import { quoteLesson } from './shared/lesson-pricing.js';

function readJsonBody(req) {
  return new Promise((resolveBody, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolveBody(raw ? JSON.parse(raw) : {});
      } catch (error) {
        reject(error);
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(body));
}

// Local dev only. Production Pages uses the real Stripe and Telegram functions.
function learn2surfDevApi() {
  return {
    name: 'learn2surf-dev-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = req.url || '';
        if (url.startsWith('/api/stripe-config')) {
          sendJson(res, 200, { publishableKey: 'pk_test_mock', mockCheckout: true });
          return;
        }

        if (url.startsWith('/api/create-payment-intent') && req.method === 'POST') {
          try {
            const body = await readJsonBody(req);
            const quote = quoteLesson({
              packageId: body.packageId,
              surferCount: body.surferCount,
              addOnIds: body.addOns,
            });
            if (!quote.ok) {
              sendJson(res, 400, { error: quote.error });
              return;
            }
            if (!isBookableSlot({ lessonDate: body.lessonDate, lessonTime: body.lessonTime })) {
              sendJson(res, 400, { error: 'That date and time have already passed. Choose a future lesson.' });
              return;
            }
            sendJson(res, 200, {
              mockCheckout: true,
              clientSecret: 'pi_mock_secret',
              amount: quote.amount,
              quantity: quote.surferCount,
            });
          } catch (error) {
            sendJson(res, 400, { error: 'Invalid checkout request.' });
          }
          return;
        }

        if (url.startsWith('/api/lead-response') && req.method === 'POST') {
          try {
            const body = await readJsonBody(req);
            sendJson(res, 200, { ok: true, mock: true, leadType: body?.type || '' });
          } catch (error) {
            sendJson(res, 400, { error: 'Invalid lead request.' });
          }
          return;
        }

        next();
      });
    },
  };
}

export default defineConfig({
  plugins: [learn2surfDevApi()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        quiz: resolve(__dirname, 'quiz/index.html'),
      },
    },
  },
});
