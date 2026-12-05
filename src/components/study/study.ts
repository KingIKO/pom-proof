import { getCollection, getEntry, type CollectionEntry } from 'astro:content';
import { formatDay } from '../../lib/read-state';
import { problemUrl, url } from '../../lib/url';
import { questionListUrl, questionTopics, questionUrl, withParams } from '../questions/questions';
import { boxTables, dropCodeStops } from './body-html';

type PageEntry = CollectionEntry<'study'>;
type ModuleEntry = CollectionEntry<'studyModules'>;
type Stage = ModuleEntry['data']['stage'];

export const stages = [
  { id: 'A', name: 'Foundations', label: 'A. Foundations',
    goal: 'Use risk to decide what to test first, and choose test cases from input groups and boundaries.' },
  { id: 'B', name: 'Automation craft', label: 'B. Automation craft',
    goal: 'Write independent automated tests and organise page objects, fixtures and test data.' },
  { id: 'C', name: 'Tools', label: 'C. Tools',
    goal: 'Write Playwright tests, use Selenium waits and browser events, and test APIs and stored data.' },
  { id: 'D', name: 'Running at scale and beyond', label: 'D. Running at scale and beyond',
    goal: "Choose which CI checks run before and after a merge, check accessibility, and review an AI agent's test plan and repairs." },
  { id: 'E', name: 'The interview', label: 'E. The interview',
    goal: 'Solve a small coding problem in an interview and answer QA interview questions with stories from your own work.' },
] as const satisfies readonly { id: Stage; name: string; label: string; goal: string }[];

export interface StudyPageSummary {
  /** Collection id and read-state key, `<module>/<page>`. */
  id: string;
  module: string;
  title: string;
  summary: string;
  minutes: number;
  level: PageEntry['data']['level'];
}

export interface StudyModule {
  id: string;
  title: string;
  stage: Stage;
  summary: string;
  outcomes: ModuleEntry['data']['outcomes'];
  pages: StudyPageSummary[];
  minutes: number;
}

export interface Prerequisite {
  id: string;
  title: string;
  moduleTitle: string;
  href: string;
}

export const studyHomeUrl = url('/study/');
export const studyModuleUrl = (module: string) => url(`/study/${module}/`);
export const studyPageUrl = (id: string) => url(`/study/${id}/`);
/**
 * Every lesson's `habits` entries on one page, shown as common traps to avoid (Study redesign plan, D8, as Kingsley
 * framed it on 2026-12-05): its title, which is also the lesson section's heading and the landing's link text, and
 * its URL. A module with the page's id would share its URL, and so would one named `habits`, the page's first URL,
 * which redirects here (public/study/habits/index.html). The build refuses both.
 */
export const trapsTitle = 'Common traps to avoid';
export const trapsUrl = url('/study/common-traps/');
const reservedModuleIds = ['common-traps', 'habits'];

export const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

/** A lesson's level in words, for the lines that give its minutes. */
export const levelWords = (level: StudyPageSummary['level']) => (level === 'core' ? 'core lesson' : 'extended lesson');

/** "5 core lessons, 18 min. 3 extended." for a module or any list of lessons, with no extended part when there are none. */
export function lessonCounts(lessons: readonly StudyPageSummary[]) {
  const minutes = (level: StudyPageSummary['level']) => lessons.filter((lesson) => lesson.level === level).reduce((total, { minutes: each }) => total + each, 0);
  const core = lessons.filter(({ level }) => level === 'core').length;
  const extended = lessons.length - core;
  return { core, extended, coreMinutes: minutes('core'), extendedMinutes: minutes('extended') };
}

const fail = (message: string): never => {
  throw new Error(message);
};

