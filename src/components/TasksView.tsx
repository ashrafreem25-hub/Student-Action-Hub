import React, { useState } from 'react';
import { ALL_COURSES, CourseName, StudentAccount, StudentTask } from '../types';
import { isTaskOverdue, limitWords, StatusDot } from './StatusDot';

interface TasksViewProps {
  student: StudentAccount;
  tasks: StudentTask[];
  courseFilter?: CourseName | null;
  onClearCourseFilter?: () => void;
  onSelectTask: (task: StudentTask) => void;
  onToggleComplete: (emailId?: string, taskId?: string) => void;
  onSetReminder: (emailId?: string, taskId?: string) => void;
  onAddManualTask: (newTask: {
    title: string;
    course: CourseName | 'University-wide';
    dueDate: string;
    isoDate: string;
    actionDetail: string;
    priority: 'urgent' | 'soon';
  }) => void;
}

const DAYS_OF_WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const TasksView: React.FC<TasksViewProps> = ({
  student,
  tasks,
  courseFilter,
  onClearCourseFilter,
  onSelectTask,
  onToggleComplete,
  onSetReminder,
  onAddManualTask,
}) => {
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [statusFilter, setStatusFilter] = useState<'all' | 'due_soon' | 'overdue' | 'completed'>('all');
  const [showAllActive, setShowAllActive] = useState(false);
  const [showAllCompleted, setShowAllCompleted] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedDay, setSelectedDay] = useState<number>(6);

  const [manualTitle, setManualTitle] = useState('');
  const [manualCourse, setManualCourse] = useState<CourseName | 'University-wide'>(
    student.courses[0]?.course || 'BIS'
  );
  const [manualDate, setManualDate] = useState('2026-10-14');
  const [manualDetail, setManualDetail] = useState('');
  const [manualPriority, setManualPriority] = useState<'urgent' | 'soon'>('soon');

  const courseFilteredTasks = courseFilter
    ? tasks.filter((t) => t.course === courseFilter)
    : tasks;

  const pendingTasks = courseFilteredTasks
    .filter((t) => t.status !== 'done')
    .filter((t) => {
      if (statusFilter === 'overdue') return isTaskOverdue(t);
      if (statusFilter === 'due_soon') return !isTaskOverdue(t);
      if (statusFilter === 'completed') return false;
      return true;
    })
    .sort((a, b) => {
      const aOver = isTaskOverdue(a) ? 0 : 1;
      const bOver = isTaskOverdue(b) ? 0 : 1;
      if (aOver !== bOver) return aOver - bOver;
      return a.status === 'urgent' ? -1 : 1;
    });

  const completedTasks = courseFilteredTasks.filter((t) => t.status === 'done');

  const visiblePending = showAllActive ? pendingTasks : pendingTasks.slice(0, 5);
  const visibleCompleted = showAllCompleted ? completedTasks : completedTasks.slice(0, 5);

  const handleCreateManualTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualTitle.trim()) return;
    const safeIso = /^\d{4}-\d{2}-\d{2}$/.test(manualDate) ? manualDate : '2026-10-14';
    const [, monthStr, dayStr] = safeIso.split('-');
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthLabel = monthNames[Math.max(0, Math.min(11, parseInt(monthStr, 10) - 1))] || 'Oct';
    const displayDate = `${monthLabel} ${dayStr.padStart(2, '0')}`;

    onAddManualTask({
      title: manualTitle.trim(),
      course: manualCourse,
      dueDate: displayDate,
      isoDate: safeIso,
      actionDetail: manualDetail.trim() || 'Submit work',
      priority: manualPriority,
    });

    setManualTitle('');
    setManualDetail('');
    setShowAddForm(false);
  };

  const leadingEmptyDays = [0, 1, 2, 3];
  const octoberDays = Array.from({ length: 31 }, (_, i) => i + 1);

  const getTasksForDay = (day: number): StudentTask[] => {
    const padded = String(day).padStart(2, '0');
    const targetIso = `2026-10-${padded}`;
    const octPrefix = `oct ${padded}`;
    return courseFilteredTasks.filter(
      (t) => t.isoDate === targetIso || t.dueDate.toLowerCase().includes(octPrefix)
    );
  };

  const selectedDayTasks = getTasksForDay(selectedDay);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--density-section-gap)' }}>
      {/* Header & Controls */}
      <div className="sah-card" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-semibold" style={{ fontSize: 'var(--font-base)' }}>
            Tasks
          </h1>

          <div className="flex flex-wrap items-center gap-2">
            <div
              className="inline-flex rounded p-0.5"
              style={{
                backgroundColor: 'var(--color-bg)',
                border: '1px solid var(--color-border)',
              }}
            >
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className="px-3 py-1 rounded font-semibold cursor-pointer whitespace-nowrap"
                style={{
                  fontSize: 'var(--font-xs)',
                  backgroundColor: viewMode === 'list' ? 'var(--color-pastel-blue)' : 'transparent',
                  color: 'var(--color-text)',
                }}
              >
                List
              </button>
              <button
                type="button"
                onClick={() => setViewMode('calendar')}
                className="px-3 py-1 rounded font-semibold cursor-pointer whitespace-nowrap"
                style={{
                  fontSize: 'var(--font-xs)',
                  backgroundColor: viewMode === 'calendar' ? 'var(--color-pastel-blue)' : 'transparent',
                  color: 'var(--color-text)',
                }}
              >
                Calendar
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="sah-btn-primary cursor-pointer whitespace-nowrap"
            >
              {showAddForm ? 'Cancel' : 'Add task'}
            </button>
          </div>
        </div>

        {showAddForm && (
          <form
            onSubmit={handleCreateManualTask}
            className="pt-3 grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end"
            style={{ borderTop: '1px solid var(--color-border)' }}
          >
            <div className="sm:col-span-2">
              <label className="block font-semibold mb-1" style={{ fontSize: 'var(--font-xs)' }} htmlFor="m-title">
                Title
              </label>
              <input
                id="m-title"
                type="text"
                required
                value={manualTitle}
                onChange={(e) => setManualTitle(e.target.value)}
                placeholder="Task title"
                className="sah-input w-full"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1" style={{ fontSize: 'var(--font-xs)' }} htmlFor="m-course">
                Course
              </label>
              <select
                id="m-course"
                value={manualCourse}
                onChange={(e) => setManualCourse(e.target.value as CourseName | 'University-wide')}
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
              <label className="block font-semibold mb-1" style={{ fontSize: 'var(--font-xs)' }} htmlFor="m-date">
                Due date
              </label>
              <input
                id="m-date"
                type="date"
                min="2026-10-01"
                max="2026-10-31"
                value={manualDate}
                onChange={(e) => setManualDate(e.target.value)}
                className="sah-input w-full tabular-nums"
              />
            </div>
            <div className="sm:col-span-3">
              <input
                type="text"
                value={manualDetail}
                onChange={(e) => setManualDetail(e.target.value)}
                placeholder="Next step"
                className="sah-input w-full"
              />
            </div>
            <div className="flex items-center gap-2">
              <select
                value={manualPriority}
                onChange={(e) => setManualPriority(e.target.value as 'urgent' | 'soon')}
                className="sah-input flex-1"
              >
                <option value="soon">Due soon</option>
                <option value="urgent">Overdue</option>
              </select>
              <button type="submit" className="sah-btn-primary cursor-pointer whitespace-nowrap">
                Save
              </button>
            </div>
          </form>
        )}

        {viewMode === 'list' && (
          <div
            className="flex flex-wrap items-center gap-2 pt-2"
            style={{ borderTop: '1px solid var(--color-border)' }}
          >
            {(
              [
                { id: 'all', label: `All (${courseFilteredTasks.length})` },
                {
                  id: 'due_soon',
                  label: `Due soon (${courseFilteredTasks.filter((t) => t.status !== 'done' && !isTaskOverdue(t)).length})`,
                },
                {
                  id: 'overdue',
                  label: `Overdue (${courseFilteredTasks.filter((t) => isTaskOverdue(t)).length})`,
                },
                {
                  id: 'completed',
                  label: `Completed (${completedTasks.length})`,
                },
              ] as const
            ).map((f) => {
              const active = statusFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    setStatusFilter(f.id);
                    setShowAllActive(false);
                  }}
                  className="px-3 py-1 rounded font-semibold cursor-pointer whitespace-nowrap tabular-nums"
                  style={{
                    fontSize: 'var(--font-xs)',
                    backgroundColor: active ? 'var(--color-pastel-blue)' : 'var(--color-surface)',
                    border: '1px solid var(--color-border)',
                    color: 'var(--color-text)',
                  }}
                >
                  {f.label}
                </button>
              );
            })}

            {courseFilter && onClearCourseFilter && (
              <button
                type="button"
                onClick={onClearCourseFilter}
                className="px-2.5 py-1 rounded font-semibold cursor-pointer whitespace-nowrap"
                style={{
                  fontSize: 'var(--font-xs)',
                  backgroundColor: 'var(--color-pastel-blue)',
                  border: '1px solid var(--color-border)',
                  color: 'var(--color-text)',
                }}
              >
                {courseFilter} ×
              </button>
            )}
          </div>
        )}
      </div>

      {/* LIST VIEW */}
      {viewMode === 'list' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--density-section-gap)' }}>
          {statusFilter !== 'completed' && (
            <section style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              <div
                className="px-3.5 py-2 rounded flex items-center justify-between"
                style={{ backgroundColor: 'var(--color-pastel-blue)' }}
              >
                <h2 className="font-semibold" style={{ fontSize: 'var(--font-xs)' }}>
                  Active tasks
                </h2>
                <span className="tabular-nums" style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}>
                  {visiblePending.length} / {pendingTasks.length}
                </span>
              </div>

              {visiblePending.length === 0 ? (
                <div
                  className="sah-card text-center py-6"
                  style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}
                >
                  No tasks found.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--density-item-gap)' }}>
                  {visiblePending.map((task) => {
                    const overdue = isTaskOverdue(task);
                    return (
                      <div
                        key={task.id}
                        className="sah-card-interactive flex items-center justify-between gap-3"
                      >
                        <input
                          type="checkbox"
                          checked={false}
                          onChange={() => onToggleComplete(task.emailId, task.id)}
                          aria-label={task.title}
                          className="rounded cursor-pointer shrink-0"
                        />

                        <button
                          type="button"
                          onClick={() => onSelectTask(task)}
                          className="min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <div className="font-semibold truncate" style={{ fontSize: 'var(--font-sm)' }}>
                            {limitWords(task.title, 5)}
                          </div>
                          <div
                            className="truncate mt-0.5"
                            style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}
                          >
                            {task.course} · {limitWords(task.actionDetail, 3)}
                          </div>
                        </button>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => onSetReminder(task.emailId, task.id)}
                            className="sah-btn-secondary cursor-pointer whitespace-nowrap hidden sm:inline-block"
                            style={{
                              backgroundColor: task.reminderSet
                                ? 'var(--color-pastel-blue)'
                                : 'var(--color-surface)',
                            }}
                          >
                            Remind me
                          </button>

                          <button
                            type="button"
                            onClick={() => onSelectTask(task)}
                            className="flex flex-col items-end gap-0.5 cursor-pointer"
                          >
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
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {pendingTasks.length > 5 && (
                <div>
                  <button
                    type="button"
                    onClick={() => setShowAllActive((prev) => !prev)}
                    className="sah-btn-primary cursor-pointer"
                  >
                    {showAllActive ? 'Show less' : 'View all'}
                  </button>
                </div>
              )}
            </section>
          )}

          {/* Quiet Completed section */}
          {((statusFilter === 'all' && completedTasks.length > 0) || statusFilter === 'completed') && (
            <section style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
              <div className="px-1 flex items-center justify-between">
                <h3 className="font-semibold" style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}>
                  Completed
                </h3>
              </div>

              {visibleCompleted.length === 0 ? (
                <div
                  className="sah-card text-center py-6"
                  style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}
                >
                  No tasks found.
                </div>
              ) : (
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
                          {task.course} · {limitWords(task.actionDetail, 3)}
                        </div>
                      </button>

                      <StatusDot status="done" customLabel="Done" />
                    </div>
                  ))}
                </div>
              )}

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
      )}

      {/* CALENDAR VIEW */}
      {viewMode === 'calendar' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 sah-card space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold" style={{ fontSize: 'var(--font-sm)' }}>
                October 2026
              </h2>
              <div className="flex items-center gap-3" style={{ fontSize: 'var(--font-xs)' }}>
                <StatusDot status="urgent" customLabel="Overdue" />
                <StatusDot status="soon" customLabel="Due soon" />
                <StatusDot status="done" customLabel="Done" />
              </div>
            </div>

            <div
              className="grid grid-cols-7 gap-1 text-center font-semibold"
              style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}
            >
              {DAYS_OF_WEEK.map((d) => (
                <div key={d} className="py-1">
                  {d}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {leadingEmptyDays.map((empty) => (
                <div
                  key={`empty-${empty}`}
                  className="h-14 rounded"
                  style={{
                    backgroundColor: 'var(--color-bg)',
                    border: '1px solid var(--color-border)',
                    opacity: 0.4,
                  }}
                />
              ))}

              {octoberDays.map((day) => {
                const dayTasks = getTasksForDay(day);
                const isSelected = selectedDay === day;
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => setSelectedDay(day)}
                    className="h-14 rounded p-1.5 flex flex-col items-center justify-between cursor-pointer"
                    style={{
                      backgroundColor: isSelected
                        ? 'var(--color-pastel-blue)'
                        : 'var(--color-surface)',
                      border: '1px solid var(--color-border)',
                    }}
                  >
                    <span className="font-semibold tabular-nums" style={{ fontSize: 'var(--font-xs)' }}>
                      {day}
                    </span>

                    <div className="flex items-center gap-1">
                      {dayTasks.slice(0, 3).map((dt) => {
                        const dotColor =
                          dt.status === 'done'
                            ? 'var(--color-done)'
                            : isTaskOverdue(dt) || dt.status === 'urgent'
                            ? 'var(--color-urgent)'
                            : 'var(--color-soon)';
                        return (
                          <span
                            key={dt.id}
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: dotColor }}
                          />
                        );
                      })}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-3">
            <div
              className="px-3.5 py-2 rounded flex items-center justify-between"
              style={{ backgroundColor: 'var(--color-pastel-blue)' }}
            >
              <h3 className="font-semibold" style={{ fontSize: 'var(--font-xs)' }}>
                October {selectedDay}
              </h3>
              <span className="tabular-nums" style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}>
                {selectedDayTasks.length}
              </span>
            </div>

            {selectedDayTasks.length === 0 ? (
              <div
                className="sah-card text-center py-6"
                style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}
              >
                No tasks due.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--density-item-gap)' }}>
                {selectedDayTasks.slice(0, 5).map((t) => {
                  const done = t.status === 'done';
                  const overdue = isTaskOverdue(t);
                  return (
                    <div
                      key={t.id}
                      className="sah-card-interactive flex items-center justify-between gap-3"
                    >
                      <input
                        type="checkbox"
                        checked={done}
                        onChange={() => onToggleComplete(t.emailId, t.id)}
                        className="rounded cursor-pointer shrink-0"
                      />
                      <button
                        type="button"
                        onClick={() => onSelectTask(t)}
                        className="min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <div
                          className={`font-semibold truncate ${done ? 'line-through' : ''}`}
                          style={{ fontSize: 'var(--font-sm)' }}
                        >
                          {limitWords(t.title, 5)}
                        </div>
                        <div
                          className="truncate mt-0.5"
                          style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}
                        >
                          {t.course} · {limitWords(t.actionDetail, 3)}
                        </div>
                      </button>
                      <StatusDot
                        status={done ? 'done' : overdue || t.status === 'urgent' ? 'urgent' : 'soon'}
                        customLabel={done ? 'Done' : overdue ? 'Overdue' : 'Due soon'}
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
