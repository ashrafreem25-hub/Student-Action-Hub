import React from 'react';
import { CourseRecord, CourseStatusLabel, StudentTask, TaskStatus } from '../types';

interface StatusDotProps {
  status: TaskStatus;
  customLabel?: string;
}

export const StatusDot: React.FC<StatusDotProps> = ({ status, customLabel }) => {
  const config = {
    urgent: {
      color: 'var(--color-urgent)',
      label: customLabel || 'Overdue',
    },
    soon: {
      color: 'var(--color-soon)',
      label: customLabel || 'Due soon',
    },
    done: {
      color: 'var(--color-done)',
      label: customLabel || 'Done',
    },
    steady: {
      color: 'var(--color-steady)',
      label: customLabel || 'Steady',
    },
  }[status];

  return (
    <span
      className="inline-flex items-center gap-1.5 font-semibold whitespace-nowrap shrink-0"
      style={{ fontSize: 'var(--font-xs)' }}
    >
      <span
        className="w-2 h-2 rounded-full shrink-0"
        style={{ backgroundColor: config.color }}
        aria-hidden="true"
      />
      <span style={{ color: config.color }}>{config.label}</span>
    </span>
  );
};

export function limitWords(text: string, maxWords: number): string {
  const cleaned = text.replace(/^\[Pinned\]\s*/i, '').trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length <= maxWords) return cleaned;
  return `${words.slice(0, maxWords).join(' ')}...`;
}

export function isTaskOverdue(
  task: Pick<StudentTask, 'status' | 'isOverdue' | 'dueDate'>
): boolean {
  if (task.status === 'done') return false;
  return Boolean(task.isOverdue || task.dueDate.toLowerCase().includes('overdue'));
}

/**
 * Course standing rules:
 * - Focus (amber) = on-time rate < 60% or 2+ overdue tasks or mark < 60
 * - Strong (green) = mark 80+ and on-time 75+
 * - Steady (grey-blue) = everything else
 */
export function evaluateCourseStanding(
  courseRecord: CourseRecord,
  tasks: StudentTask[]
): {
  label: CourseStatusLabel;
  dotStatus: TaskStatus;
  overdueCount: number;
  shortStep: string;
} {
  const courseTasks = tasks.filter(
    (t) => t.course === courseRecord.course && t.status !== 'done'
  );
  const overdueTasks = courseTasks.filter((t) => isTaskOverdue(t));
  const overdueCount = overdueTasks.length;

  let label: CourseStatusLabel = 'Steady';
  let dotStatus: TaskStatus = 'steady';

  if (
    courseRecord.onTimeRate < 60 ||
    overdueCount >= 2 ||
    courseRecord.mark < 60
  ) {
    label = 'Focus';
    dotStatus = 'soon';
  } else if (courseRecord.mark >= 80 && courseRecord.onTimeRate >= 75) {
    label = 'Strong';
    dotStatus = 'done';
  } else {
    label = 'Steady';
    dotStatus = 'steady';
  }

  let shortStep = 'Review course notes';
  if (overdueTasks.length > 0) {
    shortStep = limitWords(overdueTasks[0].actionDetail, 3);
  } else if (courseTasks.length > 0) {
    shortStep = limitWords(courseTasks[0].actionDetail, 3);
  } else if (courseRecord.mark < 60) {
    shortStep = 'Practice problem set';
  }

  return { label, dotStatus, overdueCount, shortStep };
}
