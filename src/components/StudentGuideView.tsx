import React, { useState } from 'react';
import { CourseRecord, StudentAccount, StudentTask } from '../types';
import { evaluateCourseStanding, isTaskOverdue, limitWords, StatusDot } from './StatusDot';

interface StudentGuideViewProps {
  student: StudentAccount;
  tasks: StudentTask[];
  onSelectTask: (task: StudentTask) => void;
  onSelectCourse: (courseRecord: CourseRecord) => void;
}

export type BuildingCategory = 'Academic' | 'Services' | 'Parking';

export interface CampusBuilding {
  id: string;
  name: string;
  shortLabel: string;
  category: BuildingCategory;
  fillColor: string;
  path: string;
  labelX: number;
  labelY: number;
  description: string;
  hours: string;
  facilities: string[];
}

// Editable Campus Map Facilities & Footprint Data
export const CAMPUS_BUILDINGS: CampusBuilding[] = [
  {
    id: 'main-building',
    name: 'Main Building',
    shortLabel: 'Main Building',
    category: 'Academic',
    fillColor: '#DCEBFA',
    // Central L-shaped footprint above plaza
    path: 'M 330 42 H 495 V 115 H 435 V 142 H 330 Z',
    labelX: 412,
    labelY: 85,
    description: 'Central halls and reception.',
    hours: 'Mon–Fri 07:30–21:00',
    facilities: ['Auditorium', 'Lecture halls', 'Reception'],
  },
  {
    id: 'library',
    name: 'Library',
    shortLabel: 'Library',
    category: 'Academic',
    fillColor: '#DDF0E6',
    // Stepped footprint on northwest lawn
    path: 'M 65 45 H 215 V 110 H 165 V 135 H 65 Z',
    labelX: 140,
    labelY: 84,
    description: 'Quiet study and digital media.',
    hours: '07:30–23:00',
    facilities: ['Bookable study rooms', 'Quiet floors', 'Computer labs', 'Samsung Room'],
  },
  {
    id: 'slc',
    name: 'Student Life Centre (SLC)',
    shortLabel: 'SLC',
    category: 'Services',
    fillColor: '#EAE4F7',
    // Courtyarded L-footprint west of plaza
    path: 'M 55 178 H 190 V 252 H 130 V 228 H 55 Z',
    labelX: 122,
    labelY: 205,
    description: 'Student clubs and lounge.',
    hours: 'Mon–Sat 08:00–22:00',
    facilities: ['Clubs and societies', 'Student services', 'Lounge'],
  },
  {
    id: 'cafeteria',
    name: 'Cafeteria',
    shortLabel: 'Cafeteria',
    category: 'Services',
    fillColor: '#F7EBD9',
    // Wide dining pavilion near central plaza
    path: 'M 225 190 H 345 V 252 H 225 Z',
    labelX: 285,
    labelY: 224,
    description: 'Campus dining and coffee.',
    hours: 'Mon–Fri 07:30–20:00',
    facilities: ['Food court', 'Coffee corner', 'Seating area'],
  },
  {
    id: 'business',
    name: 'Business',
    shortLabel: 'Business',
    category: 'Academic',
    fillColor: '#DCEBFA',
    // L-wing northeast of Main Building
    path: 'M 535 42 H 670 V 118 H 605 V 96 H 535 Z',
    labelX: 602,
    labelY: 74,
    description: 'Business and finance wing.',
    hours: 'Mon–Fri 08:00–21:00',
    facilities: ['Lecture rooms', 'Labs', 'Faculty office'],
  },
  {
    id: 'computer-science',
    name: 'Computer Science',
    shortLabel: 'Computer Science',
    category: 'Academic',
    fillColor: '#DDF0E6',
    // Stepped tech block east of plaza
    path: 'M 525 148 H 668 V 218 H 580 V 236 H 525 Z',
    labelX: 596,
    labelY: 186,
    description: 'Computing and systems labs.',
    hours: 'Mon–Fri 08:00–22:00',
    facilities: ['Lecture rooms', 'Labs', 'Faculty office'],
  },
  {
    id: 'arts-design',
    name: 'Arts & Design',
    shortLabel: 'Arts & Design',
    category: 'Academic',
    fillColor: '#EAE4F7',
    // Studio wing southwest
    path: 'M 58 292 H 192 V 358 H 58 Z',
    labelX: 125,
    labelY: 328,
    description: 'Design studios and galleries.',
    hours: 'Mon–Fri 08:00–20:00',
    facilities: ['Lecture rooms', 'Labs', 'Faculty office'],
  },
  {
    id: 'dentistry',
    name: 'Dentistry',
    shortLabel: 'Dentistry',
    category: 'Academic',
    fillColor: '#DDF0E6',
    // Clinical wing south-center
    path: 'M 225 292 H 355 V 360 H 285 V 342 H 225 Z',
    labelX: 290,
    labelY: 322,
    description: 'Dental clinics and teaching labs.',
    hours: 'Mon–Fri 08:00–19:00',
    facilities: ['Lecture rooms', 'Labs', 'Faculty office'],
  },
  {
    id: 'engineering',
    name: 'Engineering',
    shortLabel: 'Engineering',
    category: 'Academic',
    fillColor: '#DCEBFA',
    // Large L-shaped workshop complex south-east
    path: 'M 390 278 H 545 V 358 H 450 V 332 H 390 Z',
    labelX: 468,
    labelY: 312,
    description: 'Engineering workshops and halls.',
    hours: 'Mon–Fri 08:00–21:30',
    facilities: ['Lecture rooms', 'Labs', 'Faculty office'],
  },
  {
    id: 'admin',
    name: 'Admin Building',
    shortLabel: 'Admin Building',
    category: 'Services',
    fillColor: '#F7EBD9',
    // East service block
    path: 'M 575 278 H 685 V 356 H 575 Z',
    labelX: 630,
    labelY: 320,
    description: 'Registrar and student affairs.',
    hours: 'Mon–Fri 08:30–17:00',
    facilities: ['Registration', 'Student affairs', 'Finance office'],
  },
  {
    id: 'parking',
    name: 'Parking',
    shortLabel: 'Parking',
    category: 'Parking',
    fillColor: '#E5E9F0',
    // East parking lot zone
    path: 'M 712 52 H 825 V 352 H 712 Z',
    labelX: 768,
    labelY: 78,
    description: 'Campus permit and visitor bays.',
    hours: 'Daily 06:00–23:30',
    facilities: ['Student parking', 'Visitor parking'],
  },
];

