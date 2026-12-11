// Starting data: default presets, plus the to-do sheet as it stood on Dec 11, 2026.
(function () {
  const P = (window.P = window.P || {});

  P.defaultPresets = function () {
    return [
      { id: 'hw', name: 'Homework', title: '', classIds: [], types: ['homework'], due: 'next', progress: 'todo',
        fields: [{ label: 'Section', prefix: '' }, { label: 'Pages', prefix: 'pg.' }, { label: 'Questions', prefix: 'q#' }] },
      { id: 'sg', name: 'Study guide', title: 'Study guide', classIds: [], types: ['study'], due: 'none', progress: 'todo',
        fields: [{ label: 'For', prefix: '' }] },
      { id: 'rt', name: 'Retake', title: 'Retake', classIds: [], types: ['retake', 'talk'], due: 'none', progress: 'todo',
        fields: [{ label: 'Sections', prefix: '' }] },
      { id: 'blank', name: 'Blank', title: '', classIds: [], types: [], due: 'none', progress: 'todo',
        fields: [{ label: 'Description', prefix: '' }] }
    ];
  };

  P.blankState = function () {
    return { v: 2, settings: { theme: 'default', mode: null, lastClass: null, overrides: {},
        schedule: { mode: 'ab', pattern: 'weekly', week: { 1: 'black', 2: 'red', 3: 'alt', 4: 'black', 5: 'red' }, alt: null, anchor: null } },
      periods: [], presets: P.defaultPresets(),
      assignments: [], events: [], views: [], updatedAt: Date.now() };
  };

  P.sampleState = function () {
    const s = P.blankState();
    s.periods = [
      { id: 'bio', code: 'R1', day: 'red', name: 'Biology', short: 'Bio' },
      { id: 'geo', code: 'R2', day: 'red', name: 'Geometry', short: 'Geo' },
      { id: 'span', code: 'R3', day: 'red', name: 'Spanish', short: 'Span' },
      { id: 'pe', code: 'R4', day: 'red', name: 'Physical Ed.', short: 'PE' },
      { id: 'bible', code: 'B1', day: 'black', name: 'Bible', short: 'Bible' },
      { id: 'free', code: 'B2', day: 'black', name: 'Free Period', short: 'Free' },
      { id: 'alg2', code: 'B3', day: 'black', name: 'Algebra 2', short: 'Alg 2' },
      { id: 'eng', code: 'B4', day: 'black', name: 'English', short: 'Eng' }
    ];
    s.events = [{ id: 'ch5', classId: 'alg2', title: 'Ch. 5 test retake', date: null, time: '', type: 'Test', notes: 'Talk to Dr. Williams first' }];
    const rows = [
      ['Finished', 'geo', 'Final study guide', ['Study'], 'No', '2026-12-08', '2026-12-15'],
      ['Queued', 'bio', 'Final study guide', ['Study'], 'No', '2026-12-08', '2026-12-15'],
      ['Finished', 'eng', 'Quiz 3 study guide', ['Study'], 'No', '2026-12-09', '2026-12-14'],
      ['Ignored', 'eng', 'Index cards', ['Maybe', 'Study', 'Work'], 'No', '2026-12-09', '2026-12-14'],
      ['Queued', 'alg2', 'Final study guide', ['Study'], 'No', '2026-12-09', '2026-12-17'],
      ['Finished', 'bible', 'Project 2: research', ['Study', 'Project'], 'No', '2026-10-27', '2026-12-14'],
      ['Finished', 'bible', 'Project 2: personal writing', ['Project', 'Work'], 'No', '2026-10-27', '2026-12-14'],
      ['Finished', 'bible', 'Project 2: cumulative writing', ['Project', 'Work'], 'No', '2026-10-27', '2026-12-14'],
      ['Finished', 'bible', 'Project 2: slides', ['Project', 'Work'], 'No', '2026-10-27', '2026-12-14'],
      ['Finished', 'span', '-ER, -IR, SER, ESTAR, TENER Packet', ['Work'], 'No', '2026-12-01', null],
      ['Unstarted', 'alg2', 'Talk to Dr. Williams about Ch. 5 test retake', ['Maybe', 'Make-up', 'Discuss'], 'Not Assigned', null, null, 'ch5'],
      ['Beyond scope', 'alg2', 'Possibly ask about extra credit', ['Discuss'], 'Not Assigned', null, null],
      ['Queued', 'alg2', 'Redo 4.1, 4.2, 4.3', ['Work', 'Discuss'], 'No', null, null],
      ['Unstarted', 'geo', '4.4–4.6 quiz retake', ['Retake', 'Discuss'], 'No', null, null],
      ['Unstarted', 'geo', '5.5–5.6 quiz retake', ['Maybe', 'Retake', 'Discuss'], 'No', null, null],
      ['Beyond scope', 'eng', 'Take Grammar Quiz 2', ['Make-up', 'Discuss'], 'No', null, null],
      ['Unstarted', 'eng', 'Ask about "Differing media" reading', ['Discuss'], 'Not Assigned', null, null]
    ];
    s.assignments = rows.map((r, i) => ({
      id: 'a' + (i + 1), order: i + 1, progress: r[0], classId: r[1], description: r[2], types: r[3], turnedIn: r[4],
      assigned: r[5], due: r[6], eventId: r[7] || null, presetId: null, fields: {}, notes: '', createdAt: Date.now()
    }));
    s.presets[0].classIds = ['alg2', 'geo'];
    return s;
  };
})();
