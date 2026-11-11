/* Private preview only. Never imported by the public Astro build. */
(() => {
  'use strict';
  const config = window.__DRAFT_REVIEW__;
  if (!config || document.getElementById('draft-review-root')) return;
  const root = document.createElement('div'); root.id = 'draft-review-root';
  root.innerHTML = `<style>
#draft-review-root{font:15px/1.5 system-ui,sans-serif;color:#132235;position:relative;z-index:10000}
#draft-review-tools{position:fixed;bottom:20px;right:20px;left:20px;z-index:10001;display:flex;justify-content:flex-end;gap:10px;flex-wrap:wrap}#draft-review-submit{padding:12px 20px;border:2px solid #132235;border-radius:28px;background:#e2f9d9;color:#132235;font:700 15px system-ui;cursor:pointer}#draft-review-open{position:static;z-index:10001;padding:12px 20px;border:2px solid #132235;border-radius:28px;background:#132235;color:#fbfaf6;box-shadow:0 3px 20px #0003;font:700 15px system-ui;cursor:pointer}
#draft-review-panel{color:#132235;background:#fbfaf6;border:1px solid #496171;border-radius:12px;padding:24px;width:min(520px,calc(100vw - 32px));max-height:85dvh;overflow:auto;box-sizing:border-box;font:15px/1.5 system-ui}
#draft-review-panel::backdrop{background:#06171f99}
#draft-review-panel h2{color:#132235;font:700 23px/1.2 system-ui;margin:0 0 12px}
#draft-review-panel p{font:14px/1.5 system-ui;color:#33495b;margin:10px 0}
#draft-review-panel label{display:block;font-weight:700;margin:14px 0 8px}
#draft-review-text{display:block;width:100%;box-sizing:border-box;min-height:130px;padding:12px;background:white;color:#132235;border:1px solid #496171;border-radius:6px;font:16px/1.5 system-ui}
#draft-review-panel button{cursor:pointer;font:700 14px/1.3 system-ui;border:1px solid #132235;border-radius:6px;padding:10px 14px;background:#132235;color:#fbfaf6}
#draft-review-panel .review-secondary{background:transparent;color:#132235}
#draft-review-panel .review-actions{display:flex;gap:12px;flex-wrap:wrap;margin-top:12px}
#draft-review-context{border-left:3px solid #008fd3;padding-left:12px;white-space:pre-wrap;overflow-wrap:anywhere;max-height:170px;overflow:auto}
#draft-review-history{list-style:none;padding:0;margin:0}
#draft-review-history li{margin:12px 0;border-top:1px solid #d5d9dc;padding:12px 0 0;overflow-wrap:anywhere}
#draft-review-history strong{display:block}#draft-review-panel [hidden]{display:none}
#draft-review-panel button:focus-visible,#draft-review-open:focus-visible,#draft-review-text:focus-visible{outline:3px solid #008fd3;outline-offset:3px}
#draft-review-banner{font:600 13px/1.5 system-ui;padding:8px 20px;color:#132235;background:#e2f9d9;border-bottom:1px solid #496171;text-align:center}
</style><div id="draft-review-tools"><button id="draft-review-submit" type="button">Submit</button><button id="draft-review-open" type="button">Leave feedback</button></div>
<dialog id="draft-review-panel" aria-labelledby="draft-review-title">
<h2 id="draft-review-title">Draft feedback</h2>
<p id="draft-review-version"></p>
<p>Select text or click a diagram before opening feedback to include its context.</p>
<p id="draft-review-context"></p>
<form id="draft-review-form"><label for="draft-review-text">What would you like changed?</label>
<textarea id="draft-review-text" maxlength="4000" required placeholder="Describe the edit or ask a question."></textarea>
<div class="review-actions"><button id="draft-review-send" type="submit">Send feedback</button><button id="draft-review-close" type="button" class="review-secondary">Close</button></div></form>
<p id="draft-review-status" role="status" aria-live="polite"></p>
<p>Feedback goes to the website agent for draft edits only. Publishing still needs separate approval. This preview uses LAN access restrictions, not individual sign-in. Do not enter secrets.</p>
<h3>Recent feedback</h3><ul id="draft-review-history"></ul>
</dialog>
<dialog id="draft-submit-panel" aria-labelledby="draft-submit-title" style="color:#132235;background:#fbfaf6;border:1px solid #496171;border-radius:12px;padding:24px;width:min(460px,calc(100vw - 32px));max-height:85dvh;overflow:auto;box-sizing:border-box;font:16px/1.5 system-ui">
<h2 id="draft-submit-title" style="font:700 23px/1.2 system-ui">Submit this draft</h2>
<p id="draft-submit-version"></p>
<p>Submit this version for publication. It will be sent for your approval in the website chat; this LAN-only page cannot identify who clicked.</p>
<p id="draft-submit-status" role="status" aria-live="polite"></p>
<button id="draft-submit-confirm" type="button" style="font:700 16px system-ui;padding:10px 18px">Submit</button>
<button id="draft-submit-cancel" type="button" style="font:700 16px system-ui;padding:10px 18px">Cancel</button>
</dialog>`;
  document.body.append(root);
  const banner = document.createElement('aside'); banner.id = 'draft-review-banner';
  banner.textContent = 'Private draft review. Not published. Select text or a chart, then leave feedback.';
  document.body.prepend(banner);
  const get = id => document.getElementById('draft-review-' + id);
  const panel = get('panel'), form = get('form'), input = get('text'), status = get('status');
  let context = { selection: '', heading: '', figure: '', excerpt: '' };
  const article = document.querySelector('article');
  function capture(element, selection = '') {
    if (!element || !article?.contains(element)) return;
    const figure = element.closest('[data-mcp-scenario],[data-mcp-comparison],[data-jira-path],figure');
    const headings = [...article.querySelectorAll('h2,h3')];
    const heading = headings.filter(h => !!(h.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING) || h.contains(element)).at(-1);
    context = {
      selection: selection.slice(0, 1000),
      heading: (heading?.textContent || '').replace(/#$/, '').trim().slice(0, 200),
      figure: figure ? [figure.getAttribute('data-mcp-scenario') || figure.getAttribute('data-mcp-comparison') || figure.getAttribute('data-jira-path') || figure.id, figure.querySelector('h2,h3,figcaption')?.textContent].filter(Boolean).join(': ').slice(0, 300) : '',
      excerpt: (element.closest('p,li,section')?.textContent || element.textContent || '').trim().slice(0, 1000)
    };
  }
  document.addEventListener('selectionchange', () => {
    if (panel.open) return;
    const selection = window.getSelection();
    if (!selection || !selection.toString().trim()) return;
    const node = selection.anchorNode;
    capture(node?.nodeType === Node.ELEMENT_NODE ? node : node?.parentElement, selection.toString().trim());
  });
  article?.addEventListener('click', event => { if (!window.getSelection()?.toString().trim()) capture(event.target); });
  get('version').textContent = `Version ${config.revision.slice(0, 12)}. Feedback stays tied to this version.`;
  const labels = { new: 'Queued', done: 'Done', needs_thor: 'Needs your decision', declined: 'Not applied' };
  async function history() {
    const response = await fetch('/_review/comments?draft_id=' + encodeURIComponent(config.draft_id), { cache: 'no-store' });
    if (!response.ok) throw new Error('Could not load feedback status.');
    const data = await response.json();
    get('history').replaceChildren();
    for (const record of [...data.comments].reverse().slice(0, 15)) {
      const li = document.createElement('li'), title = document.createElement('strong'), text = document.createElement('p');
      title.textContent = `${record.kind === 'publication_request' ? 'Publication / ' : ''}${labels[record.status] || record.status} / ${record.id.slice(0, 8)}${record.revision !== config.revision ? ' / earlier version' : ''}`;
      text.textContent = record.text;
      li.append(title, text);
      if (record.outcome) { const result = document.createElement('p'); result.textContent = record.outcome; li.append(result); }
      get('history').append(li);
    }
    if (!data.comments.length) { const li = document.createElement('li'); li.textContent = 'No feedback yet.'; get('history').append(li); }
  }
  get('open').addEventListener('click', () => {
    get('context').textContent = [context.heading, context.figure, context.selection ? `Selected: “${context.selection}”` : context.excerpt ? `Context: ${context.excerpt.slice(0, 220)}` : 'Whole-page feedback'].filter(Boolean).join('\n');
    panel.showModal(); history().catch(e => { status.textContent = e.message; }); input.focus();
  });
  get('close').addEventListener('click', () => panel.close());
  form.addEventListener('submit', async event => {
    event.preventDefault(); if (!input.value.trim()) return;
    get('send').disabled = true; status.textContent = 'Sending...';
    try {
      const response = await fetch('/_review/feedback', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...config, ...context, text: input.value.trim() }) });
      if (!response.ok) throw new Error(`Not saved (${response.status}). Your text is still here; try again.`);
      const saved = await response.json();
      status.textContent = `Saved as ${saved.id.slice(0, 8)}. Queued for the website agent.`;
      input.value = '';
      try { await history(); }
      catch { status.textContent += ' The status list could not refresh; your comment is already saved.'; }
    } catch (error) { status.textContent = error.message; }
    finally { get('send').disabled = false; }
  });
  const submitPanel = document.getElementById('draft-submit-panel');
  const submitStatus = document.getElementById('draft-submit-status');
  const submitConfirm = document.getElementById('draft-submit-confirm');
  document.getElementById('draft-submit-version').textContent = `${document.querySelector('h1')?.textContent || config.draft_id} / Version ${config.revision.slice(0, 12)}`;
  get('submit').addEventListener('click', () => submitPanel.showModal());
  document.getElementById('draft-submit-cancel').addEventListener('click', () => submitPanel.close());
  submitConfirm.addEventListener('click', async () => {
    submitConfirm.disabled = true; submitStatus.textContent = 'Submitting...';
    try {
      const response = await fetch('/_review/submit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(config) });
      if (!response.ok) {
        const messages = {409:'This version is stale or feedback remains unresolved. Refresh and finish review before submitting.',503:'Publication submission is not prepared yet. The draft has not been published.'};
        throw new Error(messages[response.status] || `Submission failed (${response.status}). Nothing was published.`);
      }
      const receipt = await response.json();
      const verify = await fetch('/_review/comments?draft_id=' + encodeURIComponent(config.draft_id), {cache:'no-store'});
      if (!verify.ok) throw new Error(`Submitted request ${receipt.id.slice(0,8)}, but its status could not be read back. Nothing is published yet.`);
      const records = await verify.json();
      if (!records.comments.some(r=>r.id===receipt.id && r.request_nonce===receipt.request_nonce && r.revision===config.revision)) throw new Error('Submission receipt could not be verified. Nothing is published yet.');
      submitStatus.textContent = `Request ${receipt.id.slice(0,8)} saved. Awaiting your approval in the website chat; not live yet.`;
      banner.textContent = 'Submitted for publication. Author approval is pending; this draft is not live.';
    } catch(error) { submitStatus.textContent = error.message; }
    finally { submitConfirm.disabled = false; }
  });
  setInterval(() => { if (panel.open && !document.hidden) history().catch(() => {}); }, 20000);
})();
