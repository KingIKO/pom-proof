import { formatDay, onStudyChange, readStudy, setRead, studyStorage, type ReadMap } from '../../lib/read-state';
import { hasStarted, readCount, resumeLabel, resumeLesson, type PathLesson } from '../../lib/study-path';

/** The core lesson ids a count covers. Counts never include extended lessons. */
const idsOf = (element: HTMLElement) => (element.dataset.ids ?? '').split(' ').filter(Boolean);
const coreRead = (ids: readonly string[], read: ReadMap) => `${readCount(ids, read)} of ${ids.length} core ${ids.length === 1 ? 'lesson' : 'lessons'} read`;

/** Fills every read mark, count and Start link on the page from the stored marks. */
function paint(read: ReadMap) {
  for (const mark of document.querySelectorAll<HTMLElement>('[data-study-status]')) {
    const done = Object.hasOwn(read, mark.dataset.studyStatus ?? '');
    mark.textContent = done ? 'Read' : '';
    mark.classList.toggle('pass', done);
  }
  // Hidden until one of its core lessons is read.
  for (const count of document.querySelectorAll<HTMLElement>('[data-study-count]')) {
    const ids = idsOf(count);
    count.textContent = coreRead(ids, read);
    count.hidden = !ids.some((id) => Object.hasOwn(read, id));
  }
  // A stage: its built text, such as "9 core lessons", until one is read, then "1 of 9 core lessons
  // read". The left nav's rows carry data-short for "1 of 9 read", which keeps a stage name on one line.
  for (const progress of document.querySelectorAll<HTMLElement>('[data-study-progress]')) {
    const ids = idsOf(progress);
    const done = readCount(ids, read);
    if (!done) progress.textContent = progress.dataset.none ?? '';
    else progress.textContent = progress.dataset.short === undefined ? coreRead(ids, read) : `${done} of ${ids.length} read`;
  }
  // "When you finish" on a module page: its extended lessons not read yet, and the list only while one is left.
  for (const list of document.querySelectorAll<HTMLElement>('[data-study-unread]')) {
    const items = [...list.querySelectorAll<HTMLElement>('[data-study-lesson]')];
    for (const item of items) item.hidden = Object.hasOwn(read, item.dataset.studyLesson ?? '');
    list.hidden = items.every(({ hidden }) => hidden);
  }
  const started = Object.keys(read).length > 0;
  // The rows read their lessons from the one list the page carries, on its Start link, with minutes.
  const course = JSON.parse(document.querySelector<HTMLElement>('a[data-study-start]')?.dataset.lessons ?? '[]') as TimedLesson[];
  for (const row of document.querySelectorAll<HTMLElement>('[data-study-row]')) {
    paintRow(row, course.filter(({ id }) => id.startsWith(`${row.dataset.studyModule}/`)), read, started);
  }
  for (const start of document.querySelectorAll<HTMLAnchorElement>('a[data-study-start]')) {
    const lessons = JSON.parse(start.dataset.lessons ?? '[]') as PathLesson[];
    const next = resumeLesson(lessons, read);
    const finished = start.parentElement?.querySelector<HTMLElement>('[data-study-finished]');
    start.hidden = !next;
    if (finished) finished.hidden = Boolean(next);
    if (next) {
      start.href = `${start.dataset.base ?? ''}${next.id}/`;
      start.textContent = resumeLabel(next, hasStarted(lessons, read));
    }
  }
}

type TimedLesson = PathLesson & { minutes: number };

/**
 * A module row on the landing: a bar and "2 of 5 core lessons read", and on a module in progress the
 * lesson to read next in it, the one Continue would give for this module alone. A module with only
 * extended lessons read says "0 of 5 core lessons read". One with nothing read says "Not started" once
 * the reader has read anything, and nothing before.
 */
function paintRow(row: HTMLElement, lessons: readonly TimedLesson[], read: ReadMap, started: boolean) {
  const ids = lessons.filter(({ level }) => level === 'core').map(({ id }) => id);
  const done = readCount(ids, read);
  const touched = lessons.some(({ id }) => Object.hasOwn(read, id));
  const bar = row.querySelector<HTMLProgressElement>('[data-study-state] progress');
  const words = row.querySelector<HTMLElement>('[data-study-state] span');
  if (bar && words) {
    bar.hidden = !done;
    bar.value = done;
    words.textContent = touched ? coreRead(ids, read) : started && ids.length ? 'Not started' : '';
    words.classList.toggle('pass', done > 0 && done === ids.length);
  }
  const line = row.querySelector<HTMLElement>('[data-study-next]');
  const next = done > 0 && done < ids.length ? resumeLesson(lessons, read) : undefined;
  if (!line) return;
  line.hidden = !next;
  if (next) {
    const link = line.querySelector('a')!;
    link.href = `${link.dataset.base ?? ''}${next.id}/`;
    link.textContent = next.title;
    line.querySelector('span')!.textContent = String(next.minutes);
  }
}

