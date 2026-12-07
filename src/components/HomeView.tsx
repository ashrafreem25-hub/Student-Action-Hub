import React, { useState } from 'react';
import { Sun } from 'lucide-react';
import { StudentAccount, StudentTask, UniversityEmail } from '../types';
import { isTaskOverdue, limitWords, StatusDot } from './StatusDot';

interface HomeViewProps {
  student: StudentAccount;
  tasks: StudentTask[];
  events: UniversityEmail[];
  onSelectTask: (task: StudentTask) => void;
  onSelectEmail: (email: UniversityEmail) => void;
  onToggleComplete: (emailId?: string, taskId?: string) => void;
  onNavigateInbox: () => void;
  onNavigateTasks?: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  student,
  tasks,
  events,
  onSelectTask,
  onSelectEmail,
  onToggleComplete,
  onNavigateInbox,
  onNavigateTasks,
}) => {
  const [showAllActive, setShowAllActive] = useState(false);
  const [showAllCompleted, setShowAllCompleted] = useState(false);
  const [showAllEvents, setShowAllEvents] = useState(false);

  const completedTasks = tasks.filter((t) => t.status === 'done');
  const activeTasks = tasks
    .filter((t) => t.status !== 'done')
    .sort((a, b) => {
      const aOver = isTaskOverdue(a) ? 0 : 1;
      const bOver = isTaskOverdue(b) ? 0 : 1;
      if (aOver !== bOver) return aOver - bOver;
      return a.status === 'urgent' ? -1 : 1;
    });

  const avgOnTimeRate = Math.round(
    student.courses.reduce((acc, c) => acc + c.onTimeRate, 0) /
      Math.max(1, student.courses.length)
  );

  const firstName = student.name.split(' ')[0] || student.name;
  const todayFormatted = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(new Date());

  const visibleActive = showAllActive ? activeTasks : activeTasks.slice(0, 5);
  const visibleCompleted = showAllCompleted ? completedTasks : completedTasks.slice(0, 5);
  const visibleEvents = showAllEvents ? events : events.slice(0, 5);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--density-section-gap)' }}>
      {/* Welcome Banner */}
      <section
        aria-label="Welcome"
        className="rounded-lg flex flex-wrap items-center justify-between gap-4"
        style={{
          backgroundColor: 'var(--color-pastel-blue)',
          border: '1px solid var(--color-border)',
          padding: 'var(--space-5)',
        }}
      >
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Sun
              className="w-4 h-4 shrink-0"
              style={{ color: 'var(--color-primary-btn)' }}
              aria-hidden="true"
            />
            <h2 className="font-semibold" style={{ fontSize: 'var(--font-base)' }}>
              Welcome back, {firstName}
            </h2>
          </div>
          <p style={{ fontSize: 'var(--font-xs)', color: 'var(--color-text)' }}>
            {activeTasks.length > 0
              ? `You have ${activeTasks.length} ${activeTasks.length === 1 ? 'thing' : 'things'} due this week.`
              : "You're all caught up."}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span
            className="tabular-nums"
            style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}
          >
            {todayFormatted}
          </span>
          {onNavigateTasks && (
            <button
              type="button"
              onClick={onNavigateTasks}
              className="sah-btn-secondary cursor-pointer whitespace-nowrap"
            >
              View my tasks
            </button>
          )}
        </div>
      </section>

      {/* Progress Row: Done, Steady, Due soon */}
      <section aria-label="Overview">
        <div className="sah-card flex flex-wrap items-center justify-between gap-4">
          <h1 className="font-semibold" style={{ fontSize: 'var(--font-base)' }}>
            Home
          </h1>

          <div className="flex flex-wrap items-center gap-6 tabular-nums" style={{ fontSize: 'var(--font-xs)' }}>
            <div className="flex items-center gap-2">
              <StatusDot status="done" customLabel="Done" />
              <span className="font-semibold">{completedTasks.length}</span>
            </div>
            <div className="flex items-center gap-2">
              <StatusDot status="steady" customLabel="Steady" />
              <span className="font-semibold">{avgOnTimeRate}%</span>
            </div>
            <div className="flex items-center gap-2">
              <StatusDot status="soon" customLabel="Due soon" />
              <span className="font-semibold">{activeTasks.length}</span>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Needs attention + Completed */}
        <div className="lg:col-span-7" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--density-section-gap)' }}>
          <section style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <div
              className="px-3.5 py-2 rounded flex items-center justify-between"
              style={{ backgroundColor: 'var(--color-pastel-blue)' }}
            >
              <h2 className="font-semibold" style={{ fontSize: 'var(--font-xs)' }}>
                Needs attention
              </h2>
              <span className="tabular-nums" style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}>
                {visibleActive.length} / {activeTasks.length}
              </span>
            </div>

            {visibleActive.length === 0 ? (
              <div
                className="sah-card text-center py-6"
                style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}
              >
                All tasks done.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--density-item-gap)' }}>
                {visibleActive.map((task) => {
                  const overdue = isTaskOverdue(task);
                  return (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => onSelectTask(task)}
                      className="sah-card-interactive w-full text-left flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold truncate" style={{ fontSize: 'var(--font-sm)' }}>
                          {limitWords(task.title, 5)}
                        </div>
                        <div
                          className="truncate mt-0.5"
                          style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}
                        >
                          {task.course}
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-0.5 shrink-0">
                        <StatusDot
                          status={overdue || task.status === 'urgent' ? 'urgent' : 'soon'}
                          customLabel={overdue ? 'Overdue' : 'Due soon'}
                        />
                        <span
                          className="tabular-nums whitespace-nowrap"
                          style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}
                        >
                          {task.dueDate}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="pt-1 flex items-center justify-between" style={{ fontSize: 'var(--font-xs)' }}>
              {activeTasks.length > 5 ? (
                <button
                  type="button"
                  onClick={() => setShowAllActive((prev) => !prev)}
                  className="font-semibold hover:underline cursor-pointer"
                  style={{ color: 'var(--color-primary-btn)' }}
                >
                  {showAllActive ? 'Show less' : 'View all'}
                </button>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={onNavigateInbox}
                className="hover:underline cursor-pointer"
                style={{ color: 'var(--color-muted)' }}
              >
                Open Inbox
              </button>
            </div>
          </section>

          {/* Quiet Completed section */}
          {completedTasks.length > 0 && (
            <section style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
              <div className="px-1 flex items-center justify-between">
                <h3 className="font-semibold" style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}>
                  Completed
                </h3>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--density-item-gap)' }}>
                {visibleCompleted.map((task) => (
                  <div
                    key={task.id}
                    className="sah-card-interactive flex items-center justify-between gap-3"
                    style={{ opacity: 0.8 }}
                  >
                    <input
                      type="checkbox"
                      checked={true}
                      onChange={() => onToggleComplete(task.emailId, task.id)}
                      aria-label={task.title}
                      className="rounded cursor-pointer shrink-0"
                    />
                    <button
                      type="button"
                      onClick={() => onSelectTask(task)}
                      className="min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <div
                        className="font-semibold truncate line-through"
                        style={{ fontSize: 'var(--font-sm)', color: 'var(--color-muted)' }}
                      >
                        {limitWords(task.title, 5)}
                      </div>
                      <div
                        className="truncate mt-0.5"
                        style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}
                      >
                        {task.course}
                      </div>
                    </button>
                    <div className="flex flex-col items-end shrink-0">
                      <StatusDot status="done" customLabel="Done" />
                      <span
                        className="tabular-nums"
                        style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}
                      >
                        {task.dueDate}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {completedTasks.length > 5 && (
                <div>
                  <button
                    type="button"
                    onClick={() => setShowAllCompleted((prev) => !prev)}
                    className="font-semibold hover:underline cursor-pointer"
                    style={{ fontSize: 'var(--font-xs)', color: 'var(--color-primary-btn)' }}
                  >
                    {showAllCompleted ? 'Show less' : 'View all'}
                  </button>
                </div>
              )}
            </section>
          )}
        </div>

        {/* Coming up */}
        <section className="lg:col-span-5" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
          <div
            className="px-3.5 py-2 rounded flex items-center justify-between"
            style={{ backgroundColor: 'var(--color-pastel-blue)' }}
          >
            <h2 className="font-semibold" style={{ fontSize: 'var(--font-xs)' }}>
              Coming up
            </h2>
            <span className="tabular-nums" style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}>
              {visibleEvents.length} / {events.length}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--density-item-gap)' }}>
            {visibleEvents.map((ev) => (
              <button
                key={ev.id}
                type="button"
                onClick={() => onSelectEmail(ev)}
                className="sah-card-interactive w-full text-left cursor-pointer flex items-center justify-between gap-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="font-semibold truncate" style={{ fontSize: 'var(--font-sm)' }}>
                    {limitWords(ev.subject, 5)}
                  </div>
                  <div
                    className="truncate mt-0.5"
                    style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}
                  >
                    {ev.extractedCourse}
                  </div>
                </div>

                <div className="flex flex-col items-end gap-0.5 shrink-0">
                  <StatusDot status="soon" customLabel="Due soon" />
                  <span
                    className="tabular-nums whitespace-nowrap"
                    style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}
                  >
                    {ev.extractedDeadline || ev.receivedAt}
                  </span>
                </div>
              </button>
            ))}
          </div>

          {events.length > 5 && (
            <div className="pt-1" style={{ fontSize: 'var(--font-xs)' }}>
              <button
                type="button"
                onClick={() => setShowAllEvents((prev) => !prev)}
                className="font-semibold hover:underline cursor-pointer"
                style={{ color: 'var(--color-primary-btn)' }}
              >
                {showAllEvents ? 'Show less' : 'View all'}
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
