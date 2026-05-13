import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Bot,
  Check,
  Copy,
  CornerDownLeft,
  Send,
  Trash2,
  UserRound
} from 'lucide-react';
import AssistantRichText from './AssistantRichText.jsx';
import GlassCard from './GlassCard.jsx';
import LoadingSkeleton from './LoadingSkeleton.jsx';
import { formatDateTime } from '../utils/helpers.js';

const bubbleMotion = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.2 }
};

const TypingIndicator = memo(function TypingIndicator() {
  return (
    <motion.div
      {...bubbleMotion}
      className="mr-auto max-w-[85%] rounded-[24px] rounded-bl-md border border-app-glow/20 bg-app-glow/10 px-4 py-4 text-app-text"
    >
      <div className="flex items-center gap-2">
        {Array.from({ length: 3 }).map((_, index) => (
          <motion.span
            key={index}
            animate={{ opacity: [0.35, 1, 0.35], y: [0, -2, 0] }}
            transition={{ duration: 1, repeat: Infinity, delay: index * 0.12 }}
            className="h-2.5 w-2.5 rounded-full bg-app-glow"
          />
        ))}
      </div>
    </motion.div>
  );
});

const CopyButton = memo(function CopyButton({ content }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    if (!content) {
      return;
    }

    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      window.setTimeout(() => {
        setCopied(false);
      }, 1600);
    } catch {
      setCopied(false);
    }
  }, [content]);

  return (
    <button
      type="button"
      onClick={handleCopy}
      disabled={!content}
      className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-2 py-1 text-[11px] uppercase tracking-[0.22em] text-app-muted transition hover:border-app-glow/30 hover:text-app-text disabled:cursor-not-allowed disabled:opacity-50"
    >
      {copied ? <Check size={12} /> : <Copy size={12} />}
      {copied ? 'Copied' : 'Copy'}
    </button>
  );
});

