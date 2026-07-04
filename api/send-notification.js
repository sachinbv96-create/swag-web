import dotenv from 'dotenv';

dotenv.config();

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { tokens = [], title, body, screen } = req.body;

    console.log('Incoming payload:', req.body);

    if (!Array.isArray(tokens) || tokens.length === 0) {
      return res.status(400).json({
        error: 'At least one Expo push token is required.',
      });
    }

    const expoAccessToken = process.env.EXPO_ACCESS_TOKEN;

    if (!expoAccessToken) {
      return res.status(500).json({
        error: 'EXPO_ACCESS_TOKEN is not configured.',
      });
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
        title: title || 'Swag update',
        body: body || 'A new update is ready.',
        sound: 'default',
        priority: 'high',
        channelId: 'default',
        data: {
          screen: screen || 'screen1',
        },
      }),
    });

    const data = await response.json();

    console.log(data);

    return res.status(response.status).json(data);
  } catch (err) {
    console.error(err);

    return res.status(500).json({
      error: err.message || 'Unable to send notification.',
    });
  }
}