import { Bot, Send, Sparkles, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { api } from '../../api';
import { useAppShell } from '../../context/AppShellContext';
import { useLanguage } from '../../context/LanguageContext';
import { cn } from '../../utils/format';

function extractReply(payload) {
  if (!payload) return '';
  if (typeof payload === 'string') return payload;
  return (
    payload.reply ||
    payload.message ||
    payload.answer ||
    payload.content ||
    payload.response ||
    payload.text ||
    ''
  );
}

export function ChatPanel() {
  const { chatOpen, setChatOpen, chatContext, openChat } = useAppShell();
  const { t } = useLanguage();
  const location = useLocation();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const scrollRef = useRef(null);

  const scanId = chatContext?.scan_id || chatContext?.id || location.pathname.match(/\/result\/([^/]+)/)?.[1];

  useEffect(() => {
    if (!chatOpen) return;
    setMessages((current) => {
      if (current.length) return current;
      return [{ role: 'assistant', content: t('chat.greeting') }];
    });
  }, [chatOpen, t]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, chatOpen]);

  const send = async (event) => {
    event.preventDefault();
    const text = input.trim();
    if (!text || sending) return;

    const next = [...messages, { role: 'user', content: text }];
    setMessages(next);
    setInput('');
    setSending(true);
    setError(null);

    try {
      const payload = {
        message: text,
        context: {
          ...(chatContext || {}),
          scan_id: scanId || undefined,
          disease_name: chatContext?.disease_name,
          page: location.pathname,
        },
        history: next.slice(-6).map((message) => ({ role: message.role, content: message.content })),
      };
      const data = await api.chat(payload);
      const reply = extractReply(data) || 'I did not receive a readable answer. Please try rephrasing your question.';
      setMessages((current) => [...current, { role: 'assistant', content: reply }]);
    } catch (err) {
      setError(err?.message || 'The assistant is unavailable right now.');
      setMessages((current) => [
        ...current,
        {
          role: 'assistant',
          content:
            'I could not reach the CaneGuard assistant. Start the backend (port 8000) and try again, or consult your local KVK agronomist for urgent field decisions.',
          isError: true,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      {!chatOpen && (
        <button
          type="button"
          onClick={() => openChat(scanId ? { scan_id: scanId } : null)}
          aria-label={t('chat.button')}
          className="fixed bottom-6 right-6 z-40 inline-flex items-center gap-gutter-sm px-4 py-3 rounded-full bg-gradient-to-r from-brand-green to-light-secondary text-light-on-primary shadow-xl hover:-translate-y-0.5 transition-transform duration-state-change"
        >
          <Sparkles className="w-5 h-5" aria-hidden="true" />
          <span className="font-label text-label-md">{t('chat.button')}</span>
        </button>
      )}

      {chatOpen && (
        <section
          aria-label={t('chat.title')}
          className="fixed bottom-6 right-6 z-50 w-96 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant shadow-2xl overflow-hidden flex flex-col"
        >
          <header className="px-4 py-3 bg-brand-green text-light-on-primary flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 font-label text-label-lg">
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              {t('chat.title')}
            </span>
            <button
              type="button"
              onClick={() => setChatOpen(false)}
              aria-label="Close chat"
              className="p-1 rounded-sm hover:bg-light-on-primary/10"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </header>

          {scanId && (
            <p className="px-4 py-2 bg-light-secondary-container dark:bg-dark-secondary-container font-label text-label-sm text-light-on-primary-container dark:text-dark-on-primary-container">
              Scan context: <span className="font-mono">{scanId}</span>
            </p>
          )}

          <div
            ref={scrollRef}
            className="p-4 h-72 overflow-y-auto space-y-3 font-body text-body-md"
            role="log"
            aria-live="polite"
          >
            {messages.map((message, index) => (
              <div
                key={`${message.role}-${index}`}
                className={cn(
                  'flex gap-2',
                  message.role === 'user' ? 'justify-end' : 'justify-start',
                )}
              >
                {message.role === 'assistant' && (
                  <span className="w-7 h-7 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-primary dark:text-dark-primary flex items-center justify-center shrink-0">
                    <Bot className="w-4 h-4" aria-hidden="true" />
                  </span>
                )}
                <p
                  className={cn(
                    'max-w-[82%] px-3 py-2 rounded-md whitespace-pre-line',
                    message.role === 'user'
                      ? 'bg-light-primary text-light-on-primary'
                      : message.isError
                        ? 'bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container'
                        : 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface',
                  )}
                >
                  {message.content}
                </p>
              </div>
            ))}
            {sending && (
              <div className="flex items-center gap-2 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <span className="w-7 h-7 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container flex items-center justify-center">
                  <Bot className="w-4 h-4" aria-hidden="true" />
                </span>
                <span className="inline-flex gap-1" aria-label="Assistant is typing">
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-lime animate-bounce" />
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-lime animate-bounce [animation-delay:120ms]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-lime animate-bounce [animation-delay:240ms]" />
                </span>
              </div>
            )}
          </div>

          {error && (
            <p className="px-4 pb-1 font-label text-label-sm text-danger dark:text-dark-error" role="alert">
              {error}
            </p>
          )}

          <form
            onSubmit={send}
            className="p-3 border-t cg-divider flex items-center gap-2"
          >
            <label htmlFor="cg-chat-input" className="sr-only">
              {t('chat.placeholder')}
            </label>
            <input
              id="cg-chat-input"
              type="text"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder={t('chat.placeholder')}
              className="flex-1 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-background dark:bg-dark-background px-3 py-2 font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary dark:focus:border-dark-primary"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-light-primary text-light-on-primary font-label text-label-md disabled:opacity-50"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              {t('chat.send')}
            </button>
          </form>
        </section>
      )}
    </>
  );
}