const MessageBubble = memo(function MessageBubble({ message }) {
  const isAssistant = message.role === 'assistant';
  const isStreaming = Boolean(message.metadata?.streaming);
  const Icon = isAssistant ? Bot : UserRound;

  return (
    <motion.div
      {...bubbleMotion}
      className={`flex ${isAssistant ? 'justify-start' : 'justify-end'}`}
    >
      <div
        className={`max-w-[88%] rounded-[28px] px-4 py-4 shadow-glass sm:max-w-[82%] ${
          isAssistant
            ? 'rounded-bl-md border border-app-glow/20 bg-gradient-to-br from-app-glow/12 to-white/5 text-app-text'
            : 'rounded-br-md border border-app-pink/20 bg-gradient-to-br from-app-pink/15 to-white/5 text-app-text'
        }`}
      >
        <div className="mb-3 flex items-center justify-between gap-4">
          <div
            className={`flex items-center gap-2 text-xs uppercase tracking-[0.25em] ${
              isAssistant ? 'text-app-glow' : 'text-app-pink'
            }`}
          >
            <Icon size={14} />
            {isAssistant ? 'NeuroCloud Copilot' : 'You'}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] text-app-muted">{formatDateTime(message.createdAt)}</span>
            <CopyButton content={message.content} />
          </div>
        </div>

        {message.content ? (
          <div className="space-y-2">
            <AssistantRichText content={message.content} />
            {isStreaming ? (
              <span className="inline-flex h-5 items-end">
                <motion.span
                  animate={{ opacity: [0.2, 1, 0.2] }}
                  transition={{ duration: 0.9, repeat: Infinity }}
                  className="h-4 w-0.5 rounded-full bg-app-glow"
                />
              </span>
            ) : null}
          </div>
        ) : (
          <div className="flex items-center gap-2 py-2">
            {Array.from({ length: 3 }).map((_, index) => (
              <motion.span
                key={index}
                animate={{ opacity: [0.35, 1, 0.35], y: [0, -2, 0] }}
                transition={{ duration: 1, repeat: Infinity, delay: index * 0.12 }}
                className="h-2.5 w-2.5 rounded-full bg-app-glow"
              />
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
});

const PromptChips = memo(function PromptChips({ prompts, onSelect, disabled }) {
  if (!prompts.length) {
    return null;
  }

  return (
    <div className="mb-4">
      <p className="mb-3 text-[11px] uppercase tracking-[0.3em] text-app-muted">Quick Actions</p>
      <div className="flex flex-wrap gap-2">
        {prompts.map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => onSelect(prompt)}
            disabled={disabled}
            className="rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-app-text transition hover:border-app-glow/30 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {prompt}
          </button>
        ))}
      </div>
    </div>
  );
});

function AssistantConversationPanel({
  messages,
  draft,
  onDraftChange,
  onSend,
  onKeyDown,
  onPromptSelect,
  onClearHistory,
  sending,
  clearingHistory,
  loading,
  followUps
}) {
  const endRef = useRef(null);

  const hasMessages = useMemo(() => messages.length > 0, [messages]);
  const lastMessageSignature = useMemo(() => {
    const lastMessage = messages.at(-1);
    return lastMessage
      ? `${lastMessage._id}:${lastMessage.content?.length || 0}:${lastMessage.metadata?.streaming ? '1' : '0'}`
      : 'empty';
  }, [messages]);

  useEffect(() => {
    endRef.current?.scrollIntoView({
      behavior: sending ? 'auto' : hasMessages ? 'smooth' : 'auto',
      block: 'end'
    });
  }, [hasMessages, lastMessageSignature, sending]);

  return (
    <GlassCard className="flex h-full min-h-[720px] flex-col overflow-hidden">
      <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <p className="text-xs uppercase tracking-[0.35em] text-app-glow">AI Analyst</p>
          <h3 className="mt-2 font-display text-2xl text-app-text">Gemini Command Center</h3>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClearHistory}
            disabled={sending || clearingHistory || !hasMessages}
            className="inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-xs uppercase tracking-[0.24em] text-app-muted transition hover:border-app-pink/30 hover:text-app-text disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Trash2 size={14} />
            {clearingHistory ? 'Clearing' : 'Clear Chat'}
          </button>

          <motion.div
            animate={{ y: [0, -6, 0] }}
            transition={{ repeat: Infinity, duration: 3.2, ease: 'easeInOut' }}
            className="rounded-2xl border border-app-glow/30 bg-app-glow/10 p-3 text-app-glow"
          >
            <Bot size={24} />
          </motion.div>
        </div>
      </div>

      <div className="scrollbar-thin mt-6 flex-1 overflow-y-auto overscroll-contain pr-1">
        {loading && !hasMessages ? (
          <div className="space-y-4">
            <LoadingSkeleton className="h-28 rounded-[28px]" />
            <LoadingSkeleton className="ml-auto h-24 w-[78%] rounded-[28px]" />
            <LoadingSkeleton className="h-32 rounded-[28px]" />
          </div>
        ) : hasMessages ? (
          <div className="space-y-4 pb-2">
            {messages.map((message) => (
              <MessageBubble key={message._id} message={message} />
            ))}
            {sending && !messages.at(-1)?.metadata?.streaming ? <TypingIndicator /> : null}
            <div ref={endRef} />
          </div>
        ) : (
          <div className="flex h-full min-h-[420px] items-center justify-center">
            <div className="max-w-xl rounded-[28px] border border-dashed border-white/10 bg-white/5 px-6 py-10 text-center">
              <p className="text-xs uppercase tracking-[0.35em] text-app-glow">
                Conversational Copilot
              </p>
              <h4 className="mt-3 font-display text-2xl text-app-text">
                Ask your analytics anything
              </h4>
              <p className="mt-3 text-sm leading-7 text-app-muted">
                NeuroCloud Copilot can analyze revenue, conversions, traffic, anomalies, growth
                bottlenecks, and strategy directly from your real MongoDB workspace data.
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="mt-6 shrink-0 border-t border-white/10 pt-5">
        <PromptChips prompts={followUps} onSelect={onPromptSelect} disabled={sending || clearingHistory} />

        <form onSubmit={onSend} className="rounded-[28px] border border-white/10 bg-white/5 p-4">
          <textarea
            value={draft}
            onChange={(event) => onDraftChange(event.target.value)}
            onKeyDown={onKeyDown}
            rows={4}
            placeholder="Ask about revenue, traffic, conversions, anomalies, or strategy..."
            className="min-h-[112px] w-full resize-none bg-transparent text-sm leading-7 text-app-text outline-none placeholder:text-app-muted"
          />

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.25em] text-app-muted">
              <CornerDownLeft size={14} />
              Press Enter to send, Shift + Enter for newline
            </div>

            <button
              type="submit"
              disabled={sending || clearingHistory || !draft.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-app-glow to-app-pink px-5 py-3 text-sm font-semibold text-app-base transition hover:opacity-90 disabled:opacity-60"
            >
              <Send size={16} />
              {sending ? 'Thinking...' : 'Send'}
            </button>
          </div>
        </form>
      </div>
    </GlassCard>
  );
}

export default memo(AssistantConversationPanel);