/** Keeps the read marks on the page in step with this tab and any other. */
export function setupReadMarks() {
  paint(readStudy());
  onStudyChange(() => paint(readStudy()));
}

const unavailable = {
  blocked: 'This browser is not saving data for this site, so lessons cannot be marked as read.',
  newer: 'A newer version of this site saved your read marks. Reload the page to change them.',
} as const;

/** Makes a table's box a focus stop only while the table is wider than it, so Tab skips tables that fit. */
export function setupTables() {
  const observer = new ResizeObserver((entries) => {
    for (const { target } of entries) {
      const box = target.closest<HTMLElement>('[data-study-table]');
      if (!box) continue;
      if (box.scrollWidth > box.clientWidth) box.tabIndex = 0;
      else box.removeAttribute('tabindex');
    }
  });
  for (const part of document.querySelectorAll('[data-study-table], [data-study-table] > table')) observer.observe(part);
}

/**
 * Next, an optional extended lesson or Finish marks the lesson read on a plain click, before the
 * browser leaves. A mark already there keeps its date. A click that opens a new tab or window marks
 * nothing, and a write that fails never stops the link.
 */
export function setupForwardMarks() {
  const pager = document.querySelector<HTMLElement>('[data-study-pager]');
  const id = pager?.dataset.studyId;
  if (!pager || !id) return;
  pager.addEventListener('click', (event) => {
    const link = event.target instanceof Element ? event.target.closest('a[data-study-forward]') : null;
    if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    try {
      if (!Object.hasOwn(readStudy(), id)) setRead(id, true);
    } catch {
      // Blocked storage or marks from a newer version: the reader still moves on, unmarked.
    }
  });
}

/** The page's Mark as read control: an outline button, then "Read on <day>" with Mark as unread. */
export function setupReadToggle() {
  const control = document.querySelector<HTMLElement>('[data-study-read-control]');
  const id = control?.dataset.studyId;
  if (!control || !id) return;
  const mark = control.querySelector<HTMLButtonElement>('[data-study-mark]');
  const unread = control.querySelector<HTMLElement>('[data-study-unread]');
  const done = control.querySelector<HTMLElement>('[data-study-done]');
  const day = control.querySelector<HTMLElement>('[data-study-day]');
  const unmark = control.querySelector<HTMLButtonElement>('[data-study-unmark]');
  const note = control.querySelector<HTMLElement>('[data-study-unavailable]');
  const status = control.querySelector<HTMLElement>('[data-study-announce]');
  const error = control.querySelector<HTMLElement>('[data-study-error]');
  if (!mark || !unread || !done || !day || !unmark || !note || !status || !error) return;

  const show = () => {
    const focused = document.activeElement;
    const storage = studyStorage();
    const date = storage === 'ready' ? readStudy()[id] : undefined;
    // When storage cannot be written, a note takes the place of both buttons.
    unread.hidden = storage !== 'ready' || Boolean(date);
    done.hidden = !date;
    note.hidden = storage === 'ready';
    if (storage !== 'ready') note.textContent = unavailable[storage];
    if (date) day.textContent = `Read on ${formatDay(date, new Date().getFullYear())}`;
    // Another tab can flip the mark while one of the two buttons has focus; keep focus on the
    // button that took its place instead of losing it to the page.
    if (focused === unmark && done.hidden && !unread.hidden) mark.focus();
    if (focused === mark && unread.hidden && !done.hidden) unmark.focus();
  };
  const toggle = (read: boolean) => {
    error.hidden = true;
    try {
      setRead(id, read);
    } catch {
      show();
      if (!note.hidden) {
        // Storage went away since the page loaded: the note replaces the buttons and takes focus.
        note.focus();
        return;
      }
      error.textContent = 'The browser could not save this. Check its storage settings and try again.';
      error.hidden = false;
      return;
    }
    show();
    status.textContent = read ? 'Marked as read.' : 'Marked as unread.';
    (read ? unmark : mark).focus();
  };

  mark.addEventListener('click', () => toggle(true));
  unmark.addEventListener('click', () => toggle(false));
  onStudyChange(show);
  show();
  control.hidden = false;
}
