import React, { useEffect, useState } from 'react';
import {
  ALL_COURSES,
  AnnouncementLifecycleStatus,
  CourseName,
  EmailCategory,
  TargetAudience,
  UniversityEmail,
} from '../types';
import { getStoredAccounts, saveAllAnnouncements } from '../storage';
import { limitWords, StatusDot } from './StatusDot';

interface AdminViewProps {
  announcements: UniversityEmail[];
  onAnnouncementsChange: (updated: UniversityEmail[]) => void;
  onLogout: () => void;
}

type AdminTab = 'dashboard' | 'compose' | 'announcements' | 'students';

const AUDIENCE_OPTIONS: TargetAudience[] = [
  'All Students',
  'Enrolled in Course',
  'BSc Business Information Systems',
  'BSc Information Systems & Management',
  'BBA Digital Enterprise & Analytics',
  'Year 1',
  'Year 2',
  'Year 3',
  'Year 4',
];

export const AdminView: React.FC<AdminViewProps> = ({
  announcements,
  onAnnouncementsChange,
  onLogout,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');

  // Compose state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [rawEmailPaste, setRawEmailPaste] = useState('');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [category, setCategory] = useState<EmailCategory>('action_required');
  const [course, setCourse] = useState<CourseName | 'University-wide'>('Finance');
  const [date, setDate] = useState('2026-10-15');
  const [actionText, setActionText] = useState('');
  const [audience, setAudience] = useState<TargetAudience>('Enrolled in Course');
  const [priority, setPriority] = useState<'urgent' | 'soon'>('soon');
  const [pinToTop, setPinToTop] = useState(false);
  const [scheduleDate, setScheduleDate] = useState('2026-10-08');
  const [showPreview, setShowPreview] = useState(false);
  const [feedbackBanner, setFeedbackBanner] = useState('');

  // Announcements list filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'draft' | 'scheduled' | 'published' | 'withdrawn' | 'archived'
  >('all');
  const [showAllAnnouncements, setShowAllAnnouncements] = useState(false);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  // Students filter
  const [selectedCourseFilter, setSelectedCourseFilter] = useState<CourseName | 'All'>('All');

  useEffect(() => {
    setOpenMenuId(null);
  }, [activeTab]);

  useEffect(() => {
    if (!openMenuId) return;
    const closeMenu = () => setOpenMenuId(null);
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenuId(null);
    };
    document.addEventListener('click', closeMenu);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('click', closeMenu);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [openMenuId]);

  const formatDisplayDate = (iso: string) => {
    if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return 'Oct 15';
    const [, monthStr, dayStr] = iso.split('-');
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthName = months[Math.max(0, Math.min(11, parseInt(monthStr, 10) - 1))] || 'Oct';
    return `${monthName} ${dayStr}`;
  };

  const handleExtractFromRaw = () => {
    const raw = rawEmailPaste.trim();
    if (!raw) {
      setFeedbackBanner('Paste email first.');
      return;
    }

    const lines = raw.split('\n').map((l) => l.trim()).filter(Boolean);
    const subjectLine = lines.find((l) => l.toLowerCase().startsWith('subject:'));
    const extractedTitle = subjectLine
      ? subjectLine.replace(/^subject:\s*/i, '')
      : lines[0].slice(0, 50);

    const lower = raw.toLowerCase();
    let detectedCourse: CourseName | 'University-wide' = 'University-wide';
    if (lower.includes('bis') || lower.includes('erp')) detectedCourse = 'BIS';
    else if (lower.includes('fin') || lower.includes('valuation') || lower.includes('wacc'))
      detectedCourse = 'Finance';
    else if (lower.includes('db') || lower.includes('sql') || lower.includes('database'))
      detectedCourse = 'Database Systems';
    else if (lower.includes('cyb') || lower.includes('pcap') || lower.includes('security'))
      detectedCourse = 'Cybersecurity';
    else if (lower.includes('mkt') || lower.includes('marketing') || lower.includes('brand'))
      detectedCourse = 'Marketing';
    else if (lower.includes('stat') || lower.includes('regression'))
      detectedCourse = 'Statistics';

    let detectedType: EmailCategory = 'action_required';
    if (lower.includes('workshop') || lower.includes('lecture') || lower.includes('career fair'))
      detectedType = 'events';
    else if (lower.includes('moved') || lower.includes('maintenance') || lower.includes('notice'))
      detectedType = 'notices';

    const dateMatch = raw.match(/oct(?:ober)?\s*(\d{1,2})/i);
    const dayStr = dateMatch ? String(dateMatch[1]).padStart(2, '0') : '16';
    const detectedIso = `2026-10-${dayStr}`;

    setTitle(limitWords(extractedTitle, 5));
    setCourse(detectedCourse);
    setCategory(detectedType);
    setDate(detectedIso);
    setActionText(limitWords(`Submit ${detectedCourse}`, 3));
    setMessage(raw);
    setPriority(lower.includes('urgent') || lower.includes('overdue') ? 'urgent' : 'soon');
    setFeedbackBanner('Details extracted.');
  };

  const saveAnnouncementWithStatus = (lifecycle: AnnouncementLifecycleStatus) => {
    if (!title.trim() || !message.trim()) {
      setFeedbackBanner('Enter title and message.');
      return;
    }

    const displayDate =
      category === 'notices' || category === 'general'
        ? date
          ? formatDisplayDate(date)
          : null
        : formatDisplayDate(date);

    const existingItem = editingId
      ? announcements.find((a) => a.id === editingId)
      : undefined;

    const reach = existingItem?.reachCount ?? (audience === 'All Students' ? 840 : 148);
    const newEntry: UniversityEmail = {
      ...(existingItem || {}),
      id: editingId || `admin-${Date.now()}`,
      subject: title.trim(),
      sender: existingItem?.sender || 'Admin',
      senderEmail: existingItem?.senderEmail || 'admin@university.edu',
      receivedAt:
        existingItem?.receivedAt || (lifecycle === 'scheduled' ? scheduleDate : 'Oct 04'),
      category,
      body: message.trim(),
      extractedCourse: course,
      extractedDeadline: displayDate,
      isoDate: date || '2026-10-15',
      extractedAction: actionText.trim() || `Submit ${course}`,
      priority,
      keywords: [
        course === 'BIS' ? 'BIS' : '',
        category === 'action_required' ? 'deadline' : '',
        'submit',
      ].filter(Boolean),
      audience,
      createdByAdmin: existingItem ? existingItem.createdByAdmin : true,
      pinned: pinToTop,
      adminStatus: lifecycle,
      scheduledFor: lifecycle === 'scheduled' ? scheduleDate : undefined,
      reachCount: reach,
      readCount:
        existingItem?.readCount ?? (lifecycle === 'published' ? Math.round(reach * 0.78) : 0),
      actedCount:
        existingItem?.actedCount ?? (lifecycle === 'published' ? Math.round(reach * 0.46) : 0),
      remindersSent: existingItem?.remindersSent ?? 0,
    };

    const nextList = editingId
      ? announcements.map((a) => (a.id === editingId ? newEntry : a))
      : [newEntry, ...announcements];

    saveAllAnnouncements(nextList);
    onAnnouncementsChange(nextList);

    setFeedbackBanner(
      lifecycle === 'published'
        ? 'Published.'
        : lifecycle === 'scheduled'
        ? 'Scheduled.'
        : 'Draft saved.'
    );
    setEditingId(null);
    setRawEmailPaste('');
    setTitle('');
    setMessage('');
    setActionText('');
    setPinToTop(false);
  };

  const handleEditAnnouncement = (item: UniversityEmail) => {
    setEditingId(item.id);
    setTitle(item.subject);
    setMessage(item.body);
    setCategory(item.category);
    setCourse(item.extractedCourse);
    setDate(item.isoDate || '2026-10-15');
    setActionText(item.extractedAction);
    setAudience(item.audience || 'Enrolled in Course');
    setPriority(item.priority);
    setPinToTop(Boolean(item.pinned));
    setOpenMenuId(null);
    setActiveTab('compose');
  };

  const handleDuplicateAnnouncement = (item: UniversityEmail) => {
    const copy: UniversityEmail = {
      ...item,
      id: `admin-copy-${Date.now()}`,
      subject: `${limitWords(item.subject, 4)} copy`,
      adminStatus: 'draft',
      createdByAdmin: true,
    };
    const next = [copy, ...announcements];
    saveAllAnnouncements(next);
    onAnnouncementsChange(next);
    setOpenMenuId(null);
    setFeedbackBanner('Duplicated.');
  };

  const handleUpdateLifecycle = (id: string, status: AnnouncementLifecycleStatus) => {
    const next = announcements.map((a) =>
      a.id === id ? { ...a, adminStatus: status } : a
    );
    saveAllAnnouncements(next);
    onAnnouncementsChange(next);
    setOpenMenuId(null);
  };

  const handleSendReminder = (id: string) => {
    const next = announcements.map((a) => {
      if (a.id !== id) return a;
      const reach = a.reachCount ?? 140;
      const acted = a.actedCount ?? 60;
      return {
        ...a,
        actedCount: Math.min(reach, acted + 12),
        remindersSent: (a.remindersSent ?? 0) + 1,
      };
    });
    saveAllAnnouncements(next);
    onAnnouncementsChange(next);
  };

  const handleExportCSV = () => {
    const headers = [
      'ID',
      'Title',
      'Status',
      'Course',
      'Type',
      'Audience',
      'Due Date',
      'Reach',
      'Read Rate (%)',
      'Completion Rate (%)',
    ];
    const rows = announcements.map((a) => {
      const reach = Math.max(1, a.reachCount ?? 140);
      const readPct = Math.min(100, Math.round(((a.readCount ?? 110) / reach) * 100));
      const donePct = Math.min(100, Math.round(((a.actedCount ?? 75) / reach) * 100));
      return [
        a.id,
        `"${a.subject.replace(/"/g, '""')}"`,
        a.adminStatus || 'published',
        a.extractedCourse,
        a.category,
        a.audience || 'Enrolled in Course',
        `"${a.extractedDeadline || a.receivedAt}"`,
        reach,
        readPct,
        donePct,
      ].join(',');
    });

    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'student-action-hub-analytics.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const publishedList = announcements.filter(
    (a) => (a.adminStatus || 'published') === 'published'
  );
  const avgReadRate = Math.round(
    publishedList.reduce((acc, a) => {
      const reach = Math.max(1, a.reachCount ?? 140);
      const read = a.readCount ?? Math.round(reach * 0.82);
      return acc + (read / reach) * 100;
    }, 0) / Math.max(1, publishedList.length)
  );
  const avgCompletionRate = Math.round(
    publishedList.reduce((acc, a) => {
      const reach = Math.max(1, a.reachCount ?? 140);
      const acted = a.actedCount ?? Math.round(reach * 0.58);
      return acc + (acted / reach) * 100;
    }, 0) / Math.max(1, publishedList.length)
  );

  const needingAttention = publishedList
    .filter((a) => {
      const reach = Math.max(1, a.reachCount ?? 140);
      const pct = ((a.actedCount ?? 60) / reach) * 100;
      return pct < 50 || a.isOverdue || a.isAmbiguousDate;
    })
    .slice(0, 5);

  const filteredAnnouncements = announcements.filter((a) => {
    const st = a.adminStatus || 'published';
    if (statusFilter !== 'all' && st !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        a.subject.toLowerCase().includes(q) ||
        a.extractedCourse.toLowerCase().includes(q) ||
        a.extractedAction.toLowerCase().includes(q)
      );
    }
    return true;
  });
  const visibleAnnouncements = showAllAnnouncements
    ? filteredAnnouncements
    : filteredAnnouncements.slice(0, 5);

  const studentAccounts = getStoredAccounts().filter((a) => a.role !== 'admin');
  const filteredStudents = studentAccounts.filter((stu) => {
    if (selectedCourseFilter === 'All') return true;
    return stu.courses.some((c) => c.course === selectedCourseFilter);
  });

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ backgroundColor: 'var(--color-bg)', color: 'var(--color-text)' }}
    >
      {/* Top Bar */}
      <header
        className="min-h-14 px-4 sm:px-8 py-2 flex flex-wrap items-center justify-between gap-4"
        style={{
          backgroundColor: 'var(--color-surface)',
          borderBottom: '1px solid var(--color-border)',
        }}
      >
        <span className="font-semibold" style={{ fontSize: 'var(--font-sm)' }}>
          Admin console
        </span>

        <nav className="flex flex-wrap items-center gap-1" aria-label="Admin navigation">
          {(
            [
              { id: 'dashboard', label: 'Dashboard' },
              { id: 'compose', label: 'Compose' },
              { id: 'announcements', label: 'Announcements' },
              { id: 'students', label: 'Students' },
            ] as { id: AdminTab; label: string }[]
          ).map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className="px-3 py-1.5 rounded font-semibold cursor-pointer whitespace-nowrap"
                style={{
                  fontSize: 'var(--font-xs)',
                  backgroundColor: active ? 'var(--color-pastel-blue)' : 'transparent',
                  color: 'var(--color-text)',
                }}
              >
                {t.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCSV}
            className="sah-btn-secondary cursor-pointer whitespace-nowrap"
          >
            Export CSV
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="sah-btn-secondary cursor-pointer whitespace-nowrap"
          >
            Log out
          </button>
        </div>
      </header>

      <main
        className="flex-1 p-4 sm:p-8 max-w-6xl w-full mx-auto"
        style={{ display: 'flex', flexDirection: 'column', gap: 'var(--density-section-gap)' }}
      >
        {feedbackBanner && (
          <div
            className="sah-card flex items-center justify-between gap-3"
            style={{
              backgroundColor: 'var(--color-pastel-blue)',
              fontSize: 'var(--font-xs)',
            }}
          >
            <span className="font-semibold">{feedbackBanner}</span>
            <button
              type="button"
              onClick={() => setFeedbackBanner('')}
              className="underline cursor-pointer"
            >
              Close
            </button>
          </div>
        )}

        {/* 1. DASHBOARD */}
        {activeTab === 'dashboard' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--density-section-gap)' }}>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sah-card">
                <div style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}>
                  Announcements
                </div>
                <div className="font-semibold tabular-nums mt-1" style={{ fontSize: 'var(--font-xl)' }}>
                  {announcements.length}
                </div>
              </div>
              <div className="sah-card">
                <div style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}>
                  Read rate
                </div>
                <div className="font-semibold tabular-nums mt-1" style={{ fontSize: 'var(--font-xl)' }}>
                  {avgReadRate}%
                </div>
              </div>
              <div className="sah-card">
                <div style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}>
                  Completion rate
                </div>
                <div className="font-semibold tabular-nums mt-1" style={{ fontSize: 'var(--font-xl)' }}>
                  {avgCompletionRate}%
                </div>
              </div>
            </div>

            <section style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              <div
                className="px-3.5 py-2 rounded flex items-center justify-between"
                style={{ backgroundColor: 'var(--color-pastel-blue)' }}
              >
                <h2 className="font-semibold" style={{ fontSize: 'var(--font-xs)' }}>
                  Needs attention
                </h2>
                <span className="tabular-nums" style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}>
                  {needingAttention.length}
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--density-item-gap)' }}>
                {needingAttention.map((item) => {
                  const reach = Math.max(1, item.reachCount ?? 140);
                  const donePct = Math.min(100, Math.round(((item.actedCount ?? 55) / reach) * 100));
                  return (
                    <div
                      key={item.id}
                      className="sah-card flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold truncate" style={{ fontSize: 'var(--font-sm)' }}>
                          {limitWords(item.subject, 5)}
                        </div>
                        <div
                          className="truncate mt-0.5 tabular-nums"
                          style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}
                        >
                          {item.extractedCourse} · Done {donePct}%
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <StatusDot status="soon" customLabel="Focus" />
                        <button
                          type="button"
                          onClick={() => handleSendReminder(item.id)}
                          className="sah-btn-secondary cursor-pointer whitespace-nowrap"
                        >
                          Send reminder
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* 2. COMPOSE */}
        {activeTab === 'compose' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 sah-card space-y-4">
              <h1 className="font-semibold" style={{ fontSize: 'var(--font-base)' }}>
                Compose
              </h1>

              {/* Raw email extractor */}
              <div
                className="p-3 rounded space-y-2"
                style={{
                  backgroundColor: 'var(--color-bg)',
                  border: '1px solid var(--color-border)',
                }}
              >
                <div className="flex items-center justify-between">
                  <label className="font-semibold" style={{ fontSize: 'var(--font-xs)' }} htmlFor="raw-paste">
                    Raw email
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setRawEmailPaste(
                        'Subject: Finance quiz\nSubmit Excel model by Oct 14.'
                      )
                    }
                    className="underline cursor-pointer"
                    style={{ fontSize: 'var(--font-xs)', color: 'var(--color-primary-btn)' }}
                  >
                    Sample text
                  </button>
                </div>
                <textarea
                  id="raw-paste"
                  rows={2}
                  value={rawEmailPaste}
                  onChange={(e) => setRawEmailPaste(e.target.value)}
                  placeholder="Paste email..."
                  className="sah-input w-full"
                />
                <button
                  type="button"
                  onClick={handleExtractFromRaw}
                  className="sah-btn-secondary cursor-pointer"
                >
                  Extract details
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block font-semibold mb-1" style={{ fontSize: 'var(--font-xs)' }} htmlFor="c-title">
                    Title
                  </label>
                  <input
                    id="c-title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Short title"
                    className="sah-input w-full"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block font-semibold mb-1" style={{ fontSize: 'var(--font-xs)' }} htmlFor="c-type">
                      Type
                    </label>
                    <select
                      id="c-type"
                      value={category}
                      onChange={(e) => setCategory(e.target.value as EmailCategory)}
                      className="sah-input w-full"
                    >
                      <option value="action_required">Action required</option>
                      <option value="events">Events</option>
                      <option value="notices">Notices</option>
                      <option value="general">General</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold mb-1" style={{ fontSize: 'var(--font-xs)' }} htmlFor="c-course">
                      Course
                    </label>
                    <select
                      id="c-course"
                      value={course}
                      onChange={(e) => setCourse(e.target.value as CourseName | 'University-wide')}
                      className="sah-input w-full"
                    >
                      {ALL_COURSES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                      <option value="University-wide">University-wide</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold mb-1" style={{ fontSize: 'var(--font-xs)' }} htmlFor="c-date">
                      Deadline
                    </label>
                    <input
                      id="c-date"
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="sah-input w-full tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-semibold mb-1" style={{ fontSize: 'var(--font-xs)' }} htmlFor="c-action">
                      Action
                    </label>
                    <input
                      id="c-action"
                      type="text"
                      value={actionText}
                      onChange={(e) => setActionText(e.target.value)}
                      placeholder="Short action"
                      className="sah-input w-full"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold mb-1" style={{ fontSize: 'var(--font-xs)' }} htmlFor="c-aud">
                      Audience
                    </label>
                    <select
                      id="c-aud"
                      value={audience}
                      onChange={(e) => setAudience(e.target.value as TargetAudience)}
                      className="sah-input w-full"
                    >
                      {AUDIENCE_OPTIONS.map((aud) => (
                        <option key={aud} value={aud}>
                          {aud}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-center">
                  <div>
                    <label className="block font-semibold mb-1" style={{ fontSize: 'var(--font-xs)' }} htmlFor="c-prio">
                      Priority
                    </label>
                    <select
                      id="c-prio"
                      value={priority}
                      onChange={(e) => setPriority(e.target.value as 'urgent' | 'soon')}
                      className="sah-input w-full"
                    >
                      <option value="soon">Due soon</option>
                      <option value="urgent">Overdue</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold mb-1" style={{ fontSize: 'var(--font-xs)' }} htmlFor="c-sched">
                      Schedule
                    </label>
                    <input
                      id="c-sched"
                      type="date"
                      value={scheduleDate}
                      onChange={(e) => setScheduleDate(e.target.value)}
                      className="sah-input w-full tabular-nums"
                    />
                  </div>

                  <label className="inline-flex items-center gap-2 pt-4 cursor-pointer" style={{ fontSize: 'var(--font-xs)' }}>
                    <input
                      type="checkbox"
                      checked={pinToTop}
                      onChange={(e) => setPinToTop(e.target.checked)}
                      className="rounded"
                    />
                    <span className="font-semibold">Pin to top</span>
                  </label>
                </div>

                <div>
                  <label className="block font-semibold mb-1" style={{ fontSize: 'var(--font-xs)' }} htmlFor="c-body">
                    Message
                  </label>
                  <textarea
                    id="c-body"
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Full email text..."
                    className="sah-input w-full"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => saveAnnouncementWithStatus('draft')}
                      className="sah-btn-secondary cursor-pointer"
                    >
                      Save draft
                    </button>
                    <button
                      type="button"
                      onClick={() => saveAnnouncementWithStatus('scheduled')}
                      className="sah-btn-secondary cursor-pointer"
                    >
                      Schedule
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowPreview((prev) => !prev)}
                      className="sah-btn-secondary cursor-pointer"
                    >
                      Preview
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => saveAnnouncementWithStatus('published')}
                    className="sah-btn-primary cursor-pointer"
                  >
                    Publish
                  </button>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 sah-card space-y-3">
              <div
                className="px-3.5 py-2 rounded flex items-center justify-between"
                style={{ backgroundColor: 'var(--color-pastel-blue)' }}
              >
                <h2 className="font-semibold" style={{ fontSize: 'var(--font-xs)' }}>
                  Preview
                </h2>
                <StatusDot
                  status={priority}
                  customLabel={priority === 'urgent' ? 'Overdue' : 'Due soon'}
                />
              </div>

              <div
                className="p-3.5 rounded space-y-1"
                style={{
                  backgroundColor: 'var(--color-bg)',
                  border: '1px solid var(--color-border)',
                }}
              >
                <div className="font-semibold truncate" style={{ fontSize: 'var(--font-sm)' }}>
                  {limitWords(title.trim() || 'Untitled', 5)}
                </div>
                <div className="truncate" style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}>
                  {course} · {formatDisplayDate(date)}
                </div>
              </div>

              {showPreview && (
                <div
                  className="p-3.5 rounded whitespace-pre-wrap"
                  style={{
                    backgroundColor: 'var(--color-surface)',
                    border: '1px solid var(--color-border)',
                    fontSize: 'var(--font-xs)',
                  }}
                >
                  {message.trim() || 'Empty message.'}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 3. ANNOUNCEMENTS LIST */}
        {activeTab === 'announcements' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            <div className="sah-card space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h1 className="font-semibold" style={{ fontSize: 'var(--font-base)' }}>
                  Announcements
                </h1>
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setShowAllAnnouncements(false);
                  }}
                  placeholder="Search..."
                  className="sah-input w-full sm:w-60"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'published', label: 'Published' },
                    { id: 'draft', label: 'Draft' },
                    { id: 'scheduled', label: 'Scheduled' },
                    { id: 'withdrawn', label: 'Withdrawn' },
                  ] as const
                ).map((st) => {
                  const active = statusFilter === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        setStatusFilter(st.id);
                        setShowAllAnnouncements(false);
                      }}
                      className="px-3 py-1 rounded font-semibold cursor-pointer"
                      style={{
                        fontSize: 'var(--font-xs)',
                        backgroundColor: active
                          ? 'var(--color-pastel-blue)'
                          : 'var(--color-surface)',
                        border: '1px solid var(--color-border)',
                        color: 'var(--color-text)',
                      }}
                    >
                      {st.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--density-item-gap)' }}>
              {visibleAnnouncements.map((item) => {
                const reach = Math.max(1, item.reachCount ?? 140);
                const donePct = Math.min(100, Math.round(((item.actedCount ?? 78) / reach) * 100));
                const menuOpen = openMenuId === item.id;

                return (
                  <div
                    key={item.id}
                    className="sah-card flex items-center justify-between gap-3 relative"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold truncate" style={{ fontSize: 'var(--font-sm)' }}>
                        {limitWords(item.subject, 5)}
                      </div>
                      <div
                        className="truncate mt-0.5 tabular-nums"
                        style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}
                      >
                        {item.extractedCourse} · Done {donePct}%
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleSendReminder(item.id)}
                        className="sah-btn-secondary cursor-pointer whitespace-nowrap"
                      >
                        Send reminder
                      </button>

                      {/* Secondary actions grouped behind "More" */}
                      <div className="relative" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => setOpenMenuId(menuOpen ? null : item.id)}
                          className="sah-btn-secondary cursor-pointer"
                        >
                          More
                        </button>

                        {menuOpen && (
                          <div
                            className="absolute right-0 mt-1 w-32 rounded py-1 z-30"
                            style={{
                              backgroundColor: 'var(--color-surface)',
                              border: '1px solid var(--color-border)',
                              fontSize: 'var(--font-xs)',
                            }}
                          >
                            <button
                              type="button"
                              onClick={() => handleEditAnnouncement(item)}
                              className="w-full text-left px-3 py-1.5 hover:bg-[var(--color-surface-subtle)] cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDuplicateAnnouncement(item)}
                              className="w-full text-left px-3 py-1.5 hover:bg-[var(--color-surface-subtle)] cursor-pointer"
                            >
                              Duplicate
                            </button>
                            <button
                              type="button"
                              onClick={() => handleUpdateLifecycle(item.id, 'withdrawn')}
                              className="w-full text-left px-3 py-1.5 hover:bg-[var(--color-surface-subtle)] cursor-pointer"
                            >
                              Withdraw
                            </button>
                            <button
                              type="button"
                              onClick={() => handleUpdateLifecycle(item.id, 'archived')}
                              className="w-full text-left px-3 py-1.5 hover:bg-[var(--color-surface-subtle)] cursor-pointer"
                            >
                              Archive
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {filteredAnnouncements.length > 5 && (
              <div>
                <button
                  type="button"
                  onClick={() => setShowAllAnnouncements((prev) => !prev)}
                  className="sah-btn-primary cursor-pointer"
                >
                  {showAllAnnouncements ? 'Show less' : 'View all'}
                </button>
              </div>
            )}
          </div>
        )}

        {/* 4. STUDENTS */}
        {activeTab === 'students' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            <div className="sah-card flex flex-wrap items-center justify-between gap-3">
              <h1 className="font-semibold" style={{ fontSize: 'var(--font-base)' }}>
                Students
              </h1>

              <div className="flex flex-wrap items-center gap-1.5">
                {(['All', ...ALL_COURSES] as const).map((c) => {
                  const active = selectedCourseFilter === c;
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setSelectedCourseFilter(c)}
                      className="px-2.5 py-1 rounded font-semibold cursor-pointer whitespace-nowrap"
                      style={{
                        fontSize: 'var(--font-xs)',
                        backgroundColor: active
                          ? 'var(--color-pastel-blue)'
                          : 'var(--color-surface)',
                        border: '1px solid var(--color-border)',
                        color: 'var(--color-text)',
                      }}
                    >
                      {c}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="sah-card p-0 overflow-x-auto">
              <table className="w-full text-left border-collapse" style={{ fontSize: 'var(--font-sm)' }}>
                <thead>
                  <tr
                    style={{
                      borderBottom: '1px solid var(--color-border)',
                      color: 'var(--color-muted)',
                      fontSize: 'var(--font-xs)',
                    }}
                  >
                    <th className="py-2.5 px-4 font-semibold">Student</th>
                    <th className="py-2.5 px-4 font-semibold">Program</th>
                    <th className="py-2.5 px-4 font-semibold">Year</th>
                    <th className="py-2.5 px-4 font-semibold text-right">On-time</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.map((stu) => {
                    const courseObj =
                      selectedCourseFilter === 'All'
                        ? null
                        : stu.courses.find((c) => c.course === selectedCourseFilter);
                    const onTime = courseObj
                      ? courseObj.onTimeRate
                      : Math.round(
                          stu.courses.reduce((acc, c) => acc + c.onTimeRate, 0) /
                            Math.max(1, stu.courses.length)
                        );
                    return (
                      <tr
                        key={stu.id}
                        style={{ borderBottom: '1px solid var(--color-border)' }}
                      >
                        <td className="py-2.5 px-4 font-semibold">{stu.name}</td>
                        <td className="py-2.5 px-4">{stu.program}</td>
                        <td className="py-2.5 px-4">{stu.year}</td>
                        <td className="py-2.5 px-4 text-right tabular-nums">{onTime}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
