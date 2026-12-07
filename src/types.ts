export type CourseName =
  | 'Database Systems'
  | 'Finance'
  | 'BIS'
  | 'Cybersecurity'
  | 'Marketing'
  | 'Statistics';

export const ALL_COURSES: CourseName[] = [
  'Database Systems',
  'Finance',
  'BIS',
  'Cybersecurity',
  'Marketing',
  'Statistics',
];

export interface CourseRecord {
  course: CourseName;
  mark: number; // 0-100
  onTimeRate: number; // 0-100 percentage
}

export interface StudentAccount {
  id: string;
  name: string;
  email: string;
  password: string;
  role?: 'student' | 'admin';
  program: string;
  year: string;
  gpa: number;
  advisor: string;
  profileNote: string;
  courses: CourseRecord[];
}

export type EmailCategory = 'action_required' | 'events' | 'notices' | 'general';

export type TaskStatus = 'urgent' | 'soon' | 'done' | 'steady';

export type CourseStatusLabel = 'Strong' | 'Steady' | 'Focus';

export type TargetAudience =
  | 'All Students'
  | 'BSc Business Information Systems'
  | 'BSc Information Systems & Management'
  | 'BBA Digital Enterprise & Analytics'
  | 'Year 1'
  | 'Year 2'
  | 'Year 3'
  | 'Year 4'
  | 'Enrolled in Course';

export type AnnouncementLifecycleStatus = 'draft' | 'scheduled' | 'published' | 'withdrawn' | 'archived';

export interface UniversityEmail {
  id: string;
  subject: string;
  sender: string;
  senderEmail: string;
  receivedAt: string;
  category: EmailCategory;
  body: string;
  extractedCourse: CourseName | 'University-wide';
  extractedDeadline: string | null; // e.g. 'Oct 06, 23:59'
  isoDate?: string; // e.g. '2026-10-06' for calendar mapping
  extractedAction: string;
  priority: 'urgent' | 'soon';
  isOverdue?: boolean;
  isExtension?: boolean;
  isAmbiguousDate?: boolean;
  keywords: string[];
  audience?: TargetAudience;
  createdByAdmin?: boolean;
  pinned?: boolean;
  adminStatus?: AnnouncementLifecycleStatus;
  scheduledFor?: string;
  reachCount?: number;
  readCount?: number;
  actedCount?: number;
  remindersSent?: number;
}

export interface StudentTask {
  id: string;
  emailId?: string;
  title: string;
  course: CourseName | 'University-wide';
  dueDate: string;
  isoDate?: string; // YYYY-MM-DD for month calendar
  actionDetail: string;
  status: 'urgent' | 'soon' | 'done';
  isOverdue?: boolean;
  wasOverdue?: boolean;
  isManual?: boolean;
  reminderSet?: boolean;
  reminderTime?: string;
}

export type PaletteName = 'Sky' | 'Mint' | 'Lavender' | 'Peach' | 'Rose' | 'Slate';
export type ThemeMode = 'light' | 'dark' | 'system';
export type NavLayout = 'sidebar' | 'topbar';
export type DensityMode = 'comfortable' | 'compact';
export type TextSizeMode = 'small' | 'medium' | 'large';

export interface UserSettings {
  palette: PaletteName;
  themeMode: ThemeMode;
  navLayout: NavLayout;
  density: DensityMode;
  textSize: TextSizeMode;
}

export interface ChatDraftItem {
  id: string;
  title: string;
  course: string;
  dueDate: string;
  actionDetail: string;
  sourceEmailId?: string;
  sourceEmailSubject?: string;
  added?: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  sourceLabel?: 'AI assistant' | 'Demo assistant';
  items?: ChatDraftItem[];
  createdAt: string;
}

export const DEFAULT_USER_SETTINGS: UserSettings = {
  palette: 'Sky',
  themeMode: 'light',
  navLayout: 'sidebar',
  density: 'comfortable',
  textSize: 'medium',
};
