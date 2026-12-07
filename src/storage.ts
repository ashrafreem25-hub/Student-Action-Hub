import { INITIAL_ACCOUNTS, UNIVERSITY_EMAILS } from './data';
import {
  ChatMessage,
  DEFAULT_USER_SETTINGS,
  PaletteName,
  StudentAccount,
  StudentTask,
  UniversityEmail,
  UserSettings,
} from './types';

const ACCOUNTS_KEY = 'sah_accounts_v5';
const SESSION_KEY = 'sah_session_v5';
const TASKS_PREFIX = 'sah_tasks_v5_';
const SETTINGS_PREFIX = 'sah_settings_v5_';
const ADMIN_EMAILS_KEY = 'sah_admin_emails_v5';
const CHAT_PREFIX = 'sah_chat_v5_';
const READ_EMAILS_PREFIX = 'sah_read_emails_v5_';

export function getReadEmailIds(email: string): string[] {
  const key = `${READ_EMAILS_PREFIX}${email.toLowerCase()}`;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as string[]) : [];
  } catch {
    return [];
  }
}

export function markEmailAsRead(studentEmail: string, emailId: string): string[] {
  const existing = getReadEmailIds(studentEmail);
  if (existing.includes(emailId)) return existing;
  const updated = [...existing, emailId];
  const key = `${READ_EMAILS_PREFIX}${studentEmail.toLowerCase()}`;
  try {
    localStorage.setItem(key, JSON.stringify(updated));
  } catch {
    // ignore
  }
  return updated;
}

export function getStudentChatMessages(email: string): ChatMessage[] {
  const key = `${CHAT_PREFIX}${email.toLowerCase()}`;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ChatMessage[]) : [];
  } catch {
    return [];
  }
}

export function saveStudentChatMessages(email: string, messages: ChatMessage[]): void {
  const key = `${CHAT_PREFIX}${email.toLowerCase()}`;
  try {
    localStorage.setItem(key, JSON.stringify(messages));
  } catch {
    // ignore
  }
}

export function getStoredAccounts(): StudentAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) {
      localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(INITIAL_ACCOUNTS));
      return INITIAL_ACCOUNTS;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return INITIAL_ACCOUNTS;
    }
    const accounts = parsed as StudentAccount[];
    if (!accounts.some((a) => a.email.toLowerCase() === 'admin@university.edu')) {
      const merged = [...accounts, INITIAL_ACCOUNTS.find((a) => a.role === 'admin')!];
      localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(merged));
      return merged;
    }
    return accounts;
  } catch {
    return INITIAL_ACCOUNTS;
  }
}

export function saveAccount(newAccount: StudentAccount): void {
  const existing = getStoredAccounts();
  const updated = [
    ...existing.filter((a) => a.email.toLowerCase() !== newAccount.email.toLowerCase()),
    newAccount,
  ];
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(updated));
}

export function updateAccountPassword(email: string, newPassword: string): boolean {
  const existing = getStoredAccounts();
  const idx = existing.findIndex((a) => a.email.toLowerCase() === email.toLowerCase());
  if (idx === -1) return false;
  existing[idx].password = newPassword;
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(existing));
  return true;
}

