import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useState } from 'preact/hooks';

/**
 * Everything a workspace is answered with, disabled in the built page and enabled once the workspace's script runs.
 * Before that a click or typed text would change the control and not the answer, and Submit would reload the page.
 * Going back to the page would do the same harm: the browser puts the old values in the controls and not in the
 * answer, so a control that is graded also has `autoComplete="off"`, on itself or on its form.
 */
export default function WorkspaceControls({ children }: { children: ComponentChildren }) {
  const [ready, setReady] = useState(false);
  useLayoutEffect(() => setReady(true), []);
  return <fieldset class="workspace-controls" role="none" disabled={!ready}>{children}</fieldset>;
}
