const initialized = new WeakSet<Element>();
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function initWalkingDeck(root: ParentNode = document) {
    root.querySelectorAll<HTMLElement>('[data-walking-signal]').forEach((deck) => {
        if (initialized.has(deck)) return;
        initialized.add(deck);
        initPitch(deck);
    });
}

/** Executive / Backend pitch toggle with a typed terminal. */
function initPitch(deck: HTMLElement) {
    const shell = deck.querySelector<HTMLElement>('[data-pitch-shell]');
    const terminal = shell?.querySelector<HTMLElement>('[data-pitch]');
    const executive = shell?.querySelector<HTMLElement>('[data-pitch-executive]');
    const output = terminal?.querySelector<HTMLElement>('[data-pitch-output]');
    const stream = terminal?.querySelector<HTMLElement>('[data-pitch-stream]');
    if (!shell || !terminal || !executive || !output || !stream) return;

    let lines: Array<{ prompt?: string; text?: string; out?: string }> = [];
    try { lines = JSON.parse(terminal.querySelector('[data-pitch-script]')?.textContent || '{}').lines || []; } catch { lines = []; }
    const render = (line: (typeof lines)[number]) => (line.prompt ? `${line.prompt} ${line.text || ''}` : line.out || '');
    const full = lines.map(render).join('\n');
    let run = 0;

    const type = async () => {
        const id = ++run;
        if (reducedMotion()) { output.textContent = full; return; }
        output.textContent = '';
        for (const line of lines) {
            const text = render(line);
            for (const ch of text) {
                if (id !== run) return;
                output.append(ch);
                await new Promise((r) => setTimeout(r, line.prompt ? 28 : 10));
            }
            output.append('\n');
            stream.scrollTop = stream.scrollHeight;
            await new Promise((r) => setTimeout(r, line.prompt ? 220 : 80));
        }
    };

    shell.querySelectorAll<HTMLButtonElement>('[data-pitch-mode-button]').forEach((button, _i, all) => {
        button.addEventListener('click', () => {
            const backend = button.dataset.pitchModeButton === 'backend';
            all.forEach((b) => { b.classList.toggle('is-active', b === button); b.setAttribute('aria-pressed', String(b === button)); });
            executive.hidden = backend;
            terminal.hidden = !backend;
            if (backend) void type(); else run++;
        });
    });
    terminal.querySelector('[data-pitch-skip]')?.addEventListener('click', () => { run++; output.textContent = full; });
}
