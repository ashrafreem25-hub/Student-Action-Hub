import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import {
  applySettingsToDocument,
  getAllAnnouncements,
  getReadEmailIds,
  getSessionEmail,
  getStoredAccounts,
  getStudentTasks,
  getUserSettings,
  isEmailTargetedToStudent,
  markEmailAsRead,
  saveStudentTasks,
  saveUserSettings,
  setSessionEmail,
} from './storage';
import {
  ALL_COURSES,
  CourseName,
  CourseRecord,
  DEFAULT_USER_SETTINGS,
  StudentAccount,
  StudentTask,
  UniversityEmail,
  UserSettings,
} from './types';
import { AuthScreens } from './components/AuthScreens';
import { HomeView } from './components/HomeView';
import { InboxView } from './components/InboxView';
import { TasksView } from './components/TasksView';
import { StudentGuideView } from './components/StudentGuideView';
import { ProfileView } from './components/ProfileView';
import { SettingsView } from './components/SettingsView';
import { AboutView } from './components/AboutView';
import { AdminView } from './components/AdminView';
import { DetailSidePanel } from './components/DetailSidePanel';
import { CourseSidePanel } from './components/CourseSidePanel';

type NavTab = 'home' | 'inbox' | 'tasks' | 'guide' | 'about' | 'settings' | 'profile';

const NAV_ITEMS: { id: Exclude<NavTab, 'profile'>; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'inbox', label: 'Inbox' },
  { id: 'tasks', label: 'Tasks' },
  { id: 'guide', label: 'Student guide' },
  { id: 'about', label: 'About us' },
  { id: 'settings', label: 'Settings' },
];