function checkPage(page: PageEntry, moduleIds: ReadonlySet<string>) {
  const [folder, slug, ...extra] = page.id.split('/');
  if (!slug || extra.length) fail(`Study page "${page.id}" must sit at content/study/<module>/<page>.md`);
  if (page.data.module !== folder) fail(`Study page "${page.id}" sets module "${page.data.module}" but sits in the "${folder}" folder`);
  if (!moduleIds.has(folder)) fail(`Study page "${page.id}" is in "${folder}", which has no file in content/study-modules`);
  if (!page.body?.trim()) fail(`Study page "${page.id}" needs a Markdown body`);
  const sources = new Set(page.data.sources.map(({ url: href }) => href));
  for (const { question, positions } of page.data.expertsDisagree ?? []) {
    for (const source of positions.flatMap((position) => position.source)) {
      if (!sources.has(source)) fail(`Study page "${page.id}": the source ${source} in "${question}" must also be listed in sources`);
    }
  }
  for (const prerequisite of page.data.prerequisites) {
    if (prerequisite === page.id) fail(`Study page "${page.id}" lists itself as a prerequisite`);
    const [module] = prerequisite.split('/');
    if (!moduleIds.has(module)) fail(`Study page "${page.id}" needs "${prerequisite}", whose module "${module}" does not exist`);
  }
}

function checkLessonLinks(items: readonly CollectionEntry<'questions' | 'problems'>[], pages: ReadonlyMap<string, PageEntry>) {
  for (const { collection, id, data: { lesson } } of items) {
    if (lesson !== undefined && !pages.has(lesson)) {
      fail(`content/${collection}/${id}.md names missing Study lesson "${lesson}"`);
    }
  }
}

/**
 * Modules in their order, each with its written pages in order, plus every page in reading order.
 * The build checks page placement, order, dispute sources and links to written lessons here.
 */
export async function studyCatalog() {
  const [moduleEntries, pageEntries, questions, problems] = await Promise.all([
    getCollection('studyModules'), getCollection('study'), getCollection('questions'), getCollection('problems'),
  ]);
  const moduleIds = new Set(moduleEntries.map(({ id }) => id));
  for (const id of reservedModuleIds) {
    if (moduleIds.has(id)) fail(`Study module "${id}" would have the URL /study/${id}/, which the common traps page uses. Give the module another file name.`);
  }
  const entries = new Map(pageEntries.map((page) => [page.id, page]));
  for (const page of pageEntries) checkPage(page, moduleIds);
  checkLessonLinks(questions, entries);
  checkLessonLinks(problems, entries);

  const moduleOrders = new Map<number, string>();
  for (const { id, data } of moduleEntries) {
    const taken = moduleOrders.get(data.order);
    if (taken) fail(`Study modules "${taken}" and "${id}" both use order ${data.order}`);
    moduleOrders.set(data.order, id);
  }

  const modules: StudyModule[] = moduleEntries.sort((a, b) => a.data.order - b.data.order).map(({ id, data }) => {
    const entries = pageEntries.filter((page) => page.data.module === id).sort((a, b) => a.data.order - b.data.order);
    entries.forEach((page, index) => {
      const next = entries[index + 1];
      if (next?.data.order === page.data.order) fail(`Study pages "${page.id}" and "${next.id}" both use order ${page.data.order}`);
    });
    const pages = entries.map((page) => ({
      id: page.id,
      module: id,
      title: page.data.title,
      summary: page.data.summary,
      minutes: page.data.minutes,
      level: page.data.level,
    }));
    return {
      id,
      title: data.title,
      stage: data.stage,
      summary: data.summary,
      outcomes: data.outcomes,
      pages,
      minutes: pages.reduce((total, page) => total + page.minutes, 0),
    };
  });
  const pages = modules.flatMap((module) => module.pages);
  return { modules, pages, entries };
}

/**
 * The prerequisites whose pages are written, as links. One that is not written yet is left out;
 * the Study content test lists those in its log.
 */
export function prerequisitesOf(page: PageEntry, modules: readonly StudyModule[]): Prerequisite[] {
  return page.data.prerequisites.flatMap((id) => {
    const module = modules.find((candidate) => candidate.id === id.split('/')[0]);
    const written = module?.pages.find((candidate) => candidate.id === id);
    return module && written ? [{ id, title: written.title, moduleTitle: module.title, href: studyPageUrl(id) }] : [];
  });
}

/**
 * A module's "Read first": the other written modules that hold a prerequisite of one of its core
 * lessons, in module order (Study redesign plan, D6).
 */
