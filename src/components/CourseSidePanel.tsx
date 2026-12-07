import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import {
  CourseName,
  CourseRecord,
  StudentAccount,
  StudentTask,
  UniversityEmail,
} from '../types';
import { evaluateCourseStanding, isTaskOverdue, limitWords, StatusDot } from './StatusDot';

interface CourseSidePanelProps {
  courseRecord: CourseRecord;
  student: StudentAccount;
  allTasks: StudentTask[];
  allEmails: UniversityEmail[];
  readEmailIds: string[];
  onClose: () => void;
  onSelectTask: (task: StudentTask) => void;
  onViewAllCourseTasks: (course: CourseName) => void;
  onOpenEmailInInbox: (email: UniversityEmail) => void;
  onOpenCourseEmails: (course: CourseName) => void;
  onAskAiAboutCourse: (course: CourseName) => void;
}

const COURSE_META: Record<
  CourseName,
  {
    instructor: string;
    schedule: string;
    assessments: { name: string; date: string; isUpcoming?: boolean; offset: number }[];
  }
> = {
  'Database Systems': {
    instructor: 'Dr. Elena Rostova',
    schedule: 'Mon & Wed · 10:00–11:30',
    assessments: [
      { name: 'Quiz 1', date: 'Sep 16', offset: 3 },
      { name: 'Lab 2', date: 'Sep 28', offset: -2 },
      { name: 'Midterm', date: 'Oct 14', isUpcoming: true, offset: 0 },
      { name: 'Project', date: 'Nov 04', isUpcoming: true, offset: 0 },
      { name: 'Final', date: 'Dec 10', isUpcoming: true, offset: 0 },
    ],
  },
  Finance: {
    instructor: 'Prof. M. Vance',
    schedule: 'Tue & Thu · 13:00–14:30',
    assessments: [
      { name: 'Quiz 1', date: 'Sep 15', offset: 2 },
      { name: 'Lab 2', date: 'Sep 29', offset: -3 },
      { name: 'Midterm', date: 'Oct 15', isUpcoming: true, offset: 0 },
      { name: 'Project', date: 'Nov 06', isUpcoming: true, offset: 0 },
      { name: 'Final', date: 'Dec 12', isUpcoming: true, offset: 0 },
    ],
  },
  BIS: {
    instructor: 'Dr. H. Karimi',
    schedule: 'Mon & Wed · 14:00–15:30',
    assessments: [
      { name: 'Quiz 1', date: 'Sep 14', offset: 2 },
      { name: 'Lab 2', date: 'Sep 26', offset: -1 },
      { name: 'Midterm', date: 'Oct 14', isUpcoming: true, offset: 0 },
      { name: 'Project', date: 'Nov 08', isUpcoming: true, offset: 0 },
      { name: 'Final', date: 'Dec 09', isUpcoming: true, offset: 0 },
    ],
  },
  Cybersecurity: {
    instructor: 'Prof. K. Lindqvist',
    schedule: 'Tue & Thu · 09:30–11:00',
    assessments: [
      { name: 'Quiz 1', date: 'Sep 17', offset: 3 },
      { name: 'Lab 2', date: 'Sep 30', offset: -2 },
      { name: 'Midterm', date: 'Oct 16', isUpcoming: true, offset: 0 },
      { name: 'Project', date: 'Nov 10', isUpcoming: true, offset: 0 },
      { name: 'Final', date: 'Dec 11', isUpcoming: true, offset: 0 },
    ],
  },
  Marketing: {
    instructor: 'Dr. Nadia Mansour',
    schedule: 'Mon & Wed · 11:30–13:00',
    assessments: [
      { name: 'Quiz 1', date: 'Sep 18', offset: 1 },
      { name: 'Lab 2', date: 'Sep 29', offset: -1 },
      { name: 'Midterm', date: 'Oct 19', isUpcoming: true, offset: 0 },
      { name: 'Project', date: 'Nov 12', isUpcoming: true, offset: 0 },
      { name: 'Final', date: 'Dec 14', isUpcoming: true, offset: 0 },
    ],
  },
  Statistics: {
    instructor: 'Dr. Arthur Pendelton',
    schedule: 'Tue & Thu · 15:00–16:30',
    assessments: [
      { name: 'Quiz 1', date: 'Sep 16', offset: 2 },
      { name: 'Lab 2', date: 'Oct 01', offset: -3 },
      { name: 'Midterm', date: 'Oct 16', isUpcoming: true, offset: 0 },
      { name: 'Project', date: 'Nov 05', isUpcoming: true, offset: 0 },
      { name: 'Final', date: 'Dec 11', isUpcoming: true, offset: 0 },
    ],
  },
};

