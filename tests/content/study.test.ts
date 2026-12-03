import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { kindProblems } from '../support/diagram-rules';
import { normalizeProse, scanProse, sentencesOf } from '../support/plain-language';
import { discoverProblems, root } from '../support/problems';
import { discoverQuestions, questionTopics } from '../support/questions';
import {
  discoverStudyModules, discoverStudyPages, plannedPages, readTopicMap, studyFigure, topicMapUrls,
  type DiscoveredStudyModule, type DiscoveredStudyPage, type TopicMap, type TopicMapConcept,
} from '../support/study';

/**
 * The Study authoring rules (practice and study plan, sections 3 and 4), checked from the files
 * and independently of the collection schema: page shape, word limits and the minutes formula,
 * a planned slug and prerequisites that agree with the topic map, practice and question topics
 * that match real content, sources from the map's concepts, a recap that does not repeat the
 * body, and the plain-language rules on every Study file.
 */

const headings = ['What it is', 'How it works', 'Why it helps', 'When not to use it'];
const required = ['title', 'module', 'order', 'level', 'summary', 'minutes', 'outcomes', 'useWhen', 'avoidWhen', 'sources'];
const allowed = new Set([...required, 'prerequisites', 'practiceTopics', 'questionTopics', 'examples', 'diagrams', 'whatChanged', 'expertsDisagree', 'mistakes', 'habits']);
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const levels = ['core', 'extended'];
const sourceTypes = ['primary', 'practitioner'];
const pageId = /^[a-z0-9]+(?:-[a-z0-9]+)*\/[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** Maximum consecutive words a recap item, mistake pair or habit entry can reuse. */
const sharedLimit = 4;
/**
 * Diagram captions (diagram spec, Captions): a short title that is not a label for the figure itself,
 * such as a leading "Figure 1". The word figure elsewhere in a title is fine.
 */
const titleWords = 7;
const titleLabels = /^\s*(?:figure|fig\.)\s*\d+|\b(?:diagram of|this shows)\b/i;

/** Every string a diagram shows or reads out, with where it sits; the id and type are not text. */
function diagramTexts(value: unknown, at: string): Array<[string, string]> {
  if (typeof value === 'string') return [[at, value]];
  if (Array.isArray(value)) return value.flatMap((item, index) => diagramTexts(item, `${at}[${index}]`));
  if (isRecord(value)) {
    return Object.entries(value).filter(([key]) => key !== 'id' && key !== 'type')
      .flatMap(([key, item]) => diagramTexts(item, `${at}.${key}`));
  }
  return [];
}

const isText = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;
const isRecord = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const textList = (value: unknown): value is string[] => Array.isArray(value) && value.every(isText);
const sentences = (text: string) => sentencesOf(normalizeProse(text)).filter((sentence) => /[\p{L}\p{N}]/u.test(sentence));
/** One sentence that starts with a capital or a number and ends with a full stop or question mark. */
const isSentence = (text: string) => /^[\p{Lu}\p{N}`"]/u.test(text.trim()) && /[.?]$/.test(text.trim()) && sentences(text).length === 1;

function outcomeProblems(outcomes: unknown, min: number, max: number): string[] {
  if (!Array.isArray(outcomes) || outcomes.length < min || outcomes.length > max) {
    return [`outcomes needs ${min} to ${max} text items, has ${Array.isArray(outcomes) ? outcomes.length : 'none'}`];
  }
  return outcomes.flatMap((outcome: unknown, index) => {
    if (!isText(outcome)) return [`outcomes[${index}] must be non-blank text`];
    return isSentence(outcome) ? [] : [`outcomes[${index}] must be one sentence: "${outcome}"`];
  });
}

const proseProblems = (file: string, source: string) => scanProse(file, source).findings
  .map(({ line, rule, detail }) => `${file}:${line} ${rule}: ${detail}`);

const fences = /^ {0,3}(`{3,}|~{3,})([^\n]*)\n([\s\S]*?)^ {0,3}\1[^\n]*$/gm;
const withoutFences = (body: string) => body.replace(fences, '');

/** The ```diagram markers in a body: the ids inside, the info string, and what comes before. */
function diagramMarkers(body: string) {
  return [...body.matchAll(fences)].filter(([, , info]) => /^diagram\b/.test(info.trim())).map((match) => {
    const before = body.slice(0, match.index).split('\n').filter((line) => line.trim());
    return {
      info: match[2].trim(),
      ids: match[3].split('\n').map((line) => line.trim()).filter(Boolean),
      inSection: before.some((line) => /^##[ \t]/.test(line)),
      afterHeading: /^#{1,6}[ \t]/.test(before.at(-1) ?? ''),
    };
  });
}

/** Problems with the `diagrams` field and the markers that place each diagram in the body. */
function diagramProblems(data: Record<string, unknown>, body: string): string[] {
  const found: string[] = [];
  const add = (message: string) => found.push(message);
  const markers = diagramMarkers(body);
  if (!('diagrams' in data)) {
    if (markers.length) add(`the body has ${markers.length} diagram marker(s) but no diagrams field`);
    return found;
  }
  const diagrams = Array.isArray(data.diagrams) ? data.diagrams : [];
  if (diagrams.length < 1 || diagrams.length > 2) add(`diagrams needs 1 or 2 items, has ${diagrams.length}`);
  const ids: string[] = [];
  diagrams.forEach((diagram, index) => {
    const at = `diagrams[${index}]`;
    if (!isRecord(diagram)) {
      add(`${at} must be a diagram`);
      return;
    }
    if (typeof diagram.id !== 'string' || !slug.test(diagram.id)) add(`${at} id "${String(diagram.id)}" must be lowercase words joined by hyphens`);
    else if (ids.includes(diagram.id)) add(`${at} repeats id "${diagram.id}"`);
    else ids.push(diagram.id);
    if (!isText(diagram.type)) add(`${at} needs a type`);
    if (!isText(diagram.title)) add(`${at} needs a title`);
    else {
      const words = wordsOf(diagram.title).length;
      if (words > titleWords) add(`${at} title has ${words} words; write at most ${titleWords}`);
      if (/\.\s*$/.test(diagram.title)) add(`${at} title ends with a full stop`);
      const label = titleLabels.exec(diagram.title)?.[0];
      if (label) add(`${at} title uses "${label}"; state the idea instead`);
    }
    if ('note' in diagram) {
      if (!isText(diagram.note)) add(`${at} note must be text`);
      else if (sentences(diagram.note).length > 2) add(`${at} note has ${sentences(diagram.note).length} sentences; write at most 2`);
    }
    // A matrix is a real table, which is its own text equivalent; every other figure says in words what it shows.
    const { description } = diagram;
    if (diagram.type !== 'matrix' && !(isText(description) || (textList(description) && description.length > 0))) {
      add(`${at} needs a description that says what position, width or length shows`);
    }
    for (const problem of kindProblems(diagram, withoutFences(body))) add(`${at} ${problem}`);
    // Backticks would turn part of a bar label or caption into code; diagram text is plain words.
    for (const [where, text] of diagramTexts(diagram, at)) {
      if (text.includes('`')) add(`${where} uses backticks; write diagram text as plain words`);
    }
  });

  const placed = new Map<string, number>();
  for (const marker of markers) {
    const where = `diagram marker "${marker.ids.join(' ')}"`;
    if (marker.info !== 'diagram') add(`${where} opens with "${marker.info}"; write \`\`\`diagram and nothing else`);
    if (marker.ids.length !== 1) add(`${where} must hold one diagram id, holds ${marker.ids.length}`);
    for (const id of marker.ids) {
      if (!ids.includes(id)) add(`${where} names "${id}", which diagrams does not list`);
      placed.set(id, (placed.get(id) ?? 0) + 1);
    }
    if (!marker.inSection) add(`${where} must sit inside one of the body sections`);
    else if (marker.afterHeading) add(`${where} sits directly after a heading; place it after the paragraph that names its parts`);
  }
  for (const id of ids) {
    const count = placed.get(id) ?? 0;
    if (count !== 1) add(`diagram "${id}" is placed by ${count} markers; place it exactly once`);
  }
  return found;
}

/** Words outside fenced code, so headings and prose count and code does not. */
function bodyWords(body: string) {
  return withoutFences(body).split(/\s+/).filter((token) => /[\p{L}\p{N}]/u.test(token)).length;
}

/** Lowercase words without punctuation or code marks, for comparing wording. */
const wordsOf = (text: string) => text.toLowerCase().match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu) ?? [];

/** The first run of more than `sharedLimit` words that `item` takes from the given text, if any. */
function sharedRun(item: string, body: string) {
  const prose = ` ${wordsOf(withoutFences(body)).join(' ')} `;
  const words = wordsOf(item);
  for (let start = 0; start + sharedLimit < words.length; start += 1) {
    const run = words.slice(start, start + sharedLimit + 1).join(' ');
    if (prose.includes(` ${run} `)) return run;
  }
  return undefined;
}

function mistakeProblems(mistakes: unknown, body: string, avoidWhen: unknown): string[] {
  if (!Array.isArray(mistakes) || mistakes.length < 1 || mistakes.length > 3) {
    return ['mistakes needs 1 to 3 pairs'];
  }
  const found: string[] = [];
  const avoidItems = textList(avoidWhen) ? avoidWhen : [];
  mistakes.forEach((pair, index) => {
    const at = `mistakes[${index}]`;
    if (!isRecord(pair)) {
      found.push(`${at} needs a mistake and an instead`);
      return;
    }
    for (const key of Object.keys(pair)) {
      if (key !== 'mistake' && key !== 'instead') found.push(`${at} has unknown field ${key}`);
    }
    for (const key of ['mistake', 'instead'] as const) {
      const item = pair[key];
      if (!isText(item)) {
        found.push(`${at}.${key} needs text`);
        continue;
      }
      const inBody = sharedRun(item, body);
      if (inBody) found.push(`${at}.${key} repeats "${inBody}" from the body`);
      const inAvoid = avoidItems.map((avoid) => sharedRun(item, avoid)).find(Boolean);
      if (inAvoid) found.push(`${at}.${key} repeats "${inAvoid}" from avoidWhen`);
    }
  });
  return found;
}

const habitKeys: readonly string[] = ['habit', 'ask', 'why'];

function habitProblems(habits: unknown, body: string, avoidWhen: unknown): string[] {
  if (!Array.isArray(habits) || habits.length < 1 || habits.length > 3) {
    return [`habits needs 1 to 3 entries, has ${Array.isArray(habits) ? habits.length : 'none'}`];
  }
  const found: string[] = [];
  const avoidItems = textList(avoidWhen) ? avoidWhen : [];
  habits.forEach((entry, index) => {
    const at = `habits[${index}]`;
    if (!isRecord(entry)) {
      found.push(`${at} needs a habit, an ask and a why`);
      return;
    }
    for (const key of Object.keys(entry)) if (!habitKeys.includes(key)) found.push(`${at} has unknown field ${key}`);
    for (const key of habitKeys) {
      const item = entry[key];
      if (!isText(item)) {
        found.push(`${at}.${key} needs text`);
        continue;
      }
      if (key === 'why') {
        const count = sentences(item).length;
        if (count < 1 || count > 3) found.push(`${at}.why has ${count} sentences; write 1 to 3`);
      } else {
        if (!isSentence(item)) found.push(`${at}.${key} must be one sentence: "${item}"`);
        else if (key === 'ask' && !item.trim().endsWith('?')) found.push(`${at}.ask must end in a question mark: "${item}"`);
        if (item.includes('`')) found.push(`${at}.${key} uses inline code; keep code in the lesson body`);
      }
      const inBody = sharedRun(item, body);
      if (inBody) found.push(`${at}.${key} repeats "${inBody}" from the body`);
      const inAvoid = avoidItems.map((avoid) => sharedRun(item, avoid)).find(Boolean);
      if (inAvoid) found.push(`${at}.${key} repeats "${inAvoid}" from avoidWhen`);
    }
  });
  return found;
}

interface Context {
  modules: ReadonlySet<string>;
  /** Planned pages by id, `<module slug>/<concept slug>`. */
  planned: ReadonlyMap<string, TopicMapConcept>;
  /** Planned page ids by map concept id, such as `m4-c1`. */
  pageOfConcept: ReadonlyMap<string, string>;
  problemTopics: ReadonlySet<string>;
  questionCounts: ReadonlyMap<string, number>;
  urls: ReadonlyMap<string, ReadonlySet<string>>;
  today: string;
}

/** Problems with one page, each naming the field and what is wrong. */
function pageProblems(page: DiscoveredStudyPage, context: Context): string[] {
  const found: string[] = [];
  const add = (message: string) => found.push(message);
  const data = page.frontmatter;

  for (const key of required) if (!(key in data)) add(`missing ${key}`);
  for (const key of Object.keys(data)) if (!allowed.has(key)) add(`unknown field ${key}`);
  if (!slug.test(page.folder) || !slug.test(page.slug) || page.id.split('/').length !== 2) {
    add(`file must be content/study/<module>/<page>.md in lowercase words joined by hyphens`);
  }
  if (data.module !== page.folder) add(`module "${String(data.module)}" must match its folder "${page.folder}"`);
  if (!context.modules.has(page.folder)) add(`folder "${page.folder}" has no module file in content/study-modules`);

  if (!isText(data.title)) add('title must be text');
  if (!Number.isInteger(data.order) || (data.order as number) < 1) add('order must be a whole number from 1');
  if (!levels.includes(data.level as string)) add(`level "${String(data.level)}" must be core or extended`);
  // The file name is the concept's slug. `order` only sorts pages, so it is not compared.
  const concept = context.planned.get(page.id);
  if (!concept) {
    add(`"${page.id}" is not a planned page: give it a concept with slug "${page.slug}" in the ${page.folder} module of .notes/study/topic-map.json`);
  } else if (data.level !== concept.level) {
    add(`level "${String(data.level)}" differs from topic map ${concept.id}, which is ${concept.level}`);
  }

  if (!isText(data.summary)) add('summary must be text');
  else if (sentences(data.summary).length > 2) add(`summary has ${sentences(data.summary).length} sentences; write at most 2`);

  found.push(...outcomeProblems(data.outcomes, 2, 4));
  for (const key of ['useWhen', 'avoidWhen'] as const) {
    const list = data[key];
    if (!textList(list) || list.length === 0) add(`${key} needs at least one text item`);
    else {
      list.forEach((item, index) => {
        // A comma inside an unquoted [flow, list] splits one item into two; each half then fails here.
        if (!isSentence(item)) add(`${key}[${index}] must be one sentence: "${item}"`);
        const run = sharedRun(item, page.body);
        if (run) add(`${key}[${index}] repeats "${run}" from the body; write the recap in other words`);
      });
    }
  }

  if ('mistakes' in data) found.push(...mistakeProblems(data.mistakes, page.body, data.avoidWhen));
  if ('habits' in data) found.push(...habitProblems(data.habits, page.body, data.avoidWhen));
  if ('mistakes' in data && 'habits' in data) add('has both mistakes and habits; replace the mistakes with habits in the same edit');

  const words = bodyWords(page.body);
  if (words < 200 || words > 450) add(`body has ${words} words outside code; write 200 to 450`);
  const headingLines = [...withoutFences(page.body).matchAll(/^(#{1,6})[ \t]+(.+?)[ \t#]*$/gm)];
  const sections = headingLines.filter(([, level]) => level.length <= 2).map(([, level, text]) => `${level} ${text.trim()}`);
  const expected = headings.map((heading) => `## ${heading}`);
  if (sections.join('|') !== expected.join('|')) add(`body sections must be ${expected.join(', ')} in order; found ${sections.join(', ') || 'none'}`);
  const examples = Array.isArray(data.examples) ? data.examples : [];
  if ('examples' in data && (examples.length < 1 || examples.length > 2)) add(`examples needs 1 or 2 items, has ${examples.length}`);
  const minutes = Math.ceil(words / 200) + (examples.length ? 1 : 0);
  if (data.minutes !== minutes) add(`minutes is ${String(data.minutes)}; ${words} words${examples.length ? ' and an example' : ''} make ${minutes}`);
  // Figures add nothing to the minutes (owner, 2026-11-28): their markers are fences, which bodyWords skips.
  found.push(...diagramProblems(data, page.body));

  const prerequisites = data.prerequisites ?? [];
  if (!Array.isArray(prerequisites)) add('prerequisites must be a list');
  else {
    const planned = (concept?.prerequisites ?? []).map((id) => context.pageOfConcept.get(id) ?? id);
    for (const id of prerequisites) {
      if (typeof id !== 'string' || !pageId.test(id)) add(`prerequisite "${String(id)}" must be <module>/<page>`);
      else if (id === page.id) add('a page cannot be its own prerequisite');
      else if (!context.planned.has(id)) add(`prerequisite "${id}" is not a planned page in .notes/study/topic-map.json`);
      else if (concept && !planned.includes(id)) {
        add(`prerequisite "${id}" is not among ${concept.id}'s prerequisites in the topic map: ${planned.join(', ') || 'none'}`);
      }
    }
    if (concept) {
      for (const id of planned) if (!prerequisites.includes(id)) add(`prerequisites leave out ${id}, which the topic map lists for ${concept.id}`);
    }
  }

  const practice = data.practiceTopics ?? [];
  if (!Array.isArray(practice)) add('practiceTopics must be a list');
  else for (const topic of practice) if (!context.problemTopics.has(topic as string)) add(`practice topic "${String(topic)}" matches no problem`);
  const asked = data.questionTopics ?? [];
  if (!Array.isArray(asked)) add('questionTopics must be a list');
  else {
    for (const topic of asked) {
      if (!questionTopics.includes(topic as never)) add(`question topic "${String(topic)}" is not one of ${questionTopics.join(', ')}`);
      else if (!context.questionCounts.get(topic as string)) add(`question topic "${String(topic)}" has no questions`);
    }
  }

  const sources = Array.isArray(data.sources) ? data.sources : [];
  if (!sources.length) add('sources needs at least one source');
  const listedUrls = new Set<string>();
  sources.forEach((source, index) => {
    if (!isRecord(source) || !isText(source.label) || !isText(source.url) || !sourceTypes.includes(source.type as string)) {
      add(`sources[${index}] needs a label, a url and a type of primary or practitioner`);
      return;
    }
    if (listedUrls.has(source.url)) add(`sources[${index}] repeats ${source.url}`);
    listedUrls.add(source.url);
    const types = context.urls.get(source.url);
    if (!types) add(`sources[${index}] ${source.url} is not in a concept's sources in .notes/study/topic-map.json`);
    else if (!types.has(source.type as string)) add(`sources[${index}] is ${String(source.type)}; the topic map calls it ${[...types].join(' or ')}`);
  });
  if (sources.length && !sources.some((source) => isRecord(source) && source.type === 'primary')) add('sources needs at least one primary source');

  if ('whatChanged' in data) {
    const changed = data.whatChanged;
    const checked = isRecord(changed) ? changed.checked : undefined;
    const day = checked instanceof Date ? checked.toISOString().slice(0, 10) : String(checked ?? '');
    if (!isRecord(changed) || !/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(Date.parse(day))) add('whatChanged.checked must be a date such as 2026-11-27');
    else if (day > context.today) add(`whatChanged.checked ${day} is in the future`);
    if (!isRecord(changed) || !textList(changed.items) || !changed.items.length) add('whatChanged.items needs at least one text item');
  }

  if ('expertsDisagree' in data) {
    const disputes = data.expertsDisagree;
    if (!Array.isArray(disputes) || !disputes.length) add('expertsDisagree, when present, needs at least one item');
    else disputes.forEach((dispute, index) => {
      const at = `expertsDisagree[${index}]`;
      if (!isRecord(dispute) || !isText(dispute.question)) {
        add(`${at} needs a question`);
        return;
      }
      const positions = Array.isArray(dispute.positions) ? dispute.positions : [];
      if (positions.length < 2) add(`${at} needs at least two positions, has ${positions.length}`);
      positions.forEach((position, place) => {
        // `source` is one URL, or a list when a view rests on more than one source.
        const cited = isRecord(position) && isText(position.source) ? [position.source] : isRecord(position) ? position.source : undefined;
        if (!isRecord(position) || !isText(position.view) || !isText(position.holdsWhen) || !textList(cited) || !cited.length) {
          add(`${at}.positions[${place}] needs a view, holdsWhen and at least one source`);
        } else {
          for (const url of cited) if (!listedUrls.has(url)) add(`${at}.positions[${place}] cites ${url}, which is not in sources`);
        }
      });
    });
  }
  return found;
}

/** Prerequisite cycles. A node that is not in `nodes`, such as an unwritten page, has no prerequisites. */
function cycleProblems(nodes: Array<{ id: string; prerequisites: unknown }>): string[] {
  const edges = new Map(nodes.map(({ id, prerequisites }) => [id,
    (Array.isArray(prerequisites) ? prerequisites : []).filter((next): next is string => typeof next === 'string')]));
  const state = new Map<string, 'open' | 'done'>();
  const found: string[] = [];
  const visit = (id: string, path: string[]) => {
    if (state.get(id) === 'done') return;
    if (state.get(id) === 'open') {
      found.push(`prerequisite cycle: ${[...path.slice(path.indexOf(id)), id].join(' -> ')}`);
      return;
    }
    state.set(id, 'open');
    for (const next of edges.get(id) ?? []) visit(next, [...path, id]);
    state.set(id, 'done');
  };
  for (const id of edges.keys()) visit(id, []);
  return found;
}

/**
 * The concepts researched on 2026-11-27 list no outcomes: the first ones of each module, counted here by
 * the number in their id. Every concept added after them must list its outcomes.
 */
const withoutOutcomes: Record<string, number> = { m1: 6, m2: 7, m3: 8, m4: 7, m5: 8, m6: 6, m7: 8, m8: 5, m9: 5, m10: 4 };

/**
 * Problems with the map itself: counts, stages that hold every module once, ids, slugs, order and level
 * per concept, outcomes, prerequisites that exist and do not loop, a primary source per concept, one
 * known type per source.
 */
function mapProblems(map: TopicMap): string[] {
  const found: string[] = [];
  const counted = { modules: map.modules.length, concepts: map.concepts.length, core: map.concepts.filter(({ level }) => level === 'core').length };
  for (const key of ['modules', 'concepts', 'core'] as const) {
    if (map.meta.counts[key] !== counted[key]) found.push(`meta.counts.${key} is ${map.meta.counts[key]}; the map has ${counted[key]}`);
  }
  map.meta.stages.forEach(({ stage }, index) => {
    const letter = String.fromCharCode(65 + index);
    if (!stage.startsWith(`${letter}. `)) found.push(`stage ${index + 1} is "${stage}"; it must start with "${letter}. "`);
  });
  const staged = map.meta.stages.flatMap(({ modules: ids }) => ids);
  const inOrder = [...map.modules].sort((a, b) => a.order - b.order).map(({ id }) => id);
  if (staged.join() !== inOrder.join()) found.push(`the stages list ${staged.join(', ')}; the modules in order are ${inOrder.join(', ')}`);
  const moduleSlugs = new Set<string>();
  for (const { id, slug: name } of map.modules) {
    if (!slug.test(name ?? '')) found.push(`module ${id} needs a slug of lowercase words joined by hyphens`);
    if (moduleSlugs.has(name)) found.push(`module slug "${name}" is used twice`);
    moduleSlugs.add(name);
  }
  const ids = new Set(map.concepts.map(({ id }) => id));
  const pageIds = new Set<string>();
  for (const page of plannedPages(map).keys()) pageIds.add(page);
  if (pageIds.size !== map.concepts.length) found.push(`${map.concepts.length} concepts give only ${pageIds.size} distinct pages; a slug repeats within a module`);
  const moduleIds = new Map(map.modules.map(({ id, module }) => [module, id]));
  const seen = new Set<string>();
  const orders = new Map<string, string>();
  for (const { id, slug: name, module, order, level, outcomes, prerequisites, sources } of map.concepts) {
    const add = (message: string) => found.push(`concept ${id} ${message}`);
    if (seen.has(id)) add('is listed twice');
    seen.add(id);
    if (!slug.test(name ?? '')) add('needs a slug of lowercase words joined by hyphens');
    const [, owner = '', number] = /^(m\d+)-c(\d+)$/.exec(id) ?? [];
    if (!moduleIds.has(module)) add(`names module "${module}", which the map does not list`);
    else if (owner !== moduleIds.get(module)) add(`is in module "${module}", where ids start with ${moduleIds.get(module)}-c`);
    if (!Number.isInteger(order) || order < 1) add(`has order ${String(order)}; write a whole number from 1`);
    const place = `${module} ${order}`;
    if (orders.has(place)) add(`has order ${order}, which ${orders.get(place)} has too`);
    orders.set(place, id);
    if (!levels.includes(level)) add(`has level "${level}"; write ${levels.join(' or ')}`);
    // An older concept may list outcomes too, and then they follow the same rule.
    const older = Number(number) <= (withoutOutcomes[owner] ?? 0);
    if (!(older && outcomes === undefined) && !(textList(outcomes) && outcomes.length >= 2 && outcomes.length <= 4 && outcomes.every(isSentence))) {
      add('needs 2 to 4 outcomes of one sentence each');
    }
    for (const needed of prerequisites) if (!ids.has(needed)) add(`needs ${needed}, which the map does not list`);
    for (const { url, type } of sources) if (!sourceTypes.includes(type)) add(`calls ${url} "${type}"; write ${sourceTypes.join(' or ')}`);
    // A page needs a primary source and may cite only the map, so a concept without one could not be written.
    if (!sources.some(({ type }) => type === 'primary')) add('has no primary source');
  }
  found.push(...cycleProblems(map.concepts));
  for (const [url, types] of topicMapUrls(map)) if (types.size > 1) found.push(`${url} is both ${[...types].join(' and ')}`);
  return found;
}

/** Problems with the module files: fields, and order, stage and title against the map module of the same slug. */
function moduleProblems(modules: DiscoveredStudyModule[], map: TopicMap): string[] {
  const found: string[] = [];
  const stageOf = new Map(map.meta.stages.flatMap(({ stage, modules: ids }) => ids.map((id) => [id, stage.slice(0, 1)])));
  const orders = new Map<unknown, string>();
  for (const { id, file, data } of modules) {
    const add = (message: string) => found.push(`${file}: ${message}`);
    if (!slug.test(id)) add('file name must be lowercase words joined by hyphens');
    for (const key of Object.keys(data)) if (!['title', 'stage', 'order', 'summary', 'outcomes'].includes(key)) add(`unknown field ${key}`);
    if (!isText(data.title)) add('title must be text');
    if (!isText(data.summary)) add('summary must be text');
    else if (sentences(data.summary).length > 2) add(`summary has ${sentences(data.summary).length} sentences; write at most 2`);
    for (const problem of outcomeProblems(data.outcomes, 2, 5)) add(problem);
    if (!Number.isInteger(data.order)) add('order must be a whole number');
    if (orders.has(data.order)) add(`order ${String(data.order)} is also used by ${orders.get(data.order)}`);
    orders.set(data.order, id);
    const twin = map.modules.find(({ slug: name }) => name === id);
    if (!twin) add(`file name "${id}" matches no module slug in the topic map`);
    else {
      if (data.order !== twin.order) add(`order ${String(data.order)} differs from topic map ${twin.id}, order ${twin.order}`);
      if (data.title !== twin.module) add(`title "${String(data.title)}" differs from topic map ${twin.id}, "${twin.module}"`);
      if (data.stage !== stageOf.get(twin.id)) add(`stage "${String(data.stage)}" differs from topic map ${twin.id}, stage ${stageOf.get(twin.id)}`);
    }
  }
  if (modules.length !== map.modules.length) found.push(`${modules.length} module files; the topic map has ${map.modules.length}`);
  return found;
}

const map = readTopicMap();
const planned = plannedPages(map);
const pages = discoverStudyPages();
const modules = discoverStudyModules();
const questions = discoverQuestions();
const questionCounts = new Map<string, number>();
for (const { folder } of questions) questionCounts.set(folder, (questionCounts.get(folder) ?? 0) + 1);
const context: Context = {
  modules: new Set(modules.map(({ id }) => id)),
  planned,
  pageOfConcept: new Map([...planned].map(([id, concept]) => [concept.id, id])),
  problemTopics: new Set(discoverProblems().map(({ data }) => data.topic)),
  questionCounts,
  urls: topicMapUrls(map),
  today: new Date().toISOString().slice(0, 10),
};

describe('the Study topic map', () => {
  it('agrees with itself: counts, stages, ids, orders, levels, outcomes, prerequisites and sources', () => {
    expect(map.concepts.length, 'concepts in the map').toBeGreaterThan(0);
    expect(mapProblems(map)).toEqual([]);
  });
});

describe('Study modules', () => {
  it('use the allowed fields and outcomes and match the topic map, one file per module', () => {
    expect(modules.length, 'no files in content/study-modules').toBeGreaterThan(0);
    expect(moduleProblems(modules, map)).toEqual([]);
  });
});

describe('Study pages', () => {
  it('exist, and report what is written per module', () => {
    expect(pages.length, 'no pages in content/study').toBeGreaterThan(0);
    console.log(`Study pages (${pages.length} of ${planned.size} planned):\n${modules.map(({ id }) =>
      `  ${id.padEnd(36)} ${pages.filter(({ folder }) => folder === id).length}`).join('\n')}`);
  });

  it('report how many core lessons have habits and how many still have mistake pairs', () => {
    const core = pages.filter(({ frontmatter }) => frontmatter.level === 'core');
    const withHabits = core.filter(({ frontmatter }) => 'habits' in frontmatter).length;
    const withPairs = core.filter(({ frontmatter }) => 'mistakes' in frontmatter).length;
    console.log(`habits on ${withHabits} of ${core.length} core lessons, ${withPairs} still pairs`);
  });

  it.each(pages.map((page) => [page.file, page] as const))('%s follows the authoring rules', (_file, page) => {
    expect(pageProblems(page, context)).toEqual([]);
  });

  it('use each order once per module', () => {
    const seen = new Map<string, string>();
    const repeats: string[] = [];
    for (const { id, folder, frontmatter } of pages) {
      const key = `${folder}:${String(frontmatter.order)}`;
      if (seen.has(key)) repeats.push(`${id} and ${seen.get(key)} both use order ${String(frontmatter.order)}`);
      seen.set(key, id);
    }
    expect(repeats).toEqual([]);
  });

  it('have prerequisites without cycles, and list the ones not written yet', () => {
    expect(cycleProblems(pages.map(({ id, frontmatter }) => ({ id, prerequisites: frontmatter.prerequisites })))).toEqual([]);
    const written = new Set(pages.map(({ id }) => id));
    const pending = [...new Set(pages.flatMap(({ frontmatter }) =>
      (Array.isArray(frontmatter.prerequisites) ? frontmatter.prerequisites as string[] : []).filter((id) => !written.has(id))))].sort();
    console.log(`Prerequisites not written yet, left out of Read first (${pending.length}):\n${pending.map((id) => `  ${id}`).join('\n')}`);
  });

  it.each([...pages.map(({ file }) => file), ...modules.map(({ file }) => file)])('%s follows the plain-language rules', (file) => {
    expect(proseProblems(file, readFileSync(join(root, file), 'utf8'))).toEqual([]);
  });
});

describe('the Study checks catch planted mistakes', () => {
  const base = pages.find(({ id }) => id === 'framework-design/page-object-model');
  /** The page object page with fields replaced. A planted body has no diagram marker, so the figure goes with the old one. */
  const plant = (frontmatter: Record<string, unknown> = {}, body?: string, file?: { folder: string; slug: string }): DiscoveredStudyPage => {
    const { diagrams, ...fields } = base!.frontmatter;
    return {
      ...base!,
      ...(file ? { ...file, id: `${file.folder}/${file.slug}` } : {}),
      frontmatter: { ...fields, ...(body === undefined ? { diagrams } : {}), ...frontmatter },
      body: body ?? base!.body,
    };
  };
  const problemsOf = (page: DiscoveredStudyPage) => pageProblems(page, context).join('\n');
  const sentence = (count: number) => `${Array(count).fill('word').join(' ')}.`;
  const bodyOf = (sections: string[], words = 60) => sections.map((heading) => `## ${heading}\n\n${sentence(words)}\n`).join('\n');
  /** The four sections with `total` words in all, the 14 heading words included. */
  const bodyWith = (total: number) => {
    const rest = total - bodyWords(headings.map((heading) => `## ${heading}`).join('\n'));
    return headings.map((heading, index) =>
      `## ${heading}\n\n${sentence(Math.floor(rest / 4) + (index < rest % 4 ? 1 : 0))}\n`).join('\n');
  };
  const guideOnly = ((readTopicMap() as unknown as { existing_guides: Array<{ url: string }> }).existing_guides)
    .map(({ url }) => url).find((url) => !context.urls.has(url));

  it('accepts the page object page as written', () => {
    expect(base, 'the page object page').toBeDefined();
    expect(pageProblems(plant(), context)).toEqual([]);
  });

  it.each([[200, 2], [201, 3], [450, 4]])('accepts a %i-word body with minutes %i', (words, minutes) => {
    expect(base, 'the page object page').toBeDefined();
    expect(bodyWords(bodyWith(words))).toBe(words);
    expect(pageProblems(plant({ minutes }, bodyWith(words)), context)).toEqual([]);
  });

  const mistakePair = { mistake: 'Name a field after its colour.', instead: 'Name the field after its purpose.' };

  it('accepts a mistake pair in the lesson frontmatter', () => {
    const page = plant({ mistakes: [mistakePair] });
    delete page.frontmatter.habits;
    expect(pageProblems(page, context)).toEqual([]);
  });

  it('checks plain language on both sides of a mistake pair', () => {
    const source = [
      '---', 'mistakes:', '  - mistake: Read the heading once; it may change.',
      `    instead: ${sentence(26)}`, '---',
    ].join('\n');
    expect(proseProblems(base!.file, source)).toEqual([
      expect.stringContaining('semicolon: Read the heading once; it may change.'),
      expect.stringContaining('long sentence: 26 words:'),
    ]);
  });

  describe('habits', () => {
    const entry = {
      habit: 'Naming page object methods after the controls they click.',
      ask: 'What does the user want to get done here?',
      why: 'A method name tells a reader what the test does. Name it for the task, so a new screen layout does not rename it.',
    };
    /** The page with `habits` in place of whichever of mistakes or habits it has now. */
    const withHabits = (page: DiscoveredStudyPage, habits: unknown, fields: Record<string, unknown> = {}) => ({
      ...page,
      frontmatter: {
        ...Object.fromEntries(Object.entries(page.frontmatter).filter(([key]) => key !== 'mistakes' && key !== 'habits')),
        habits,
        ...fields,
      },
    });
    /** Front matter holding only `habits`, for the plain-language scan. */
    const habitsSource = (entries: ReadonlyArray<Record<string, string>>) => ['---', 'habits:', ...entries.flatMap(({ habit, ask, why }) =>
      [`  - habit: ${JSON.stringify(habit)}`, `    ask: ${JSON.stringify(ask)}`, `    why: ${JSON.stringify(why)}`]), '---'].join('\n');

    it('accepts one habits entry, and three entries with a three-sentence why', () => {
      expect(base, 'the page object page').toBeDefined();
      expect(pageProblems(withHabits(base!, [entry]), context)).toEqual([]);
      const threeSentences = { ...entry, why: 'A method name tells a reader what the test does. Layouts change often. Name it for the task.' };
      expect(pageProblems(withHabits(base!, [entry, threeSentences, entry]), context)).toEqual([]);
    });

    it('runs the plain-language rules on habits: a 25-word why sentence passes and a 26-word one fails', () => {
      expect(base, 'the page object page').toBeDefined();
      expect(proseProblems(base!.file, habitsSource([{ ...entry, why: sentence(25) }]))).toEqual([]);
      // Line 5 is the why line, so the finding comes from that key.
      expect(proseProblems(base!.file, habitsSource([{ ...entry, why: sentence(26) }]))).toEqual([
        expect.stringContaining(`${base!.file}:5 long sentence: 26 words:`),
      ]);
    });

    it.each<[string, unknown, Record<string, unknown>, string]>([
      ['an entry with no ask', [{ habit: entry.habit, why: entry.why }], {}, 'habits[0].ask needs text'],
      ['an ask that ends in a period', [{ ...entry, ask: 'What does the user want to get done here.' }], {},
        'habits[0].ask must end in a question mark: "What does the user want to get done here."'],
      ['a habit with inline code', [{ ...entry, habit: 'Adding `first()` until the click stops failing.' }], {},
        'habits[0].habit uses inline code; keep code in the lesson body'],
      ['an entry with the old key instead', [{ ...entry, instead: 'Name the method for the action.' }], {},
        'habits[0] has unknown field instead'],
      ['four entries on one lesson', Array(4).fill(entry), {}, 'habits needs 1 to 3 entries, has 4'],
      ['a why with four sentences', [{ ...entry, why: 'Names carry intent. Layouts change often. Tasks change less. Name the task.' }], {},
        'habits[0].why has 4 sentences; write 1 to 3'],
      ['a habit that copies five words from avoidWhen', [{ ...entry, habit: 'Trusting that the suite checks only the happy path.' }],
        { avoidWhen: ['The suite checks only the happy path today.'] }, 'habits[0].habit repeats "the suite checks only the" from avoidWhen'],
    ])('reports %s, and nothing else', (_name, habits, fields, message) => {
      expect(base, 'the page object page').toBeDefined();
      expect(pageProblems(withHabits(base!, habits, fields), context)).toEqual([message]);
    });

    it('reports a lesson with both mistakes and habits, and nothing else', () => {
      expect(base, 'the page object page').toBeDefined();
      expect(pageProblems(withHabits(base!, [entry], { mistakes: [mistakePair] }), context))
        .toEqual(['has both mistakes and habits; replace the mistakes with habits in the same edit']);
    });
  });

  it.each([
    ['sections out of order', {}, bodyOf(['What it is', 'Why it helps', 'How it works', 'When not to use it']), 'body sections must be'],
    ['a missing section', {}, bodyOf(['What it is', 'How it works', 'Why it helps']), 'body sections must be'],
    ['an extra section', {}, bodyOf([...headings, 'Summary']), 'body sections must be'],
    ['a 199-word body', { minutes: 2 }, bodyWith(199), 'body has 199 words outside code; write 200 to 450'],
    ['a 451-word body', { minutes: 4 }, bodyWith(451), 'body has 451 words outside code; write 200 to 450'],
    ['minutes that do not match', { minutes: 9 }, undefined, 'minutes is 9'],
    ['a three-sentence summary', { summary: 'One. Two. Three.' }, undefined, 'summary has 3 sentences'],
    ['one outcome', { outcomes: ['Write a page object.'] }, undefined, 'outcomes needs 2 to 4'],
    ['a two-sentence outcome', { outcomes: ['Write it. Then test it.', 'Explain it.'] }, undefined, 'outcomes[0] must be one sentence'],
    ['a useWhen item split by a comma in a flow list', { useWhen: ['Boundary and partition tables', 'role matrices and locale sets.'] }, undefined, 'useWhen[0] must be one sentence'],
    ['a recap that repeats the body', { minutes: 3, avoidWhen: ['Several tests open the same checkout screen.'] },
      bodyWith(300).replace('## How it works\n\n', '## How it works\n\nSeveral tests open the same checkout screen. '),
      'avoidWhen[0] repeats "several tests open the same" from the body'],
    ['a mistake pair with no instead text', { mistakes: [{ mistake: mistakePair.mistake }] },
      undefined, 'mistakes[0].instead needs text'],
    ['four mistake pairs on one lesson', { mistakes: Array(4).fill(mistakePair) },
      undefined, 'mistakes needs 1 to 3 pairs'],
    ['a mistake that copies five words from avoidWhen', {
      avoidWhen: ['The test covers only book returns.'],
      mistakes: [{ ...mistakePair, mistake: 'Assume the test covers only book renewals.' }],
    }, undefined, 'mistakes[0].mistake repeats "the test covers only book" from avoidWhen'],
    ['an instead that copies five words from the body', {
      minutes: 3, mistakes: [mistakePair],
    }, bodyWith(300).replace('## How it works\n\n', '## How it works\n\nName the field after its role. '),
    'mistakes[0].instead repeats "name the field after its" from the body'],
    ['a module that does not match the folder', { module: 'playwright' }, undefined, 'must match its folder'],
    ['a level that differs from the topic map', { level: 'extended' }, undefined, 'differs from topic map m4-c1'],
    ['a prerequisite that is not a planned page', { prerequisites: ['automation-fundamentals/knives'] }, undefined, 'is not a planned page'],
    ['a malformed prerequisite', { prerequisites: ['locator-strategy'] }, undefined, 'must be <module>/<page>'],
    ['itself as a prerequisite', { prerequisites: ['framework-design/page-object-model'] }, undefined, 'its own prerequisite'],
    ['a planned prerequisite the map does not give', { prerequisites: ['automation-fundamentals/locator-strategy', 'test-design/defect-reports'] },
      undefined, `prerequisite "test-design/defect-reports" is not among m4-c1's prerequisites`],
    ['a map prerequisite the page leaves out', { prerequisites: [] }, undefined, 'leave out automation-fundamentals/locator-strategy'],
    ['a practice topic no problem uses', { practiceTopics: ['knitting'] }, undefined, 'practice topic "knitting" matches no problem'],
    ['an unknown question topic', { questionTopics: ['knitting'] }, undefined, 'question topic "knitting" is not one of'],
    ['a source outside the topic map', { sources: [{ label: 'Blog', url: 'https://example.com/pom', type: 'primary' }] }, undefined, 'is not in a concept\'s sources'],
    ['a source the map lists only as a guide', { sources: [{ label: 'Guide', url: guideOnly, type: 'primary' }] }, undefined, 'is not in a concept\'s sources'],
    ['a source with the wrong type', { sources: [{ label: 'Fowler', url: 'https://martinfowler.com/bliki/PageObject.html', type: 'primary' }] }, undefined, 'the topic map calls it practitioner'],
    ['no primary source', { sources: [{ label: 'Fowler', url: 'https://martinfowler.com/bliki/PageObject.html', type: 'practitioner' }], expertsDisagree: undefined }, undefined, 'at least one primary source'],
    ['a dispute with one position', { expertsDisagree: [{ question: 'Q?', positions: [{ view: 'A.', holdsWhen: 'B.', source: 'https://playwright.dev/docs/pom' }] }] }, undefined, 'needs at least two positions'],
    ['a dispute citing an unlisted source', { expertsDisagree: [{ question: 'Q?', positions: [
      { view: 'A.', holdsWhen: 'B.', source: 'https://playwright.dev/docs/pom' },
      { view: 'C.', holdsWhen: 'D.', source: 'https://serenity-js.org/handbook/design/screenplay-pattern/' },
    ] }] }, undefined, 'cites https://serenity-js.org/handbook/design/screenplay-pattern/, which is not in sources'],
    ['an unlisted source in a list of sources', { expertsDisagree: [{ question: 'Q?', positions: [
      { view: 'A.', holdsWhen: 'B.', source: ['https://playwright.dev/docs/pom', 'https://example.com/other'] },
      { view: 'C.', holdsWhen: 'D.', source: 'https://playwright.dev/docs/pom' },
    ] }] }, undefined, 'positions[0] cites https://example.com/other, which is not in sources'],
    ['a position with an empty source list', { expertsDisagree: [{ question: 'Q?', positions: [
      { view: 'A.', holdsWhen: 'B.', source: [] },
      { view: 'C.', holdsWhen: 'D.', source: 'https://playwright.dev/docs/pom' },
    ] }] }, undefined, 'positions[0] needs a view, holdsWhen and at least one source'],
    ['a future check date', { whatChanged: { checked: new Date('2999-01-01'), items: ['A change.'] } }, undefined, 'is in the future'],
    ['a typo in a field name', { usewhen: ['A case.'] }, undefined, 'unknown field usewhen'],
  ])('reports %s', (_name, frontmatter, body, message) => {
    expect(base, 'the page object page').toBeDefined();
    expect(problemsOf(plant(frontmatter as Record<string, unknown>, body))).toContain(message);
  });

  it('reports a page whose file name is not a planned slug, and ignores its order', () => {
    expect(base, 'the page object page').toBeDefined();
    expect(problemsOf(plant({}, undefined, { folder: 'framework-design', slug: 'page-objects' })))
      .toContain('"framework-design/page-objects" is not a planned page: give it a concept with slug "page-objects"');
    expect(pageProblems(plant({ order: 42 }), context)).toEqual([]);
  });

  it('counts words outside fenced code, headings included', () => {
    expect(bodyWords('## What it is\n\nOne two.\n\n```ts\nconst a = 1;\n```\n\n~~~\nskip me\n~~~\nThree.')).toBe(6);
  });

  it('allows four shared words in a row and reports five', () => {
    expect(sharedRun('Tests open the same screen.', 'Several tests open the same checkout screen.')).toBeUndefined();
    expect(sharedRun('When tests open the same checkout.', 'Several tests open the same checkout screen.')).toBe('tests open the same checkout');
    expect(sharedRun('Code is not counted here.', 'Prose.\n\n```\ncode is not counted here\n```')).toBeUndefined();
  });

  it('finds a prerequisite cycle and ignores pages that are not written', () => {
    const node = (id: string, prerequisites: string[]) => ({ id, prerequisites });
    expect(cycleProblems([node('a/one', ['a/two']), node('a/two', ['b/unwritten'])])).toEqual([]);
    expect(cycleProblems([node('a/one', ['a/two']), node('a/two', ['a/three']), node('a/three', ['a/one'])]))
      .toEqual(['prerequisite cycle: a/one -> a/two -> a/three -> a/one']);
  });

  it('reports map slugs that are missing or repeated, and a source with two types', () => {
    const [first, second] = map.concepts;
    const planted: TopicMap = {
      ...map,
      concepts: [{ ...first, slug: '' }, { ...second, slug: map.concepts[2].slug },
        { ...map.concepts[2], sources: [...map.concepts[2].sources, { ...second.sources[0], type: second.sources[0].type === 'primary' ? 'practitioner' : 'primary' }] },
        ...map.concepts.slice(3)],
    };
    const found = mapProblems(planted).join('\n');
    expect(found).toContain(`concept ${first.id} needs a slug`);
    expect(found).toContain('a slug repeats within a module');
    expect(found).toContain(`${second.sources[0].url} is both`);
  });

  describe('in the topic map', () => {
    const last = map.concepts.at(-1)!;
    const sibling = map.concepts.find(({ id, module }) => module === last.module && id !== last.id)!;
    const finalStage = map.meta.stages.at(-1)!;
    const loose = `concept ${last.id} needs 2 to 4 outcomes of one sentence each`;
    /** The problems of a copy of the map after an edit to it, or to its last concept, which lists outcomes. */
    const problemsAfter = (edit: (planted: TopicMap, concept: TopicMapConcept) => void) => {
      const planted = structuredClone(map);
      edit(planted, planted.concepts.at(-1)!);
      return mapProblems(planted);
    };

    it.each<[string, Parameters<typeof problemsAfter>[0], string]>([
      ['a wrong module count', ({ meta }) => { meta.counts.modules = 1; }, `meta.counts.modules is 1; the map has ${map.modules.length}`],
      ['a wrong concept count', ({ meta }) => { meta.counts.concepts = 1; }, `meta.counts.concepts is 1; the map has ${map.concepts.length}`],
      ['a wrong core count', ({ meta }) => { meta.counts.core = 1; }, `meta.counts.core is 1; the map has ${map.concepts.filter(({ level }) => level === 'core').length}`],
      ['a stage out of order', ({ meta }) => { meta.stages.at(-1)!.stage = `A. ${finalStage.stage.slice(3)}`; },
        `stage ${map.meta.stages.length} is "A. ${finalStage.stage.slice(3)}"; it must start with "${finalStage.stage.slice(0, 2)} "`],
      ['a module outside every stage', ({ meta }) => { meta.stages.at(-1)!.modules.pop(); },
        `the stages list ${map.modules.slice(0, -1).map(({ id }) => id).join(', ')}; the modules in order are ${map.modules.map(({ id }) => id).join(', ')}`],
      ['a concept id used twice', ({ concepts }) => { concepts.at(-2)!.id = last.id; }, `concept ${last.id} is listed twice`],
      ['two concepts of a module with one order', (_map, concept) => { concept.order = sibling.order; }, `concept ${last.id} has order ${sibling.order}, which ${sibling.id} has too`],
      ['an order that is not a whole number', (_map, concept) => { concept.order = 1.5; }, `concept ${last.id} has order 1.5; write a whole number from 1`],
      ['a concept in the wrong module', (_map, concept) => { concept.module = map.modules[0].module; },
        `concept ${last.id} is in module "${map.modules[0].module}", where ids start with ${map.modules[0].id}-c`],
      ['a module the map does not list', (_map, concept) => { concept.module = 'Knitting'; }, `concept ${last.id} names module "Knitting", which the map does not list`],
      ['a level typo', (_map, concept) => { concept.level = 'extnded'; }, `concept ${last.id} has level "extnded"; write core or extended`],
      ['a source type typo', (_map, concept) => { concept.sources.at(-1)!.type = 'practicioner'; },
        `concept ${last.id} calls ${last.sources.at(-1)!.url} "practicioner"; write primary or practitioner`],
      ['no primary source', (_map, concept) => { concept.sources = concept.sources.filter(({ type }) => type !== 'primary'); }, `concept ${last.id} has no primary source`],
      ['a concept that lost its outcomes', (_map, concept) => { delete concept.outcomes; }, loose],
      ['one outcome', (_map, concept) => { concept.outcomes = ['Answer it.']; }, loose],
      ['five outcomes', (_map, concept) => { concept.outcomes = Array<string>(5).fill('Answer it.'); }, loose],
      ['an outcome that is not a sentence', (_map, concept) => { concept.outcomes![0] = 'answering it'; }, loose],
      ['an outcome of two sentences', (_map, concept) => { concept.outcomes![0] = 'Read it. Answer it.'; }, loose],
      ['one outcome on an older concept', ({ concepts }) => { concepts[0].outcomes = ['Answer it.']; }, `concept ${map.concepts[0].id} needs 2 to 4 outcomes of one sentence each`],
      ['a later concept without outcomes', ({ concepts }) => { concepts.push({ ...last, id: `${sibling.id}99`, slug: 'later', order: 99, outcomes: undefined }); },
        `concept ${sibling.id}99 needs 2 to 4 outcomes of one sentence each`],
    ])('reports %s', (_name, edit, message) => {
      expect(problemsAfter(edit)).toContain(message);
    });

    it('reports every concept added after the first research when they all lose their outcomes', () => {
      // The first research gave 64 concepts. The list that excuses them must not grow to cover a later one.
      const older = Object.values(withoutOutcomes).reduce((sum, count) => sum + count, 0);
      expect(older, 'concepts excused from listing outcomes').toBe(64);
      const found = problemsAfter(({ concepts }) => { for (const concept of concepts) delete concept.outcomes; });
      expect(found.length, 'concepts reported').toBeGreaterThan(0);
      expect(found).toEqual(Array(map.concepts.length - older).fill(expect.stringMatching(/^concept \S+ needs 2 to 4 outcomes of one sentence each$/)));
    });
  });

  describe('diagrams', () => {
    const shapes = pages.find(({ id }) => id === 'testing-foundations/test-shapes');
    const marker = '```diagram\ntest-shapes\n```';
    const risk = studyFigure('risk');
    const figure = () => (shapes!.frontmatter.diagrams as Array<Record<string, unknown>>)[0];
    const withFigure = (changes: Record<string, unknown>) => ({ diagrams: [{ ...figure(), ...changes }] });
    /** The test shapes page with fields replaced; a field set to undefined is removed. */
    const plantShapes = (frontmatter: Record<string, unknown> = {}, body?: string) => ({
      ...shapes!,
      frontmatter: Object.fromEntries(Object.entries({ ...shapes!.frontmatter, ...frontmatter }).filter(([, value]) => value !== undefined)),
      body: body ?? shapes!.body,
    });
    /** The test shapes body with its marker moved: `edit` gets the body without it. */
    const moved = (edit: (body: string) => string) => edit(shapes!.body.replace(`\n${marker}\n`, ''));

    it('accepts the test shapes page, whose figure sits after the first paragraph', () => {
      expect(shapes, 'the test shapes page').toBeDefined();
      expect(shapes!.body, 'the test shapes marker').toContain(marker);
      expect(pageProblems(plantShapes(), context)).toEqual([]);
    });

    it('adds no words for a marker, so a figure leaves the minutes alone', () => {
      expect(shapes, 'the test shapes page').toBeDefined();
      expect(bodyWords(shapes!.body)).toBe(bodyWords(shapes!.body.replace(marker, '')));
    });

    it('accepts the word figure later in a title', () => {
      expect(shapes, 'the test shapes page').toBeDefined();
      expect(pageProblems(plantShapes(withFigure({ title: 'How each shape figures the effort' })), context)).toEqual([]);
    });

    it('accepts a matrix without a description', () => {
      expect(shapes, 'the test shapes page').toBeDefined();
      expect(pageProblems(plantShapes({ diagrams: [{ ...risk, id: 'test-shapes' }] }), context)).toEqual([]);
    });

    it.each([
      ['a diagram no marker places', {}, moved((body) => body), 'diagram "test-shapes" is placed by 0 markers'],
      ['a diagram placed twice', {}, `${shapes?.body}\n${marker}\n`, 'diagram "test-shapes" is placed by 2 markers'],
      ['a marker naming an unlisted diagram', {}, shapes?.body.replace(marker, '```diagram\nrisk-matrix\n```'), 'names "risk-matrix", which diagrams does not list'],
      ['a marker holding two ids', {}, shapes?.body.replace(marker, '```diagram\ntest-shapes\nrisk-matrix\n```'), 'must hold one diagram id, holds 2'],
      ['a marker with more after the word diagram', {}, shapes?.body.replace(marker, '```diagram wide\ntest-shapes\n```'), 'opens with "diagram wide"'],
      ['a marker before the first section', {}, moved((body) => `${marker}\n\n${body}`), 'must sit inside one of the body sections'],
      ['a marker directly after a heading', {}, moved((body) => body.replace('## How it works\n', `## How it works\n\n${marker}\n`)), 'sits directly after a heading'],
      ['a marker with no diagrams field', { diagrams: undefined }, undefined, 'diagram marker(s) but no diagrams field'],
      ['three diagrams', { diagrams: [figure(), { ...figure(), id: 'two' }, { ...figure(), id: 'three' }] }, undefined, 'diagrams needs 1 or 2 items, has 3'],
      ['a repeated id', { diagrams: [figure(), figure()] }, undefined, 'diagrams[1] repeats id "test-shapes"'],
      ['an id that is not a slug', withFigure({ id: 'Test shapes' }), undefined, 'id "Test shapes" must be lowercase words joined by hyphens'],
      ['an eight-word title', withFigure({ title: 'Where each of the shapes puts the effort' }), undefined, 'title has 8 words; write at most 7'],
      ['a title with a full stop', withFigure({ title: 'Where each shape puts the effort.' }), undefined, 'title ends with a full stop'],
      ['a title that starts with Figure 1', withFigure({ title: 'Figure 1: test shapes' }), undefined, 'title uses "Figure 1"'],
      ['a title that starts with Fig. 2', withFigure({ title: 'Fig. 2 the test shapes' }), undefined, 'title uses "Fig. 2"'],
      ['a title with Diagram of', withFigure({ title: 'Diagram of the test shapes' }), undefined, 'title uses "Diagram of"'],
      ['a title with This shows', withFigure({ title: 'This shows the test shapes' }), undefined, 'title uses "This shows"'],
      ['a three-sentence note', withFigure({ note: 'Wider bars mean more testing effort. The widths are not measured. They are a guide.' }), undefined, 'note has 3 sentences; write at most 2'],
      ['a layer stack without a description', withFigure({ description: undefined }), undefined, 'diagrams[0] needs a description'],
      ['backticks in a title', withFigure({ title: 'Where each `shape` puts the effort' }), undefined, 'diagrams[0].title uses backticks'],
      ['backticks in a layer label', withFigure({ shapes: [{ name: 'Pyramid', layers: [{ label: '`unit`', width: 5, widest: true }] }] }), undefined, 'diagrams[0].shapes[0].layers[0].label uses backticks'],
      ['a label longer than its kind allows', { diagrams: [{ ...risk, id: 'test-shapes', rowAxis: 'How likely it is' }] }, undefined, 'diagrams[0] axis name "How likely it is" has 4 words; write at most 3'],
    ])('reports %s', (_name, frontmatter, body, message) => {
      expect(shapes, 'the test shapes page').toBeDefined();
      expect(pageProblems(plantShapes(frontmatter as Record<string, unknown>, body), context).join('\n')).toContain(message);
    });

    it('reports a semicolon in a diagram description', () => {
      expect(shapes, 'the test shapes page').toBeDefined();
      const source = readFileSync(join(root, shapes!.file), 'utf8');
      const planted = source.replace('Each list runs from the top of the drawing to the bottom.', 'Each list runs from the top of the drawing; it ends at the bottom.');
      expect(planted, 'the description sentence was replaced').not.toBe(source);
      expect(scanProse(shapes!.file, source).findings).toEqual([]);
      expect(scanProse(shapes!.file, planted).findings.map(({ rule }) => rule)).toContain('semicolon');
    });

    it.each([
      ['a duration in a timeline', 'automation-fundamentals/waiting-and-synchronisation', '"Wastes time"', '"Wastes 500 ms"', 'diagrams[0] "Wastes 500 ms" gives a duration'],
      ['a duration in a timeline with states', 'automation-fundamentals/assertions-that-retry', '"No match"', '"After 150 ms"', 'diagrams[0] "After 150 ms" gives a duration'],
      ['a level the body does not name', 'testing-foundations/test-levels-and-types', '"Acceptance"', '"Sign-off"', 'diagrams[0] level "Sign-off" is not in the body'],
      ['a four-word result', 'framework-design/page-object-model', '"1 edit"', '"Only one edit needed"', 'diagrams[0] result "Only one edit needed" has 4 words'],
    ])('reports %s in the page file', (_name, id, written, planted, message) => {
      const page = pages.find((candidate) => candidate.id === id);
      expect(page, id).toBeDefined();
      expect(pageProblems(page!, context)).toEqual([]);
      const source = JSON.stringify(page!.frontmatter.diagrams);
      expect(source, 'the data to plant on').toContain(written);
      const diagrams = JSON.parse(source.replace(written, planted)) as unknown;
      expect(pageProblems({ ...page!, frontmatter: { ...page!.frontmatter, diagrams } }, context).join('\n')).toContain(message);
    });
  });

  it('reports a module whose stage, title or file name differs from the topic map', () => {
    const [first] = modules;
    expect(first, 'a module file').toBeDefined();
    const stage = first.data.stage === 'A' ? 'D' : 'A';
    const planted = modules.map((module) => module === first ? { ...module, data: { ...module.data, stage, title: 'Renamed' } } : module);
    expect(moduleProblems(planted, map).join('\n')).toMatch(new RegExp(`title "Renamed" differs[\\s\\S]*stage "${stage}" differs`));
    const renamed = modules.map((module) => module === first ? { ...module, id: 'renamed-module' } : module);
    expect(moduleProblems(renamed, map).join('\n')).toContain('file name "renamed-module" matches no module slug');
    expect(moduleProblems(modules.slice(1), map).join('\n')).toContain(`${modules.length - 1} module files; the topic map has ${map.modules.length}`);
  });

  describe('module outcomes', () => {
    const module = modules.find(({ id }) => id === 'ci-and-scale')!;

    it.each<[string, Record<string, unknown>, string]>([
      ['a module with one outcome', { outcomes: ['Run tests.'] }, 'outcomes needs 2 to 5 text items, has 1'],
      ['a module with six outcomes', { outcomes: Array(6).fill('Run tests.') }, 'outcomes needs 2 to 5 text items, has 6'],
      ['a module with no outcomes', { outcomes: undefined }, 'outcomes needs 2 to 5 text items, has none'],
      ['a blank module outcome', { outcomes: ['Run tests.', ' ', 'Read the results.'] }, 'outcomes[1] must be non-blank text'],
      ['a two-sentence module outcome', { outcomes: ['Run tests. Read the results.', 'Run checks.', 'Check the report.'] },
        'outcomes[0] must be one sentence'],
      ['an unknown module key', { outcome: 'Run tests.' }, 'unknown field outcome'],
    ])('reports %s', (_name, fields, message) => {
      const planted = modules.map((entry) => entry === module ? { ...entry, data: { ...entry.data, ...fields } } : entry);
      expect(moduleProblems(planted, map).join('\n')).toContain(`${module.file}: ${message}`);
    });

    it('reports a semicolon in a module outcome', () => {
      const source = readFileSync(join(root, module.file), 'utf8');
      const planted = source.replace(/(^outcomes:\r?\n  - ).+/m, '$1Run tests; read the results.');
      expect(planted, 'the first module outcome was replaced').not.toBe(source);
      expect(proseProblems(module.file, source)).toEqual([]);
      expect(proseProblems(module.file, planted)).toEqual([
        expect.stringContaining('semicolon: Run tests; read the results.'),
      ]);
    });
  });
});
