import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { CatalogProblem } from '../../lib/catalog';
import { progressStorageKey, type Kind } from '../../lib/contracts';
import { difficultyLabel, kindLabel } from '../../lib/labels';
import { bestScores, createProgressStore, notifyProgressChange } from '../../lib/progress';
import { isNewerStudy, storedStudy, studyKey, type ReadMap } from '../../lib/read-state';
import { coreProgress, hasStarted, resumeLabel, resumeLesson, type PathLesson } from '../../lib/study-path';
import { calculateReadiness } from '../../lib/readiness';
import { dueIds } from '../../lib/review';
import { problemUrl, url } from '../../lib/url';
import { RoundReadiness, WeakTopics } from '../progress/ReadinessOverview';
import { reviewStorageKey, useStudySnapshot } from '../progress/useStudySnapshot';

const kinds = Object.keys(kindLabel) as Kind[];
const difficulties = Object.keys(difficultyLabel) as CatalogProblem['difficulty'][];
const dateFormat = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' });
const scoreFormat = new Intl.NumberFormat('en', { style: 'percent', maximumFractionDigits: 2 });
const storageMessage = 'Progress could not be saved. Check your browser’s storage settings and try again.';
const listFormat = new Intl.ListFormat('en', { type: 'conjunction' });
const plural = (total: number, word: string) => `${total} ${word}${total === 1 ? '' : 's'}`;

/** What Export says: whether the read marks in this browser are in the file, and if not, why. */
function exportMessage(marks: string | null) {
  if (storedStudy(marks)) return 'Progress exported.';
  return isNewerStudy(marks)
    ? 'Progress exported without read marks. A newer version of this site saved them. Reload the page, then export again.'
    : 'Progress exported without read marks. The saved marks are damaged. Mark the pages as read again.';
}

/**
 * The Study line: core lessons read of the total and the lesson Continue opens, the same link the
 * Study landing shows. Before the marks are read, or when a newer version of the site saved them,
 * it shows the core lesson count and links to Study. Marks for lessons that no longer exist count for nothing.
 */
function studyLine(lessons: readonly PathLesson[], read: ReadMap | null | undefined) {
  const { read: done, total } = coreProgress(lessons, read ?? {});
  if (!read) return { text: plural(total, 'core lesson'), href: url('/study/'), label: 'Open Study' };
  const next = resumeLesson(lessons, read);
  return {
    text: `${done} of ${plural(total, 'core lesson')} read`,
    href: url(next ? `/study/${next.id}/` : '/study/'),
    label: next ? resumeLabel(next, hasStarted(lessons, read)) : 'Open Study',
  };
}

