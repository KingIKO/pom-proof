import type { TargetedKeyboardEvent } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { codeAttribute, codeComment, codeTag, codeValue } from '../../components/editor/light-plus.mjs';
import type { GradeResult, Problem } from '../../lib/contracts';
import { compileLocator, resolveLocator } from '../../runners/locator-expression';
import { fixtureHtml, fixtureSrcDoc } from './fixtures';
import { diffLines, formatHtml, type DiffLine, type TokenKind } from './markup';

type Outcome = Extract<GradeResult<'locator'>, { status: 'graded' }>['details']['fixtures'][number];
type Mark = 'match' | 'hit' | 'miss' | 'wrong';
/** `hidden` counts marked elements the preview does not draw, so their outline cannot be seen. */
interface Reading { matches: number; marks: Map<number, Mark>; hidden: number; error?: string }

const markLabel: Record<Mark, string> = {
  match: 'Match', hit: 'Matched target', miss: 'Missed target', wrong: 'Wrong match',
};
const gradedMarks = ['hit', 'miss', 'wrong'] as const;
const tokenColor: Partial<Record<TokenKind, string>> = {
  tag: codeTag, attribute: codeAttribute, value: codeValue, comment: codeComment,
};
const hiddenNote = (count: number) => (count ? `. ${count} ${count === 1 ? 'is' : 'are'} hidden in the preview.` : '');
const matchCount = (count: number) => `${count} ${count === 1 ? 'match' : 'matches'}`;
const variantLabel = (name: string) => `${name[0]!.toUpperCase()}${name.slice(1)}`.replaceAll('-', ' ');

/** Outlines per mark. They differ by line style as well as colour, and the HTML names each mark in words. */
const outlineStyle: Record<Mark, string> = { match: '2px solid', hit: '2px solid', miss: '2px dashed', wrong: '3px double' };
const outlineToken: Record<Mark, string> = { match: '--focus', hit: '--pass', miss: '--fail', wrong: '--fail' };

