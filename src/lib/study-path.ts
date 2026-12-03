/**
 * The reading path through Study. The core lessons are the default path: Start, Continue, Next and
 * every progress count follow them. Extended lessons keep their place in each module and are optional.
 * Every function takes lessons in reading order (module order, then lesson order) and the stored marks.
 */
import type { ReadMap } from './read-state';

export interface PathLesson {
  /** Collection id and read-state key, `<module>/<page>`. */
  id: string;
  title: string;
  level: 'core' | 'extended';
}

const isRead = (read: ReadMap, { id }: PathLesson) => Object.hasOwn(read, id);

/** Only the fields the path needs, for a page to hand to its script or to the Progress island. */
export const pathLessons = (lessons: readonly PathLesson[]): PathLesson[] => lessons.map(({ id, title, level }) => ({ id, title, level }));

export const coreLessons = <Lesson extends PathLesson>(lessons: readonly Lesson[]) => lessons.filter(({ level }) => level === 'core');

/** How many of these lesson ids are marked read. */
export const readCount = (ids: readonly string[], read: ReadMap) => ids.filter((id) => Object.hasOwn(read, id)).length;

/** Core lessons read and in all. Marks for extended lessons or for lessons that no longer exist do not count. */
export function coreProgress(lessons: readonly PathLesson[], read: ReadMap) {
  const core = coreLessons(lessons).map(({ id }) => id);
  return { read: readCount(core, read), total: core.length };
}

/** True once any of these lessons is marked read, so the link says Continue rather than Start. */
export const hasStarted = (lessons: readonly PathLesson[], read: ReadMap) => lessons.some((lesson) => isRead(read, lesson));

/**
 * The lesson Start or Continue opens. The anchor is the core lesson furthest along in reading order
 * among the core marks with the latest date. The answer is the first unread core lesson after the
 * anchor, then the first unread core lesson anywhere, then the first unread extended lesson. Undefined
 * once everything is read. A reader who starts at stage E is sent on within stage E, not back to
 * stage A. Extended marks are never the anchor: "When you finish" offers a module's extended lessons
 * from the first visit, and opening one must not skip the core lessons before it.
 */
export function resumeLesson<Lesson extends PathLesson>(lessons: readonly Lesson[], read: ReadMap): Lesson | undefined {
  let anchor = -1;
  let latest = '';
  lessons.forEach((lesson, index) => {
    // Dates are YYYY-MM-DD, so they compare as text. On the same date the later lesson wins.
    if (lesson.level === 'core' && isRead(read, lesson) && read[lesson.id] >= latest) [anchor, latest] = [index, read[lesson.id]];
  });
  const unreadCore = (from: number) => lessons.slice(from).find((lesson) => lesson.level === 'core' && !isRead(read, lesson));
  return unreadCore(anchor + 1) ?? unreadCore(0) ?? lessons.find((lesson) => !isRead(read, lesson));
}

/** The words of the Start or Continue link for the lesson `resumeLesson` gave. */
export const resumeLabel = (lesson: PathLesson, started: boolean) =>
  `${started ? 'Continue' : 'Start'}: ${lesson.title}${lesson.level === 'extended' ? ' (extended)' : ''}`;

export interface Pager<Lesson> {
  /** The lesson before in the module, of either level. None on the first lesson. */
  previous?: Lesson;
  /** The lesson Next opens. None when the module ends here, so the forward link is Finish. */
  next?: Lesson;
  /** Extended lessons a core reader may read before `next`, or before finishing the module. */
  optional: Lesson[];
}

/**
 * The pager of one lesson, inside its module. On a core lesson Next skips to the next core lesson,
 * and the extended lessons in between are optional. On an extended lesson Next is the next lesson
 * in file order. Throws when the lesson is not in the module, so a broken page fails the build.
 */
export function pagerOf<Lesson extends PathLesson>(moduleLessons: readonly Lesson[], id: string): Pager<Lesson> {
  const index = moduleLessons.findIndex((lesson) => lesson.id === id);
  if (index < 0) throw new Error(`Study lesson "${id}" is not in its module's lesson list`);
  const previous = index > 0 ? moduleLessons[index - 1] : undefined;
  const after = moduleLessons.slice(index + 1);
  if (moduleLessons[index].level === 'extended') return { previous, next: after[0], optional: [] };
  const core = after.findIndex(({ level }) => level === 'core');
  return core < 0 ? { previous, optional: after } : { previous, next: after[core], optional: after.slice(0, core) };
}