export function getSessionEmail(): string | null {
  try {
    return localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

export function setSessionEmail(email: string | null): void {
  try {
    if (email) {
      localStorage.setItem(SESSION_KEY, email);
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

function seedManagedAnnouncements(): UniversityEmail[] {
  return UNIVERSITY_EMAILS.map((e, i) => {
    const reach = e.reachCount ?? 140;
    const acted = e.actedCount ?? 85;
    const read = Math.min(reach, Math.max(acted + 18, Math.round(reach * 0.84)));
    return {
      ...e,
      adminStatus: 'published',
      pinned: i === 0,
      reachCount: reach,
      readCount: read,
      actedCount: acted,
      remindersSent: 0,
    };
  });
}

export function getAllAnnouncements(): UniversityEmail[] {
  try {
    const raw = localStorage.getItem(ADMIN_EMAILS_KEY);
    if (!raw) {
      const seeded = seedManagedAnnouncements();
      localStorage.setItem(ADMIN_EMAILS_KEY, JSON.stringify(seeded));
      return seeded;
    }
    return JSON.parse(raw) as UniversityEmail[];
  } catch {
    return seedManagedAnnouncements();
  }
}

export function saveAllAnnouncements(list: UniversityEmail[]): void {
  try {
    localStorage.setItem(ADMIN_EMAILS_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
}

export function isEmailTargetedToStudent(
  email: UniversityEmail,
  student: StudentAccount
): boolean {
  if (student.role === 'admin') return true;
  // Students only see published announcements
  if (email.adminStatus && email.adminStatus !== 'published') return false;

  const enrolledCourses = new Set(student.courses.map((c) => c.course));

  if (email.audience && email.audience !== 'All Students') {
    if (
      email.audience === 'Year 1' ||
      email.audience === 'Year 2' ||
      email.audience === 'Year 3' ||
      email.audience === 'Year 4'
    ) {
      if (student.year !== email.audience) return false;
    } else if (
      email.audience === 'BSc Business Information Systems' ||
      email.audience === 'BSc Information Systems & Management' ||
      email.audience === 'BBA Digital Enterprise & Analytics'
    ) {
      if (student.program !== email.audience) return false;
    } else if (email.audience === 'Enrolled in Course') {
      if (
        email.extractedCourse !== 'University-wide' &&
        !enrolledCourses.has(email.extractedCourse)
      ) {
        return false;
      }
    }
  } else if (
    email.extractedCourse !== 'University-wide' &&
    !email.createdByAdmin &&
    email.category === 'action_required'
  ) {
    if (!enrolledCourses.has(email.extractedCourse)) return false;
  }

  return true;
}

export function buildInitialTasksForStudent(student: StudentAccount): StudentTask[] {
  const allEmails = getAllAnnouncements();
  const actionEmails = allEmails.filter(
    (e) =>
      (e.category === 'action_required' || (e.createdByAdmin && e.extractedDeadline)) &&
      isEmailTargetedToStudent(e, student)
  );

  return actionEmails.map((email, index) => {
    let status: 'urgent' | 'soon' | 'done' = email.priority;
    let isOverdue = Boolean(email.isOverdue);

    if (student.email === 'sara@university.edu') {
      if (index < 6 || email.isOverdue) {
        status = 'done';
        isOverdue = false;
      } else if (email.priority === 'urgent') {
        status = 'soon';
      }
    } else if (student.email === 'omar@university.edu') {
      if (index === 9) {
        status = 'done';
        isOverdue = false;
      } else if (index < 6 || email.isOverdue) {
        status = 'urgent';
        if (index < 5) isOverdue = true;
      }
    } else if (student.email === 'lina@university.edu') {
      if (email.extractedCourse === 'BIS' || email.extractedCourse === 'Marketing') {
        if (email.isOverdue || index < 8) {
          status = 'done';
          isOverdue = false;
        }
      } else if (email.extractedCourse === 'Finance' || email.extractedCourse === 'Statistics') {
        status = 'urgent';
        if (
          email.id === 'em-02' ||
          email.id === 'em-08' ||
          email.id === 'em-03' ||
          email.id === 'em-10'
        ) {
          isOverdue = true;
        }
      }
    }

    return {
      id: `task-${email.id}`,
      emailId: email.id,
      title: email.subject,
      course: email.extractedCourse,
      dueDate: email.extractedDeadline || 'Check announcement',
      isoDate: email.isoDate || '2026-10-10',
      actionDetail: email.extractedAction,
      status,
      isOverdue: status === 'done' ? false : isOverdue,
      wasOverdue: isOverdue,
      reminderSet: false,
    };
  });
}

export function getStudentTasks(student: StudentAccount): StudentTask[] {
  if (student.role === 'admin') return [];
  const key = `${TASKS_PREFIX}${student.email.toLowerCase()}`;
  try {
    const raw = localStorage.getItem(key);
    let tasks: StudentTask[];
    if (!raw) {
      tasks = buildInitialTasksForStudent(student);
      localStorage.setItem(key, JSON.stringify(tasks));
    } else {
      tasks = JSON.parse(raw) as StudentTask[];
    }

    const allAnnouncements = getAllAnnouncements();
    const adminById = new Map(
      allAnnouncements.filter((e) => e.createdByAdmin).map((e) => [e.id, e])
    );

    let changed = false;

    // Remove admin-created tasks whose announcement was withdrawn/archived/untargeted
    const syncedTasks = tasks.filter((t) => {
      if (!t.emailId) return true;
      const adminAnn = adminById.get(t.emailId);
      if (!adminAnn) return true;
      const stillVisible =
        adminAnn.adminStatus === 'published' && isEmailTargetedToStudent(adminAnn, student);
      if (!stillVisible) {
        changed = true;
      }
      return stillVisible;
    });

    // Update existing or add newly published admin announcements
    const publishedAdminEmails = allAnnouncements.filter(
      (e) =>
        e.createdByAdmin &&
        e.adminStatus === 'published' &&
        isEmailTargetedToStudent(e, student)
    );

    for (const ce of publishedAdminEmails) {
      const existingIdx = syncedTasks.findIndex((t) => t.emailId === ce.id);
      if (existingIdx === -1) {
        if (ce.category === 'action_required' || ce.extractedDeadline) {
          syncedTasks.unshift({
            id: `task-${ce.id}`,
            emailId: ce.id,
            title: ce.subject,
            course: ce.extractedCourse,
            dueDate: ce.extractedDeadline || 'Upcoming',
            isoDate: ce.isoDate || '2026-10-15',
            actionDetail: ce.extractedAction,
            status: ce.priority,
            isOverdue: Boolean(ce.isOverdue),
            wasOverdue: Boolean(ce.isOverdue),
            reminderSet: false,
          });
          changed = true;
        }
      } else {
        const cur = syncedTasks[existingIdx];
        const nextDue = ce.extractedDeadline || 'Upcoming';
        const nextIso = ce.isoDate || '2026-10-15';
        if (
          cur.title !== ce.subject ||
          cur.course !== ce.extractedCourse ||
          cur.dueDate !== nextDue ||
          cur.isoDate !== nextIso ||
          cur.actionDetail !== ce.extractedAction
        ) {
          syncedTasks[existingIdx] = {
            ...cur,
            title: ce.subject,
            course: ce.extractedCourse,
            dueDate: nextDue,
            isoDate: nextIso,
            actionDetail: ce.extractedAction,
          };
          changed = true;
        }
      }
    }

    if (changed) {
      localStorage.setItem(key, JSON.stringify(syncedTasks));
    }
    return syncedTasks;
  } catch {
    return buildInitialTasksForStudent(student);
  }
}

export function saveStudentTasks(email: string, tasks: StudentTask[]): void {
  const key = `${TASKS_PREFIX}${email.toLowerCase()}`;
  try {
    localStorage.setItem(key, JSON.stringify(tasks));
  } catch {
    // ignore
  }
}

export function getUserSettings(email: string): UserSettings {
  const key = `${SETTINGS_PREFIX}${email.toLowerCase()}`;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return DEFAULT_USER_SETTINGS;
    return { ...DEFAULT_USER_SETTINGS, ...(JSON.parse(raw) as Partial<UserSettings>) };
  } catch {
    return DEFAULT_USER_SETTINGS;
  }
}

export function saveUserSettings(email: string, settings: UserSettings): void {
  const key = `${SETTINGS_PREFIX}${email.toLowerCase()}`;
  try {
    localStorage.setItem(key, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export const PALETTE_DEFINITIONS: Record<
  PaletteName,
  {
    lightTint: string;
    darkTint: string;
    buttonColor: string;
    buttonHover: string;
    swatchLabel: string;
  }
> = {
  Sky: {
    lightTint: '#DCEBFA',
    darkTint: '#1E3A5F',
    buttonColor: '#3B6FB6',
    buttonHover: '#2E5A97',
    swatchLabel: 'Soft Sky + Deep Blue',
  },
  Mint: {
    lightTint: '#D8F3E5',
    darkTint: '#164230',
    buttonColor: '#257353',
    buttonHover: '#1B593F',
    swatchLabel: 'Soft Mint + Forest Green',
  },
  Lavender: {
    lightTint: '#EAE4F9',
    darkTint: '#322756',
    buttonColor: '#5B4B9E',
    buttonHover: '#473980',
    swatchLabel: 'Soft Lavender + Indigo',
  },
  Peach: {
    lightTint: '#FBE5D6',
    darkTint: '#4D2B18',
    buttonColor: '#A85424',
    buttonHover: '#8A431B',
    swatchLabel: 'Soft Peach + Terracotta',
  },
  Rose: {
    lightTint: '#FADCE4',
    darkTint: '#4F2030',
    buttonColor: '#A33B5C',
    buttonHover: '#842E49',
    swatchLabel: 'Soft Rose + Berry',
  },
  Slate: {
    lightTint: '#E2E8F0',
    darkTint: '#273449',
    buttonColor: '#475569',
    buttonHover: '#334155',
    swatchLabel: 'Soft Slate + Charcoal',
  },
};

export function applySettingsToDocument(settings: UserSettings): void {
  const root = document.documentElement;
  const palette = PALETTE_DEFINITIONS[settings.palette] || PALETTE_DEFINITIONS.Sky;

  const prefersDark =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  const isDark =
    settings.themeMode === 'dark' || (settings.themeMode === 'system' && prefersDark);

  if (isDark) {
    root.style.setProperty('--color-bg', '#111621');
    root.style.setProperty('--color-surface', '#1A2130');
    root.style.setProperty('--color-surface-subtle', '#232C3F');
    root.style.setProperty('--color-border', '#2E3A52');
    root.style.setProperty('--color-text', '#F1F5F9');
    root.style.setProperty('--color-muted', '#94A3B8');
    root.style.setProperty('--color-pastel-blue', palette.darkTint);
    root.style.setProperty('--color-urgent', '#F87171');
    root.style.setProperty('--color-urgent-bg', '#3B181B');
    root.style.setProperty('--color-soon', '#FBBF24');
    root.style.setProperty('--color-soon-bg', '#3B2A14');
    root.style.setProperty('--color-done', '#34D399');
    root.style.setProperty('--color-done-bg', '#12352A');
    root.style.setProperty('--color-steady', '#94A3B8');
    root.style.setProperty('--color-steady-bg', '#1E293B');
  } else {
    root.style.setProperty('--color-bg', '#F8F9FB');
    root.style.setProperty('--color-surface', '#FFFFFF');
    root.style.setProperty('--color-surface-subtle', '#F3F5F8');
    root.style.setProperty('--color-border', '#E3E7EE');
    root.style.setProperty('--color-text', '#1F2937');
    root.style.setProperty('--color-muted', '#6B7280');
    root.style.setProperty('--color-pastel-blue', palette.lightTint);
    root.style.setProperty('--color-urgent', '#B42318');
    root.style.setProperty('--color-urgent-bg', '#FEF3F2');
    root.style.setProperty('--color-soon', '#B54708');
    root.style.setProperty('--color-soon-bg', '#FFFAEB');
    root.style.setProperty('--color-done', '#067647');
    root.style.setProperty('--color-done-bg', '#ECFDF3');
    root.style.setProperty('--color-steady', '#4B6584');
    root.style.setProperty('--color-steady-bg', '#EEF2F6');
  }

  root.style.setProperty('--color-primary-btn', palette.buttonColor);
  root.style.setProperty('--color-primary-btn-hover', palette.buttonHover);

  const rootFontMap = {
    small: '14px',
    medium: '16px',
    large: '18px',
  };
  root.style.setProperty('--root-font-size', rootFontMap[settings.textSize] || '16px');

  if (settings.density === 'compact') {
    root.style.setProperty('--density-card-pad', '0.6875rem');
    root.style.setProperty('--density-section-gap', '1rem');
    root.style.setProperty('--density-item-gap', '0.375rem');
    root.style.setProperty('--density-control-py', '0.35rem');
    root.style.setProperty('--density-control-px', '0.65rem');
  } else {
    root.style.setProperty('--density-card-pad', '1rem');
    root.style.setProperty('--density-section-gap', '1.5rem');
    root.style.setProperty('--density-item-gap', '0.625rem');
    root.style.setProperty('--density-control-py', '0.5rem');
    root.style.setProperty('--density-control-px', '0.875rem');
  }
}
