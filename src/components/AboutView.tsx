import React from 'react';

const ABOUT_CARDS = [
  {
    header: '1. The Problem / Need Worth Solving',
    body: 'University students receive important information through many separate channels such as email, the LMS, messaging apps, and portals. It is hard to see what matters and what needs action, so deadlines are missed. Universities also struggle to reach the right students through one reliable channel.',
  },
  {
    header: '2. The Target User / Customer',
    body: 'Students experience the problem every day and are the main users. University communications offices and administrators benefit by reaching students more reliably. Lecturers benefit when their deadlines and events are seen and acted on.',
  },
  {
    header: '3. The Proposed Solution',
    body: 'Student Action Hub centralizes university announcements in one place. It extracts deadlines, courses, and required actions, turns them into prioritized tasks, targets each announcement to the right students, and includes an AI assistant and a personalized student guide.',
  },
  {
    header: '4. Suitability of the Proposed Solution',
    body: 'The solution fits the problem because it organizes what students need to do, not just what they received. It reduces missed deadlines and information overload, gives universities one channel with measurable reach, and keeps the original message visible so students can verify details. A web app works on phones and laptops with no installation.',
  },
];

export const AboutView: React.FC = () => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--density-section-gap)' }}>
      <div>
        <h1 className="font-semibold" style={{ fontSize: 'var(--font-lg)', color: 'var(--color-text)' }}>
          About us
        </h1>
      </div>

      {/* 2x2 grid on desktop/tablet, 1 column on phones */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {ABOUT_CARDS.map((card) => (
          <div
            key={card.header}
            className="sah-card p-0 overflow-hidden flex flex-col"
          >
            {/* Light blue header strip */}
            <div
              className="px-5 py-3 font-semibold"
              style={{
                backgroundColor: 'var(--color-pastel-blue)',
                color: 'var(--color-text)',
                borderBottom: '1px solid var(--color-border)',
                fontSize: 'var(--font-sm)',
              }}
            >
              {card.header}
            </div>

            {/* Card body */}
            <div
              className="p-5 leading-relaxed flex-1"
              style={{ color: 'var(--color-text)', fontSize: 'var(--font-sm)' }}
            >
              {card.body}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