export function readFirstModules(module: StudyModule, modules: readonly StudyModule[], entries: ReadonlyMap<string, PageEntry>) {
  const needed = new Set(module.pages.filter(({ level }) => level === 'core')
    .flatMap(({ id }) => (entries.get(id) ?? fail(`Study page "${id}" has no entry`)).data.prerequisites.map((prerequisite) => prerequisite.split('/')[0])));
  return modules.filter(({ id, pages }) => id !== module.id && needed.has(id) && pages.length > 0);
}

/** A question or problem whose `lesson` field names a Study lesson (Study redesign plan, D7). */
export interface LessonItem {
  kind: 'question' | 'problem';
  title: string;
  href: string;
  /** Problems only: questions have no time. */
  minutes?: number;
  /** The lesson it names, `<module>/<page>`. */
  lesson: string;
}

/**
 * Every question and problem that names a lesson, questions first and each kind by title. The check
 * in `studyCatalog` fails the build on a lesson that is not written.
 */
export async function lessonItems(): Promise<LessonItem[]> {
  const [questions, problems] = await Promise.all([getCollection('questions'), getCollection('problems')]);
  const byTitle = (a: LessonItem, b: LessonItem) => a.title.localeCompare(b.title, 'en');
  return [
    ...questions.flatMap(({ id, data }): LessonItem[] => (data.lesson ? [{ kind: 'question', title: data.title, href: questionUrl(id), lesson: data.lesson }] : [])).sort(byTitle),
    ...problems.flatMap(({ id, data }): LessonItem[] => (data.lesson ? [{ kind: 'problem', title: data.title, href: problemUrl(id), minutes: data.minutes, lesson: data.lesson }] : [])).sort(byTitle),
  ];
}

export interface StudyThis {
  href: string;
  title: string;
  minutes: number;
  module: string;
}

/** The "Study this" line on a question, problem or solution page: the lesson its `lesson` field names. */
export async function studyThis(lesson: string | undefined): Promise<StudyThis | undefined> {
  if (!lesson) return undefined;
  const page = (await getEntry('study', lesson)) ?? fail(`Study lesson "${lesson}" is not written`);
  const module = (await getEntry('studyModules', page.data.module)) ?? fail(`Study module "${page.data.module}" has no entry`);
  return { href: studyPageUrl(lesson), title: page.data.title, minutes: page.data.minutes, module: module.data.title };
}

/** Topic links: the problems in these topics as one filtered list, and each question topic with questions. */
async function topicLinks(practiceTopics: readonly string[], askedTopics: readonly PageEntry['data']['questionTopics'][number][]) {
  const [problems, questions] = await Promise.all([getCollection('problems'), getCollection('questions')]);
  const problemCount = problems.filter(({ data }) => practiceTopics.includes(data.topic)).length;
  return {
    problems: problemCount ? { href: `${url('/')}?topic=${practiceTopics.join(',')}`, count: problemCount } : undefined,
    questions: askedTopics.map((topic) => ({
      topic,
      label: questionTopics[topic],
      href: withParams(questionListUrl, new URLSearchParams({ topic })),
      count: questions.filter(({ data }) => data.topic === topic).length,
    })).filter(({ count }) => count > 0),
  };
}

/** A lesson's "Practice this": the questions and problems that name it, then its topic links. */
export async function practiceLinks(page: PageEntry) {
  const items = (await lessonItems()).filter(({ lesson }) => lesson === page.id);
  return { items, ...(await topicLinks(page.data.practiceTopics, page.data.questionTopics)) };
}

/** A row of a module page's Practice box: a lesson that items name, with how many of each kind. */
export interface PracticeRow {
  title: string;
  /** An extended lesson's row says so, as the nav and the pager do. */
  level: StudyPageSummary['level'];
  /** The lesson's own Practice this, which lists the items. */
  href: string;
  questions: number;
  problems: number;
}

/**
 * A module page's Practice box: one row per lesson that questions or problems name, in lesson order,
 * then the topic links of all its lessons, each topic once. The items themselves are listed on each
 * lesson; a module's whole list ran to 3,451px on Test design (review of #59).
 */
