/* SYNAPSE AI workspace demo — runs entirely in the browser with predefined logic.
   No model is called; responses are templated from the prompt's intent and keywords. */
(function () {
  'use strict';
  const SYN = window.SYN;
  const $ = (id) => document.getElementById(id);
  const log = $('chatLog'), form = $('chatForm'), input = $('promptInput'), err = $('formError');
  const proc = $('processing'), procText = $('procText'), actLabel = $('chatActivity');
  if (!form) return;

  const field = SYN.NeuralField($('chatField'), { density: 3800, max: 150, bias: 0.5, clusters: 4, link: 90, pointerGlobal: true });
  SYN.chatField = field;

  const STOP = new Set('a an and the of for to in on with my our your this that these those me i we you it is are be can could would should create make build analyze analyse generate automate what how please about from into who give show tell get need want help'.split(' '));
  function keywords(text) {
    const w = (text.toLowerCase().match(/[a-z][a-z'-]{2,}/g) || []).filter((x) => !STOP.has(x));
    return [...new Set(w)].sort((a, b) => b.length - a.length).slice(0, 3);
  }
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  function respond(text) {
    const l = text.toLowerCase(), kw = keywords(text), topic = kw.length ? kw.join(', ') : 'your input';
    if (/roadmap|strateg|business|concept|plan\b/.test(l)) return {
      mode: 'ANALYZE',
      text: 'STRATEGIC READ — ' + topic.toUpperCase() + '\n\n' +
        'Core thesis: the concept wins if it removes one painful step for a clearly defined buyer. Validate that before scaling.\n\n' +
        'PHASE 01 · DAYS 0–30 · VALIDATE\n→ Interview 15 target users and rank their top three problems\n→ Define one measurable success metric\n→ Ship a landing page and a manual prototype\n\n' +
        'PHASE 02 · DAYS 31–60 · BUILD\n→ Build the smallest product that delivers the core outcome\n→ Onboard 10 pilot users and instrument their behaviour\n→ Fix the three biggest drop-off points\n\n' +
        'PHASE 03 · DAYS 61–90 · SCALE\n→ Test two acquisition channels with a fixed budget\n→ Set pricing from observed willingness to pay\n→ Decide: double down, pivot or stop\n\n' +
        'Key risk: building before validating. Confidence in this outline: 78% (demo estimate).'
    };
    if (/idea|generate|creative|brand|name|campaign|launch|write|design/.test(l)) return {
      mode: 'GENERATE',
      text: 'IDEA FIELD — ' + topic.toUpperCase() + '\n\n' +
        '01 · The Origin Angle — tell the story of where ' + (kw[0] || 'it') + ' really comes from, one chapter per week.\n' +
        '02 · The Counter-Position — name what everyone else does and visibly refuse to do it.\n' +
        '03 · The Ritual — turn ' + (kw[0] || 'the product') + ' into a daily habit people can show off.\n' +
        '04 · The Limited Run — release in small numbered batches, publish the count.\n' +
        '05 · The Open Method — share how it is made and invite corrections.\n\n' +
        'Strongest combination: 02 + 04. Distinct, cheap to test, easy to explain in one sentence.'
    };
    if (/automat|workflow|report|schedule|pipeline|repetitive|process/.test(l)) return {
      mode: 'AUTOMATE',
      text: 'WORKFLOW PLAN — ' + topic.toUpperCase() + '\n\n' +
        'Detected a repeatable process. Proposed pipeline:\n\n' +
        'NODE 1 · COLLECT — pull inputs from the sources you already use on a schedule\n' +
        'NODE 2 · NORMALISE — unify formats and flag missing values\n' +
        'NODE 3 · COMPUTE — apply the same calculations every run\n' +
        'NODE 4 · REVIEW — route exceptions to a human, pass the rest\n' +
        'NODE 5 · DELIVER — publish the output and log the run\n\n' +
        'Estimated saving: 3–5 hours per cycle (demo estimate). Start with nodes 1–3, add review last.'
    };
    if (/understand|feedback|summar|context|meaning|review|document/.test(l)) return {
      mode: 'UNDERSTAND',
      text: 'CONTEXT MAP — ' + topic.toUpperCase() + '\n\n' +
        'I grouped the input into three clusters:\n\n' +
        'CLUSTER A · What people ask for — ' + cap(kw[0] || 'core needs') + ' appears most often and is tied to urgency.\n' +
        'CLUSTER B · What frustrates them — friction around setup and unclear next steps.\n' +
        'CLUSTER C · What delights them — speed, and being understood without repeating themselves.\n\n' +
        'Connection found: frustration in B is the direct cause of the requests in A.\nSuggested next question: which single step in B costs the most time?'
    };
    return {
      mode: 'UNDERSTAND',
      text: 'INPUT RECEIVED — ' + topic.toUpperCase() + '\n\n' +
        'This demo recognises four kinds of request: strategy and analysis, idea generation, workflow automation, and understanding a body of text.\n\n' +
        'From your message I extracted: ' + topic + '.\nTry rephrasing with a verb such as "analyze", "generate", "automate" or "summarize" and I will show the matching behaviour.'
    };
  }

  const STAGES = ['PARSING INPUT', 'LINKING CONTEXT', 'CLUSTERING CONCEPTS', 'COMPOSING OUTPUT'];
  let busy = false;
  const wait = (ms) => new Promise((r) => setTimeout(r, SYN.reduced ? Math.min(60, ms) : ms));

  function addMsg(kind, text, tag) {
    const d = document.createElement('div'); d.className = 'msg msg-' + kind;
    const t = document.createElement('p'); t.className = 'msg-tag mono-label'; t.textContent = tag;
    d.appendChild(t);
    const body = document.createElement(kind === 'user' ? 'p' : 'pre'); body.textContent = text;
    d.appendChild(body); log.appendChild(d); log.scrollTop = log.scrollHeight;
    return body;
  }
  function setActivity(v, label) {
    field.setActivity(v); SYN.heroField && SYN.heroField.setActivity(v * 0.7);
    actLabel.textContent = label;
  }

  async function submit(text) {
    if (busy) return;
    busy = true; input.value = ''; err.hidden = true;
    addMsg('user', text, 'YOU');
    proc.hidden = false; form.querySelector('button').disabled = true; input.disabled = true;
    for (let i = 0; i < STAGES.length; i++) {
      procText.textContent = STAGES[i];
      setActivity(0.3 + (i + 1) * 0.175, Math.round(((i + 1) / STAGES.length) * 100) + '%');
      await wait(650);
    }
    const r = respond(text);
    proc.hidden = true;
    const body = addMsg('assistant', '', 'SYNAPSE · ' + r.mode + ' · LOCAL DEMO');
    const lines = r.text.split('\n');
    let shown = '';
    for (const line of lines) {
      shown += (shown ? '\n' : '') + line; body.textContent = shown; log.scrollTop = log.scrollHeight;
      if (line.trim()) await wait(70);
    }
    field.pulse(1); setActivity(0, 'DONE'); setTimeout(() => { if (!busy) actLabel.textContent = 'IDLE'; }, 2500);
    form.querySelector('button').disabled = false; input.disabled = false; busy = false;
    if (!/touch|mobile/i.test(navigator.userAgent)) input.focus();
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = input.value.trim();
    if (!v) { err.hidden = false; form.classList.remove('shake'); void form.offsetWidth; form.classList.add('shake'); field.pulse(0.5); input.focus(); return; }
    submit(v);
  });
  input.addEventListener('input', () => {
    if (!err.hidden && input.value.trim()) err.hidden = true;
    if (!busy) { field.setActivity(Math.min(0.35, input.value.length / 120)); actLabel.textContent = input.value ? 'LISTENING' : 'IDLE'; }
  });
  document.querySelectorAll('[data-example]').forEach((b) => b.addEventListener('click', () => { if (!busy) submit(b.textContent.trim()); }));
})();