export default function App() {
  const [currentUser, setCurrentUser] = useState<StudentAccount | null>(null);
  const [activeNav, setActiveNav] = useState<NavTab>('home');
  const [tasks, setTasks] = useState<StudentTask[]>([]);
  const [allAnnouncements, setAllAnnouncements] = useState<UniversityEmail[]>(() =>
    getAllAnnouncements()
  );
  const [readEmailIds, setReadEmailIds] = useState<string[]>([]);
  const [userSettings, setUserSettings] = useState<UserSettings>(DEFAULT_USER_SETTINGS);
  const [globalSearch, setGlobalSearch] = useState('');
  const [tasksCourseFilter, setTasksCourseFilter] = useState<CourseName | null>(null);
  const [initialAiPrompt, setInitialAiPrompt] = useState<string | null>(null);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);

  // Side panel state (task, email, or course card)
  const [selectedEmail, setSelectedEmail] = useState<UniversityEmail | null>(null);
  const [selectedTask, setSelectedTask] = useState<StudentTask | null>(null);
  const [selectedCourse, setSelectedCourse] = useState<CourseRecord | null>(null);

  useEffect(() => {
    if (!profileMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [profileMenuOpen]);

  useEffect(() => {
    const savedEmail = getSessionEmail();
    if (savedEmail) {
      const accounts = getStoredAccounts();
      const found = accounts.find(
        (a) => a.email.toLowerCase() === savedEmail.toLowerCase()
      );
      if (found) {
        const loadedSettings = getUserSettings(found.email);
        setUserSettings(loadedSettings);
        applySettingsToDocument(loadedSettings);
        setCurrentUser(found);
        setTasks(getStudentTasks(found));
        setReadEmailIds(getReadEmailIds(found.email));
      } else {
        applySettingsToDocument(DEFAULT_USER_SETTINGS);
      }
    } else {
      applySettingsToDocument(DEFAULT_USER_SETTINGS);
    }
  }, []);

  useEffect(() => {
    applySettingsToDocument(userSettings);
    if (userSettings.themeMode !== 'system') return;

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const listener = () => applySettingsToDocument(userSettings);
    mediaQuery.addEventListener('change', listener);
    return () => mediaQuery.removeEventListener('change', listener);
  }, [userSettings]);

  const handleLoginSuccess = (account: StudentAccount, rememberMe: boolean) => {
    const loadedSettings = getUserSettings(account.email);
    setUserSettings(loadedSettings);
    applySettingsToDocument(loadedSettings);
    setAllAnnouncements(getAllAnnouncements());
    setCurrentUser(account);
    setTasks(getStudentTasks(account));
    setReadEmailIds(getReadEmailIds(account.email));
    setActiveNav('home');
    if (rememberMe) {
      setSessionEmail(account.email);
    } else {
      setSessionEmail(null);
    }
  };

  const handleLogout = () => {
    setSessionEmail(null);
    setCurrentUser(null);
    setProfileMenuOpen(false);
    setSelectedEmail(null);
    setSelectedTask(null);
    setSelectedCourse(null);
    setTasksCourseFilter(null);
    setInitialAiPrompt(null);
    setUserSettings(DEFAULT_USER_SETTINGS);
    applySettingsToDocument(DEFAULT_USER_SETTINGS);
  };

  const handleUpdateSettings = (next: UserSettings) => {
    setUserSettings(next);
    applySettingsToDocument(next);
    if (currentUser) {
      saveUserSettings(currentUser.email, next);
    }
  };

  const handleResetSettings = () => {
    setUserSettings(DEFAULT_USER_SETTINGS);
    applySettingsToDocument(DEFAULT_USER_SETTINGS);
    if (currentUser) {
      saveUserSettings(currentUser.email, DEFAULT_USER_SETTINGS);
    }
  };

  if (!currentUser) {
    return <AuthScreens onLoginSuccess={handleLoginSuccess} />;
  }

  // Admin sees only the admin area
  if (currentUser.role === 'admin' || currentUser.email.toLowerCase() === 'admin@university.edu') {
    return (
      <AdminView
        announcements={allAnnouncements}
        onAnnouncementsChange={(updated) => setAllAnnouncements(updated)}
        onLogout={handleLogout}
      />
    );
  }

  const studentEmails = allAnnouncements.filter((e) =>
    isEmailTargetedToStudent(e, currentUser)
  );
  const upcomingEvents = studentEmails.filter((e) => e.category === 'events');

  const recordEmailOpened = (emailId?: string) => {
    if (!emailId) return;
    const updatedReads = markEmailAsRead(currentUser.email, emailId);
    setReadEmailIds(updatedReads);
  };

  const handleSelectEmail = (email: UniversityEmail) => {
    recordEmailOpened(email.id);
    const linkedTask = tasks.find((t) => t.emailId === email.id) || null;
    setSelectedCourse(null);
    setSelectedEmail(email);
    setSelectedTask(linkedTask);
  };

  const handleSelectTask = (task: StudentTask) => {
    if (task.emailId) {
      recordEmailOpened(task.emailId);
    }
    const linkedEmail = task.emailId
      ? allAnnouncements.find((e) => e.id === task.emailId) || null
      : null;
    setSelectedCourse(null);
    setSelectedTask(task);
    setSelectedEmail(linkedEmail);
  };

  const handleSelectCourse = (courseRecord: CourseRecord) => {
    setSelectedEmail(null);
    setSelectedTask(null);
    setSelectedCourse(courseRecord);
  };

  const handleToggleComplete = (emailId?: string, taskId?: string) => {
    const updated = [...tasks];
    const idx = updated.findIndex(
      (t) => (taskId && t.id === taskId) || (emailId && t.emailId === emailId)
    );

    if (idx !== -1) {
      const existing = updated[idx];
      const currentStatus = existing.status;
      const emailRef = allAnnouncements.find((e) => e.id === existing.emailId);
      const fallbackStatus = emailRef ? emailRef.priority : 'soon';
      if (currentStatus === 'done') {
        const restoredOverdue = Boolean(
          existing.wasOverdue ??
            emailRef?.isOverdue ??
            existing.dueDate.toLowerCase().includes('overdue')
        );
        updated[idx] = {
          ...existing,
          status: restoredOverdue ? 'urgent' : fallbackStatus,
          isOverdue: restoredOverdue,
        };
      } else {
        const wasOverdue = Boolean(
          existing.isOverdue ||
            existing.wasOverdue ||
            existing.dueDate.toLowerCase().includes('overdue')
        );
        updated[idx] = {
          ...existing,
          status: 'done',
          isOverdue: false,
          wasOverdue,
        };
      }
      if (selectedTask?.id === updated[idx].id) {
        setSelectedTask(updated[idx]);
      }
    } else if (emailId) {
      const emailObj = allAnnouncements.find((e) => e.id === emailId);
      if (emailObj) {
        const newTask: StudentTask = {
          id: `task-${emailObj.id}`,
          emailId: emailObj.id,
          title: emailObj.subject,
          course: emailObj.extractedCourse,
          dueDate: emailObj.extractedDeadline || 'Completed',
          isoDate: emailObj.isoDate || '2026-10-10',
          actionDetail: emailObj.extractedAction,
          status: 'done',
          isOverdue: false,
          wasOverdue: Boolean(emailObj.isOverdue),
        };
        updated.unshift(newTask);
        setSelectedTask(newTask);
      }
    }

    setTasks(updated);
    saveStudentTasks(currentUser.email, updated);
  };

  const handleSetReminder = (emailId?: string, taskId?: string) => {
    const updated = [...tasks];
    const idx = updated.findIndex(
      (t) => (taskId && t.id === taskId) || (emailId && t.emailId === emailId)
    );

    if (idx !== -1) {
      updated[idx] = {
        ...updated[idx],
        reminderSet: !updated[idx].reminderSet,
      };
      if (selectedTask?.id === updated[idx].id) {
        setSelectedTask(updated[idx]);
      }
    } else if (emailId) {
      const emailObj = allAnnouncements.find((e) => e.id === emailId);
      if (emailObj) {
        const newTask: StudentTask = {
          id: `task-${emailObj.id}`,
          emailId: emailObj.id,
          title: emailObj.subject,
          course: emailObj.extractedCourse,
          dueDate: emailObj.extractedDeadline || 'Upcoming',
          isoDate: emailObj.isoDate || '2026-10-10',
          actionDetail: emailObj.extractedAction,
          status: emailObj.priority,
          reminderSet: true,
        };
        updated.unshift(newTask);
        setSelectedTask(newTask);
      }
    }

    setTasks(updated);
    saveStudentTasks(currentUser.email, updated);
  };

  const parseDraftIsoDate = (dueDateStr: string): string => {
    const trimmed = dueDateStr.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
    const months: Record<string, string> = {
      jan: '01',
      feb: '02',
      mar: '03',
      apr: '04',
      may: '05',
      jun: '06',
      jul: '07',
      aug: '08',
      sep: '09',
      oct: '10',
      nov: '11',
      dec: '12',
    };
    const match = trimmed.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+(\d{1,2})\b/i);
    if (match) {
      const mon = months[match[1].toLowerCase()];
      const day = String(Math.min(31, Math.max(1, parseInt(match[2], 10)))).padStart(2, '0');
      return `2026-${mon}-${day}`;
    }
    return '2026-10-14';
  };

  const handleAddDraftTasks = (
    draftItems: {
      title: string;
      course: string;
      dueDate: string;
      actionDetail: string;
      sourceEmailId?: string;
    }[]
  ) => {
    const newTasks: StudentTask[] = draftItems.map((item, i) => {
      const validCourse = ALL_COURSES.includes(item.course as CourseName)
        ? (item.course as CourseName)
        : 'University-wide';
      const linkedEmail = item.sourceEmailId
        ? allAnnouncements.find((e) => e.id === item.sourceEmailId)
        : undefined;
      return {
        id: `draft-${Date.now()}-${i}`,
        emailId: linkedEmail?.id,
        title: item.title,
        course: validCourse,
        dueDate: item.dueDate,
        isoDate: linkedEmail?.isoDate || parseDraftIsoDate(item.dueDate),
        actionDetail: item.actionDetail,
        status: 'soon',
      };
    });

    const updated = [...newTasks, ...tasks];
    setTasks(updated);
    saveStudentTasks(currentUser.email, updated);
  };

  const handleAddManualTask = (newTaskInput: {
    title: string;
    course: CourseName | 'University-wide';
    dueDate: string;
    isoDate: string;
    actionDetail: string;
    priority: 'urgent' | 'soon';
  }) => {
    const isOverdue = newTaskInput.priority === 'urgent';
    const manualTask: StudentTask = {
      id: `manual-${Date.now()}`,
      title: newTaskInput.title,
      course: newTaskInput.course,
      dueDate: newTaskInput.dueDate,
      isoDate: newTaskInput.isoDate,
      actionDetail: newTaskInput.actionDetail,
      status: newTaskInput.priority,
      isOverdue,
      wasOverdue: isOverdue,
      isManual: true,
      reminderSet: false,
    };

    const updated = [manualTask, ...tasks];
    setTasks(updated);
    saveStudentTasks(currentUser.email, updated);
  };

  // Determine current completion & reminder state for the open task/email side panel
  const activeTaskRecord =
    selectedTask ||
    (selectedEmail ? tasks.find((t) => t.emailId === selectedEmail.id) || null : null);
  const isPanelItemCompleted = activeTaskRecord?.status === 'done';
  const isPanelItemReminded = Boolean(activeTaskRecord?.reminderSet);

  const isSidebarLayout = userSettings.navLayout === 'sidebar';

  return (
    <div
      className="min-h-screen flex flex-col md:flex-row"
      style={{ backgroundColor: 'var(--color-bg)', color: 'var(--color-text)' }}
    >
      {/* Left Sidebar on Desktop/Tablet */}
      {isSidebarLayout && (
        <aside
          className="hidden md:flex md:w-60 md:flex-col md:shrink-0"
          style={{
            backgroundColor: 'var(--color-surface)',
            borderRight: '1px solid var(--color-border)',
          }}
        >
          <div
            className="h-14 px-5 flex items-center"
            style={{ borderBottom: '1px solid var(--color-border)' }}
          >
            <span
              className="font-semibold tracking-tight"
              style={{ fontSize: 'var(--font-sm)', color: 'var(--color-text)' }}
            >
              Student Action Hub
            </span>
          </div>

          <nav className="p-3 space-y-1 flex-1" aria-label="Main navigation">
            {NAV_ITEMS.map((item) => {
              const active = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveNav(item.id)}
                  className="w-full text-left px-3.5 py-2 rounded transition-colors cursor-pointer whitespace-nowrap flex items-center justify-between"
                  style={{
                    fontSize: 'var(--font-xs)',
                    backgroundColor: active ? 'var(--color-pastel-blue)' : 'transparent',
                    color: 'var(--color-text)',
                    fontWeight: active ? 600 : 400,
                  }}
                >
                  <span>{item.label}</span>
                  {item.id === 'inbox' && (
                    <span
                      className="tabular-nums"
                      style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}
                    >
                      {studentEmails.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div
            className="p-4 space-y-0.5"
            style={{
              borderTop: '1px solid var(--color-border)',
              fontSize: 'var(--font-xs)',
            }}
          >
            <div className="font-semibold truncate">{currentUser.name}</div>
            <div className="truncate" style={{ color: 'var(--color-muted)' }}>
              {currentUser.email}
            </div>
          </div>
        </aside>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 pb-16 md:pb-0">
        {/* Top Bar */}
        <header
          className="min-h-14 px-4 sm:px-8 py-2 flex flex-wrap items-center justify-between gap-4 shrink-0"
          style={{
            backgroundColor: 'var(--color-surface)',
            borderBottom: '1px solid var(--color-border)',
          }}
        >
          <div className="flex items-center gap-4 flex-1 min-w-[220px] max-w-md">
            <span
              className={`${isSidebarLayout ? 'md:hidden' : ''} font-semibold whitespace-nowrap`}
              style={{ fontSize: 'var(--font-sm)' }}
            >
              Student Action Hub
            </span>

            <div className="relative flex-1">
              <Search
                className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                style={{ color: 'var(--color-muted)' }}
              />
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => {
                  setGlobalSearch(e.target.value);
                  if (e.target.value.trim() && activeNav !== 'inbox') {
                    setActiveNav('inbox');
                  }
                }}
                placeholder="Search..."
                className="w-full pl-8 pr-3 py-1.5 rounded"
                style={{
                  fontSize: 'var(--font-xs)',
                  border: '1px solid var(--color-border)',
                  backgroundColor: 'var(--color-bg)',
                  color: 'var(--color-text)',
                }}
              />
            </div>
          </div>

          {!isSidebarLayout && (
            <nav className="hidden md:flex items-center gap-1" aria-label="Top bar navigation">
              {NAV_ITEMS.map((item) => {
                const active = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveNav(item.id)}
                    className="px-3 py-1.5 rounded transition-colors cursor-pointer whitespace-nowrap"
                    style={{
                      fontSize: 'var(--font-xs)',
                      backgroundColor: active ? 'var(--color-pastel-blue)' : 'transparent',
                      color: 'var(--color-text)',
                      fontWeight: active ? 600 : 400,
                    }}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>
          )}

          <div className="relative" ref={profileMenuRef}>
            <button
              type="button"
              onClick={() => setProfileMenuOpen((prev) => !prev)}
              aria-expanded={profileMenuOpen}
              className="sah-btn-secondary flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <span>{currentUser.name}</span>
              <ChevronDown className="w-3.5 h-3.5" style={{ color: 'var(--color-muted)' }} />
            </button>

            {profileMenuOpen && (
              <div
                className="absolute right-0 mt-1.5 w-44 rounded-md py-1 z-30"
                style={{
                  backgroundColor: 'var(--color-surface)',
                  border: '1px solid var(--color-border)',
                  fontSize: 'var(--font-xs)',
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setActiveNav('profile');
                    setProfileMenuOpen(false);
                  }}
                  className="w-full text-left px-3.5 py-2 cursor-pointer"
                  style={{
                    backgroundColor:
                      activeNav === 'profile' ? 'var(--color-pastel-blue)' : 'transparent',
                    color: 'var(--color-text)',
                  }}
                >
                  Profile
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveNav('settings');
                    setProfileMenuOpen(false);
                  }}
                  className="w-full text-left px-3.5 py-2 cursor-pointer"
                  style={{
                    backgroundColor:
                      activeNav === 'settings' ? 'var(--color-pastel-blue)' : 'transparent',
                    color: 'var(--color-text)',
                  }}
                >
                  Settings
                </button>
                <div
                  className="my-1"
                  style={{ borderTop: '1px solid var(--color-border)' }}
                />
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full text-left px-3.5 py-2 font-semibold cursor-pointer"
                  style={{ color: 'var(--color-urgent)' }}
                >
                  Log out
                </button>
              </div>
            )}
          </div>
        </header>

        {/* Main Viewport */}
        <main
          className="flex-1 max-w-6xl w-full mx-auto"
          style={{ padding: 'var(--density-section-gap)' }}
        >
          {activeNav === 'home' && (
            <HomeView
              student={currentUser}
              tasks={tasks}
              events={upcomingEvents}
              onSelectTask={handleSelectTask}
              onSelectEmail={handleSelectEmail}
              onToggleComplete={handleToggleComplete}
              onNavigateInbox={() => setActiveNav('inbox')}
              onNavigateTasks={() => setActiveNav('tasks')}
            />
          )}

          {activeNav === 'inbox' && (
            <InboxView
              student={currentUser}
              emails={studentEmails}
              tasks={tasks}
              globalSearch={globalSearch}
              initialAiPrompt={initialAiPrompt}
              onInitialAiPromptHandled={() => setInitialAiPrompt(null)}
              onSelectEmail={handleSelectEmail}
              onAddDraftTasks={handleAddDraftTasks}
            />
          )}

          {activeNav === 'tasks' && (
            <TasksView
              student={currentUser}
              tasks={tasks}
              courseFilter={tasksCourseFilter}
              onClearCourseFilter={() => setTasksCourseFilter(null)}
              onSelectTask={handleSelectTask}
              onToggleComplete={handleToggleComplete}
              onSetReminder={handleSetReminder}
              onAddManualTask={handleAddManualTask}
            />
          )}

          {activeNav === 'guide' && (
            <StudentGuideView
              student={currentUser}
              tasks={tasks}
              onSelectTask={handleSelectTask}
              onSelectCourse={handleSelectCourse}
            />
          )}

          {activeNav === 'profile' && (
            <ProfileView
              student={currentUser}
              tasks={tasks}
              onSelectTask={handleSelectTask}
              onSelectCourse={handleSelectCourse}
            />
          )}

          {activeNav === 'settings' && (
            <SettingsView
              settings={userSettings}
              onUpdateSettings={handleUpdateSettings}
              onResetSettings={handleResetSettings}
            />
          )}

          {activeNav === 'about' && <AboutView />}
        </main>
      </div>

      {/* Bottom Tabs on Phones */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-20 flex items-center justify-around px-1 py-1.5"
        style={{
          backgroundColor: 'var(--color-surface)',
          borderTop: '1px solid var(--color-border)',
        }}
        aria-label="Mobile bottom navigation"
      >
        {NAV_ITEMS.map((item) => {
          const active = activeNav === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveNav(item.id)}
              className="px-2 py-1.5 rounded whitespace-nowrap truncate cursor-pointer"
              style={{
                fontSize: 'var(--font-xs)',
                backgroundColor: active ? 'var(--color-pastel-blue)' : 'transparent',
                color: 'var(--color-text)',
                fontWeight: active ? 600 : 400,
              }}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Course Side Panel (when a Course card is clicked) */}
      {selectedCourse && (
        <CourseSidePanel
          courseRecord={selectedCourse}
          student={currentUser}
          allTasks={tasks}
          allEmails={studentEmails}
          readEmailIds={readEmailIds}
          onClose={() => setSelectedCourse(null)}
          onSelectTask={(task) => {
            setSelectedCourse(null);
            handleSelectTask(task);
          }}
          onViewAllCourseTasks={(course) => {
            setSelectedCourse(null);
            setTasksCourseFilter(course);
            setActiveNav('tasks');
          }}
          onOpenEmailInInbox={(email) => {
            setSelectedCourse(null);
            setGlobalSearch(email.extractedCourse === 'University-wide' ? '' : email.extractedCourse);
            setActiveNav('inbox');
            handleSelectEmail(email);
          }}
          onOpenCourseEmails={(course) => {
            setSelectedCourse(null);
            setGlobalSearch(course);
            setActiveNav('inbox');
          }}
          onAskAiAboutCourse={(course) => {
            setSelectedCourse(null);
            setGlobalSearch(course);
            setInitialAiPrompt(`Help me plan my next steps for ${course}`);
            setActiveNav('inbox');
          }}
        />
      )}

      {/* Existing Task / Email Side Panel */}
      {(selectedEmail || selectedTask) && (
        <DetailSidePanel
          email={selectedEmail}
          task={selectedTask}
          courseRecord={null}
          student={currentUser}
          allTasks={tasks}
          allEmails={studentEmails}
          onClose={() => {
            setSelectedEmail(null);
            setSelectedTask(null);
          }}
          onToggleComplete={handleToggleComplete}
          onSetReminder={handleSetReminder}
          onOpenInInbox={(courseOrQuery) => {
            setSelectedEmail(null);
            setSelectedTask(null);
            if (courseOrQuery) {
              setGlobalSearch(courseOrQuery);
            }
            setActiveNav('inbox');
          }}
          onAddDraftTasks={handleAddDraftTasks}
          isCompleted={isPanelItemCompleted}
          hasReminder={isPanelItemReminded}
        />
      )}
    </div>
  );
}
