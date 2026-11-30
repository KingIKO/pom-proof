export function fixtureSrcDoc(fixture: string, inert = false) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; form-action 'none'; base-uri 'none'">
    <style>
      :root{color-scheme:light}
      body{font:1rem/1.55 system-ui,sans-serif;margin:.75rem}
      button,input,select,textarea{font:inherit}
    </style></head><body${inert ? ' inert' : ''}>${fixture}</body></html>`;
}

/** The fixture's HTML as the browser reads it, without the grader's target marker. The parsed document is never shown or run. */
export function fixtureHtml(fixture: string) {
  const { body } = new DOMParser().parseFromString(fixtureSrcDoc(fixture), 'text/html');
  for (const element of body.querySelectorAll('[data-fixture-target]')) {
    element.removeAttribute('data-fixture-target');
  }
  // Parsing drops one line break after these tags, so one that starts with a blank line needs it back.
  for (const element of body.querySelectorAll('pre, textarea, listing')) {
    if (element.firstChild?.nodeType === Node.TEXT_NODE && element.firstChild.nodeValue!.startsWith('\n')) element.prepend('\n');
  }
  return body.innerHTML.trim();
}

export async function inFixture<T>(fixture: string, read: (doc: Document) => T): Promise<T> {
  const frame = document.createElement('iframe');
  frame.tabIndex = -1;
  frame.setAttribute('aria-hidden', 'true');
  frame.className = 'locator-fixture locator-measurement';
  frame.setAttribute('sandbox', 'allow-same-origin');
  frame.srcdoc = fixtureSrcDoc(fixture);
  try {
    await new Promise<void>((resolve) => {
      frame.addEventListener('load', () => resolve(), { once: true });
      document.body.append(frame);
    });
    if (!frame.contentDocument) throw new Error('Unable to read the fixture');
    return read(frame.contentDocument);
  } finally {
    frame.remove();
  }
}
