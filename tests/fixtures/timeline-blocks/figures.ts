/**
 * Timeline and blocks data for the tests, for what no Study page draws: a moment at the end of the scale,
 * states over three rows with the strong one first, ticks that are words, the arrow between boxes in one row,
 * four steps that share a mark, and reports of three lines with the failure in the middle. All of it is made
 * up. A writer gives the sources when a Study page uses any of it.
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

export const chain = {
  id: 'chain',
  type: 'blocks',
  title: 'One order through four steps',
  description: 'Each step leads to the next one. All four hold the same order number.',
  mark: '7',
  steps: [
    { name: 'Create', where: 'Shop', shows: 'POST /orders', words: 'Order 7 is new' },
    { name: 'Pay', where: 'Bank', shows: 'Charge for 7', words: 'Amount: 70' },
    { name: 'Pack', where: 'Depot', shows: 'Scan 7', words: 'One parcel' },
    { name: 'Deliver', where: 'Driver', shows: '/orders/7/done', words: 'Signed for' },
  ],
};

export const runs = {
  id: 'runs',
  type: 'blocks',
  title: 'A retry finds the unsteady test',
  description: 'Both reports have three lines.',
  panels: [
    { name: 'First run', report: [{ name: 'opens an order', result: 'Passed' }, { name: 'shows the total after a late reply', result: 'Failed' }, { name: 'signs out', result: 'Passed' }], result: '1 failed' },
    { name: 'Second run', report: [{ name: 'opens an order', result: 'Passed' }, { name: 'shows the total after a late reply', result: 'Passed' }, { name: 'signs out', result: 'Passed' }], result: '0 failed' },
  ],
};

export const figures = [match, states, stages, pipeline, chain, runs];