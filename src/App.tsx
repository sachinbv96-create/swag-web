import { FormEvent, useEffect, useMemo, useState } from 'react';
import "./App.css";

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

    if (!tokens.includes(selectedToken)) {
      setSelectedToken(tokens[0] ?? '');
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
    <div className="app">
      {/* Hero */}
      <header className="hero">
        <div className="hero-content">
          <div className="hero-badge">🚀 Swag Admin</div>

          <h1>Push Notification Center</h1>

          <p>
            Manage Expo Push Tokens, create notification payloads and instantly
            route users to any screen inside your application.
          </p>
        </div>
      </header>

      {/* Dashboard */}
      <main className="dashboard">

        {/* Device Tokens */}
        <section className="card">
          <div className="card-header">
            <div>
              <h2>📱 Device Tokens</h2>
              <p>
                Paste one or more Expo Push Tokens. Select a token before
                sending the notification.
              </p>
            </div>
          </div>

          <div className="form-group">
            <label>Expo Push Tokens</label>

            <textarea
              rows={8}
              value={tokensText}
              onChange={(event) => setTokensText(event.target.value)}
              placeholder="ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxxxx]"
            />
          </div>

          <div className="form-group">
            <label htmlFor="token-select">
              Target Device
            </label>

            <select
              id="token-select"
              value={selectedToken}
              onChange={(event) =>
                setSelectedToken(event.target.value)
              }
            >
              {tokens.length === 0 ? (
                <option value="">No tokens available</option>
              ) : (
                tokens.map((token) => (
                  <option
                    key={token}
                    value={token}
                  >
                    {token}
                  </option>
                ))
              )}
            </select>
          </div>
        </section>

        {/* Notification */}
        <section className="card">
          <div className="card-header">
            <div>
              <h2>🔔 Notification Payload</h2>
              <p>
                Configure the notification details and select the destination
                screen.
              </p>
            </div>
          </div>

          <form
            className="notification-form"
            onSubmit={handleSubmit}
          >
            <div className="form-group">
              <label htmlFor="title">
                Notification Title
              </label>

              <input
                id="title"
                type="text"
                placeholder="Enter title"
                value={form.title}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    title: event.target.value,
                  }))
                }
              />
            </div>

            <div className="form-group">
              <label htmlFor="body">
                Notification Message
              </label>

              <textarea
                id="body"
                rows={5}
                placeholder="Enter notification message"
                value={form.body}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    body: event.target.value,
                  }))
                }
              />
            </div>

            <div className="form-group">
              <label htmlFor="screen">
                Navigate To
              </label>

              <select
                id="screen"
                value={form.screen}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    screen: event.target.value,
                  }))
                }
              >
                {SCREEN_OPTIONS.map((option) => (
                  <option
                    key={option.value}
                    value={option.value}
                  >
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="send-btn"
              disabled={isSending}
            >
              {isSending ? (
                <>
                  <span className="loader"></span>
                  Sending...
                </>
              ) : (
                <>
                  🚀 Send Notification
                </>
              )}
            </button>
          </form>
        </section>
      </main>

      {/* Status */}

      {status && (
        <div
          className={`status ${
            status.toLowerCase().includes("success")
              ? "success"
              : status.toLowerCase().includes("sent")
              ? "success"
              : status.toLowerCase().includes("error")
              ? "error"
              : ""
          }`}
        >
          {status}
        </div>
      )}
    </div>
  );
}

export default App;
