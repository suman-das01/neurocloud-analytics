import {
  lazy,
  startTransition,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import { BrainCircuit, MessageSquareText, RefreshCcw } from 'lucide-react';
import AssistantConversationPanel from '../components/AssistantConversationPanel.jsx';
import AssistantHistoryPanel from '../components/AssistantHistoryPanel.jsx';
import GlassCard from '../components/GlassCard.jsx';
import LoadingSkeleton from '../components/LoadingSkeleton.jsx';
import StatCard from '../components/StatCard.jsx';
import { useDashboard } from '../hooks/useDashboard.js';
import { useToast } from '../hooks/useToast.js';
import {
  clearAssistantHistoryRequest,
  fetchAssistantHistory,
  streamAssistantMessage
} from '../services/assistantService.js';
import { getErrorMessage } from '../utils/helpers.js';

const AssistantPanel = lazy(() => import('../components/AssistantPanel.jsx'));

const suggestedPrompts = [
  'Analyze my revenue',
  'Why is growth low?',
  'Detect analytics problems',
  'Generate marketing strategy',
  'Improve conversions'
];

const createOptimisticUserMessage = (content, promptLabel) => ({
  _id: `temp-user-${Date.now()}`,
  role: 'user',
  content,
  createdAt: new Date().toISOString(),
  metadata: {
    promptLabel
  }
});

const createOptimisticAssistantMessage = () => ({
  _id: `temp-assistant-${Date.now()}`,
  role: 'assistant',
  content: '',
  createdAt: new Date().toISOString(),
  metadata: {
    streaming: true
  }
});

export default function AssistantPage() {
  const { insights, insightsLoading, loadInsights, insightsError } = useDashboard();
  const { pushToast } = useToast();
  const [messages, setMessages] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [clearingHistory, setClearingHistory] = useState(false);
  const [followUps, setFollowUps] = useState(suggestedPrompts);
  const pendingAssistantIdRef = useRef('');
  const pendingAssistantBufferRef = useRef('');
  const flushFrameRef = useRef(0);

  const flushAssistantBuffer = useCallback(() => {
    flushFrameRef.current = 0;

    const targetId = pendingAssistantIdRef.current;
    if (!targetId) {
      return;
    }

    const nextContent = pendingAssistantBufferRef.current;

    startTransition(() => {
      setMessages((current) =>
        current.map((message) =>
          message._id === targetId
            ? {
                ...message,
                content: nextContent,
                metadata: {
                  ...(message.metadata || {}),
                  streaming: true
                }
              }
            : message
        )
      );
    });
  }, []);

  const scheduleAssistantFlush = useCallback(() => {
    if (flushFrameRef.current) {
      return;
    }

    flushFrameRef.current = window.requestAnimationFrame(flushAssistantBuffer);
  }, [flushAssistantBuffer]);

  const resetPendingStream = useCallback(() => {
    if (flushFrameRef.current) {
      window.cancelAnimationFrame(flushFrameRef.current);
      flushFrameRef.current = 0;
    }

    pendingAssistantIdRef.current = '';
    pendingAssistantBufferRef.current = '';
  }, []);

  const loadHistory = useCallback(async ({ force = false } = {}) => {
    setHistoryLoading(true);
    setHistoryError(null);

    try {
      const response = await fetchAssistantHistory({ limit: 40 }, { force });

      startTransition(() => {
        setMessages(response.data.data || []);
      });
    } catch (requestError) {
      setHistoryError(getErrorMessage(requestError));
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHistory().catch(() => {});

    if (!insights) {
      loadInsights().catch(() => {});
    }
  }, [insights, loadHistory, loadInsights]);

  useEffect(() => () => resetPendingStream(), [resetPendingStream]);

  const handleRefresh = useCallback(async () => {
    try {
      await Promise.all([loadHistory({ force: true }), loadInsights({ force: true })]);
      pushToast({
        type: 'success',
        title: 'Copilot refreshed',
        message: 'Conversation memory and live analytics context are fully synchronized.'
      });
    } catch (requestError) {
      pushToast({
        type: 'error',
        title: 'Refresh failed',
        message: requestError.response?.data?.message || 'Unable to refresh assistant context.'
      });
    }
  }, [loadHistory, loadInsights, pushToast]);

  const handleClearHistory = useCallback(async () => {
    if (!messages.length || sending || clearingHistory) {
      return;
    }

    setClearingHistory(true);

    try {
      await clearAssistantHistoryRequest();

      startTransition(() => {
        setMessages([]);
      });
      setFollowUps(suggestedPrompts);

      pushToast({
        type: 'success',
        title: 'Chat cleared',
        message: 'Your copilot conversation history was cleared for this workspace.'
      });
    } catch (requestError) {
      pushToast({
        type: 'error',
        title: 'Unable to clear chat',
        message:
          requestError.response?.data?.message ||
          requestError.message ||
          'Unable to clear the assistant history right now.'
      });
    } finally {
      setClearingHistory(false);
    }
  }, [clearingHistory, messages.length, pushToast, sending]);

  const handleSendMessage = useCallback(
    async (rawMessage, promptLabel = '') => {
      const nextMessage = (rawMessage ?? draft).trim();
      if (!nextMessage || sending || clearingHistory) {
        return;
      }

      const optimisticUserMessage = createOptimisticUserMessage(nextMessage, promptLabel);
      const optimisticAssistantMessage = createOptimisticAssistantMessage();

      pendingAssistantIdRef.current = optimisticAssistantMessage._id;
      pendingAssistantBufferRef.current = '';

      setDraft('');
      setSending(true);
      setFollowUps([]);

      startTransition(() => {
        setMessages((current) => [...current, optimisticUserMessage, optimisticAssistantMessage]);
      });

      let persistedUserMessage = null;
      let persistedAssistantMessage = null;
      let nextFollowUps = suggestedPrompts;

      try {
        await streamAssistantMessage(
          {
            message: nextMessage,
            promptLabel
          },
          {
            onEvent: (event) => {
              if (event.type === 'ack') {
                persistedUserMessage = event.userMessage;
                return;
              }

              if (event.type === 'chunk') {
                pendingAssistantBufferRef.current += event.delta || '';
                scheduleAssistantFlush();
                return;
              }

              if (event.type === 'done') {
                persistedAssistantMessage = event.assistantMessage;
                nextFollowUps = event.followUps?.length ? event.followUps : suggestedPrompts;
              }
            }
          }
        );

        if (flushFrameRef.current) {
          window.cancelAnimationFrame(flushFrameRef.current);
          flushFrameRef.current = 0;
        }

        startTransition(() => {
          setMessages((current) => {
            const preservedMessages = current.filter(
              (message) =>
                message._id !== optimisticUserMessage._id &&
                message._id !== optimisticAssistantMessage._id
            );

            return [
              ...preservedMessages,
              persistedUserMessage || optimisticUserMessage,
              persistedAssistantMessage || {
                ...optimisticAssistantMessage,
                content: pendingAssistantBufferRef.current,
                metadata: {
                  streaming: false
                }
              }
            ];
          });
        });

        setFollowUps(nextFollowUps);
      } catch (requestError) {
        if (flushFrameRef.current) {
          window.cancelAnimationFrame(flushFrameRef.current);
          flushFrameRef.current = 0;
        }

        startTransition(() => {
          setMessages((current) => {
            const preservedMessages = current.filter(
              (message) =>
                message._id !== optimisticUserMessage._id &&
                message._id !== optimisticAssistantMessage._id
            );

            return [...preservedMessages, persistedUserMessage || optimisticUserMessage];
          });
        });

        setFollowUps(suggestedPrompts);

        pushToast({
          type: 'error',
          title: 'Message failed',
          message: getErrorMessage(requestError)
        });
      } finally {
        resetPendingStream();
        setSending(false);
      }
    },
    [clearingHistory, draft, pushToast, resetPendingStream, scheduleAssistantFlush, sending]
  );

  const handleSubmit = useCallback(
    async (event) => {
      event.preventDefault();
      await handleSendMessage();
    },
    [handleSendMessage]
  );

  const handleKeyDown = useCallback(
    (event) => {
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        handleSendMessage();
      }
    },
    [handleSendMessage]
  );

  const handlePromptSelect = useCallback(
    async (prompt) => {
      await handleSendMessage(prompt, prompt);
    },
    [handleSendMessage]
  );

  const savedTurns = useMemo(
    () => Math.floor(messages.filter((message) => message.role === 'assistant').length),
    [messages]
  );
  const copilotMode = insights?.generated ? 'Live' : 'Ready';

  return (
    <div className="space-y-6">
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <StatCard
          title="Copilot Mode"
          value={copilotMode}
          subtitle="Gemini business intelligence stream"
          icon={BrainCircuit}
          accent="cyan"
        />
        <StatCard
          title="Saved Turns"
          value={String(savedTurns)}
          subtitle="Persistent MongoDB conversation history"
          icon={MessageSquareText}
          accent="pink"
        />
        <GlassCard className="flex items-center justify-between">
          <div>
            <p className="text-sm text-app-muted">Refresh chat memory and live workspace context.</p>
            <h3 className="mt-2 font-display text-xl text-app-text">Resync copilot</h3>
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={historyLoading || insightsLoading || sending}
            className="rounded-2xl border border-app-glow/30 bg-app-glow/10 px-4 py-3 text-sm font-semibold text-app-text transition hover:bg-app-glow/20 disabled:opacity-60"
          >
            <span className="flex items-center gap-2">
              <RefreshCcw size={16} />
              {historyLoading || insightsLoading ? 'Refreshing...' : 'Refresh'}
            </span>
          </button>
        </GlassCard>
      </section>

      <section className="grid gap-5 xl:grid-cols-[0.72fr_1.28fr]">
        <AssistantHistoryPanel
          insights={insights}
          insightsLoading={insightsLoading}
          messages={messages}
          loading={historyLoading}
          suggestedPrompts={suggestedPrompts}
          onPromptSelect={handlePromptSelect}
        />

        <AssistantConversationPanel
          messages={messages}
          draft={draft}
          onDraftChange={setDraft}
          onSend={handleSubmit}
          onKeyDown={handleKeyDown}
          onPromptSelect={handlePromptSelect}
          onClearHistory={handleClearHistory}
          sending={sending}
          clearingHistory={clearingHistory}
          loading={historyLoading}
          followUps={followUps}
        />
      </section>

      <Suspense
        fallback={
          <GlassCard>
            <div className="space-y-4">
              <LoadingSkeleton className="h-10 w-52 rounded-2xl" />
              <LoadingSkeleton className="h-28 rounded-3xl" />
              <LoadingSkeleton className="h-28 rounded-3xl" />
            </div>
          </GlassCard>
        }
      >
        <AssistantPanel insights={insights} loading={insightsLoading} />
      </Suspense>

      {historyError || insightsError ? (
        <GlassCard>
          <p className="text-sm text-app-muted">{historyError || insightsError}</p>
        </GlassCard>
      ) : null}
    </div>
  );
}
