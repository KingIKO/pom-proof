/**
 * Timeline and blocks data for the tests, in the shape of the approved mockups
 * (docs/design/study-diagrams/b2-timeline.html and b2-blocks.html) for `scope` and `database`. `match`,
 * `states` and `pipeline` cover what no mockup draws: a moment at the end of the scale, states over three
 * rows with the strong one first, and the arrow between boxes in one row. `scope` follows the Playwright,
 * pytest and pytest-xdist docs, and holds only while no test fails, because a failure ends the Playwright
 * worker. The rest is made up. A writer gives the sources when a Study page uses any of it.
 */
export const scope = {
  id: 'scope',
  type: 'timeline',
  title: 'Scope sets how long a fixture lives',
  note: 'Each bar is one copy, from setup to teardown. Four tests run on two workers and none fails.',
  description: 'The two workers run at the same time.',
  ticks: { name: 'Test', labels: ['1', '2', '3', '4'] },
  groups: [{ label: 'Worker 1', from: 0, to: 2 }, { label: 'Worker 2', from: 2, to: 4 }],
  parallel: true,
  lanes: [{
    entries: [
      { name: 'Test', detail: 'or function in pytest', spans: [{ from: 0, to: 1 }, { from: 1, to: 2 }, { from: 2, to: 3 }, { from: 3, to: 4 }] },
      { name: 'Worker', detail: 'Playwright', spans: [{ from: 0, to: 2 }, { from: 2, to: 4 }] },
      { name: 'Session', detail: 'pytest with xdist', spans: [{ from: 0, to: 2 }, { from: 2, to: 4 }] },
    ],
  }],
};

export const match = {
  id: 'match',
  type: 'timeline',
  title: 'Repeated reads end at a match',
  description: 'Both rows start at the same point.',
  steps: 12,
  lanes: [{
    mark: { label: 'Match', at: 12 },
    entries: [{ name: 'One read', spans: [{ from: 5, to: 6 }], outcome: 'Too early' }, { name: 'Repeated reads', spans: [{ from: 5, to: 12 }], strong: true }],
  }],
};

export const states = {
  id: 'states',
  type: 'timeline',
  title: 'Three ways to read a loading page',
  description: 'All three rows start at the same point, while the page shows Loading.',
  states: { name: 'Page text', labels: ['Empty', 'Loading', 'Ready'] },
  lanes: [{
    entries: [
      { name: 'Repeated reads', spans: [{ from: 1, to: 3 }], strong: true, words: 'Reads until Ready shows', outcome: 'Match', result: 'passes' },
      { name: 'Wait, then read', spans: [{ from: 1, to: 3 }], words: 'Pauses, then reads once', outcome: 'Match', result: 'passes' },
      { name: 'One read', spans: [{ from: 1, to: 2 }], words: 'Reads once', outcome: 'No match', result: 'fails' },
    ],
  }],
};

export const database = {
  id: 'database',
  type: 'blocks',
  title: 'Separate contexts, one shared database',
  note: 'Each test gets its own browser context. Both tests reach the same database.',
  description: 'The two tests stand side by side, above the one database they share.',
  tiers: [
    [
      { title: 'Test A', parts: [{ name: 'Browser context', items: ['Cookies', 'Storage'] }], linkTo: { label: 'saves to', target: 'database' } },
      { title: 'Test B', parts: [{ name: 'Browser context', items: ['Cookies', 'Storage'] }], linkTo: { label: 'saves to', target: 'database' } },
    ],
    [{ id: 'database', title: 'Server database', strong: true, parts: [{ name: 'Order for Test A' }, { name: 'Order for Test B' }] }],
  ],
};

export const pipeline = {
  id: 'pipeline',
  type: 'blocks',
  title: 'A build passes through three stages',
  description: 'Build, Test and Deploy stand in a row, above the log.',
  tiers: [
    [
      { title: 'Build', linkTo: { label: 'hands over to', target: 'test' } },
      { id: 'test', title: 'Test', parts: [{ name: 'Suite', strong: true, items: ['Unit', 'API'] }], linkTo: { label: 'hands over to', target: 'deploy' } },
      { id: 'deploy', title: 'Deploy', linkTo: { label: 'writes to', target: 'log' } },
    ],
    [{ id: 'log', title: 'Log' }],
  ],
};

export const figures = [scope, match, states, database, pipeline];