export const CourseSidePanel: React.FC<CourseSidePanelProps> = ({
  courseRecord,
  allTasks,
  allEmails,
  readEmailIds,
  onClose,
  onSelectTask,
  onViewAllCourseTasks,
  onOpenEmailInInbox,
  onOpenCourseEmails,
  onAskAiAboutCourse,
}) => {
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  const { course, mark, onTimeRate } = courseRecord;
  const meta = COURSE_META[course] || COURSE_META.BIS;
  const standing = evaluateCourseStanding(courseRecord, allTasks);

  // Open tasks for this course
  const openCourseTasks = allTasks
    .filter((t) => t.course === course && t.status !== 'done')
    .sort((a, b) => {
      const aOver = isTaskOverdue(a) ? 0 : 1;
      const bOver = isTaskOverdue(b) ? 0 : 1;
      if (aOver !== bOver) return aOver - bOver;
      return a.status === 'urgent' ? -1 : 1;
    });

  const overdueCount = openCourseTasks.filter((t) => isTaskOverdue(t)).length;

  // 6-point semester mark trend anchored to current mark
  const clamp = (val: number) => Math.max(40, Math.min(100, Math.round(val)));
  const trendPoints = [
    clamp(mark - 5),
    clamp(mark - 2),
    clamp(mark + 2),
    clamp(mark - 3),
    clamp(mark - 1),
    clamp(mark),
  ];

  // Build SVG polyline coordinates (viewBox 260 x 64)
  const chartWidth = 260;
  const chartHeight = 64;
  const padX = 14;
  const padY = 12;
  const minVal = 40;
  const maxVal = 100;

  const svgCoords = trendPoints.map((val, idx) => {
    const x = padX + (idx / (trendPoints.length - 1)) * (chartWidth - padX * 2);
    const y =
      chartHeight -
      padY -
      ((val - minVal) / (maxVal - minVal)) * (chartHeight - padY * 2);
    return { x: Math.round(x), y: Math.round(y), val };
  });

  const polylineStr = svgCoords.map((p) => `${p.x},${p.y}`).join(' ');

  // Short calm insight line (max 10 words)
  let insightLine = 'Steady progress. Keep submitting work on time.';
  if (mark >= 80 && onTimeRate >= 75) {
    insightLine = 'Strong marks and timely submissions. Keep it up.';
  } else if (mark >= 75 && onTimeRate < 65) {
    insightLine = 'Strong marks. Submit labs earlier.';
  } else if (mark < 60) {
    insightLine = 'Marks need focus. Review past quiz sets.';
  } else if (overdueCount > 0) {
    insightLine = 'Clear overdue tasks first to stay on track.';
  }

  // Emails to check: course emails that have not been opened OR that need action (not completed)
  const readSet = new Set(readEmailIds);
  const emailsToCheck = allEmails.filter((em) => {
    if (em.extractedCourse !== course) return false;
    const isUnread = !readSet.has(em.id);
    const linkedTask = allTasks.find((t) => t.emailId === em.id);
    const needsAction =
      em.category === 'action_required' && (!linkedTask || linkedTask.status !== 'done');
    return isUnread || needsAction;
  });

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-black/30"
      onClick={onClose}
    >
      <div
        className="relative w-full sm:max-w-lg h-full overflow-y-auto flex flex-col justify-between"
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: 'var(--color-surface)',
          borderLeft: '1px solid var(--color-border)',
          color: 'var(--color-text)',
        }}
      >
        <div
          className="p-5 sm:p-6"
          style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}
        >
          {/* 1. HEADER: Course name + small close button, muted instructor + class day/time */}
          <div
            className="flex items-start justify-between gap-4 pb-4"
            style={{ borderBottom: '1px solid var(--color-border)' }}
          >
            <div className="space-y-1">
              <h2 className="font-semibold leading-snug" style={{ fontSize: 'var(--font-base)' }}>
                {course}
              </h2>
              <div style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}>
                {meta.instructor} · {meta.schedule}
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded cursor-pointer shrink-0"
              style={{
                border: '1px solid var(--color-border)',
                backgroundColor: 'var(--color-surface)',
              }}
              aria-label="Close"
            >
              <X className="w-4 h-4" style={{ color: 'var(--color-text)' }} />
            </button>
          </div>

          {/* 2. MY PERFORMANCE */}
          <section style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <div
              className="px-3.5 py-2 rounded flex items-center justify-between"
              style={{ backgroundColor: 'var(--color-pastel-blue)' }}
            >
              <h3 className="font-semibold" style={{ fontSize: 'var(--font-xs)' }}>
                My performance
              </h3>
              <StatusDot status={standing.dotStatus} customLabel={standing.label} />
            </div>

            <div className="sah-card space-y-4">
              {/* Three small figures in a row: Mark, On-time rate, Overdue count */}
              <div className="grid grid-cols-3 gap-2 text-center">
                <div
                  className="p-2.5 rounded"
                  style={{
                    backgroundColor: 'var(--color-bg)',
                    border: '1px solid var(--color-border)',
                  }}
                >
                  <div style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}>
                    Mark
                  </div>
                  <div className="font-semibold tabular-nums mt-0.5" style={{ fontSize: 'var(--font-sm)' }}>
                    {mark}%
                  </div>
                </div>

                <div
                  className="p-2.5 rounded"
                  style={{
                    backgroundColor: 'var(--color-bg)',
                    border: '1px solid var(--color-border)',
                  }}
                >
                  <div style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}>
                    On-time rate
                  </div>
                  <div className="font-semibold tabular-nums mt-0.5" style={{ fontSize: 'var(--font-sm)' }}>
                    {onTimeRate}%
                  </div>
                </div>

                <div
                  className="p-2.5 rounded"
                  style={{
                    backgroundColor: 'var(--color-bg)',
                    border: '1px solid var(--color-border)',
                  }}
                >
                  <div style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}>
                    Overdue
                  </div>
                  <div
                    className="font-semibold tabular-nums mt-0.5"
                    style={{
                      fontSize: 'var(--font-sm)',
                      color: overdueCount > 0 ? 'var(--color-urgent)' : 'var(--color-text)',
                    }}
                  >
                    {overdueCount}
                  </div>
                </div>
              </div>

              {/* Simple mini line chart of marks over the semester */}
              <div
                className="p-3 rounded"
                style={{
                  backgroundColor: 'var(--color-bg)',
                  border: '1px solid var(--color-border)',
                }}
              >
                <svg
                  viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                  className="w-full h-14 overflow-visible"
                  role="img"
                  aria-label="Semester mark trend"
                >
                  <line
                    x1={padX}
                    y1={chartHeight - padY}
                    x2={chartWidth - padX}
                    y2={chartHeight - padY}
                    stroke="var(--color-border)"
                    strokeWidth="1"
                  />
                  <polyline
                    fill="none"
                    stroke="var(--color-primary-btn)"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={polylineStr}
                  />
                  {svgCoords.map((pt, i) => (
                    <g key={i}>
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r="3"
                        fill="var(--color-surface)"
                        stroke="var(--color-primary-btn)"
                        strokeWidth="2"
                      />
                    </g>
                  ))}
                </svg>
              </div>

              {/* Assessments (max 5 rows) */}
              <div className="space-y-1.5">
                <div
                  className="font-semibold"
                  style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}
                >
                  Assessments
                </div>

                <div
                  className="rounded overflow-hidden"
                  style={{ border: '1px solid var(--color-border)' }}
                >
                  {meta.assessments.slice(0, 5).map((item, idx) => {
                    const scoreText = item.isUpcoming
                      ? 'Upcoming'
                      : `${clamp(mark + item.offset)}%`;
                    return (
                      <div
                        key={item.name}
                        className="px-3 py-2 flex items-center justify-between gap-2"
                        style={{
                          fontSize: 'var(--font-xs)',
                          borderBottom:
                            idx < meta.assessments.length - 1
                              ? '1px solid var(--color-border)'
                              : 'none',
                          backgroundColor: 'var(--color-surface)',
                        }}
                      >
                        <span className="font-semibold">{item.name}</span>
                        <div className="flex items-center gap-3 tabular-nums">
                          <span
                            style={{
                              color: item.isUpcoming
                                ? 'var(--color-muted)'
                                : 'var(--color-text)',
                              fontWeight: item.isUpcoming ? 400 : 600,
                            }}
                          >
                            {scoreText}
                          </span>
                          <span style={{ color: 'var(--color-muted)' }}>{item.date}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* One calm, short insight line (max 10 words) */}
              <div
                className="px-3 py-2 rounded"
                style={{
                  backgroundColor: 'var(--color-bg)',
                  border: '1px solid var(--color-border)',
                  fontSize: 'var(--font-xs)',
                  color: 'var(--color-text)',
                }}
              >
                {insightLine}
              </div>
            </div>
          </section>

          {/* 3. TO DO */}
          <section style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <div
              className="px-3.5 py-2 rounded flex items-center justify-between"
              style={{ backgroundColor: 'var(--color-pastel-blue)' }}
            >
              <h3 className="font-semibold" style={{ fontSize: 'var(--font-xs)' }}>
                To do
              </h3>
              <button
                type="button"
                onClick={() => onViewAllCourseTasks(course)}
                className="font-semibold hover:underline cursor-pointer"
                style={{ fontSize: 'var(--font-xs)', color: 'var(--color-primary-btn)' }}
              >
                View all
              </button>
            </div>

            {openCourseTasks.length === 0 ? (
              <div
                className="sah-card text-center py-4"
                style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}
              >
                Nothing due
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--density-item-gap)' }}>
                {openCourseTasks.slice(0, 3).map((t) => {
                  const overdue = isTaskOverdue(t);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onSelectTask(t)}
                      className="sah-card-interactive w-full text-left flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <span
                        className="font-semibold truncate"
                        style={{ fontSize: 'var(--font-xs)' }}
                      >
                        {limitWords(t.title, 5)}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        {overdue && <StatusDot status="urgent" customLabel="Overdue" />}
                        <span
                          className="tabular-nums whitespace-nowrap"
                          style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}
                        >
                          {t.dueDate}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* 4. EMAILS TO CHECK */}
          <section style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <div
              className="px-3.5 py-2 rounded flex items-center justify-between"
              style={{ backgroundColor: 'var(--color-pastel-blue)' }}
            >
              <h3 className="font-semibold" style={{ fontSize: 'var(--font-xs)' }}>
                Emails to check
              </h3>
              <span
                className="tabular-nums"
                style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}
              >
                {emailsToCheck.length}
              </span>
            </div>

            {emailsToCheck.length === 0 ? (
              <div
                className="sah-card text-center py-4"
                style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}
              >
                No new emails
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--density-item-gap)' }}>
                {emailsToCheck.slice(0, 5).map((em) => {
                  const needsAction = em.category === 'action_required';
                  const overdue = Boolean(em.isOverdue);
                  return (
                    <button
                      key={em.id}
                      type="button"
                      onClick={() => onOpenEmailInInbox(em)}
                      className="sah-card-interactive w-full text-left flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div className="min-w-0 flex-1 flex items-center gap-2">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{
                            backgroundColor: overdue
                              ? 'var(--color-urgent)'
                              : needsAction
                              ? 'var(--color-soon)'
                              : 'var(--color-steady)',
                          }}
                        />
                        <span
                          className="font-semibold truncate"
                          style={{ fontSize: 'var(--font-xs)' }}
                        >
                          {limitWords(em.subject, 5)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {needsAction && (
                          <span
                            className="px-1.5 py-0.5 rounded font-semibold"
                            style={{
                              fontSize: 'var(--font-xs)',
                              backgroundColor: 'var(--color-pastel-blue)',
                              color: 'var(--color-text)',
                            }}
                          >
                            Action
                          </span>
                        )}
                        <span
                          className="tabular-nums whitespace-nowrap"
                          style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}
                        >
                          {em.extractedDeadline || em.receivedAt}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="pt-0.5 flex items-center justify-between">
              <button
                type="button"
                onClick={() => onOpenCourseEmails(course)}
                className="font-semibold hover:underline cursor-pointer"
                style={{ fontSize: 'var(--font-xs)', color: 'var(--color-primary-btn)' }}
              >
                Open course emails
              </button>
            </div>
          </section>

          {/* 5. ASK AI ABOUT THIS COURSE */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => onAskAiAboutCourse(course)}
              className="sah-btn-primary w-full cursor-pointer"
            >
              Ask AI about this course
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
