import http from 'node:http';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import dotenv from 'dotenv';

const PORT = Number(process.env.PORT || 3001);
const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

function loadEnvFile(filename) {
  const path = resolve(process.cwd(), filename);
  if (existsSync(path)) {
    dotenv.config({ path });
  }
}

function getExpoAccessToken() {
  if (process.env.EXPO_ACCESS_TOKEN) {
    return process.env.EXPO_ACCESS_TOKEN;
  }

  loadEnvFile('.env.local');
  loadEnvFile(`.env.${process.env.NODE_ENV || 'development'}`);
  loadEnvFile('.env');

  return process.env.EXPO_ACCESS_TOKEN;
}

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, { 'Content-Type': 'application/json' });
  response.end(JSON.stringify(payload));
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'GET' && req.url === '/api/health') {
    sendJson(res, 200, { ok: true });
    return;
  }

  if (req.method !== 'POST' || req.url !== '/api/send-notification') {
    sendJson(res, 404, { error: 'Not found' });
    return;
  }

  let body = '';
  req.on('data', (chunk) => {
    body += chunk;
  });

  req.on('end', async () => {
    try {
      const payload = JSON.parse(body || '{}');
      const tokens = Array.isArray(payload.tokens) ? payload.tokens : [];
      const title = payload.title || 'Swag update';
      const bodyText = payload.body || 'A new update is ready.';
      const screen = payload.screen || 'screen1';
      const expoAccessToken = getExpoAccessToken();

      console.log("Incoming payload:");
      console.log(JSON.stringify(payload, null, 2));
      console.log("Tokens received:", tokens);

      if (!tokens.length) {
        sendJson(res, 400, { error: 'At least one Expo push token is required.' });
        return;
      }

      if (!expoAccessToken) {
        sendJson(res, 500, {
          error: 'Set EXPO_ACCESS_TOKEN to a valid Expo access token before sending notifications.',
        });
        return;
      }

      const response = await fetch(EXPO_PUSH_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${expoAccessToken}`,
        },
        body: JSON.stringify({
          to: tokens,
          title,
          body: bodyText,
          sound: 'default',
          priority: 'high',
          channelId: 'default',
          data: { screen },
        }),
      });

      const data = await response.json();
      console.log(JSON.stringify(data, null, 2));
      if (!response.ok) {
        console.error('Expo push failed', data);
        throw new Error(data?.errors?.[0]?.message || 'Expo push request failed');
      }

      sendJson(res, 200, {
        ok: true,
        data,
        deliveredTo: tokens.length,
      });
    } catch (error) {
      sendJson(res, 500, {
        error: error instanceof Error ? error.message : 'Unable to send notification.',
      });
    }
  });
});

server.listen(PORT, () => {
  console.log(`Push API listening on http://localhost:${PORT}`);
});
