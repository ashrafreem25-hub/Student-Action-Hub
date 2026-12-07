import React, { useEffect, useRef, useState } from 'react';
import {
  ChatDraftItem,
  ChatMessage,
  CourseName,
  EmailCategory,
  StudentAccount,
  StudentTask,
  UniversityEmail,
} from '../types';
import { getStudentChatMessages, saveStudentChatMessages } from '../storage';
import { isTaskOverdue, limitWords, StatusDot } from './StatusDot';

interface InboxViewProps {
  student: StudentAccount;
  emails: UniversityEmail[];
  tasks: StudentTask[];
  globalSearch: string;
  initialAiPrompt?: string | null;
  onInitialAiPromptHandled?: () => void;
  onSelectEmail: (email: UniversityEmail) => void;
  onAddDraftTasks: (
    draftItems: {
      title: string;
      course: string;
      dueDate: string;
      actionDetail: string;
      sourceEmailId?: string;
    }[]
  ) => void;
}

type AssistantMode = 'todo' | 'summary' | 'schedule' | 'study_plan';

const FILTER_CHIPS = ['BIS', 'deadline', 'submit', 'exam'] as const;

const QUICK_BUTTONS: { id: AssistantMode; label: string; promptText: string }[] = [
  { id: 'todo', label: 'To-do list', promptText: 'To-do list' },
  { id: 'summary', label: 'Summary', promptText: 'Summary' },
  { id: 'schedule', label: 'Schedule', promptText: 'Schedule' },
  { id: 'study_plan', label: 'Study plan', promptText: 'Study plan' },
];