function Preview({ fixture, title, source, syntax, target, height, onHeight, onRead }: {
  fixture: string; title: string; source: string; syntax?: Problem<'locator'>['syntax'];
  /** The target selector once this fixture shows a graded locator; before that only matches are marked. */
  target?: string;
  /** The frame's height in px, kept by the parent so a tab switch starts from the last one. */
  height?: number;
  onHeight: (height: number) => void;
  onRead: (reading: Reading | null) => void;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [loaded, setLoaded] = useState<Document>();

  function readFrame() {
    const doc = frame.current?.contentDocument;
    if (doc?.URL === 'about:srcdoc' && doc.body && doc.readyState === 'complete') setLoaded(doc);
  }
  useEffect(readFrame, []);

  // The frame takes its content's height, so a fixture never scrolls inside the preview.
  useEffect(() => {
    if (!loaded) return;
    const fit = () => {
      const element = frame.current;
      if (!element) return;
      const bottoms = Array.from(loaded.body.querySelectorAll('*'), (child) => child.getBoundingClientRect().bottom + loaded.documentElement.scrollTop);
      const content = Math.max(loaded.documentElement.getBoundingClientRect().height, ...bottoms.map((bottom) => bottom + 12));
      const scrollbar = loaded.documentElement.scrollWidth > loaded.documentElement.clientWidth
        ? element.clientHeight - loaded.documentElement.clientHeight : 0;
      onHeight(Math.ceil(content + scrollbar + element.offsetHeight - element.clientHeight));
    };
    const observer = new ResizeObserver(fit);
    observer.observe(loaded.documentElement);
    return () => observer.disconnect();
  }, [loaded]);

  useEffect(() => {
    if (!loaded || !source.trim()) { onRead(null); return; }
    const outlines: Animation[] = [];
    try {
      const matched = new Set(resolveLocator(loaded, compileLocator({ by: 'expression', source }, syntax)));
      const targets = new Set(target ? loaded.querySelectorAll(target) : []);
      const all = Array.from(loaded.body.querySelectorAll('*'));
      const marks = new Map<number, Mark>();
      const style = getComputedStyle(frame.current!);
      let hidden = 0;
      for (const element of new Set([...matched, ...targets])) {
        const mark = !target ? 'match' : !targets.has(element) ? 'wrong' : matched.has(element) ? 'hit' : 'miss';
        marks.set(all.indexOf(element), mark);
        if (!element.getClientRects().length) hidden += 1;
        const outline = `${outlineStyle[mark]} ${style.getPropertyValue(outlineToken[mark])}`;
        // An animation draws the outline without changing the fixture's own attributes. Both ends are
        // the same, so no frame shows a colour part way from the element's own.
        const animation = element.animate({ outline: [outline, outline], outlineOffset: ['1px', '1px'] }, { duration: 1, fill: 'both' });
        animation.finish();
        outlines.push(animation);
      }
      onRead({ matches: matched.size, marks, hidden });
    } catch (error) {
      onRead({ matches: 0, marks: new Map(), hidden: 0, error: error instanceof Error ? error.message : 'Unable to read the locator' });
    }
    return () => outlines.forEach((outline) => outline.cancel());
  }, [loaded, source, syntax, target]);

  return <iframe
    ref={frame}
    class="locator-fixture"
    title={title}
    tabIndex={-1}
    aria-hidden="true"
    sandbox="allow-same-origin"
    srcDoc={fixtureSrcDoc(fixture, true)}
    style={height === undefined ? undefined : { blockSize: `${height}px` }}
    onLoad={readFrame}
  />;
}

function MarkChip({ mark }: { mark: Mark }) {
  return <span class="locator-mark" data-mark={mark}>{markLabel[mark]}</span>;
}

function Markup({ rows, marks, label }: { rows: DiffLine[]; marks?: Map<number, Mark>; label: string }) {
  // Translating the page must not change the markup a locator is written against.
  return <pre class="locator-code" tabIndex={0} role="region" aria-label={label} translate={false}><code>
    {rows.map(({ line, change }, index) => {
      const Row = change === 'added' ? 'ins' : change === 'removed' ? 'del' : 'span';
      return <Row class="locator-line" key={index}>
        <span>
          <span class="locator-indent">{'  '.repeat(line.depth)}</span>
          {line.tokens.map(({ text, kind, element }) => {
            const mark = change !== 'removed' && element !== undefined ? marks?.get(element) : undefined;
            return <>
              {mark && <MarkChip mark={mark} />}
              {change === 'removed' || !tokenColor[kind] ? text : <span style={{ color: tokenColor[kind] }}>{text}</span>}
            </>;
          })}
          {line.gap && '\n'}
        </span>
      </Row>;
    })}
  </code></pre>;
}

/**
 * The fixtures of a locator problem, one at a time. Before a submit only the original shows, with live
 * matches; a submit adds a tab per variant, each with its result, and opens the first that failed.
 */
export default function FixtureViewer({ problem, source, submitted, outcomes, run }: {
  problem: Problem<'locator'>;
  source: string;
  /** The locator last submitted, graded or not. */
  submitted?: string;
  /** The grade per fixture, original first; absent when the submitted locator was not graded. */
  outcomes?: Outcome[];
  /** Counts submits, so the same answer sent twice still opens what failed. */
  run: number;
}) {
  const views = useMemo(() => [
    { label: 'Original', fixture: problem.fixture },
    ...problem.variants.map(({ name, fixture }) => ({ label: variantLabel(name), fixture })),
  ], [problem]);
  const [selected, setSelected] = useState(0);
  const [comparing, setComparing] = useState(false);
  // The reading of the fixture a tab switch replaced is dropped until the new frame has loaded.
  const [latest, setLatest] = useState<{ view: number; reading: Reading | null }>();
  const reading = latest?.view === selected ? latest.reading : null;
  const [height, setHeight] = useState<number>();
  const [mounted, setMounted] = useState(false);
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);
  const tabbed = submitted !== undefined;
  const view = views[selected]!;
  const variant = selected > 0;

  useEffect(() => setMounted(true), []);
  // A fixture that still fails stays open; otherwise the first failing one opens.
  useEffect(() => {
    const failed = outcomes?.findIndex(({ matchedTarget }) => !matchedTarget) ?? -1;
    if (failed >= 0) setSelected((current) => (outcomes![current]!.matchedTarget ? failed : current));
  }, [run]);

  const lines = useMemo(() => (mounted ? views.map(({ fixture }) => formatHtml(fixtureHtml(fixture))) : []), [mounted, views]);
  const rows = useMemo(() => {
    const [original, shown] = [lines[0], lines[selected]];
    if (!original || !shown) return [];
    return variant ? diffLines(original, shown) : shown.map((line): DiffLine => ({ line, change: 'same' }));
  }, [lines, selected]);

  // The original follows the input; a variant keeps the submitted locator.
  const shownSource = variant ? submitted ?? '' : source;
  const graded = outcomes !== undefined && shownSource === submitted;
  const kinds = gradedMarks.filter((mark) => reading && [...reading.marks.values()].includes(mark));
  const edited = tabbed && source !== submitted;
  const about = !edited ? '' : variant ? 'Last submit: ' : 'Not submitted: ';
  const status = !reading
    ? (shownSource.trim() ? '' : 'Enter a locator to see matches.')
    : `${about}${reading.error ?? `${matchCount(reading.matches)}${hiddenNote(reading.hidden)}`}`;

  function move(event: TargetedKeyboardEvent<HTMLElement>) {
    const last = views.length - 1;
    const next = { ArrowRight: selected + 1, ArrowDown: selected + 1, ArrowLeft: selected - 1, ArrowUp: selected - 1, Home: 0, End: last }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const index = next < 0 ? last : next > last ? 0 : next;
    setSelected(index);
    tabs.current[index]?.focus();
  }

  return <section class="locator-fixtures" aria-labelledby="locator-fixtures" data-card>
    <h3 id="locator-fixtures" class={tabbed ? 'visually-hidden' : undefined}>{tabbed ? 'Fixtures' : 'Original fixture'}</h3>
    {tabbed && <div class="locator-tabs" role="tablist" aria-labelledby="locator-fixtures" onKeyDown={move}
      style={{ '--tabs': views.length }}>
      {views.map(({ label }, index) => {
        const outcome = outcomes?.[index];
        return <button key={label} ref={(element) => { tabs.current[index] = element; }} type="button" role="tab"
          id={`locator-tab-${index}`} aria-controls="locator-panel" aria-selected={index === selected}
          tabIndex={index === selected ? 0 : -1} onClick={() => setSelected(index)}>
          <span class="locator-tab-name">{label}</span>{' '}
          <span class="locator-tab-result">{outcome
            ? <><span class={`status-chip ${outcome.matchedTarget ? 'pass' : 'fail'}`}>{outcome.matchedTarget ? 'Pass' : 'Fail'}</span>{', '}{matchCount(outcome.matches)}</>
            : 'Not graded'}</span>
        </button>;
      })}
    </div>}
    <div class="locator-panel" id="locator-panel" {...(tabbed ? { role: 'tabpanel', 'aria-labelledby': `locator-tab-${selected}` } : {})}>
      <Preview key={selected} fixture={view.fixture} title={variant ? view.label : 'Original fixture'} source={shownSource}
        syntax={problem.syntax} target={graded ? problem.target : undefined} height={height} onHeight={setHeight}
        onRead={(next) => setLatest({ view: selected, reading: next })} />
      <div class="locator-reading">
        <p class="muted" key={variant ? 'variant' : 'live'} role={variant ? undefined : 'status'}>{status}</p>
        {graded && kinds.length > 0 && <p class="locator-legend">{kinds.map((mark) => <MarkChip key={mark} mark={mark} />)}</p>}
      </div>
      {rows.length > 0 && <div class="locator-html">
        <div class="locator-html-head">
          <h4>HTML</h4>
          {variant && <>
            <p class="muted"><span class="locator-sign">+</span> {comparing
              ? <>in this variant <span class="locator-sign" data-change="removed">-</span> in the original</>
              : 'changed or moved'}</p>
            <button class="button outline" type="button" aria-pressed={comparing} onClick={() => setComparing(!comparing)}>Compare with original</button>
          </>}
        </div>
        <Markup rows={comparing ? rows : rows.filter(({ change }) => change !== 'removed')} marks={reading?.marks} label={`HTML, ${variant ? view.label : 'original fixture'}`} />
      </div>}
    </div>
  </section>;
}