export async function modulePractice(module: StudyModule, entries: ReadonlyMap<string, PageEntry>) {
  const items = await lessonItems();
  const rows = module.pages.flatMap(({ id, title, level }): PracticeRow[] => {
    const named = items.filter(({ lesson }) => lesson === id);
    const count = (kind: LessonItem['kind']) => named.filter((item) => item.kind === kind).length;
    return named.length ? [{ title, level, href: `${studyPageUrl(id)}#study-practice`, questions: count('question'), problems: count('problem') }] : [];
  });
  const lessons = module.pages.map(({ id }) => (entries.get(id) ?? fail(`Study page "${id}" has no entry`)).data);
  const links = await topicLinks([...new Set(lessons.flatMap(({ practiceTopics }) => practiceTopics))],
    [...new Set(lessons.flatMap(({ questionTopics: asked }) => asked))]);
  return { rows, ...links };
}

/** A common trap, the question to ask instead, why it matters, and the lesson it comes from (Study redesign plan, D8). */
export interface Habit {
  habit: string;
  ask: string;
  why: string;
  lesson: { id: string; title: string; level: StudyPageSummary['level']; href: string };
}

/** A lesson's habits in their order, none when it has no `habits`. A lesson's old `mistakes` pairs show nowhere. */
export function habitsOf(page: PageEntry): Habit[] {
  const lesson = { id: page.id, title: page.data.title, level: page.data.level, href: studyPageUrl(page.id) };
  return (page.data.habits ?? []).map(({ habit, ask, why }) => ({ habit, ask, why, lesson }));
}

/** The habits of a module's lessons in lesson order, as the common traps page lists them. */
export function moduleHabits(module: StudyModule, entries: ReadonlyMap<string, PageEntry>) {
  return module.pages.flatMap(({ id }) => habitsOf(entries.get(id) ?? fail(`Study page "${id}" has no entry`)));
}

type StudyDiagram = NonNullable<PageEntry['data']['diagrams']>[number];

/** The body as it renders: HTML runs with each diagram figure in its marker's place. */
export type StudyBodyPart = { kind: 'html'; html: string } | { kind: 'diagram'; diagram: StudyDiagram };

/** A ```diagram fence holding one id, as the Markdown processor renders it with highlighting off. */
const diagramMarker = /<pre><code class="language-diagram">([^<]*)<\/code><\/pre>/g;

/**
 * Splits a page's rendered body at its ```diagram markers. Throws on a marker naming a diagram the
 * page does not define, a diagram used by no marker or by two, and any `language-diagram` block the
 * split did not consume, so a broken page fails the build.
 */
export function studyBodyParts(page: PageEntry): StudyBodyPart[] {
  if (page.rendered?.metadata?.imagePaths?.length) fail(`Study page "${page.id}" has images, and Study pages hold none`);
  const html = dropCodeStops(boxTables(page.rendered?.html ?? fail(`Study page "${page.id}" has no rendered body`)));
  const diagrams = new Map((page.data.diagrams ?? []).map((diagram) => [diagram.id, diagram]));
  const used = new Set<string>();
  const parts: StudyBodyPart[] = [];
  let from = 0;
  for (const match of html.matchAll(diagramMarker)) {
    const id = match[1].trim();
    const diagram = diagrams.get(id) ?? fail(`Study page "${page.id}" has a diagram marker for "${id}", which its diagrams do not define`);
    if (used.has(id)) fail(`Study page "${page.id}" places diagram "${id}" twice`);
    used.add(id);
    parts.push({ kind: 'html', html: html.slice(from, match.index) }, { kind: 'diagram', diagram });
    from = match.index + match[0].length;
  }
  parts.push({ kind: 'html', html: html.slice(from) });
  for (const id of diagrams.keys()) if (!used.has(id)) fail(`Study page "${page.id}" defines diagram "${id}" but no marker places it`);
  const kept = parts.flatMap((part) => (part.kind === 'html' ? [part.html] : []));
  if (kept.some((part) => part.includes('language-diagram'))) fail(`Study page "${page.id}" has a diagram block that is not one bare id`);
  return parts.filter((part) => part.kind === 'diagram' || part.html);
}

const entities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Frontmatter text as HTML: escaped, with `backtick` spans shown as code. */
export const inline = (text: string) => text
  .replace(/[&<>"']/g, (character) => entities[character])
  .replace(/`([^`]+)`/g, '<code>$1</code>');

/** A checked date as "27 Nov 2026", read in UTC so the build time zone cannot move it. */
export const checkedDate = (date: Date) => formatDay(date.toISOString().slice(0, 10));
