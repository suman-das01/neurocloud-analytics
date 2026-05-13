import { memo } from 'react';
import { BrainCircuit, MessageSquareText, Sparkles, UserRound } from 'lucide-react';
import GlassCard from './GlassCard.jsx';
import LoadingSkeleton from './LoadingSkeleton.jsx';
import { formatRelativeTime, truncateText } from '../utils/helpers.js';

function AssistantHistoryPanel({
  insights,
  insightsLoading,
  messages,
  loading,
  suggestedPrompts,
  onPromptSelect
}) {
  const recentMessages = messages.slice(-8).reverse();

  return (
    <GlassCard className="h-full overflow-hidden">
      <div className="border-b border-white/10 pb-5">
        <p className="text-xs uppercase tracking-[0.35em] text-app-glow">AI Context</p>
        <h3 className="mt-2 font-display text-2xl text-app-text">Copilot Memory</h3>
      </div>

      <div className="mt-6 space-y-5">
        <section className="rounded-3xl border border-app-pink/20 bg-gradient-to-br from-app-pink/10 to-app-glow/5 p-5">
          <div className="mb-3 flex items-center gap-2 text-app-pink">
            <Sparkles size={18} />
            <span className="text-xs uppercase tracking-[0.25em]">Executive Summary</span>
          </div>
          {insightsLoading && !insights ? (
            <LoadingSkeleton className="h-20 rounded-2xl" />
          ) : (
            <p className="text-sm leading-7 text-app-text/90">
              {insights?.summary ||
                'The assistant will pull live business context from your real analytics workspace as soon as insights finish loading.'}
            </p>
          )}
        </section>

        <section>
          <div className="mb-3 flex items-center gap-2 text-app-glow">
            <BrainCircuit size={16} />
            <h4 className="text-xs uppercase tracking-[0.3em]">Suggested Prompts</h4>
          </div>
          <div className="flex flex-wrap gap-3">
            {suggestedPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => onPromptSelect(prompt)}
                className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-left text-sm text-app-text transition hover:border-app-glow/30 hover:bg-white/10"
              >
                {prompt}
              </button>
            ))}
          </div>
        </section>

        <section>
          <div className="mb-3 flex items-center gap-2 text-app-mint">
            <MessageSquareText size={16} />
            <h4 className="text-xs uppercase tracking-[0.3em]">Chat History</h4>
          </div>

          {loading && !messages.length ? (
            <div className="space-y-3">
              <LoadingSkeleton className="h-16 rounded-2xl" />
              <LoadingSkeleton className="h-16 rounded-2xl" />
              <LoadingSkeleton className="h-16 rounded-2xl" />
            </div>
          ) : recentMessages.length ? (
            <div className="space-y-3">
              {recentMessages.map((message) => {
                const isAssistant = message.role === 'assistant';
                const Icon = isAssistant ? BrainCircuit : UserRound;

                return (
                  <div
                    key={message._id}
                    className="rounded-3xl border border-white/10 bg-white/5 px-4 py-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div
                        className={`flex items-center gap-2 text-xs uppercase tracking-[0.25em] ${
                          isAssistant ? 'text-app-glow' : 'text-app-pink'
                        }`}
                      >
                        <Icon size={14} />
                        {isAssistant ? 'Copilot' : 'You'}
                      </div>
                      <span className="text-xs text-app-muted">
                        {formatRelativeTime(message.createdAt)}
                      </span>
                    </div>
                    <p className="mt-3 text-sm leading-6 text-app-text/90">
                      {truncateText(message.content, 120)}
                    </p>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-3xl border border-dashed border-white/10 bg-white/5 px-4 py-8 text-center text-sm text-app-muted">
              Start a conversation to build a persistent analytics copilot history for this workspace.
            </div>
          )}
        </section>
      </div>
    </GlassCard>
  );
}

export default memo(AssistantHistoryPanel);