export default function ProgressDashboard({ problems, questionIds, studyLessons }: {
  problems: CatalogProblem[];
  questionIds: string[];
  /** Study lessons in reading order; empty while Study is not in the site's sections. */
  studyLessons: PathLesson[];
}) {
  const snapshot = useStudySnapshot();
  const loaded = snapshot !== null;
  const attempts = snapshot?.attempts ?? [];
  // Counted, so the same message said again is a new node in the live region: it is announced and shown again.
  const [message, setMessage] = useState({ text: '', said: 0 });
  const say = (text: string) => setMessage(({ said }) => ({ text, said: said + 1 }));
  const saved = useRef<HTMLDivElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const resetDialog = useRef<HTMLDialogElement>(null);

  // A long list of weak topics puts the buttons anywhere in the window, and Reset shortens the page. The
  // buttons come into view with the message, so the focused one is clear of the header.
  useLayoutEffect(() => {
    if (message.text) saved.current?.scrollIntoView({ block: 'nearest' });
  }, [message]);

  function exportProgress() {
    try {
      const json = createProgressStore(window.localStorage).exportJson();
      const downloadUrl = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = 'pom-proof-progress.json';
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 0);
      say(exportMessage(window.localStorage.getItem(studyKey)));
    } catch {
      say('Could not export progress. Check your browser’s storage settings and try again.');
    }
  }

  async function importProgress(file: File) {
    let json: string;
    try {
      json = await file.text();
    } catch {
      say('Could not read the file. Choose another file.');
      return;
    }
    try {
      const imported = createProgressStore(window.localStorage).importJson(json);
      if (!imported.ok) {
        say(imported.message);
        return;
      }
      const { sets, readMarks } = imported;
      const parts = [plural(imported.snapshot.attempts.length, 'attempt')];
      if (sets !== undefined) parts.push(plural(sets, 'practice set'));
      if (readMarks !== undefined) parts.push(plural(readMarks, 'read mark'));
      notifyProgressChange();
      say(`Imported ${listFormat.format(parts)}.`);
    } catch {
      say(storageMessage);
    }
  }

  function resetProgress() {
    resetDialog.current?.close();
    try {
      window.localStorage.removeItem(progressStorageKey);
      window.localStorage.removeItem(reviewStorageKey);
      notifyProgressChange();
      say('Attempts and question ratings deleted.');
    } catch {
      say(storageMessage);
    }
  }

  const catalogue = new Map(problems.map((problem) => [problem.id, problem]));
  const scores = bestScores(attempts);
  const solved = problems.filter(({ id }) => scores.get(id) === 1);
  const recent = attempts.slice().reverse().sort((a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt));
  const { rounds, questions, needsPractice, unattempted } =
    calculateReadiness(attempts, snapshot?.cards ?? {}, { problems, questionIds });
  const queue = snapshot ? dueIds(questionIds) : [];
  const due = snapshot ? queue.filter((id) => Object.hasOwn(snapshot.cards, id)).length : 0;
  const unseen = queue.length - due;
  const counts = (rows: CatalogProblem[]) =>
    difficulties.map((difficulty) => rows.filter((problem) => problem.difficulty === difficulty).length);
  const study = studyLine(studyLessons, snapshot?.read);

  return (
    <div class="progress-dashboard">
      <dl class="progress-totals">
        <div class="progress-tile" data-card>
          <dt class="section-label">Problems</dt>
          <dd class="num"><strong>{solved.length}</strong> of {problems.length} solved</dd>
        </div>
        <div class="progress-tile" data-card>
          <dt class="section-label">Due for review</dt>
          <dd class="num"><strong>{loaded ? due : '–'}</strong></dd>
        </div>
        <div class="progress-tile" data-card>
          <dt class="section-label">Attempts</dt>
          <dd class="num"><strong>{attempts.length}</strong></dd>
        </div>
      </dl>
      <div class="progress-callouts">
        <section class="callout progress-callout" data-card aria-labelledby="review-heading">
          <div>
            <h2 id="review-heading">Review queue</h2>
            {loaded && <p class="muted num">{due} due for review, {unseen} new</p>}
          </div>
          <a class="button outline" href={url('/questions/#review')}>Start review</a>
        </section>
        {studyLessons.length > 0 && (
          <section class="callout progress-callout" data-card aria-labelledby="study-heading">
            <div>
              <h2 id="study-heading">Study</h2>
              <p class="muted num">{study.text}</p>
            </div>
            <a class="button outline" href={study.href}>{study.label}</a>
          </section>
        )}
      </div>
      <div class="progress-layout">
        <RoundReadiness rounds={rounds} questions={questions} loaded={loaded} />
        <div class="progress-rail">
          <WeakTopics needsPractice={needsPractice} unattempted={unattempted} hasProblems={problems.length > 0} loaded={loaded} />
          <section class="progress-section" data-card aria-labelledby="saved-heading">
            <h2 id="saved-heading">Saved progress</h2>
            <div ref={saved} class="progress-saved">
              <div class="progress-actions" aria-label="Progress data" role="group">
                <button class="button outline" type="button" disabled={!loaded} onClick={exportProgress}>Export</button>
                <button class="button outline" type="button" disabled={!loaded} onClick={() => fileInput.current?.click()}>Import</button>
                <input ref={fileInput} type="file" accept=".json,application/json" hidden aria-label="Choose progress file"
                  onChange={(event) => {
                    const file = event.currentTarget.files?.[0];
                    event.currentTarget.value = '';
                    if (file) void importProgress(file);
                  }} />
                <button class="button danger" type="button" disabled={!loaded} onClick={() => resetDialog.current?.showModal()}>Reset</button>
              </div>
              <p class="progress-message" role="status"><span key={message.said}>{message.text}</span></p>
            </div>
            <p class="muted">This browser saves your progress. Importing a file replaces your attempts. If the file includes question ratings, practice sets, or read marks, it replaces those too.</p>
          </section>
        </div>
      </div>
      <dialog ref={resetDialog} class="reset-dialog" aria-labelledby="reset-title" aria-describedby="reset-description">
        <h2 id="reset-title">Reset progress?</h2>
        <p id="reset-description">Reset deletes all attempts and question ratings in this browser. Practice sets, read marks, and exported files stay.</p>
        <div class="progress-actions">
          <button class="button outline" type="button" autoFocus onClick={() => resetDialog.current?.close()}>Keep progress</button>
          <button class="button danger" type="button" onClick={resetProgress}>Reset progress</button>
        </div>
      </dialog>
      <section class="progress-section progress-table-section" data-card aria-labelledby="attempts-heading">
        <header class="progress-section-heading">
          <h2 id="attempts-heading">Recent attempts</h2>
          {recent.length === 0 && <p class="muted">No attempts yet</p>}
        </header>
        {recent.length > 0 && (
          <table class="attempts-table" aria-label="Recent attempts">
            <thead>
              <tr><th scope="col">Problem</th><th scope="col">Score</th><th scope="col">Submitted</th></tr>
            </thead>
            <tbody>
              {recent.map(({ problemId, completedAt, score }, index) => {
                const problem = catalogue.get(problemId);
                return (
                  <tr key={index}>
                    <td>{problem ? <a href={problemUrl(problemId)}>{problem.title}</a> : problemId}</td>
                    <td>{scoreFormat.format(score)}</td>
                    <td><time dateTime={new Date(completedAt).toISOString()}>{dateFormat.format(new Date(completedAt))}</time></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
      <section class="progress-section progress-table-section" data-card aria-labelledby="solved-heading">
        <header class="progress-section-heading"><h2 id="solved-heading">Solved problems</h2></header>
        <table class="solved-table" aria-label="Solved by kind and difficulty">
          <thead>
            <tr>
              <th scope="col">Kind</th>
              {difficulties.map((difficulty) => <th scope="col" key={difficulty}>{difficultyLabel[difficulty]}</th>)}
              <th scope="col">Total</th>
            </tr>
          </thead>
          <tbody>
            {kinds.map((kind) => {
              const rows = solved.filter((problem) => problem.kind === kind);
              return (
                <tr key={kind}>
                  <th scope="row">{kindLabel[kind]}</th>
                  {counts(rows).map((count, index) => <td key={difficulties[index]}>{count}</td>)}
                  <td>{rows.length}</td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">Total</th>
              {counts(solved).map((count, index) => <td key={difficulties[index]}>{count}</td>)}
              <td>{solved.length}</td>
            </tr>
          </tfoot>
        </table>
      </section>
    </div>
  );
}