export const StudentGuideView: React.FC<StudentGuideViewProps> = ({
  student,
  tasks,
  onSelectTask,
  onSelectCourse,
}) => {
  // First building selected is Main Building
  const [selectedBuilding, setSelectedBuilding] = useState<CampusBuilding>(CAMPUS_BUILDINGS[0]);
  const [hoveredBuildingId, setHoveredBuildingId] = useState<string | null>(null);

  const evaluatedCourses = student.courses.map((c) => ({
    record: c,
    standing: evaluateCourseStanding(c, tasks),
  }));

  // Up to 2 Focus chips in one row
  const focusChips = evaluatedCourses
    .filter((item) => item.standing.label === 'Focus')
    .slice(0, 2);

  // This week: 3 to 5 actions
  const thisWeekActions = [...tasks]
    .filter((t) => t.status !== 'done')
    .sort((a, b) => {
      const aOver = isTaskOverdue(a) ? 0 : 1;
      const bOver = isTaskOverdue(b) ? 0 : 1;
      if (aOver !== bOver) return aOver - bOver;
      return a.status === 'urgent' ? -1 : 1;
    })
    .slice(0, 4);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--density-section-gap)' }}>
      {/* Page Title (2 words) + Focus Chips Row */}
      <div className="sah-card flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-semibold" style={{ fontSize: 'var(--font-base)' }}>
          Student guide
        </h1>

        {focusChips.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}>
              Focus areas
            </span>
            {focusChips.map(({ record }) => (
              <button
                key={record.course}
                type="button"
                onClick={() => onSelectCourse(record)}
                className="px-2.5 py-1 rounded font-semibold cursor-pointer flex items-center gap-1.5"
                style={{
                  backgroundColor: 'var(--color-pastel-blue)',
                  border: '1px solid var(--color-border)',
                  fontSize: 'var(--font-xs)',
                }}
              >
                <StatusDot status="soon" customLabel={record.course} />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ONE card per course: name, status word, "Mark 78 / On time 58%", one 3-word next step */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
        <div
          className="px-3.5 py-2 rounded flex items-center justify-between"
          style={{ backgroundColor: 'var(--color-pastel-blue)' }}
        >
          <h2 className="font-semibold" style={{ fontSize: 'var(--font-xs)' }}>
            Courses
          </h2>
          <span className="tabular-nums" style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}>
            {evaluatedCourses.length}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {evaluatedCourses.map(({ record, standing }) => (
            <button
              key={record.course}
              type="button"
              onClick={() => onSelectCourse(record)}
              className="sah-card-interactive w-full text-left flex items-center justify-between gap-4 cursor-pointer"
            >
              <div className="min-w-0 flex-1">
                <div className="font-semibold truncate" style={{ fontSize: 'var(--font-sm)' }}>
                  {record.course}
                </div>
                <div
                  className="truncate mt-0.5"
                  style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}
                >
                  {standing.shortStep}
                </div>
              </div>

              <div className="flex flex-col items-end shrink-0 gap-0.5">
                <StatusDot status={standing.dotStatus} customLabel={standing.label} />
                <span
                  className="tabular-nums whitespace-nowrap"
                  style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}
                >
                  Mark {record.mark} / On time {record.onTimeRate}%
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* This week (3 to 5 actions) */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
        <div
          className="px-3.5 py-2 rounded flex items-center justify-between"
          style={{ backgroundColor: 'var(--color-pastel-blue)' }}
        >
          <h2 className="font-semibold" style={{ fontSize: 'var(--font-xs)' }}>
            This week
          </h2>
          <span className="tabular-nums" style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}>
            {thisWeekActions.length}
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--density-item-gap)' }}>
          {thisWeekActions.map((act) => (
            <button
              key={act.id}
              type="button"
              onClick={() => onSelectTask(act)}
              className="sah-card-interactive w-full text-left flex items-center justify-between gap-4 cursor-pointer"
            >
              <div className="min-w-0 flex-1">
                <div className="font-semibold truncate" style={{ fontSize: 'var(--font-sm)' }}>
                  {limitWords(act.title, 5)}
                </div>
                <div
                  className="truncate mt-0.5"
                  style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}
                >
                  {act.course} · {limitWords(act.actionDetail, 3)}
                </div>
              </div>

              <div className="flex flex-col items-end shrink-0 gap-0.5">
                <StatusDot
                  status={isTaskOverdue(act) || act.status === 'urgent' ? 'urgent' : 'soon'}
                  customLabel={isTaskOverdue(act) ? 'Overdue' : 'Due soon'}
                />
                <span
                  className="tabular-nums"
                  style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}
                >
                  {act.dueDate}
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Redesigned Illustrated Campus Map */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
        <div
          className="px-3.5 py-2 rounded flex flex-wrap items-center justify-between gap-3"
          style={{ backgroundColor: 'var(--color-pastel-blue)' }}
        >
          <h2 className="font-semibold" style={{ fontSize: 'var(--font-xs)' }}>
            Campus map
          </h2>

          {/* Short Legend: Academic, Services, Parking */}
          <div className="flex flex-wrap items-center gap-3" style={{ fontSize: 'var(--font-xs)' }}>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-sm inline-block"
                style={{ backgroundColor: '#DCEBFA', border: '1px solid #94A3B8' }}
              />
              <span>Academic</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-sm inline-block"
                style={{ backgroundColor: '#F7EBD9', border: '1px solid #94A3B8' }}
              />
              <span>Services</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-sm inline-block"
                style={{ backgroundColor: '#E5E9F0', border: '1px solid #94A3B8' }}
              />
              <span>Parking</span>
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Illustrated Top-Down SVG Map */}
          <div className="lg:col-span-8 sah-card p-3 overflow-x-auto">
            <svg
              viewBox="0 0 860 390"
              className="w-full h-auto rounded"
              role="img"
              aria-label="Campus map"
            >
              {/* Pale green lawn background */}
              <rect
                x="4"
                y="4"
                width="852"
                height="382"
                rx="10"
                fill="#EEF5EC"
                stroke="var(--color-border)"
                strokeWidth="1.5"
              />

              {/* Soft green lawn patches */}
              <ellipse cx="265" cy="95" rx="42" ry="26" fill="#E1EFE0" />
              <ellipse cx="475" cy="222" rx="45" ry="24" fill="#E1EFE0" />
              <ellipse cx="185" cy="272" rx="35" ry="16" fill="#E1EFE0" />

              {/* Curved perimeter & access roads (light grey) */}
              <path
                d="M 15 158 Q 220 150, 410 158 T 708 158"
                fill="none"
                stroke="#D9DFE7"
                strokeWidth="18"
                strokeLinecap="round"
              />
              <path
                d="M 15 268 Q 260 274, 510 266 T 708 266"
                fill="none"
                stroke="#D9DFE7"
                strokeWidth="16"
                strokeLinecap="round"
              />
              <path
                d="M 210 14 Q 204 195, 212 376"
                fill="none"
                stroke="#D9DFE7"
                strokeWidth="14"
                strokeLinecap="round"
              />
              <path
                d="M 512 14 Q 518 195, 512 376"
                fill="none"
                stroke="#D9DFE7"
                strokeWidth="14"
                strokeLinecap="round"
              />

              {/* Central Plaza in the middle */}
              <rect
                x="358"
                y="156"
                width="138"
                height="96"
                rx="16"
                fill="#F5F2EB"
                stroke="#D5DCE4"
                strokeWidth="1.5"
              />
              <circle cx="427" cy="204" r="18" fill="#E3EDF7" stroke="#B8C7D9" strokeWidth="1.2" />
              <circle cx="427" cy="204" r="6" fill="#9BB8D8" />
              <text
                x="427"
                y="241"
                textAnchor="middle"
                fill="#6B7280"
                fontSize="10"
                fontFamily="var(--font-sans)"
              >
                Central Plaza
              </text>

              {/* Walking paths connecting buildings & plaza */}
              <path
                d="M 140 135 L 210 158 M 412 142 L 427 156 M 285 190 L 358 198 M 525 186 L 496 198 M 427 252 L 445 278"
                fill="none"
                stroke="#CBD4DF"
                strokeWidth="4"
                strokeDasharray="5 4"
              />

              {/* Buildings footprints */}
              {CAMPUS_BUILDINGS.map((b) => {
                const isSelected = selectedBuilding.id === b.id;
                const isHovered = hoveredBuildingId === b.id;

                return (
                  <g
                    key={b.id}
                    onClick={() => setSelectedBuilding(b)}
                    onMouseEnter={() => setHoveredBuildingId(b.id)}
                    onMouseLeave={() => setHoveredBuildingId(null)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedBuilding(b);
                      }
                    }}
                    tabIndex={0}
                    role="button"
                    aria-label={b.name}
                    className="cursor-pointer transition-opacity"
                  >
                    <path
                      d={b.path}
                      fill={b.fillColor}
                      stroke={
                        isSelected
                          ? '#3B6FB6'
                          : isHovered
                          ? '#5A87C5'
                          : '#9AA8B8'
                      }
                      strokeWidth={isSelected ? '3' : isHovered ? '2.2' : '1.3'}
                      strokeLinejoin="round"
                    />

                    {/* Simple parking lot stall markings inside Parking */}
                    {b.id === 'parking' && (
                      <g stroke="#B8C2CE" strokeWidth="1.2">
                        <line x1="724" y1="115" x2="758" y2="115" />
                        <line x1="724" y1="140" x2="758" y2="140" />
                        <line x1="724" y1="165" x2="758" y2="165" />
                        <line x1="724" y1="190" x2="758" y2="190" />
                        <line x1="724" y1="215" x2="758" y2="215" />
                        <line x1="724" y1="240" x2="758" y2="240" />
                        <line x1="724" y1="265" x2="758" y2="265" />
                        <line x1="724" y1="290" x2="758" y2="290" />
                        <line x1="778" y1="115" x2="812" y2="115" />
                        <line x1="778" y1="140" x2="812" y2="140" />
                        <line x1="778" y1="165" x2="812" y2="165" />
                        <line x1="778" y1="190" x2="812" y2="190" />
                        <line x1="778" y1="215" x2="812" y2="215" />
                        <line x1="778" y1="240" x2="812" y2="240" />
                        <line x1="778" y1="265" x2="812" y2="265" />
                        <line x1="778" y1="290" x2="812" y2="290" />
                      </g>
                    )}

                    <text
                      x={b.labelX}
                      y={b.labelY}
                      textAnchor="middle"
                      fill="#1F2937"
                      fontSize="11"
                      fontWeight={isSelected ? '600' : '500'}
                      fontFamily="var(--font-sans)"
                    >
                      {b.shortLabel}
                    </text>
                  </g>
                );
              })}

              {/* Small Trees / Green Canopy Dots */}
              {[
                { cx: 252, cy: 76 },
                { cx: 274, cy: 102 },
                { cx: 306, cy: 64 },
                { cx: 486, cy: 132 },
                { cx: 344, cy: 174 },
                { cx: 506, cy: 238 },
                { cx: 202, cy: 278 },
                { cx: 372, cy: 332 },
                { cx: 688, cy: 136 },
              ].map((tree, idx) => (
                <g key={idx}>
                  <circle
                    cx={tree.cx}
                    cy={tree.cy}
                    r="8"
                    fill="#C5DFC3"
                    stroke="#8FB68D"
                    strokeWidth="1.2"
                  />
                  <circle cx={tree.cx - 2} cy={tree.cy - 2} r="2.5" fill="#DCECDD" />
                </g>
              ))}

              {/* "You are here" dot near Main Building */}
              <g>
                <circle
                  cx="392"
                  cy="148"
                  r="7"
                  fill="#DCEBFA"
                  stroke="#3B6FB6"
                  strokeWidth="1.5"
                />
                <circle cx="392" cy="148" r="3.2" fill="#3B6FB6" />
                <text
                  x="392"
                  y="135"
                  textAnchor="middle"
                  fill="#3B6FB6"
                  fontSize="9.5"
                  fontWeight="600"
                  fontFamily="var(--font-sans)"
                >
                  You are here
                </text>
              </g>

              {/* Small Compass Rose (top-right corner) */}
              <g transform="translate(826, 28)">
                <circle
                  cx="0"
                  cy="0"
                  r="14"
                  fill="#FFFFFF"
                  stroke="#CBD4DF"
                  strokeWidth="1.2"
                />
                <polygon points="0,-10 -3,0 0,-2 3,0" fill="#3B6FB6" />
                <polygon points="0,10 -3,0 0,2 3,0" fill="#94A3B8" />
                <text
                  x="0"
                  y="-16"
                  textAnchor="middle"
                  fill="#6B7280"
                  fontSize="8.5"
                  fontWeight="600"
                  fontFamily="var(--font-sans)"
                >
                  N
                </text>
              </g>
            </svg>
          </div>

          {/* Building Details Card (no status tags, shows Name, 1-line description, hours, and Facilities) */}
          <div className="lg:col-span-4 sah-card space-y-3">
            <div>
              <h3 className="font-semibold" style={{ fontSize: 'var(--font-sm)' }}>
                {selectedBuilding.name}
              </h3>
              <div
                className="mt-0.5"
                style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}
              >
                {selectedBuilding.description}
              </div>
            </div>

            <div
              className="py-2 tabular-nums"
              style={{
                borderTop: '1px solid var(--color-border)',
                borderBottom: '1px solid var(--color-border)',
                fontSize: 'var(--font-xs)',
                color: 'var(--color-text)',
              }}
            >
              {selectedBuilding.hours}
            </div>

            <div className="space-y-1.5">
              <div
                className="font-semibold"
                style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}
              >
                Facilities
              </div>
              <div className="flex flex-wrap gap-1.5">
                {selectedBuilding.facilities.map((fac) => (
                  <span
                    key={fac}
                    className="px-2.5 py-1 rounded"
                    style={{
                      fontSize: 'var(--font-xs)',
                      backgroundColor: 'var(--color-bg)',
                      border: '1px solid var(--color-border)',
                      color: 'var(--color-text)',
                    }}
                  >
                    {fac}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Compact clickable list of all buildings under the map */}
        <div className="sah-card flex flex-wrap items-center gap-1.5">
          {CAMPUS_BUILDINGS.map((b) => {
            const active = selectedBuilding.id === b.id;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => setSelectedBuilding(b)}
                className="px-2.5 py-1 rounded font-semibold cursor-pointer whitespace-nowrap transition-colors"
                style={{
                  fontSize: 'var(--font-xs)',
                  backgroundColor: active ? 'var(--color-pastel-blue)' : 'var(--color-bg)',
                  border: active
                    ? '1px solid var(--color-primary-btn)'
                    : '1px solid var(--color-border)',
                  color: 'var(--color-text)',
                }}
              >
                {b.shortLabel}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
