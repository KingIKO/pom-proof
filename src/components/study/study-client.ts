import { formatDay, onStudyChange, readStudy, setRead, studyStorage, type ReadMap } from '../../lib/read-state';
import { hasStarted, resumeLabel, resumeLesson, type PathLesson } from '../../lib/study-path';

/** The core lesson ids a count covers. Counts never include extended lessons. */
const idsOf = (element: HTMLElement) => (element.dataset.ids ?? '').split(' ').filter(Boolean);
const coreRead = (ids: readonly string[], read: ReadMap) => `${ids.filter((id) => Object.hasOwn(read, id)).length} of ${ids.length} core ${ids.length === 1 ? 'lesson' : 'lessons'} read`;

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
  // A stage in the left nav: "9 core lessons" until one is read, then the short "1 of 9 read", which
  // keeps the stage name on one line in the rail.
  for (const progress of document.querySelectorAll<HTMLElement>('[data-study-progress]')) {
    const ids = idsOf(progress);
    const done = ids.filter((id) => Object.hasOwn(read, id)).length;
    progress.textContent = done ? `${done} of ${ids.length} read` : progress.dataset.none ?? '';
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

/** Keeps the read marks on the page in step with this tab and any other. */
export function setupReadMarks() {
  paint(readStudy());
  onStudyChange(() => paint(readStudy()));
}

const unavailable = {
  blocked: 'This browser is not saving data for this site, so pages cannot be marked as read.',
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
