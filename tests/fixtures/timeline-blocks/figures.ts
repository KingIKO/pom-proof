/**
 * Timeline and blocks data for the tests, for what no Study page draws: a moment at the end of the scale,
 * states over three rows with the strong one first, ticks that are words, and the arrow between boxes in one row. All of it is
 * made up. A writer gives the sources when a Study page uses any of it.
 */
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

export const stages = {
  id: 'stages',
  type: 'timeline',
  title: 'When each suite runs',
  description: 'The bars step from left to right.',
  ticks: { name: 'Stage', labels: ['PR', 'Main', 'Live'] },
  lanes: [{
    entries: [
      { name: 'Short suite', spans: [{ from: 0, to: 1 }], strong: true },
      { name: 'Long suite', spans: [{ from: 1, to: 2 }] },
      { name: 'Live suite', spans: [{ from: 2, to: 3 }] },
    ],
  }],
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

export const figures = [match, states, stages, pipeline];