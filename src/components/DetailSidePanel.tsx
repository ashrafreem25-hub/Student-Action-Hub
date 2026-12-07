import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { CourseRecord, StudentAccount, StudentTask, UniversityEmail } from '../types';
import { evaluateCourseStanding, limitWords, StatusDot } from './StatusDot';

interface DetailSidePanelProps {
  email: UniversityEmail | null;
  task: StudentTask | null;
  courseRecord: CourseRecord | null;
  student: StudentAccount;
  allTasks: StudentTask[];
  allEmails: UniversityEmail[];
  onClose: () => void;
  onToggleComplete: (emailId?: string, taskId?: string) => void;
  onSetReminder: (emailId?: string, taskId?: string) => void;
  onOpenInInbox: (courseOrQuery?: string) => void;
  onAddDraftTasks: (
    draftItems: { title: string; course: string; dueDate: string; actionDetail: string }[]
  ) => void;
  isCompleted: boolean;
  hasReminder: boolean;
}

export const DetailSidePanel: React.FC<DetailSidePanelProps> = ({
  email,
  task,
  courseRecord,
  student,
  allTasks,
  allEmails,
  onClose,
  onToggleComplete,
  onSetReminder,
  onOpenInInbox,
  isCompleted,
  hasReminder,
}) => {
  useEffect(() => {
    if (!email && !task && !courseRecord) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [email, task, courseRecord, onClose]);

  if (!email && !task && !courseRecord) return null;

  const courseTasks = courseRecord
    ? allTasks.filter((t) => t.course === courseRecord.course)
    : [];
  const primaryCourseTask =
    courseTasks.find((t) => t.status !== 'done') || courseTasks[0] || null;
  const primaryCourseEmail = courseRecord
    ? allEmails.find((e) => e.extractedCourse === courseRecord.course) || null
    : null;

  const effectiveTask = task || primaryCourseTask;
  const effectiveEmail =
    email ||
    (effectiveTask?.emailId
      ? allEmails.find((e) => e.id === effectiveTask.emailId) || null
      : primaryCourseEmail);

  const courseName = courseRecord
    ? courseRecord.course
    : email
    ? email.extractedCourse
    : task!.course;

  const title = courseRecord
    ? courseRecord.course
    : email
    ? email.subject
    : task!.title;

  const dueDate = effectiveTask
    ? effectiveTask.dueDate
    : effectiveEmail?.extractedDeadline || 'None';

  const requiredAction = effectiveTask
    ? limitWords(effectiveTask.actionDetail, 6)
    : limitWords(effectiveEmail?.extractedAction || 'Review course notes', 6);

  const coursePerf =
    courseRecord || student.courses.find((c) => c.course === courseName) || null;
  const standing = coursePerf ? evaluateCourseStanding(coursePerf, allTasks) : null;

  const isOverdue = Boolean(
    !isCompleted &&
      (effectiveTask?.isOverdue ||
        effectiveEmail?.isOverdue ||
        dueDate.toLowerCase().includes('overdue'))
  );

  const priorityStatus = isCompleted
    ? 'done'
    : isOverdue || effectiveTask?.status === 'urgent' || effectiveEmail?.priority === 'urgent'
    ? 'urgent'
    : 'soon';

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
        <div className="p-5 sm:p-6" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
          {/* Header */}
          <div
            className="flex items-start justify-between gap-4 pb-4"
            style={{ borderBottom: '1px solid var(--color-border)' }}
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2" style={{ fontSize: 'var(--font-xs)' }}>
                <span className="font-semibold">{courseName}</span>
                <span aria-hidden="true">·</span>
                {courseRecord && standing ? (
                  <StatusDot status={standing.dotStatus} customLabel={standing.label} />
                ) : (
                  <StatusDot
                    status={priorityStatus}
                    customLabel={
                      isCompleted ? 'Done' : isOverdue ? 'Overdue' : 'Due soon'
                    }
                  />
                )}
              </div>
              <h2 className="font-semibold leading-snug" style={{ fontSize: 'var(--font-base)' }}>
                {title}
              </h2>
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

          {/* Details */}
          <div
            className="rounded-md overflow-hidden"
            style={{ border: '1px solid var(--color-border)' }}
          >
            <div
              className="px-4 py-2 font-semibold flex items-center justify-between"
              style={{
                backgroundColor: 'var(--color-pastel-blue)',
                fontSize: 'var(--font-xs)',
              }}
            >
              <span>Details</span>
              {coursePerf && (
                <span className="tabular-nums font-normal">
                  Mark {coursePerf.mark} / On time {coursePerf.onTimeRate}%
                </span>
              )}
            </div>

            <div className="p-4 space-y-2" style={{ fontSize: 'var(--font-xs)' }}>
              <div className="grid grid-cols-3 gap-2">
                <span style={{ color: 'var(--color-muted)' }}>Course</span>
                <span className="col-span-2 font-semibold">{courseName}</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <span style={{ color: 'var(--color-muted)' }}>Due date</span>
                <span className="col-span-2 font-semibold tabular-nums">{dueDate}</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <span style={{ color: 'var(--color-muted)' }}>Action</span>
                <span className="col-span-2">{requiredAction}</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <span style={{ color: 'var(--color-muted)' }}>Status</span>
                <div className="col-span-2">
                  <StatusDot
                    status={priorityStatus}
                    customLabel={
                      isCompleted ? 'Done' : isOverdue ? 'Overdue' : 'Due soon'
                    }
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Buttons: 1 to 3 words */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onToggleComplete(effectiveEmail?.id, effectiveTask?.id)}
              className="sah-btn-primary cursor-pointer whitespace-nowrap"
              style={{
                backgroundColor: isCompleted ? 'var(--color-done)' : 'var(--color-primary-btn)',
              }}
            >
              {isCompleted ? 'Completed' : 'Mark as completed'}
            </button>

            <button
              type="button"
              onClick={() => onSetReminder(effectiveEmail?.id, effectiveTask?.id)}
              className="sah-btn-secondary cursor-pointer whitespace-nowrap"
              style={{
                backgroundColor: hasReminder
                  ? 'var(--color-pastel-blue)'
                  : 'var(--color-surface)',
              }}
            >
              Remind me
            </button>

            <button
              type="button"
              onClick={() =>
                onOpenInInbox(courseName === 'University-wide' ? '' : courseName)
              }
              className="sah-btn-secondary cursor-pointer whitespace-nowrap"
            >
              Open in Inbox
            </button>
          </div>

          {/* Original Email Text */}
          {effectiveEmail && (
            <div className="space-y-1.5">
              <h3 className="font-semibold" style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}>
                Original email
              </h3>
              <div
                className="p-4 rounded-md leading-relaxed whitespace-pre-wrap"
                style={{
                  border: '1px solid var(--color-border)',
                  backgroundColor: 'var(--color-bg)',
                  color: 'var(--color-text)',
                  fontSize: 'var(--font-xs)',
                }}
              >
                {effectiveEmail.body}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
