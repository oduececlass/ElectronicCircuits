/*!
 * Electronic Circuits Interactive Lab Shell — Guided POE, Socratic AI Tutor, 100-Pt Evaluation & Gradebook
 * Shared by Module 4 (MOSFET) and Module 6 (BJT) Interactive Labs.
 * Requires: ../assets/js/electronic_circuits_eval.js
 */
(function (global) {
  'use strict';

  function $(id) { return document.getElementById(id); }

  function renderMathSegment(tex, displayMode) {
    if (global.katex && typeof global.katex.renderToString === 'function') {
      try {
        return global.katex.renderToString(tex, { displayMode: Boolean(displayMode), throwOnError: false, output: 'html' });
      } catch (_) {}
    }
    let s = String(tex || '');
    s = s.replace(/\\text\{([^}]*)\}/g, '$1').replace(/\\mathrm\{([^}]*)\}/g, '$1')
      .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '($1)/($2)').replace(/\\cdot/g, '·')
      .replace(/\\times/g, '×').replace(/\\approx/g, '≈').replace(/\\le/g, '≤').replace(/\\ge/g, '≥')
      .replace(/\\lambda/g, 'λ').replace(/\\beta/g, 'β').replace(/\\alpha/g, 'α').replace(/\\pi/g, 'π')
      .replace(/\\mu/g, 'μ').replace(/\\Delta/g, 'Δ').replace(/\\,/g, ' ')
      .replace(/\^\{([^}]+)\}/g, '<sup>$1</sup>').replace(/\^([A-Za-z0-9\-+])/g, '<sup>$1</sup>')
      .replace(/_\{([^}]+)\}/g, '<sub>$1</sub>').replace(/_([A-Za-z0-9])/g, '<sub>$1</sub>');
    return '<span style="font-family:Georgia,serif;font-style:italic;">' + s + '</span>';
  }

  function renderRichMath(el, rawText) {
    if (!el) return;
    const E = global.ElectronicCircuitsEval;
    const tokens = [];
    let t = String(rawText || '');
    t = t.replace(/\$\$([\s\S]+?)\$\$/g, (_, m) => {
      const idx = tokens.push({ tex: m.trim(), display: true }) - 1;
      return '@@MATH' + idx + '@@';
    });
    t = t.replace(/\$([^$\n]+?)\$/g, (_, m) => {
      const idx = tokens.push({ tex: m.trim(), display: false }) - 1;
      return '@@MATH' + idx + '@@';
    });
    t = E.escapeHtml(t);
    t = t.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    t = t.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    t = t.replace(/`([^`]+)`/g, '<code>$1</code>');
    t = t.replace(/\n/g, '<br>');
    t = t.replace(/@@MATH(\d+)@@/g, (_, idx) => {
      const tok = tokens[Number(idx)];
      return tok ? renderMathSegment(tok.tex, tok.display) : '';
    });
    el.innerHTML = t;
  }

  function initLabShell(cfg) {
    const E = global.ElectronicCircuitsEval;
    const STORE_KEY = 'electronic_circuits_lab_state_v2_' + cfg.labKey;

    const poeEntries = {};
    for (const tabKey of Object.keys(cfg.scenarios)) {
      cfg.scenarios[tabKey].forEach((_, idx) => {
        poeEntries[tabKey + '-' + idx] = { pred: '', exp: '', unlocked: false, predAt: null, expAt: null, rushed: false };
      });
    }

    const checkpoints = {};
    cfg.checkpoints.forEach(c => { checkpoints[c.key] = false; });

    const state = {
      student: { name: '', id: '' },
      activeTab: cfg.tabs[0].key,
      mode: 'poe',
      scenarioIdx: {},
      poeEntries,
      coach: {
        open: false,
        milestones: [false, false, false, false, false, false],
        audit: { s1: '', s2: '', s3: '', saved: false },
        quizAnswers: cfg.quiz.map(() => null),
        quizFirstAttempt: cfg.quiz.map(() => null)
      },
      evalData: {
        checkpoints,
        dialogue: { userTurns: 0 },
        rubric: null,
        integrity: { pasteCount: 0, tabTimeSec: {} }
      },
      chatHistory: [],
      stateSnapshots: []
    };
    cfg.tabs.forEach(t => { state.scenarioIdx[t.key] = 0; state.evalData.integrity.tabTimeSec[t.key] = 0; });

    // Restore persisted progress (including chatHistory & stateSnapshots)
    try {
      const saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
      if (saved && typeof saved === 'object') {
        if (saved.student) Object.assign(state.student, saved.student);
        if (saved.poeEntries) {
          Object.keys(state.poeEntries).forEach(k => {
            if (saved.poeEntries[k]) Object.assign(state.poeEntries[k], saved.poeEntries[k]);
          });
        }
        if (saved.coach) {
          if (Array.isArray(saved.coach.milestones) && saved.coach.milestones.length === 6) state.coach.milestones = saved.coach.milestones;
          if (saved.coach.audit) Object.assign(state.coach.audit, saved.coach.audit);
          if (Array.isArray(saved.coach.quizAnswers) && saved.coach.quizAnswers.length === cfg.quiz.length) state.coach.quizAnswers = saved.coach.quizAnswers;
          if (Array.isArray(saved.coach.quizFirstAttempt) && saved.coach.quizFirstAttempt.length === cfg.quiz.length) state.coach.quizFirstAttempt = saved.coach.quizFirstAttempt;
        }
        if (saved.evalData) {
          if (saved.evalData.checkpoints) Object.assign(state.evalData.checkpoints, saved.evalData.checkpoints);
          if (saved.evalData.dialogue) Object.assign(state.evalData.dialogue, saved.evalData.dialogue);
          if (saved.evalData.rubric) state.evalData.rubric = saved.evalData.rubric;
          if (saved.evalData.integrity) {
            state.evalData.integrity.pasteCount = saved.evalData.integrity.pasteCount || 0;
            if (saved.evalData.integrity.tabTimeSec) Object.assign(state.evalData.integrity.tabTimeSec, saved.evalData.integrity.tabTimeSec);
          }
        }
        if (Array.isArray(saved.chatHistory)) state.chatHistory = saved.chatHistory.slice(-60);
        if (Array.isArray(saved.stateSnapshots)) state.stateSnapshots = saved.stateSnapshots.slice(-40);
      }
    } catch (_) {}

    function persist() {
      try {
        localStorage.setItem(STORE_KEY, JSON.stringify({
          student: state.student,
          poeEntries: state.poeEntries,
          coach: state.coach,
          evalData: state.evalData,
          chatHistory: state.chatHistory.slice(-60),
          stateSnapshots: state.stateSnapshots.slice(-40)
        }));
      } catch (_) {}
    }

    function currentScenarioKey() {
      return state.activeTab + '-' + state.scenarioIdx[state.activeTab];
    }

    function isUnlocked() {
      if (state.mode === 'sandbox') return true;
      const entry = state.poeEntries[currentScenarioKey()];
      return Boolean(entry && entry.unlocked);
    }

    function recordSnapshot(reason) {
      state.stateSnapshots.push({
        time: new Date().toISOString(),
        tab: state.activeTab,
        reason,
        telemetry: cfg.getTelemetry(state.activeTab)
      });
      if (state.stateSnapshots.length > 40) state.stateSnapshots.shift();
      persist();
    }

    function computeScores() {
      // 1. Exploration Checkpoints (20 pts across cfg.checkpoints)
      const cpDone = cfg.checkpoints.filter(c => state.evalData.checkpoints[c.key]).length;
      const exploration = Math.round((cpDone / Math.max(1, cfg.checkpoints.length)) * 20);

      // 2. POE Commitment (25 pts across up to 4 completed scenarios with >=12 words pred + exp)
      const entries = Object.values(state.poeEntries);
      let poeScoreRaw = 0;
      let rushedCount = 0;
      entries.forEach(e => {
        if (e.rushed) rushedCount++;
        const pW = E.wordCount(e.pred);
        const xW = E.wordCount(e.exp);
        if (pW >= 12) poeScoreRaw += 3.5;
        if (xW >= 12) poeScoreRaw += (e.rushed ? 1.5 : 3.5);
      });
      const poe = Math.min(25, Math.round(poeScoreRaw));

      // 3. Closed-Book Transfer Quiz 1st Attempt (25 pts)
      let firstRight = 0;
      cfg.quiz.forEach((q, idx) => {
        if (state.coach.quizFirstAttempt[idx] === q.correct) firstRight++;
      });
      const quiz = Math.round((firstRight / Math.max(1, cfg.quiz.length)) * 25);

      // 4. Rubric & Self-Audit (30 pts)
      const poeText = entries.map(e => `${e.pred} ${e.exp}`).join(' ');
      const chatText = state.chatHistory.map(m => m.text).join(' ');
      const rubricObj = state.evalData.rubric || E.gradeRubricOffline({
        moduleTitle: cfg.labTitle,
        s1: state.coach.audit.s1,
        s2: state.coach.audit.s2,
        s3: state.coach.audit.s3,
        poeText,
        chatText,
        userTurns: state.evalData.dialogue.userTurns,
        conceptTerms: cfg.conceptTerms
      });
      const rubric = Math.min(30, Number(rubricObj.total || 0));
      const total = exploration + poe + quiz + rubric;
      return { exploration, poe, quiz, rubric, total, rubricObj, cpDone, rushedCount };
    }

    function updateHeaderScore() {
      const sc = computeScores();
      if ($('header-score-pill')) $('header-score-pill').textContent = sc.total + '/100';
    }

    function evaluateCheckpoints() {
      if (typeof cfg.checkCheckpoints !== 'function') return;
      const unlocked = isUnlocked();
      const hits = cfg.checkCheckpoints(state.activeTab, unlocked) || {};
      let changed = false;
      Object.keys(hits).forEach(k => {
        if (hits[k] && !state.evalData.checkpoints[k]) {
          state.evalData.checkpoints[k] = true;
          changed = true;
        }
      });
      if (changed) {
        persist();
        updateHeaderScore();
      }
    }

    // ---------------- Lock & POE Panel ----------------
    function syncLockUI() {
      const unlocked = isUnlocked();
      const isSandbox = state.mode === 'sandbox';
      if ($('btn-mode-poe')) $('btn-mode-poe').classList.toggle('active', !isSandbox);
      if ($('btn-mode-sandbox')) $('btn-mode-sandbox').classList.toggle('active', isSandbox);

      const lockStatus = $('poe-lock-status');
      if (lockStatus) {
        lockStatus.className = 'badge ' + (unlocked ? 'badge-teal' : 'badge-amber');
        lockStatus.textContent = isSandbox ? 'Free Sandbox Unlocked' : (unlocked ? '✓ Prediction Committed • Unlocked' : '🔒 Sliders Locked');
      }

      cfg.tabs.forEach(t => {
        const panel = $('panel-' + t.key);
        if (!panel) return;
        panel.querySelectorAll('input[type="range"], .lockable-ctrl').forEach(el => {
          el.disabled = !unlocked;
        });
        const msg = panel.querySelector('.lock-overlay-banner');
        if (msg) msg.classList.toggle('hidden', unlocked);
        const badge = panel.querySelector('.panel-lock-badge');
        if (badge) {
          badge.className = 'badge panel-lock-badge ' + (unlocked ? 'badge-teal' : 'badge-amber');
          badge.textContent = unlocked ? '🔓 Controls Active' : '🔒 Submit Prediction in POE to Unlock';
        }
      });
    }

    function updatePredictWordBar() {
      const bar = $('predict-word-count');
      if (!bar || !$('input-predict')) return;
      const wc = E.wordCount($('input-predict').value);
      if (wc >= 12) {
        bar.textContent = wc + ' / 12 words ✓ Ready to unlock controls';
        bar.className = 'word-count-bar ok';
      } else {
        bar.textContent = wc + ' / 12 words minimum to unlock controls (' + (12 - wc) + ' more needed)';
        bar.className = 'word-count-bar warn';
      }
    }

    function renderPoePanel() {
      const list = cfg.scenarios[state.activeTab] || [];
      const curIdx = state.scenarioIdx[state.activeTab] || 0;
      const pillsWrap = $('scenario-pills');
      if (pillsWrap) {
        pillsWrap.innerHTML = '';
        list.forEach((sc, idx) => {
          const entry = state.poeEntries[state.activeTab + '-' + idx];
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'scenario-pill' + (idx === curIdx ? ' active' : '') + (entry && entry.unlocked ? ' done' : '');
          btn.textContent = (idx + 1) + '. ' + sc.short;
          btn.addEventListener('click', () => {
            state.scenarioIdx[state.activeTab] = idx;
            renderPoePanel();
            syncLockUI();
          });
          pillsWrap.appendChild(btn);
        });
      }
      const sc = list[curIdx];
      if (sc && $('poe-prompt')) {
        renderRichMath($('poe-prompt'), '**' + sc.title + ':** ' + sc.prompt);
      }
      const entry = state.poeEntries[currentScenarioKey()] || { pred: '', exp: '' };
      if ($('input-predict')) $('input-predict').value = entry.pred || '';
      if ($('input-explain')) $('input-explain').value = entry.exp || '';
      updatePredictWordBar();
      syncLockUI();
    }

    // ---------------- Tab Switching ----------------
    function switchTab(tabKey) {
      state.activeTab = tabKey;
      cfg.tabs.forEach(t => {
        const btn = $('tab-btn-' + t.key);
        const pnl = $('panel-' + t.key);
        if (btn) btn.classList.toggle('active', t.key === tabKey);
        if (pnl) pnl.classList.toggle('hidden', t.key !== tabKey);
      });
      renderPoePanel();
      renderTutorChips();
      if (typeof cfg.onTabChange === 'function') cfg.onTabChange(tabKey);
      evaluateCheckpoints();
    }

    // ---------------- Coach Drawer (Roadmap + Self-Audit + Closed-Book Quiz) ----------------
    function renderCoach() {
      const done = state.coach.milestones.filter(Boolean).length;
      if ($('badge-coach-progress')) $('badge-coach-progress').textContent = done + '/6';
      if ($('coach-milestone-text')) $('coach-milestone-text').textContent = done + ' of 6 Milestones Completed';
      document.querySelectorAll('.roadmap-chk').forEach(chk => {
        chk.checked = Boolean(state.coach.milestones[Number(chk.dataset.idx)]);
      });
      if ($('audit-s1')) $('audit-s1').value = state.coach.audit.s1 || '';
      if ($('audit-s2')) $('audit-s2').value = state.coach.audit.s2 || '';
      if ($('audit-s3')) $('audit-s3').value = state.coach.audit.s3 || '';
      if ($('audit-status-badge')) {
        $('audit-status-badge').className = 'badge ' + (state.coach.audit.saved ? 'badge-teal' : 'badge-slate');
        $('audit-status-badge').textContent = state.coach.audit.saved ? 'Submitted' : 'Draft';
      }

      const qWrap = $('quiz-container');
      if (qWrap) {
        qWrap.innerHTML = '';
        cfg.quiz.forEach((item, qIdx) => {
          const card = document.createElement('div');
          card.className = 'quiz-card';
          const qTitle = document.createElement('div');
          qTitle.style.fontWeight = '700';
          qTitle.style.fontSize = '13px';
          renderRichMath(qTitle, 'Q' + (qIdx + 1) + '. ' + item.question);
          card.appendChild(qTitle);

          const chosen = state.coach.quizAnswers[qIdx];
          item.options.forEach((opt, oIdx) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'quiz-opt';
            if (chosen === oIdx) btn.classList.add(oIdx === item.correct ? 'correct' : 'wrong');
            renderRichMath(btn, opt);
            btn.addEventListener('click', () => {
              state.coach.quizAnswers[qIdx] = oIdx;
              if (state.coach.quizFirstAttempt[qIdx] === null) {
                state.coach.quizFirstAttempt[qIdx] = oIdx;
              }
              persist();
              renderCoach();
              updateHeaderScore();
            });
            card.appendChild(btn);
          });

          if (chosen !== null) {
            const fb = document.createElement('div');
            fb.className = 'quiz-fb';
            const firstRight = state.coach.quizFirstAttempt[qIdx] === item.correct;
            const note = firstRight ? ' *(1st-attempt credit earned)*' : ' *(1st attempt recorded earlier)*';
            renderRichMath(fb, (chosen === item.correct ? '**Correct!** ' : '**Not quite:** ') + item.explain + note);
            card.appendChild(fb);
          }
          qWrap.appendChild(card);
        });
      }
      updateHeaderScore();
    }

    // ---------------- Socratic AI Tutor ----------------
    function updateApiUI() {
      const s = E.loadAiSettings();
      const hasKey = Boolean(s.apiKey);
      if ($('header-api-dot')) $('header-api-dot').className = 'status-dot ' + (hasKey ? 'connected' : 'disconnected');
      if ($('tutor-model-badge')) $('tutor-model-badge').textContent = s.model || 'gemini-3-flash-preview';
      if ($('api-onboarding-banner')) $('api-onboarding-banner').classList.toggle('hidden', hasKey);
      if ($('tutor-subtitle')) {
        $('tutor-subtitle').textContent = hasKey
          ? 'Connected (Google AI Studio · Shared Electronic Circuits Key) • State-Aware Socratic Mode'
          : 'API Key Optional • Offline Socratic Hints Ready';
      }
    }

    function appendChat(role, text) {
      const feed = $('chatMessages');
      if (!feed) return;
      const row = document.createElement('div');
      row.className = 'msg-row ' + (role === 'user' ? 'user' : 'ai');
      const meta = document.createElement('div');
      meta.className = 'msg-meta';
      meta.textContent = role === 'user' ? 'You' : 'Socratic AI Tutor';
      const bubble = document.createElement('div');
      bubble.className = 'msg-bubble';
      renderRichMath(bubble, text);
      row.appendChild(meta);
      row.appendChild(bubble);
      feed.appendChild(row);
      feed.scrollTop = feed.scrollHeight;
    }

    function updateProtocol() {
      const turn = Math.min(4, state.evalData.dialogue.userTurns + 1);
      for (let i = 1; i <= 4; i++) {
        const pill = $('turn-' + i);
        if (!pill) continue;
        pill.classList.remove('active', 'done');
        if (i < turn) pill.classList.add('done');
        else if (i === turn) pill.classList.add('active');
      }
    }

    function renderTutorChips() {
      const coachWrap = $('coach-chips');
      const tabWrap = $('tab-chips');
      if (!coachWrap || !tabWrap) return;
      coachWrap.innerHTML = '';
      tabWrap.innerHTML = '';

      const tel = cfg.getTelemetry(state.activeTab);
      const templates = [
        { label: '1️⃣ Test My Claim', text: `Based on my current state (${tel}), I claim that this happens because [explain physical mechanism]. Check my reasoning.` },
        { label: '2️⃣ Cite Telemetry', text: `Looking at my live telemetry (${tel}), why did the operating region and current behave this way?` },
        { label: '3️⃣ Boundary Test', text: 'Suggest one extreme bias or parameter change that would break my current rule of thumb.' },
        { label: '4️⃣ Feynman Teach-Back', text: 'Here is my plain-English explanation without equations: [write summary]. Spot any misconceptions.' },
        { label: '💡 Offline Socratic Hint', offline: true }
      ];
      templates.forEach(tpl => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'chip-btn ' + (tpl.offline ? 'amber' : 'rose');
        btn.textContent = tpl.label;
        btn.addEventListener('click', () => {
          if (tpl.offline) {
            const hint = cfg.getOfflineHint(state.activeTab);
            state.chatHistory.push({ role: 'model', text: hint });
            persist();
            appendChat('ai', hint);
          } else {
            $('chat-input').value = tpl.text;
            $('chat-input').focus();
          }
        });
        coachWrap.appendChild(btn);
      });

      const probes = (cfg.tabProbes && cfg.tabProbes[state.activeTab]) || [];
      probes.forEach(q => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'chip-btn';
        btn.textContent = q;
        btn.addEventListener('click', () => { $('chat-input').value = q; $('chat-input').focus(); });
        tabWrap.appendChild(btn);
      });
    }

    async function sendChat(rawMsg) {
      const msg = String(rawMsg || '').trim();
      if (!msg) return;
      if ($('chat-input')) $('chat-input').value = '';

      // Gentle passive-prompt nudge on very short/answer-seeking first message
      const isPassive = E.wordCount(msg) <= 6 && /\b(answer|tell me|what is|solve|help)\b/i.test(msg);
      if ($('nudge-banner')) $('nudge-banner').classList.toggle('hidden', !isPassive);

      state.evalData.dialogue.userTurns++;
      state.chatHistory.push({ role: 'user', text: msg });
      persist();
      appendChat('user', msg);
      updateProtocol();
      updateHeaderScore();

      const settings = E.loadAiSettings();
      if (!settings.apiKey) {
        const reply = cfg.getOfflineHint(state.activeTab) + '\n\n*(Connect your free Google AI Studio key in **🔑 API Settings** for live conversational Socratic coaching.)*';
        state.chatHistory.push({ role: 'model', text: reply });
        persist();
        appendChat('ai', reply);
        return;
      }

      const sendBtn = $('btn-chat-send');
      if (sendBtn) { sendBtn.disabled = true; sendBtn.textContent = '...'; }
      try {
        const sc = (cfg.scenarios[state.activeTab] || [])[state.scenarioIdx[state.activeTab]];
        const sys = [
          `You are a Socratic Electronic Circuits Electronics Lab Tutor for "${cfg.labTitle}" (Sedra & Smith Microelectronic Circuits).`,
          'Guide the undergraduate student using 1 concise physical insight + 1 targeted Socratic question. Never hand over final homework answers directly.',
          'Always distinguish MOSFET Saturation (pinched-off constant-current amplifier region, vDS >= vOV) from BJT Saturation (both junctions forward-biased closed switch, vCE ≈ 0.2 V) if relevant.',
          `Active Lab Tab: ${state.activeTab}`,
          `Active POE Scenario: ${sc ? sc.title + ' — ' + sc.prompt : 'Free Sandbox'}`,
          `Live Telemetry: ${cfg.getTelemetry(state.activeTab)}`,
          'Use standard LaTeX math ($...$ inline) cleanly.'
        ].join('\n');

        const contents = state.chatHistory.slice(-10).map(m => ({
          role: m.role === 'user' ? 'user' : 'model',
          parts: [{ text: m.text }]
        }));
        const { text } = await E.generateGeminiText({
          systemInstruction: sys,
          contents,
          temperature: 0.45,
          maxTokens: 900
        });
        const reply = text || cfg.getOfflineHint(state.activeTab);
        state.chatHistory.push({ role: 'model', text: reply });
        persist();
        appendChat('ai', reply);
      } catch (err) {
        const fb = `**API Notice:** Could not reach Gemini (${err.message}). Switching to offline Socratic hint:\n\n` + cfg.getOfflineHint(state.activeTab);
        state.chatHistory.push({ role: 'model', text: fb });
        persist();
        appendChat('ai', fb);
      } finally {
        if (sendBtn) { sendBtn.disabled = false; sendBtn.textContent = 'Send'; }
      }
    }

    // ---------------- Signed Export, Evaluation Modal & Instructor Gradebook ----------------
    async function buildExportPayload() {
      const sc = computeScores();
      const poeList = Object.keys(state.poeEntries).map(k => {
        const e = state.poeEntries[k];
        return { id: k, title: k, prediction: e.pred, explanation: e.exp, rushed: Boolean(e.rushed) };
      }).filter(p => p.prediction || p.explanation);

      const quizDetails = cfg.quiz.map((q, idx) => ({
        id: 'Q' + (idx + 1),
        label: q.question.slice(0, 90),
        answered: state.coach.quizFirstAttempt[idx] !== null,
        firstCorrect: state.coach.quizFirstAttempt[idx] === q.correct
      }));

      return E.buildSignedPayload({
        submissionType: 'lab',
        moduleKey: cfg.labKey,
        moduleTitle: cfg.labTitle,
        student: Object.assign({}, state.student),
        scores: {
          exploration: sc.exploration,
          poe: sc.poe,
          quiz: sc.quiz,
          rubric: sc.rubric,
          total: sc.total
        },
        checkpoints: Object.assign({}, state.evalData.checkpoints),
        integrityMetrics: {
          pasteCount: state.evalData.integrity.pasteCount || 0,
          rushedPoeCount: sc.rushedCount,
          tabTimeSec: Object.assign({}, state.evalData.integrity.tabTimeSec)
        },
        poeEntries: poeList,
        quizDetails,
        selfAudit: Object.assign({}, state.coach.audit),
        rubric: sc.rubricObj,
        chatDialogue: state.chatHistory.slice(-40),
        stateSnapshots: state.stateSnapshots.slice(-25),
        portableLabState: {
          student: state.student,
          poeEntries: state.poeEntries,
          coach: state.coach,
          evalData: state.evalData,
          chatHistory: state.chatHistory.slice(-60),
          stateSnapshots: state.stateSnapshots.slice(-40)
        }
      });
    }

    async function importLabJson(file) {
      if (!file) return;
      try {
        const parsed = JSON.parse(await file.text());
        if (!parsed || typeof parsed !== 'object') throw new Error('Invalid JSON file.');
        if (parsed.moduleKey && parsed.moduleKey !== cfg.labKey) {
          alert(`This JSON file belongs to "${parsed.moduleTitle || parsed.moduleKey}", not "${cfg.labTitle}".`);
          return;
        }
        const src = parsed.portableLabState || parsed;
        if (src.student) Object.assign(state.student, src.student);
        if (src.poeEntries && !Array.isArray(src.poeEntries)) {
          Object.keys(state.poeEntries).forEach(k => { if (src.poeEntries[k]) Object.assign(state.poeEntries[k], src.poeEntries[k]); });
        } else if (Array.isArray(parsed.poeEntries)) {
          parsed.poeEntries.forEach(p => {
            if (p && p.id && state.poeEntries[p.id]) {
              state.poeEntries[p.id].pred = p.prediction || '';
              state.poeEntries[p.id].exp = p.explanation || '';
              if (E.wordCount(p.prediction) >= 12) state.poeEntries[p.id].unlocked = true;
            }
          });
        }
        if (src.coach) {
          if (Array.isArray(src.coach.milestones)) state.coach.milestones = src.coach.milestones;
          if (src.coach.audit) Object.assign(state.coach.audit, src.coach.audit);
          if (Array.isArray(src.coach.quizAnswers)) state.coach.quizAnswers = src.coach.quizAnswers;
          if (Array.isArray(src.coach.quizFirstAttempt)) state.coach.quizFirstAttempt = src.coach.quizFirstAttempt;
        } else if (parsed.selfAudit) {
          Object.assign(state.coach.audit, parsed.selfAudit);
        }
        if (src.evalData) {
          if (src.evalData.checkpoints) Object.assign(state.evalData.checkpoints, src.evalData.checkpoints);
          if (src.evalData.dialogue) Object.assign(state.evalData.dialogue, src.evalData.dialogue);
          if (src.evalData.rubric) state.evalData.rubric = src.evalData.rubric;
        } else if (parsed.checkpoints) {
          Object.assign(state.evalData.checkpoints, parsed.checkpoints);
        }
        if (Array.isArray(src.chatHistory)) state.chatHistory = src.chatHistory.slice(-60);
        else if (Array.isArray(parsed.chatDialogue)) state.chatHistory = parsed.chatDialogue.slice(-60);
        if (Array.isArray(src.stateSnapshots)) state.stateSnapshots = src.stateSnapshots.slice(-40);

        persist();
        if ($('input-student-name')) $('input-student-name').value = state.student.name || '';
        if ($('input-student-id')) $('input-student-id').value = state.student.id || '';
        renderPoePanel();
        renderCoach();
        updateProtocol();
        updateHeaderScore();
        const feed = $('chatMessages');
        if (feed) {
          feed.innerHTML = '';
          state.chatHistory.forEach(m => appendChat(m.role === 'user' ? 'user' : 'ai', m.text));
        }
        alert(`Loaded saved lab progress for ${state.student.name || 'Student'}!`);
      } catch (err) {
        alert('Could not load JSON file: ' + err.message);
      }
    }

    function renderEvalModal() {
      const sc = computeScores();
      const stats = $('eval-stats-grid');
      if (stats) {
        stats.innerHTML = `
          <div class="eval-stat"><span>Exploration</span><strong>${sc.exploration}/20</strong></div>
          <div class="eval-stat"><span>POE Commitment</span><strong>${sc.poe}/25</strong></div>
          <div class="eval-stat"><span>Quiz (1st Try)</span><strong>${sc.quiz}/25</strong></div>
          <div class="eval-stat"><span>Audit &amp; Rubric</span><strong>${sc.rubric}/30</strong></div>
          <div class="eval-stat" style="border-color:var(--teal);"><span>Total Score</span><strong>${sc.total}/100</strong></div>
        `;
      }
      const cpEl = $('eval-cp-list');
      if (cpEl) {
        cpEl.innerHTML = cfg.checkpoints.map(c => {
          const ok = Boolean(state.evalData.checkpoints[c.key]);
          return `<li><span>${E.escapeHtml(c.label)}</span><span class="badge ${ok ? 'badge-teal' : 'badge-slate'}">${ok ? '✓ Achieved' : 'Pending'}</span></li>`;
        }).join('');
      }
      const rubEl = $('eval-rubric-box');
      if (rubEl) {
        const r = sc.rubricObj;
        rubEl.innerHTML = `
          <strong>${E.escapeHtml(r.source || 'Offline Rubric')}:</strong>
          Mechanism <b>${r.d1}/10</b> · Quantitative Evidence <b>${r.d2}/10</b> · Conceptual Shift <b>${r.d3}/10</b><br>
          <span style="color:var(--text-secondary)">${E.escapeHtml(r.summary || '')}</span>
        `;
      }
      updateHeaderScore();
    }

    // ---------------- Event Binding ----------------
    if ($('input-student-name')) {
      $('input-student-name').value = state.student.name || '';
      $('input-student-name').addEventListener('input', e => { state.student.name = e.target.value; persist(); });
    }
    if ($('input-student-id')) {
      $('input-student-id').value = state.student.id || '';
      $('input-student-id').addEventListener('input', e => { state.student.id = e.target.value; persist(); });
    }

    // Smart paste filter (ignores short <40 char numeric/telemetry pastes)
    ['input-predict', 'input-explain', 'audit-s1', 'audit-s2', 'audit-s3'].forEach(id => {
      const el = $(id);
      if (el) {
        el.addEventListener('paste', ev => {
          const txt = (ev.clipboardData && ev.clipboardData.getData('text')) || '';
          if (txt.trim().length >= 40) {
            state.evalData.integrity.pasteCount = (state.evalData.integrity.pasteCount || 0) + 1;
            persist();
          }
        });
      }
    });

    cfg.tabs.forEach(t => {
      const btn = $('tab-btn-' + t.key);
      if (btn) btn.addEventListener('click', () => switchTab(t.key));
    });

    if ($('btn-mode-poe')) $('btn-mode-poe').addEventListener('click', () => { state.mode = 'poe'; syncLockUI(); });
    if ($('btn-mode-sandbox')) $('btn-mode-sandbox').addEventListener('click', () => { state.mode = 'sandbox'; syncLockUI(); });

    if ($('input-predict')) $('input-predict').addEventListener('input', updatePredictWordBar);
    if ($('btn-submit-predict')) {
      $('btn-submit-predict').addEventListener('click', () => {
        const text = $('input-predict').value.trim();
        if (E.wordCount(text) < 12) {
          updatePredictWordBar();
          $('input-predict').focus();
          return;
        }
        const key = currentScenarioKey();
        const entry = state.poeEntries[key];
        entry.pred = text;
        entry.unlocked = true;
        if (!entry.predAt) entry.predAt = Date.now();
        state.coach.milestones[0] = true;
        persist();
        renderCoach();
        renderPoePanel();
        recordSnapshot('Committed POE prediction for ' + key);
      });
    }

    if ($('input-explain')) {
      $('input-explain').addEventListener('input', () => {
        const entry = state.poeEntries[currentScenarioKey()];
        entry.exp = $('input-explain').value;
        if (E.wordCount(entry.exp) >= 12) {
          entry.expAt = Date.now();
          if (entry.predAt && (entry.expAt - entry.predAt) < 10000) entry.rushed = true;
        }
        persist();
        updateHeaderScore();
      });
    }
    if ($('btn-poe-insert-tel')) {
      $('btn-poe-insert-tel').addEventListener('click', () => {
        const cur = $('input-explain').value.trim();
        $('input-explain').value = (cur ? cur + ' ' : '') + cfg.getTelemetry(state.activeTab);
        $('input-explain').dispatchEvent(new Event('input'));
      });
    }
    if ($('btn-check-explain')) {
      $('btn-check-explain').addEventListener('click', () => {
        const exp = $('input-explain').value.trim();
        if (!exp) { $('input-explain').focus(); return; }
        const sc = cfg.scenarios[state.activeTab][state.scenarioIdx[state.activeTab]];
        sendChat(`My observation & explanation for ${sc.title}: "${exp}". Live telemetry: ${cfg.getTelemetry(state.activeTab)}. Please critique my physical reasoning.`);
      });
    }

    // Coach Drawer
    if ($('btn-toggle-coach')) {
      $('btn-toggle-coach').addEventListener('click', () => {
        state.coach.open = !state.coach.open;
        $('coach-drawer').classList.toggle('hidden', !state.coach.open);
      });
    }
    if ($('btn-close-coach')) {
      $('btn-close-coach').addEventListener('click', () => {
        state.coach.open = false;
        $('coach-drawer').classList.add('hidden');
      });
    }
    if ($('subtab-roadmap')) {
      $('subtab-roadmap').addEventListener('click', () => {
        $('subtab-roadmap').classList.add('active');
        $('subtab-quiz').classList.remove('active');
        $('view-coach-roadmap').classList.remove('hidden');
        $('view-coach-quiz').classList.add('hidden');
      });
    }
    if ($('subtab-quiz')) {
      $('subtab-quiz').addEventListener('click', () => {
        $('subtab-quiz').classList.add('active');
        $('subtab-roadmap').classList.remove('active');
        $('view-coach-quiz').classList.remove('hidden');
        $('view-coach-roadmap').classList.add('hidden');
      });
    }
    document.querySelectorAll('.roadmap-chk').forEach(chk => {
      chk.addEventListener('change', () => {
        state.coach.milestones[Number(chk.dataset.idx)] = chk.checked;
        persist();
        renderCoach();
      });
    });
    document.querySelectorAll('.jump-tab').forEach(btn => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });
    if ($('btn-insert-telemetry')) {
      $('btn-insert-telemetry').addEventListener('click', () => {
        const cur = $('audit-s2').value.trim();
        $('audit-s2').value = (cur ? cur + ' ' : '') + cfg.getTelemetry(state.activeTab);
      });
    }
    if ($('btn-save-audit')) {
      $('btn-save-audit').addEventListener('click', () => {
        state.coach.audit.s1 = $('audit-s1').value.trim();
        state.coach.audit.s2 = $('audit-s2').value.trim();
        state.coach.audit.s3 = $('audit-s3').value.trim();
        state.coach.audit.saved = true;
        state.coach.milestones[5] = true;
        state.evalData.rubric = null;
        persist();
        renderCoach();
        sendChat(`Here is my 3-Sentence Self-Audit:\n1. Physical Mechanism: ${state.coach.audit.s1}\n2. Telemetry Observed: ${state.coach.audit.s2}\n3. Conceptual Shift: ${state.coach.audit.s3}\nPlease audit my reasoning.`);
      });
    }

    // Chat form
    if ($('chat-form')) $('chat-form').addEventListener('submit', e => { e.preventDefault(); sendChat($('chat-input').value); });
    if ($('btn-use-claim-tpl')) {
      $('btn-use-claim-tpl').addEventListener('click', () => {
        $('nudge-banner').classList.add('hidden');
        $('chat-input').value = `In ${cfg.getTelemetry(state.activeTab)}, I claim that [outcome] because [physical mechanism].`;
        $('chat-input').focus();
      });
    }

    // Modals: Evaluation, Instructor Gradebook, API Settings
    const modals = ['evalModal', 'instructorModal', 'apiModal'];
    modals.forEach(mid => {
      const m = $(mid);
      if (m) m.addEventListener('click', ev => { if (ev.target === m) m.style.display = 'none'; });
    });
    document.addEventListener('keydown', ev => {
      if (ev.key === 'Escape') {
        modals.forEach(mid => { const m = $(mid); if (m && m.style.display === 'flex') m.style.display = 'none'; });
      }
    });

    if ($('btn-open-eval')) $('btn-open-eval').addEventListener('click', () => { renderEvalModal(); $('evalModal').style.display = 'flex'; });
    if ($('btn-close-eval')) $('btn-close-eval').addEventListener('click', () => { $('evalModal').style.display = 'none'; });
    if ($('btn-run-rubric')) {
      $('btn-run-rubric').addEventListener('click', async () => {
        const btn = $('btn-run-rubric');
        btn.disabled = true; btn.textContent = 'Grading...';
        try {
          const entries = Object.values(state.poeEntries);
          state.evalData.rubric = await E.gradeRubricWithAiOrOffline({
            moduleTitle: cfg.labTitle,
            s1: state.coach.audit.s1,
            s2: state.coach.audit.s2,
            s3: state.coach.audit.s3,
            poeText: entries.map(e => `${e.pred} ${e.exp}`).join(' '),
            chatText: state.chatHistory.map(m => m.text).join(' '),
            userTurns: state.evalData.dialogue.userTurns,
            conceptTerms: cfg.conceptTerms
          });
          persist();
          renderEvalModal();
        } finally {
          btn.disabled = false; btn.textContent = '✨ Grade Self-Audit (AI / Offline)';
        }
      });
    }
    if ($('btn-print-report')) {
      $('btn-print-report').addEventListener('click', async () => {
        E.openPrintableReport(await buildExportPayload());
      });
    }
    const exportJsonHandler = async () => {
      const payload = await buildExportPayload();
      const slug = (state.student.id || state.student.name || 'student').replace(/[^a-z0-9_-]/gi, '_') || 'student';
      E.downloadJsonFile(payload, `ElectronicCircuits_${cfg.labKey}_${slug}_signed.json`);
    };
    if ($('btn-export-json')) $('btn-export-json').addEventListener('click', exportJsonHandler);
    if ($('btn-eval-export-json')) $('btn-eval-export-json').addEventListener('click', exportJsonHandler);
    if ($('btn-load-json')) {
      const labFileInp = document.createElement('input');
      labFileInp.type = 'file';
      labFileInp.accept = '.json,application/json';
      labFileInp.style.display = 'none';
      document.body.appendChild(labFileInp);
      labFileInp.addEventListener('change', e => {
        if (e.target.files && e.target.files[0]) importLabJson(e.target.files[0]);
        labFileInp.value = '';
      });
      $('btn-load-json').addEventListener('click', () => labFileInp.click());
    }

    // Mount Instructor Gradebook using shared secure UI
    if ($('instructor-gradebook-mount')) {
      E.createInstructorGradebookUI($('instructor-gradebook-mount'));
    }
    if ($('btn-open-instructor')) $('btn-open-instructor').addEventListener('click', () => { $('instructorModal').style.display = 'flex'; });
    if ($('btn-close-instructor')) $('btn-close-instructor').addEventListener('click', () => { $('instructorModal').style.display = 'none'; });

    // API Settings modal (shared with Modules 2/4/6 via ElectronicCircuitsEval)
    function openApi() {
      const s = E.loadAiSettings();
      if ($('input-api-key')) $('input-api-key').value = s.apiKey || '';
      if ($('chk-remember-key')) $('chk-remember-key').checked = Boolean(s.remember);
      const sel = $('select-gemini-model');
      if (sel) {
        if (!sel.options.length) {
          sel.innerHTML = E.VALID_MODELS.map(m => `<option value="${E.escapeHtml(m.id)}">${E.escapeHtml(m.id)} — ${E.escapeHtml(m.label)}</option>`).join('');
        }
        if ([...sel.options].some(o => o.value === s.model)) sel.value = s.model;
      }
      $('apiModal').style.display = 'flex';
    }
    if ($('btn-open-api')) $('btn-open-api').addEventListener('click', openApi);
    if ($('btn-banner-api')) $('btn-banner-api').addEventListener('click', openApi);
    if ($('btn-close-api')) $('btn-close-api').addEventListener('click', () => { $('apiModal').style.display = 'none'; });
    if ($('btn-toggle-key')) {
      $('btn-toggle-key').addEventListener('click', () => {
        const inp = $('input-api-key');
        const isPwd = inp.type === 'password';
        inp.type = isPwd ? 'text' : 'password';
        $('btn-toggle-key').textContent = isPwd ? 'Hide' : 'Show';
      });
    }
    if ($('btn-clear-key')) {
      $('btn-clear-key').addEventListener('click', () => {
        $('input-api-key').value = '';
        E.saveAiSettings({ apiKey: '', remember: false });
        updateApiUI();
        if ($('api-status-msg')) $('api-status-msg').textContent = 'API key cleared.';
      });
    }
    if ($('btn-discover-models')) {
      $('btn-discover-models').addEventListener('click', async () => {
        const key = $('input-api-key').value.trim();
        const st = $('api-status-msg');
        if (!key) { if (st) st.textContent = 'Enter an API key first.'; return; }
        if (st) st.textContent = 'Fetching live Gemini models...';
        const models = await E.discoverGeminiModels(key);
        const sel = $('select-gemini-model');
        if (sel && models.length) {
          const prev = sel.value;
          sel.innerHTML = models.map(m => `<option value="${E.escapeHtml(m.id)}">${E.escapeHtml(m.id)} (${E.escapeHtml(m.label)})</option>`).join('');
          if (models.some(m => m.id === prev)) sel.value = prev;
          if (st) st.textContent = `Loaded ${models.length} live models from Google AI Studio.`;
        }
      });
    }
    if ($('btn-save-api')) {
      $('btn-save-api').addEventListener('click', () => {
        E.saveAiSettings({
          apiKey: $('input-api-key').value.trim(),
          model: $('select-gemini-model').value || 'gemini-3-flash-preview',
          remember: Boolean($('chk-remember-key') && $('chk-remember-key').checked)
        });
        updateApiUI();
        $('apiModal').style.display = 'none';
      });
    }

    // Theme toggle synced with electronic_circuits-theme
    if (localStorage.getItem('electronic_circuits-theme') === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    }
    if ($('btn-theme-toggle')) {
      $('btn-theme-toggle').addEventListener('click', () => {
        const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        if (next === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
        else document.documentElement.removeAttribute('data-theme');
        try { localStorage.setItem('electronic_circuits-theme', next); } catch (_) {}
      });
    }

    // Active time-on-task tracker
    setInterval(() => {
      if (document.visibilityState === 'visible') {
        state.evalData.integrity.tabTimeSec[state.activeTab] = (state.evalData.integrity.tabTimeSec[state.activeTab] || 0) + 1;
        if (state.evalData.integrity.tabTimeSec[state.activeTab] % 15 === 0) persist();
      }
    }, 1000);

    // Startup hydration
    updateApiUI();
    renderPoePanel();
    renderCoach();
    renderTutorChips();
    updateProtocol();
    updateHeaderScore();

    if (state.chatHistory.length > 0) {
      state.chatHistory.forEach(m => appendChat(m.role === 'user' ? 'user' : 'ai', m.text));
    } else {
      const welcome = cfg.welcomeMessage;
      state.chatHistory.push({ role: 'model', text: welcome });
      appendChat('ai', welcome);
    }

    global.__eceKatexReady = () => {
      renderPoePanel();
      renderCoach();
      if (typeof cfg.onKatexReady === 'function') cfg.onKatexReady();
    };

    return {
      state,
      isUnlocked,
      evaluateCheckpoints,
      recordSnapshot,
      renderMathSegment,
      renderRichMath,
      switchTab,
      updateHeaderScore,
      renderTutorChips
    };
  }

  global.ElectronicCircuitsLabShell = { initLabShell, renderMathSegment, renderRichMath };
})(window);
