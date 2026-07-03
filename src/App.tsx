import { FormEvent, useEffect, useMemo, useState } from 'react';

type FormState = {
  title: string;
  body: string;
  screen: string;
};

const SCREEN_OPTIONS = [
  { value: 'screen1', label: 'Screen 1' },
  { value: 'screen2', label: 'Screen 2' },
  { value: 'screen3', label: 'Screen 3' },
];

const STORAGE_KEY = 'swag-admin-tokens';

function normalizeTokens(raw: string) {
  return raw
    .split(/\n|,/)
    .map((token) => token.trim())
    .filter(Boolean);
}

function App() {
  const [tokensText, setTokensText] = useState('');
  const [selectedToken, setSelectedToken] = useState('');
  const [form, setForm] = useState<FormState>({
    title: 'New update available',
    body: 'Open the app to see the latest experience.',
    screen: 'screen1',
  });
  const [status, setStatus] = useState('Ready to send a push notification.');
  const [isSending, setIsSending] = useState(false);

  const tokens = useMemo(() => normalizeTokens(tokensText), [tokensText]);

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored) {
      setTokensText(stored);
    }
  }, []);

  useEffect(() => {
    if (tokensText) {
      window.localStorage.setItem(STORAGE_KEY, tokensText);
    } else {
      window.localStorage.removeItem(STORAGE_KEY);
    }

    if (!selectedToken && tokens[0]) {
      setSelectedToken(tokens[0]);
    }
  }, [selectedToken, tokens, tokensText]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    if (!tokens.length) {
      setStatus('Add at least one Expo push token first.');
      return;
    }

    const targetTokens = selectedToken ? [selectedToken] : tokens;

    setIsSending(true);
    setStatus('Sending notification…');

    try {
      const response = await fetch('/api/send-notification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tokens: targetTokens,
          title: form.title || 'Swag update',
          body: form.body || 'A new update is ready.',
          screen: form.screen || 'home',
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Request failed');
      }

      setStatus(`Sent to ${targetTokens.length} device${targetTokens.length === 1 ? '' : 's'} successfully.`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Unable to send notification.');
    } finally {
      setIsSending(false);
    }
  }

  return (
    <div className="app-shell">
      <header className="hero">
        <div>
          <p className="eyebrow">Swag admin</p>
          <h1>Send a push update in seconds.</h1>
          <p className="hero-copy">
            Manage Expo device tokens, craft a message, and route users to a specific app screen.
          </p>
        </div>
      </header>

      <main className="layout">
        <section className="panel">
          <h2>Device tokens</h2>
          <p className="panel-copy">
            Paste one or more Expo push tokens. The app will send to the selected token by default.
          </p>
          <textarea
            rows={8}
            value={tokensText}
            onChange={(event) => setTokensText(event.target.value)}
            placeholder="ExponentPushToken[abc123]"
          />

          <label className="field-label" htmlFor="token-select">
            Target token
          </label>
          <select
            id="token-select"
            value={selectedToken}
            onChange={(event) => setSelectedToken(event.target.value)}
          >
            {tokens.length === 0 ? (
              <option value="">No tokens yet</option>
            ) : (
              tokens.map((token) => (
                <option key={token} value={token}>
                  {token}
                </option>
              ))
            )}
          </select>
        </section>

        <section className="panel">
          <h2>Notification payload</h2>
          <form onSubmit={handleSubmit}>
            <label className="field-label" htmlFor="title">
              Title
            </label>
            <input
              id="title"
              value={form.title}
              onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
            />

            <label className="field-label" htmlFor="body">
              Message
            </label>
            <textarea
              id="body"
              rows={4}
              value={form.body}
              onChange={(event) => setForm((current) => ({ ...current, body: event.target.value }))}
            />

            <label className="field-label" htmlFor="screen">
              Target screen
            </label>
            <select
              id="screen"
              value={form.screen}
              onChange={(event) => setForm((current) => ({ ...current, screen: event.target.value }))}
            >
              {SCREEN_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            <button type="submit" disabled={isSending}>
              {isSending ? 'Sending…' : 'Send notification'}
            </button>
          </form>
        </section>
      </main>

      <p className="status">{status}</p>
    </div>
  );
}

export default App;
