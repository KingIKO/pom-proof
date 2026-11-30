import type { TargetedMouseEvent } from 'preact';
import { useRef, useState } from 'preact/hooks';
import ResultPanel from '../../components/shell/ResultPanel';
import type { GradeResult, Problem } from '../../lib/contracts';
import { recordResult, useGradeHook, useReady } from '../../lib/workspace';
import { locatorSyntaxLabel } from '../../runners/locator-expression';
import FixtureViewer from './FixtureViewer';
import { grade } from './grade';
import './locator.css';

export default function Locator({ problem }: { problem: Problem<'locator'> }) {
  const [source, setSource] = useState('');
  const [submitted, setSubmitted] = useState<string>();
  const [run, setRun] = useState(0);
  const [result, setResult] = useState<GradeResult<'locator'> | null>(null);
  const [busy, setBusy] = useState(false);
  const workspace = useRef<HTMLDivElement>(null);
  const ready = useReady();
  useGradeHook(problem, grade);

  async function submit() {
    if (busy) return;
    setBusy(true);
    try {
      const outcome = await grade(problem, { kind: 'locator', value: { by: 'expression', source } });
      setSubmitted(source);
      setResult(outcome);
      setRun((count) => count + 1);
      recordResult(problem.id, outcome);
    } finally {
      setBusy(false);
    }
  }

  function showFailed(event: TargetedMouseEvent<HTMLAnchorElement>) {
    const tab = workspace.current?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
    if (!tab) return;
    event.preventDefault();
    tab.focus({ preventScroll: true });
    tab.parentElement?.scrollIntoView();
  }

  const details = result?.status === 'graded' ? result.details : undefined;
  const misses = details?.fixtures.filter(({ matchedTarget }) => !matchedTarget).map(({ name, matches }) =>
    `${name}: your locator found ${matches} ${matches === 1 ? 'element' : 'elements'}. It must find exactly the elements the problem asks for.`);

  return <fieldset class="workspace-controls" role="none" disabled={!ready}><div class="locator-workspace" ref={workspace}>
    <form class="locator-field" data-card onSubmit={(event) => { event.preventDefault(); void submit(); }}>
      <label for="locator-expression">Locator expression</label>
      <div class="locator-entry">
        <input id="locator-expression" class="input code-font" type="text" value={source}
          aria-describedby="locator-formats" spellcheck={false} autoComplete="off" autoCapitalize="off"
          onInput={(event) => setSource(event.currentTarget.value)} />
        {/* Disabling the focused button would send focus back to the top of the page; submit() ignores repeats. */}
        <button class="button primary" type="submit" aria-disabled={busy}>{busy ? 'Checking…' : 'Submit'}</button>
      </div>
      <p class="muted" id="locator-formats">A locator tells a test how to find a page element. {problem.syntax
        ? <>Use {locatorSyntaxLabel[problem.syntax]}{problem.syntax === 'xpath' && <>, such as <code>xpath=//button</code></>}{problem.syntax === 'playwright' && <>, such as <code>page.getByRole('button')</code></>}.</>
        : <>Use CSS, XPath, or a Playwright locator, such as <code>page.getByRole('button')</code>.</>}
      </p>
    </form>
    <ResultPanel result={result} busy={busy} misses={misses}>
      {!!misses?.length && <a class="locator-jump" href="#locator-fixtures" onClick={showFailed}>See what failed</a>}
    </ResultPanel>
    {details?.warnings.map((warning) => <p class="locator-warning" key={warning}>Warning: {warning}</p>)}
    <FixtureViewer problem={problem} source={source} submitted={submitted} outcomes={details?.fixtures} run={run} />
  </div></fieldset>;
}
