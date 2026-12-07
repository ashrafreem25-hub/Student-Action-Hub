import React, { useState } from 'react';
import { CourseRecord, StudentAccount, StudentTask } from '../types';
import { evaluateCourseStanding, isTaskOverdue, limitWords, StatusDot } from './StatusDot';

interface ProfileViewProps {
  student: StudentAccount;
  tasks: StudentTask[];
  onSelectTask: (task: StudentTask) => void;
  onSelectCourse: (courseRecord: CourseRecord) => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  student,
  tasks,
  onSelectTask,
  onSelectCourse,
}) => {
  const [taskTab, setTaskTab] = useState<'overdue' | 'completed'>('overdue');
  const [showAllComparison, setShowAllComparison] = useState(false);

  const completedTasks = tasks.filter((t) => t.status === 'done');
  const overdueTasks = tasks.filter((t) => isTaskOverdue(t));

  const activeList = taskTab === 'overdue' ? overdueTasks : completedTasks;
  const visibleList = showAllComparison ? activeList : activeList.slice(0, 5);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--density-section-gap)' }}>
      {/* Profile Card */}
      <section className="sah-card p-0 overflow-hidden">
        <div
          className="px-5 py-2.5 flex items-center justify-between"
          style={{
            backgroundColor: 'var(--color-pastel-blue)',
            borderBottom: '1px solid var(--color-border)',
            fontSize: 'var(--font-xs)',
          }}
        >
          <h1 className="font-semibold">Profile</h1>
          <span className="font-semibold tabular-nums">{student.id}</span>
        </div>

        <div className="p-5 grid grid-cols-2 sm:grid-cols-3 gap-4" style={{ fontSize: 'var(--font-sm)' }}>
          <div>
            <div style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}>Name</div>
            <div className="font-semibold">{student.name}</div>
          </div>
          <div>
            <div style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}>ID</div>
            <div className="font-semibold tabular-nums">{student.id}</div>
          </div>
          <div>
            <div style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}>Program</div>
            <div className="font-semibold">{student.program}</div>
          </div>
          <div>
            <div style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}>Year</div>
            <div className="font-semibold">{student.year}</div>
          </div>
          <div>
            <div style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}>GPA</div>
            <div className="font-semibold tabular-nums">{student.gpa.toFixed(2)}</div>
          </div>
          <div>
            <div style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}>Advisor</div>
            <div className="font-semibold">{student.advisor}</div>
          </div>
        </div>
      </section>

      {/* Registered Courses */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
        <div
          className="px-4 py-2 rounded flex items-center justify-between"
          style={{ backgroundColor: 'var(--color-pastel-blue)' }}
        >
          <h2 className="font-semibold" style={{ fontSize: 'var(--font-xs)' }}>
            Courses
          </h2>
          <span className="tabular-nums" style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}>
            {student.courses.length}
          </span>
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
                <th className="py-2.5 px-4 font-semibold">Course</th>
                <th className="py-2.5 px-4 font-semibold text-right">Mark</th>
                <th className="py-2.5 px-4 font-semibold text-right">On-time</th>
                <th className="py-2.5 px-4 font-semibold text-right">Status</th>
              </tr>
            </thead>
            <tbody>
              {student.courses.map((c) => {
                const st = evaluateCourseStanding(c, tasks);
                return (
                  <tr
                    key={c.course}
                    onClick={() => onSelectCourse(c)}
                    className="cursor-pointer transition-colors hover:bg-[var(--color-surface-subtle)]"
                    style={{ borderBottom: '1px solid var(--color-border)' }}
                  >
                    <td className="py-2.5 px-4 font-semibold">{c.course}</td>
                    <td className="py-2.5 px-4 text-right tabular-nums">{c.mark}%</td>
                    <td className="py-2.5 px-4 text-right tabular-nums">{c.onTimeRate}%</td>
                    <td className="py-2.5 px-4 text-right">
                      <StatusDot status={st.dotStatus} customLabel={st.label} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Task History */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
        <div
          className="px-4 py-2 rounded flex items-center justify-between"
          style={{ backgroundColor: 'var(--color-pastel-blue)' }}
        >
          <h2 className="font-semibold" style={{ fontSize: 'var(--font-xs)' }}>
            Task history
          </h2>
          <div className="flex items-center gap-3 tabular-nums" style={{ fontSize: 'var(--font-xs)' }}>
            <span>Done {completedTasks.length}</span>
            <span>·</span>
            <span>Overdue {overdueTasks.length}</span>
          </div>
        </div>

        <div className="sah-card space-y-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setTaskTab('overdue');
                setShowAllComparison(false);
              }}
              className="px-3 py-1 rounded font-semibold cursor-pointer whitespace-nowrap"
              style={{
                fontSize: 'var(--font-xs)',
                backgroundColor:
                  taskTab === 'overdue' ? 'var(--color-pastel-blue)' : 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                color: 'var(--color-text)',
              }}
            >
              Overdue ({overdueTasks.length})
            </button>

            <button
              type="button"
              onClick={() => {
                setTaskTab('completed');
                setShowAllComparison(false);
              }}
              className="px-3 py-1 rounded font-semibold cursor-pointer whitespace-nowrap"
              style={{
                fontSize: 'var(--font-xs)',
                backgroundColor:
                  taskTab === 'completed' ? 'var(--color-pastel-blue)' : 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                color: 'var(--color-text)',
              }}
            >
              Done ({completedTasks.length})
            </button>
          </div>

          {visibleList.length === 0 ? (
            <div
              className="py-5 text-center rounded"
              style={{
                backgroundColor: 'var(--color-bg)',
                border: '1px solid var(--color-border)',
                color: 'var(--color-muted)',
                fontSize: 'var(--font-xs)',
              }}
            >
              None found.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--density-item-gap)' }}>
              {visibleList.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onSelectTask(t)}
                  className="sah-card-interactive w-full text-left flex items-center justify-between gap-4 cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold truncate" style={{ fontSize: 'var(--font-sm)' }}>
                      {limitWords(t.title, 5)}
                    </div>
                    <div
                      className="truncate mt-0.5"
                      style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}
                    >
                      {t.course} · {limitWords(t.actionDetail, 3)}
                    </div>
                  </div>

                  <div className="flex flex-col items-end shrink-0">
                    <StatusDot
                      status={taskTab === 'overdue' ? 'urgent' : 'done'}
                      customLabel={taskTab === 'overdue' ? 'Overdue' : 'Done'}
                    />
                    <span
                      className="tabular-nums mt-0.5"
                      style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}
                    >
                      {t.dueDate}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}

          {activeList.length > 5 && (
            <div>
              <button
                type="button"
                onClick={() => setShowAllComparison((prev) => !prev)}
                className="sah-btn-primary cursor-pointer"
              >
                {showAllComparison ? 'Show less' : 'View all'}
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