export const InboxView: React.FC<InboxViewProps> = ({
  student,
  emails,
  tasks,
  globalSearch,
  initialAiPrompt,
  onInitialAiPromptHandled,
  onSelectEmail,
  onAddDraftTasks,
}) => {
  const [activeTab, setActiveTab] = useState<EmailCategory>('action_required');
  const [localSearch, setLocalSearch] = useState('');
  const [activeChip, setActiveChip] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);

  // Persistent AI assistant chat state
  const [chatOpen, setChatOpen] = useState<boolean>(true);
  const [mobileSheetOpen, setMobileSheetOpen] = useState<boolean>(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() =>
    getStudentChatMessages(student.email)
  );
  const [inputValue, setInputValue] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [lastFallbackRequest, setLastFallbackRequest] = useState<{
    userText: string;
    mode?: AssistantMode;
    priorMessages: ChatMessage[];
    fallbackMessageId: string;
  } | null>(null);

  const desktopMessagesEndRef = useRef<HTMLDivElement | null>(null);
  const mobileMessagesEndRef = useRef<HTMLDivElement | null>(null);
  const chatEpochRef = useRef<number>(0);

  // Load saved conversation when signed-in student changes
  useEffect(() => {
    chatEpochRef.current += 1;
    setMessages(getStudentChatMessages(student.email));
    setLastFallbackRequest(null);
    setIsGenerating(false);
  }, [student.email]);

  // Auto-scroll to newest message
  useEffect(() => {
    desktopMessagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    mobileMessagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isGenerating, lastFallbackRequest, chatOpen, mobileSheetOpen]);

  const updateAndSaveMessages = (next: ChatMessage[]) => {
    setMessages(next);
    saveStudentChatMessages(student.email, next);
  };

  const combinedQuery = `${globalSearch} ${localSearch}`.trim().toLowerCase();

  const matchesFilter = (e: UniversityEmail) => {
    if (activeChip) {
      const chipLower = activeChip.toLowerCase();
      const inKeywords = e.keywords.some((k) => k.toLowerCase() === chipLower);
      const inText =
        e.subject.toLowerCase().includes(chipLower) ||
        e.body.toLowerCase().includes(chipLower) ||
        e.extractedCourse.toLowerCase().includes(chipLower);
      if (!inKeywords && !inText) return false;
    }

    if (combinedQuery) {
      const hay = `${e.subject} ${e.sender} ${e.extractedCourse} ${e.extractedAction} ${e.body}`.toLowerCase();
      if (!hay.includes(combinedQuery)) return false;
    }
    return true;
  };

  const filteredAll = [...emails]
    .filter(matchesFilter)
    .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));

  const counts = {
    action_required: filteredAll.filter((e) => e.category === 'action_required').length,
    events: filteredAll.filter((e) => e.category === 'events').length,
    notices: filteredAll.filter((e) => e.category === 'notices').length,
    general: filteredAll.filter((e) => e.category === 'general').length,
  };

  const tabEmails = filteredAll.filter((e) => e.category === activeTab);
  const visibleEmails = showAll ? tabEmails : tabEmails.slice(0, 5);

  const buildDemoReply = (
    userText: string,
    mode: AssistantMode | undefined,
    priorMessages: ChatMessage[]
  ): { text: string; items: ChatDraftItem[] } => {
    const lower = userText.toLowerCase();
    const actionEmails = emails.filter((e) => e.category === 'action_required');
    const sortedByWeakMark = [...student.courses].sort(
      (a, b) => a.mark + a.onTimeRate - (b.mark + b.onTimeRate)
    );
    const weakest = sortedByWeakMark[0] || { course: 'Finance' as CourseName, mark: 68, onTimeRate: 65 };
    const secondWeak = sortedByWeakMark[1] || { course: 'Statistics' as CourseName, mark: 72, onTimeRate: 68 };

    const courseNames: CourseName[] = [
      'Database Systems',
      'Finance',
      'BIS',
      'Cybersecurity',
      'Marketing',
      'Statistics',
    ];
    const mentionedCourse = courseNames.find((c) => lower.includes(c.toLowerCase()));
    const prevAssistant = [...priorMessages].reverse().find((m) => m.role === 'assistant');

    const makeDraftId = (idx: number) => `draft-item-${Date.now()}-${idx}`;

    // Follow-up: "make it shorter"
    if (lower.includes('shorter') || lower.includes('brief') || lower.includes('short')) {
      const baseItems = prevAssistant?.items?.length
        ? prevAssistant.items.slice(0, 2)
        : actionEmails.slice(0, 2).map((em, i) => ({
            id: makeDraftId(i),
            title: limitWords(em.extractedAction, 4),
            course: em.extractedCourse,
            dueDate: em.extractedDeadline || 'Soon',
            actionDetail: em.extractedAction,
            sourceEmailId: em.id,
            sourceEmailSubject: limitWords(em.subject, 4),
          }));
      return {
        text: 'Shortened to top priorities:',
        items: baseItems.map((it, i) => ({ ...it, id: makeDraftId(i), added: false })),
      };
    }

    // Follow-up: "add a 30-minute break"
    if (lower.includes('break')) {
      const baseItems = prevAssistant?.items?.length
        ? [...prevAssistant.items]
        : actionEmails.slice(0, 2).map((em, i) => ({
            id: makeDraftId(i),
            title: limitWords(em.extractedAction, 4),
            course: em.extractedCourse,
            dueDate: em.extractedDeadline || 'Today',
            actionDetail: em.extractedAction,
            sourceEmailId: em.id,
            sourceEmailSubject: limitWords(em.subject, 4),
          }));
      return {
        text: 'Updated with a 30-minute break:',
        items: [
          ...baseItems.slice(0, 1).map((it, i) => ({ ...it, id: makeDraftId(i), added: false })),
          {
            id: makeDraftId(99),
            title: '30-minute study break',
            course: weakest.course,
            dueDate: 'Today',
            actionDetail: 'Rest and recharge',
            sourceEmailId: actionEmails[0]?.id,
            sourceEmailSubject: limitWords(actionEmails[0]?.subject || 'Study plan', 4),
            added: false,
          },
          ...baseItems.slice(1).map((it, i) => ({ ...it, id: makeDraftId(i + 2), added: false })),
        ],
      };
    }

    // Follow-up or query for a specific course (e.g. "only Finance")
    if (mentionedCourse && !mode) {
      const courseEmails = actionEmails.filter((e) => e.extractedCourse === mentionedCourse);
      const targetList =
        courseEmails.length > 0
          ? courseEmails
          : emails.filter((e) => e.extractedCourse === mentionedCourse);
      const courseRec = student.courses.find((c) => c.course === mentionedCourse);
      return {
        text: `${mentionedCourse}${
          courseRec ? ` (Mark ${courseRec.mark}%, On-time ${courseRec.onTimeRate}%)` : ''
        } actions:`,
        items: targetList.slice(0, 3).map((em, i) => ({
          id: makeDraftId(i),
          title: limitWords(em.subject, 5),
          course: em.extractedCourse,
          dueDate: em.extractedDeadline || em.receivedAt,
          actionDetail: em.extractedAction,
          sourceEmailId: em.id,
          sourceEmailSubject: limitWords(em.subject, 4),
        })),
      };
    }

    const effectiveMode: AssistantMode =
      mode ||
      (lower.includes('study')
        ? 'study_plan'
        : lower.includes('schedule') || lower.includes('week')
        ? 'schedule'
        : lower.includes('summary')
        ? 'summary'
        : 'todo');

    if (effectiveMode === 'todo') {
      const top = actionEmails.slice(0, 3);
      return {
        text: `Top ${top.length} tasks from your inbox:`,
        items: top.map((em, i) => ({
          id: makeDraftId(i),
          title: limitWords(em.extractedAction, 4),
          course: em.extractedCourse,
          dueDate: em.extractedDeadline || 'Soon',
          actionDetail: em.extractedAction,
          sourceEmailId: em.id,
          sourceEmailSubject: limitWords(em.subject, 4),
        })),
      };
    }

    if (effectiveMode === 'summary') {
      const top = actionEmails.slice(0, 3);
      return {
        text: `You have ${actionEmails.length} action emails. Key deadlines:`,
        items: top.map((em, i) => ({
          id: makeDraftId(i),
          title: limitWords(em.subject, 4),
          course: em.extractedCourse,
          dueDate: em.extractedDeadline || 'Soon',
          actionDetail: em.extractedAction,
          sourceEmailId: em.id,
          sourceEmailSubject: limitWords(em.subject, 4),
        })),
      };
    }

    if (effectiveMode === 'schedule') {
      const top = actionEmails.slice(0, 3);
      const days = ['Oct 05', 'Oct 07', 'Oct 09'];
      return {
        text: 'Next 7 days schedule:',
        items: top.map((em, idx) => ({
          id: makeDraftId(idx),
          title: limitWords(`${em.extractedCourse} block`, 4),
          course: em.extractedCourse,
          dueDate: days[idx] || 'Oct 10',
          actionDetail: em.extractedAction,
          sourceEmailId: em.id,
          sourceEmailSubject: limitWords(em.subject, 4),
        })),
      };
    }

    const weakEmail1 =
      actionEmails.find((e) => e.extractedCourse === weakest.course) || actionEmails[0];
    const weakEmail2 =
      actionEmails.find((e) => e.extractedCourse === secondWeak.course) ||
      actionEmails[1] ||
      actionEmails[0];

    return {
      text: `Extra time allocated to ${weakest.course} (${weakest.mark}%) and ${secondWeak.course} (${secondWeak.mark}%):`,
      items: [
        {
          id: makeDraftId(0),
          title: `${weakest.course} focus block`,
          course: weakest.course,
          dueDate: weakEmail1?.extractedDeadline || 'This week',
          actionDetail: weakEmail1?.extractedAction || 'Practice problem set',
          sourceEmailId: weakEmail1?.id || 'em-01',
          sourceEmailSubject: limitWords(weakEmail1?.subject || weakest.course, 4),
        },
        {
          id: makeDraftId(1),
          title: `${secondWeak.course} review session`,
          course: secondWeak.course,
          dueDate: weakEmail2?.extractedDeadline || 'This week',
          actionDetail: weakEmail2?.extractedAction || 'Review course notes',
          sourceEmailId: weakEmail2?.id || 'em-02',
          sourceEmailSubject: limitWords(weakEmail2?.subject || secondWeak.course, 4),
        },
      ],
    };
  };

  const requestAssistantReply = async (
    userText: string,
    mode: AssistantMode | undefined,
    conversationSoFar: ChatMessage[],
    replaceMessageId?: string
  ) => {
    setIsGenerating(true);
    setLastFallbackRequest(null);

    // Compact payload: last 10 messages, 10 most relevant tasks, 5 most recent emails with subjects and short excerpts
    const historyPayload = conversationSoFar.slice(-10).map((m) => ({
      role: m.role,
      text: m.text,
    }));

    const queryLower = userText.toLowerCase();
    const requestEpoch = chatEpochRef.current;

    const relevantTasks = [...tasks]
      .sort((a, b) => {
        if (a.status === 'done' && b.status !== 'done') return 1;
        if (a.status !== 'done' && b.status === 'done') return -1;
        const aOver = isTaskOverdue(a) ? 0 : 1;
        const bOver = isTaskOverdue(b) ? 0 : 1;
        if (aOver !== bOver) return aOver - bOver;
        return a.status === 'urgent' ? -1 : 1;
      })
      .slice(0, 10)
      .map((t) => ({
        title: t.title,
        course: t.course,
        dueDate: t.dueDate,
        status: t.status,
        isOverdue: isTaskOverdue(t),
      }));
    const recentEmails = [...emails]
      .sort((a, b) => {
        const aMatches =
          queryLower.includes(a.extractedCourse.toLowerCase()) ||
          queryLower.includes(a.subject.toLowerCase())
            ? 0
            : 1;
        const bMatches =
          queryLower.includes(b.extractedCourse.toLowerCase()) ||
          queryLower.includes(b.subject.toLowerCase())
            ? 0
            : 1;
        if (aMatches !== bMatches) return aMatches - bMatches;
        const aAct = a.category === 'action_required' ? 0 : 1;
        const bAct = b.category === 'action_required' ? 0 : 1;
        return aAct - bAct;
      })
      .slice(0, 5)
      .map((e) => ({
        id: e.id,
        subject: e.subject,
        extractedCourse: e.extractedCourse,
        extractedDeadline: e.extractedDeadline,
        extractedAction: e.extractedAction,
        excerpt: e.body.replace(/\s+/g, ' ').trim().slice(0, 110),
      }));

    let settled = false;

    const applyDemoFallback = (reason: unknown) => {
      if (settled) return;
      settled = true;
      if (chatEpochRef.current !== requestEpoch) return;
      console.warn(
        '[AI Assistant Fallback to Demo Mode]:',
        reason instanceof Error ? reason.message : reason
      );

      // Automatically use built-in demo mode labeled "Demo assistant" so the assistant always answers
      const demo = buildDemoReply(userText, mode, conversationSoFar);
      const fallbackId = `msg-demo-${Date.now()}`;
      const replyMsg: ChatMessage = {
        id: fallbackId,
        role: 'assistant',
        sourceLabel: 'Demo assistant',
        text: demo.text,
        items: demo.items,
        createdAt: 'Now',
      };

      const baseConversation = replaceMessageId
        ? conversationSoFar.filter((m) => m.id !== replaceMessageId)
        : conversationSoFar;

      updateAndSaveMessages([...baseConversation, replyMsg]);
      setLastFallbackRequest({
        userText,
        mode,
        priorMessages: baseConversation,
        fallbackMessageId: fallbackId,
      });
      setIsGenerating(false);
    };

    // Hard failsafe so UI can never stay stuck in Typing... state
    const failsafeTimer = window.setTimeout(() => {
      applyDemoFallback(new Error('Assistant response timed out'));
    }, 11500);

    const executeFetch = async (
      fastOnly = false
    ): Promise<{ ok: boolean; status: number; body: Record<string, unknown> }> => {
      const timeoutMs = fastOnly ? 4500 : 8500;
      const controller = new AbortController();
      let timeoutId: number | undefined;

      const fetchAndParse = (async () => {
        const res = await fetch('/api/ai-assistant', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            mode,
            customPrompt: userText,
            history: historyPayload,
            fastOnly,
            student: {
              name: student.name,
              program: student.program,
              year: student.year,
              gpa: student.gpa,
              courses: student.courses,
            },
            emails: recentEmails,
            tasks: relevantTasks,
          }),
        });
        const rawText = await res.text();
        let parsed: Record<string, unknown> = {};
        if (rawText) {
          try {
            parsed = JSON.parse(rawText) as Record<string, unknown>;
          } catch {
            parsed = {};
          }
        }
        return { ok: res.ok, status: res.status, body: parsed };
      })();

      const timeoutPromise = new Promise<never>((_, reject) => {
        timeoutId = window.setTimeout(() => {
          controller.abort();
          reject(new Error(`Request timed out after ${timeoutMs}ms`));
        }, timeoutMs);
      });

      try {
        return await Promise.race([fetchAndParse, timeoutPromise]);
      } finally {
        if (timeoutId !== undefined) {
          window.clearTimeout(timeoutId);
        }
      }
    };

    try {
      let result = await executeFetch(false);

      if (!result.ok && !settled) {
        const errReason =
          (typeof result.body?.error === 'string' && result.body.error) || `HTTP ${result.status}`;
        console.warn('[AI Assistant Request Notice]:', errReason);

        const isRateLimit =
          result.status === 429 ||
          Boolean(result.body?.isRateLimit) ||
          String(errReason).toLowerCase().includes('rate') ||
          String(errReason).toLowerCase().includes('429') ||
          String(errReason).toLowerCase().includes('quota');

        if (isRateLimit) {
          console.warn('[AI Assistant]: Rate limit detected. Waiting 2 seconds and retrying once...');
          await new Promise((resolve) => setTimeout(resolve, 2000));
          if (!settled) {
            result = await executeFetch(true);
          }
        }
      }

      if (settled) return;

      if (!result.ok) {
        const errMsg =
          (typeof result.body?.error === 'string' && result.body.error) || `Status ${result.status}`;
        throw new Error(errMsg);
      }

      if (chatEpochRef.current !== requestEpoch) {
        settled = true;
        return;
      }

      const draft = result.body?.draft as
        | { heading?: string; explanation?: string; items?: ChatDraftItem[] }
        | undefined;
      if (!draft || !Array.isArray(draft.items)) {
        throw new Error('Malformed AI draft response');
      }

      const mappedItems: ChatDraftItem[] = draft.items.map((it: ChatDraftItem, idx: number) => ({
        id: `ai-item-${Date.now()}-${idx}`,
        title: limitWords(it.title || 'Task', 5),
        course: it.course || 'University-wide',
        dueDate: it.dueDate || 'Soon',
        actionDetail: limitWords(it.actionDetail || 'Complete task', 4),
        sourceEmailId: it.sourceEmailId,
        sourceEmailSubject: it.sourceEmailSubject
          ? limitWords(it.sourceEmailSubject, 4)
          : undefined,
        added: false,
      }));

      const replyText = draft.explanation || draft.heading || 'Here is your plan:';

      const replyMsg: ChatMessage = {
        id: `msg-ai-${Date.now()}`,
        role: 'assistant',
        sourceLabel: 'AI assistant',
        text: replyText,
        items: mappedItems,
        createdAt: 'Now',
      };

      const baseConversation = replaceMessageId
        ? conversationSoFar.filter((m) => m.id !== replaceMessageId)
        : conversationSoFar;

      settled = true;
      updateAndSaveMessages([...baseConversation, replyMsg]);
    } catch (err) {
      applyDemoFallback(err);
    } finally {
      window.clearTimeout(failsafeTimer);
      settled = true;
      if (chatEpochRef.current === requestEpoch) {
        setIsGenerating(false);
      }
    }
  };

  const handleSendMessage = (textToSend: string, mode?: AssistantMode) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isGenerating) return;

    const userMsg: ChatMessage = {
      id: `msg-user-${Date.now()}`,
      role: 'user',
      text: trimmed,
      createdAt: 'Now',
    };

    const updatedConversation = [...messages, userMsg];
    updateAndSaveMessages(updatedConversation);
    if (!mode) {
      setInputValue('');
    }

    void requestAssistantReply(trimmed, mode, updatedConversation);
  };

  useEffect(() => {
    if (initialAiPrompt && initialAiPrompt.trim() && !isGenerating) {
      setChatOpen(true);
      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
        setMobileSheetOpen(true);
      }
      handleSendMessage(initialAiPrompt.trim());
      if (onInitialAiPromptHandled) {
        onInitialAiPromptHandled();
      }
    }
  }, [initialAiPrompt, isGenerating]);

  const handleAddSingleDraftItem = (messageId: string, itemId: string) => {
    const targetMsg = messages.find((m) => m.id === messageId);
    const targetItem = targetMsg?.items?.find((it) => it.id === itemId);
    if (!targetItem || targetItem.added) return;

    onAddDraftTasks([
      {
        title: targetItem.title,
        course: targetItem.course,
        dueDate: targetItem.dueDate,
        actionDetail: targetItem.actionDetail,
        sourceEmailId: targetItem.sourceEmailId,
      },
    ]);

    const next = messages.map((m) => {
      if (m.id !== messageId || !m.items) return m;
      return {
        ...m,
        items: m.items.map((it) => (it.id === itemId ? { ...it, added: true } : it)),
      };
    });
    updateAndSaveMessages(next);
  };

  const handleAddAllDraftItems = (messageId: string) => {
    const targetMsg = messages.find((m) => m.id === messageId);
    if (!targetMsg?.items) return;
    const unadded = targetMsg.items.filter((it) => !it.added);
    if (unadded.length === 0) return;

    onAddDraftTasks(
      unadded.map((it) => ({
        title: it.title,
        course: it.course,
        dueDate: it.dueDate,
        actionDetail: it.actionDetail,
        sourceEmailId: it.sourceEmailId,
      }))
    );

    const next = messages.map((m) => {
      if (m.id !== messageId || !m.items) return m;
      return {
        ...m,
        items: m.items.map((it) => ({ ...it, added: true })),
      };
    });
    updateAndSaveMessages(next);
  };

  const handleNewChat = () => {
    chatEpochRef.current += 1;
    setIsGenerating(false);
    updateAndSaveMessages([]);
    setLastFallbackRequest(null);
    setInputValue('');
  };

  const TABS: { id: EmailCategory; label: string; count: number }[] = [
    { id: 'action_required', label: 'Action required', count: counts.action_required },
    { id: 'events', label: 'Events', count: counts.events },
    { id: 'notices', label: 'Notices', count: counts.notices },
    { id: 'general', label: 'General', count: counts.general },
  ];

  const latestAssistantLabel =
    [...messages].reverse().find((m) => m.role === 'assistant')?.sourceLabel || 'AI assistant';

  const renderAssistantChat = (isMobile = false) => (
    <div
      className="sah-card flex flex-col p-0 overflow-hidden"
      style={{ height: isMobile ? '75vh' : '34rem' }}
    >
      {/* Top Header with New chat & Close */}
      <div
        className="px-3.5 py-2.5 flex items-center justify-between gap-2 shrink-0"
        style={{
          backgroundColor: 'var(--color-pastel-blue)',
          borderBottom: '1px solid var(--color-border)',
        }}
      >
        <span className="font-semibold" style={{ fontSize: 'var(--font-xs)' }}>
          {latestAssistantLabel}
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleNewChat}
            className="px-2 py-1 rounded font-semibold cursor-pointer whitespace-nowrap"
            style={{
              fontSize: 'var(--font-xs)',
              backgroundColor: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              color: 'var(--color-text)',
            }}
          >
            New chat
          </button>
          <button
            type="button"
            onClick={() => (isMobile ? setMobileSheetOpen(false) : setChatOpen(false))}
            className="px-2 py-1 rounded font-semibold cursor-pointer whitespace-nowrap"
            style={{
              fontSize: 'var(--font-xs)',
              backgroundColor: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              color: 'var(--color-text)',
            }}
          >
            Close
          </button>
        </div>
      </div>

      {/* Four Quick Buttons */}
      <div
        className="p-2.5 grid grid-cols-2 gap-1.5 shrink-0"
        style={{
          backgroundColor: 'var(--color-surface)',
          borderBottom: '1px solid var(--color-border)',
        }}
      >
        {QUICK_BUTTONS.map((btn) => (
          <button
            key={btn.id}
            type="button"
            disabled={isGenerating}
            onClick={() => handleSendMessage(btn.promptText, btn.id)}
            className="px-2.5 py-1.5 rounded font-semibold cursor-pointer whitespace-nowrap text-center transition-colors"
            style={{
              fontSize: 'var(--font-xs)',
              backgroundColor: 'var(--color-bg)',
              border: '1px solid var(--color-border)',
              color: 'var(--color-text)',
              opacity: isGenerating ? 0.6 : 1,
            }}
          >
            {btn.label}
          </button>
        ))}
      </div>

      {/* Scrollable Conversation Area */}
      <div
        className="flex-1 overflow-y-auto p-3 space-y-3"
        style={{ backgroundColor: 'var(--color-bg)' }}
      >
        {messages.length === 0 && !isGenerating && (
          <div
            className="p-3 rounded text-center"
            style={{
              backgroundColor: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              color: 'var(--color-muted)',
              fontSize: 'var(--font-xs)',
            }}
          >
            Pick a quick button or ask a question below.
          </div>
        )}

        {messages.map((msg) => {
          if (msg.role === 'user') {
            return (
              <div key={msg.id} className="flex justify-end">
                <div
                  className="max-w-[85%] px-3 py-2 rounded-lg whitespace-pre-wrap"
                  style={{
                    backgroundColor: 'var(--color-pastel-blue)',
                    border: '1px solid var(--color-border)',
                    color: 'var(--color-text)',
                    fontSize: 'var(--font-xs)',
                  }}
                >
                  {msg.text}
                </div>
              </div>
            );
          }

          const hasItems = Array.isArray(msg.items) && msg.items.length > 0;
          const allAdded = hasItems && msg.items!.every((it) => it.added);
          const isFallbackWithRetry =
            lastFallbackRequest && lastFallbackRequest.fallbackMessageId === msg.id;

          return (
            <div key={msg.id} className="flex justify-start">
              <div
                className="w-full max-w-[94%] p-3 rounded-lg space-y-2.5"
                style={{
                  backgroundColor: 'var(--color-surface)',
                  border: '1px solid var(--color-border)',
                  color: 'var(--color-text)',
                  fontSize: 'var(--font-xs)',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold" style={{ color: 'var(--color-muted)' }}>
                    {msg.sourceLabel || 'AI assistant'}
                  </span>

                  {isFallbackWithRetry && (
                    <div className="flex items-center gap-2">
                      <span style={{ color: 'var(--color-muted)' }}>Offline reply</span>
                      <button
                        type="button"
                        disabled={isGenerating}
                        onClick={() =>
                          void requestAssistantReply(
                            lastFallbackRequest.userText,
                            lastFallbackRequest.mode,
                            lastFallbackRequest.priorMessages,
                            lastFallbackRequest.fallbackMessageId
                          )
                        }
                        className="px-2 py-0.5 rounded font-semibold cursor-pointer"
                        style={{
                          backgroundColor: 'var(--color-bg)',
                          border: '1px solid var(--color-border)',
                          color: 'var(--color-primary-btn)',
                          opacity: isGenerating ? 0.6 : 1,
                        }}
                      >
                        Retry
                      </button>
                    </div>
                  )}
                </div>

                {msg.text && (
                  <div className="leading-relaxed whitespace-pre-wrap">{msg.text}</div>
                )}

                {hasItems && (
                  <div className="space-y-2 pt-1">
                    {msg.items!.map((item) => {
                      const sourceEmail =
                        emails.find((e) => e.id === item.sourceEmailId) ||
                        (item.sourceEmailSubject
                          ? emails.find((e) =>
                              e.subject.toLowerCase().includes(item.sourceEmailSubject!.toLowerCase())
                            )
                          : undefined);
                      return (
                        <div
                          key={item.id}
                          className="p-2.5 rounded space-y-1.5"
                          style={{
                            backgroundColor: 'var(--color-bg)',
                            border: '1px solid var(--color-border)',
                          }}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-semibold">{item.title}</span>
                            <span
                              className="tabular-nums whitespace-nowrap shrink-0"
                              style={{ color: 'var(--color-muted)' }}
                            >
                              {item.dueDate}
                            </span>
                          </div>

                          <div style={{ color: 'var(--color-muted)' }}>
                            {item.course} · {item.actionDetail}
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-1">
                            {sourceEmail ? (
                              <button
                                type="button"
                                onClick={() => onSelectEmail(sourceEmail)}
                                className="hover:underline text-left truncate cursor-pointer"
                                style={{ color: 'var(--color-primary-btn)' }}
                              >
                                {limitWords(
                                  item.sourceEmailSubject || sourceEmail.subject,
                                  3
                                )}
                              </button>
                            ) : item.sourceEmailSubject ? (
                              <span
                                className="text-left truncate"
                                style={{ color: 'var(--color-muted)' }}
                              >
                                {limitWords(item.sourceEmailSubject, 3)}
                              </span>
                            ) : (
                              <span />
                            )}

                            <button
                              type="button"
                              disabled={Boolean(item.added)}
                              onClick={() => handleAddSingleDraftItem(msg.id, item.id)}
                              className="px-2 py-1 rounded font-semibold cursor-pointer whitespace-nowrap shrink-0"
                              style={{
                                backgroundColor: item.added
                                  ? 'var(--color-done-bg)'
                                  : 'var(--color-surface)',
                                color: item.added
                                  ? 'var(--color-done)'
                                  : 'var(--color-primary-btn)',
                                border: '1px solid var(--color-border)',
                              }}
                            >
                              {item.added ? 'Added' : 'Add to my tasks'}
                            </button>
                          </div>
                        </div>
                      );
                    })}

                    {msg.items!.length > 1 && (
                      <div className="flex justify-end pt-0.5">
                        <button
                          type="button"
                          disabled={Boolean(allAdded)}
                          onClick={() => handleAddAllDraftItems(msg.id)}
                          className="sah-btn-primary cursor-pointer whitespace-nowrap"
                          style={{
                            fontSize: 'var(--font-xs)',
                            backgroundColor: allAdded
                              ? 'var(--color-done)'
                              : 'var(--color-primary-btn)',
                          }}
                        >
                          {allAdded ? 'Added' : 'Add all'}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Typing Indicator */}
        {isGenerating && (
          <div className="flex justify-start">
            <div
              className="px-3 py-2 rounded-lg inline-flex items-center gap-2"
              style={{
                backgroundColor: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                color: 'var(--color-muted)',
                fontSize: 'var(--font-xs)',
              }}
            >
              <span
                className="w-2 h-2 rounded-full animate-pulse"
                style={{ backgroundColor: 'var(--color-primary-btn)' }}
              />
              <span>Typing...</span>
            </div>
          </div>
        )}

        <div ref={isMobile ? mobileMessagesEndRef : desktopMessagesEndRef} />
      </div>

      {/* Bottom Input Box with Send Button */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSendMessage(inputValue);
        }}
        className="p-2.5 flex items-end gap-2 shrink-0"
        style={{
          backgroundColor: 'var(--color-surface)',
          borderTop: '1px solid var(--color-border)',
        }}
      >
        <textarea
          rows={1}
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSendMessage(inputValue);
            }
          }}
          placeholder="Ask a follow-up..."
          className="sah-input flex-1 resize-none"
          style={{ fontSize: 'var(--font-xs)' }}
        />
        <button
          type="submit"
          disabled={isGenerating || !inputValue.trim()}
          className="sah-btn-primary cursor-pointer whitespace-nowrap shrink-0"
          style={{
            opacity: isGenerating || !inputValue.trim() ? 0.6 : 1,
          }}
        >
          Send
        </button>
      </form>
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--density-section-gap)' }}>
      {/* Header & Search + Filter Chips */}
      <div className="sah-card" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h1 className="font-semibold" style={{ fontSize: 'var(--font-base)' }}>
            Inbox
          </h1>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <input
              type="search"
              value={localSearch}
              onChange={(e) => {
                setLocalSearch(e.target.value);
                setShowAll(false);
              }}
              placeholder="Search inbox..."
              className="sah-input w-full sm:w-60"
            />
            {!chatOpen && (
              <button
                type="button"
                onClick={() => setChatOpen(true)}
                className="hidden lg:inline-block sah-btn-primary whitespace-nowrap cursor-pointer"
              >
                AI assistant
              </button>
            )}
            <button
              type="button"
              onClick={() => setMobileSheetOpen(true)}
              className="lg:hidden sah-btn-primary whitespace-nowrap cursor-pointer"
            >
              AI assistant
            </button>
          </div>
        </div>

        {/* Chips */}
        <div className="flex flex-wrap items-center gap-2">
          {FILTER_CHIPS.map((chip) => {
            const isSelected = activeChip === chip;
            return (
              <button
                key={chip}
                type="button"
                onClick={() => {
                  setActiveChip(isSelected ? null : chip);
                  setShowAll(false);
                }}
                className="px-2.5 py-1 rounded font-semibold cursor-pointer whitespace-nowrap"
                style={{
                  fontSize: 'var(--font-xs)',
                  backgroundColor: isSelected ? 'var(--color-pastel-blue)' : 'var(--color-bg)',
                  border: '1px solid var(--color-border)',
                  color: 'var(--color-text)',
                }}
              >
                {chip}
              </button>
            );
          })}
          {(activeChip || localSearch) && (
            <button
              type="button"
              onClick={() => {
                setActiveChip(null);
                setLocalSearch('');
              }}
              className="hover:underline ml-1 cursor-pointer"
              style={{ fontSize: 'var(--font-xs)', color: 'var(--color-primary-btn)' }}
            >
              Reset
            </button>
          )}
        </div>

        {/* Category Tabs */}
        <div
          className="flex flex-wrap items-center gap-2 pt-2"
          style={{ borderTop: '1px solid var(--color-border)' }}
        >
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setShowAll(false);
                }}
                className="px-3 py-1 rounded font-semibold cursor-pointer whitespace-nowrap flex items-center gap-1.5"
                style={{
                  fontSize: 'var(--font-xs)',
                  backgroundColor: active ? 'var(--color-pastel-blue)' : 'var(--color-surface)',
                  border: '1px solid var(--color-border)',
                  color: 'var(--color-text)',
                }}
              >
                <span>{tab.label}</span>
                <span className="tabular-nums" style={{ color: 'var(--color-muted)' }}>
                  ({tab.count})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Email List + Persistent AI Assistant Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div
          className={chatOpen ? 'lg:col-span-7' : 'lg:col-span-12'}
          style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}
        >
          <div
            className="px-3.5 py-2 rounded flex items-center justify-between"
            style={{ backgroundColor: 'var(--color-pastel-blue)' }}
          >
            <h2 className="font-semibold" style={{ fontSize: 'var(--font-xs)' }}>
              {TABS.find((t) => t.id === activeTab)?.label}
            </h2>
            <span className="tabular-nums" style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}>
              {visibleEmails.length} / {tabEmails.length}
            </span>
          </div>

          {visibleEmails.length === 0 ? (
            <div
              className="sah-card text-center py-6"
              style={{ color: 'var(--color-muted)', fontSize: 'var(--font-xs)' }}
            >
              No messages found.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--density-item-gap)' }}>
              {visibleEmails.map((email) => {
                const linkedTask = tasks.find((t) => t.emailId === email.id);
                const status = linkedTask ? linkedTask.status : email.priority;
                const overdue = linkedTask
                  ? isTaskOverdue(linkedTask)
                  : status !== 'done' && Boolean(email.isOverdue);
                return (
                  <button
                    key={email.id}
                    type="button"
                    onClick={() => onSelectEmail(email)}
                    className="sah-card-interactive w-full text-left cursor-pointer flex items-center justify-between gap-4"
                  >
                    {/* Left: Dot + Short subject (max 5 words) */}
                    <div className="min-w-0 flex-1 flex items-center gap-3">
                      <StatusDot
                        status={
                          status === 'done'
                            ? 'done'
                            : overdue || status === 'urgent'
                            ? 'urgent'
                            : 'soon'
                        }
                        customLabel={
                          status === 'done'
                            ? 'Done'
                            : overdue
                            ? 'Overdue'
                            : 'Due soon'
                        }
                      />
                      <span className="font-semibold truncate" style={{ fontSize: 'var(--font-sm)' }}>
                        {limitWords(email.subject, 5)}
                      </span>
                    </div>

                    {/* Right: Course on the same line as the date */}
                    <div
                      className="tabular-nums whitespace-nowrap shrink-0"
                      style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}
                    >
                      {email.extractedCourse} · {email.extractedDeadline || email.receivedAt}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {tabEmails.length > 5 && (
            <div>
              <button
                type="button"
                onClick={() => setShowAll((prev) => !prev)}
                className="sah-btn-primary cursor-pointer whitespace-nowrap"
              >
                {showAll ? 'Show less' : 'View all'}
              </button>
            </div>
          )}
        </div>

        {chatOpen && (
          <aside className="hidden lg:block lg:col-span-5">
            {renderAssistantChat(false)}
          </aside>
        )}
      </div>

      {/* Mobile Bottom Sheet */}
      {mobileSheetOpen && (
        <div className="lg:hidden fixed inset-0 z-40 bg-black/30 flex flex-col justify-end">
          <div className="w-full p-2">
            {renderAssistantChat(true)}
          </div>
        </div>
      )}
    </div>
  );
};
