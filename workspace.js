(() => {
  'use strict';

  /* ========================================================================
     State
     ======================================================================== */
  let currentUser = null;
  let aiMode = 'local';
  let meetings = [];
  let selectedMeetingId = null;
  let currentDetailMode = 'summary';
  let prefTeamSize = 5;
  let activeRecognition = null;
  let isRecording = false;

  /* ========================================================================
     DOM References
     ======================================================================== */
  const aiModeBadge = document.getElementById('ai-mode-badge');
  const wsNav = document.getElementById('ws-nav');
  const wsUserControls = document.getElementById('ws-user-controls');
  const wsUserEmail = document.getElementById('ws-user-email');
  const wsMenuToggle = document.getElementById('ws-menu-toggle');
  const wsMobileMenu = document.getElementById('ws-mobile-menu');
  const wsLogoutBtn = document.getElementById('ws-logout-btn');
  const wsMobileLogout = document.getElementById('ws-mobile-logout');

  const authSection = document.getElementById('ws-auth-section');
  const loginForm = document.getElementById('ws-login-form');
  const loginEmail = document.getElementById('ws-login-email');
  const loginPassword = document.getElementById('ws-login-password');
  const loginRow = document.getElementById('ws-login-row');
  const passwordRow = document.getElementById('ws-password-row');
  const loginStatus = document.getElementById('ws-login-status');
  const authModeTabs = Array.from(document.querySelectorAll('[data-auth-mode]'));
  const authKicker = document.getElementById('ws-auth-kicker');
  const authTitle = document.getElementById('ws-auth-title');
  const authSubmit = document.getElementById('ws-auth-submit');

  const changePwForm = document.getElementById('ws-change-pw-form');
  const currentPwInput = document.getElementById('ws-current-pw');
  const newPwInput = document.getElementById('ws-new-pw');
  const currentPwRow = document.getElementById('ws-current-pw-row');
  const newPwRow = document.getElementById('ws-new-pw-row');
  const pwStatus = document.getElementById('ws-pw-status');

  let authMode = 'login';

  const views = {
    meetings: document.getElementById('view-meetings'),
    bots: document.getElementById('view-bots'),
    new: document.getElementById('view-new'),
    preferences: document.getElementById('view-preferences')
  };

  /* Bots view */
  const botProviderLabel = document.getElementById('ws-bot-provider-label');
  const botModeTitle = document.getElementById('ws-bot-mode-title');
  const botModeDesc = document.getElementById('ws-bot-mode-desc');
  const botJoinForm = document.getElementById('ws-bot-join-form');
  const botUrlInput = document.getElementById('bot-meeting-url');
  const botUrlRow = document.getElementById('bot-url-row');
  const botTitleInput = document.getElementById('bot-meeting-title');
  const botNameInput = document.getElementById('bot-display-name');
  const botFormStatus = document.getElementById('ws-bot-form-status');
  const botSubmitBtn = document.getElementById('ws-bot-submit-btn');
  const botsListEl = document.getElementById('ws-bots-list');
  const refreshBotsBtn = document.getElementById('ws-refresh-bots-btn');

  let botSessions = [];

  const navButtons = Array.from(document.querySelectorAll('.ws-nav-btn'));
  const viewSwitchers = Array.from(document.querySelectorAll('[data-view]'));

  /* Meetings view */
  const meetingSearch = document.getElementById('ws-meeting-search');
  const meetingsListEl = document.getElementById('ws-meetings-list');
  const stateLoading = document.getElementById('ws-state-loading');
  const stateEmpty = document.getElementById('ws-state-empty');
  const stateError = document.getElementById('ws-state-error');
  const errorDetail = document.getElementById('ws-error-detail');
  const retryBtn = document.getElementById('ws-retry-btn');
  const seedSampleBtn = document.getElementById('ws-seed-sample-btn');
  const detailPanel = document.getElementById('ws-detail-panel');

  const detailMeta = document.getElementById('detail-meta');
  const detailTitle = document.getElementById('detail-title');
  const detailSubmeta = document.getElementById('detail-submeta');
  const detailFeedback = document.getElementById('detail-feedback');
  const detailOverview = document.getElementById('detail-overview');
  const detailDecisions = document.getElementById('detail-decisions');
  const detailActions = document.getElementById('detail-actions');
  const detailActionProgress = document.getElementById('detail-action-progress');
  const detailCopyBtn = document.getElementById('detail-copy-btn');
  const detailDownloadBtn = document.getElementById('detail-download-btn');
  const detailDeleteBtn = document.getElementById('detail-delete-btn');
  const detailModeBtns = Array.from(document.querySelectorAll('[data-detail-mode]'));
  const detailSummaryView = document.getElementById('detail-summary-view');
  const detailTranscriptView = document.getElementById('detail-transcript-view');
  const detailTranscriptList = document.getElementById('detail-transcript-list');
  const wsTranscriptSearch = document.getElementById('ws-transcript-search');
  const wsTranscriptCount = document.getElementById('ws-transcript-count');

  const addActionForm = document.getElementById('ws-add-action-form');
  const newActionInput = document.getElementById('ws-new-action-input');
  const newActionRow = document.getElementById('ws-new-action-row');
  const newActionStatus = document.getElementById('ws-new-action-status');

  /* New meeting view */
  const newMeetingForm = document.getElementById('ws-new-meeting-form');
  const newTitleInput = document.getElementById('new-meeting-title');
  const newTitleRow = document.getElementById('new-title-row');
  const newPlatformSelect = document.getElementById('new-meeting-platform');
  const newUrlInput = document.getElementById('new-meeting-url');
  const newTranscriptInput = document.getElementById('new-meeting-transcript');
  const newStatus = document.getElementById('ws-new-status');
  const newSubmitBtn = document.getElementById('ws-create-submit');
  const recordBtn = document.getElementById('ws-record-btn');
  const recordDot = document.getElementById('ws-record-dot');
  const recordLabel = document.getElementById('ws-record-label');
  const voiceStatus = document.getElementById('ws-voice-status');
  const fillDemoBtn = document.getElementById('ws-fill-demo-btn');

  /* Preferences view */
  const prefForm = document.getElementById('ws-pref-form');
  const prefPlatform = document.getElementById('ws-pref-platform');
  const prefDistribution = document.getElementById('ws-pref-distribution');
  const prefAudio = document.getElementById('ws-pref-audio');
  const stepperDec = document.getElementById('ws-stepper-dec');
  const stepperInc = document.getElementById('ws-stepper-inc');
  const stepperValue = document.getElementById('ws-stepper-value');
  const prefStatus = document.getElementById('ws-pref-status');

  /* Delete dialog */
  const deleteDialog = document.getElementById('dialog-confirm-delete');
  const confirmDeleteBtn = document.getElementById('confirm-delete-btn');

  /* ========================================================================
     Helpers
     ======================================================================== */
  async function apiFetch(url, options = {}) {
    const res = await fetch(url, {
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Permintaan gagal (HTTP ${res.status})`);
    }
    return data;
  }

  function formatDate(isoStr) {
    if (!isoStr) return '';
    const d = new Date(isoStr.replace(' ', 'T') + (isoStr.includes('Z') ? '' : 'Z'));
    if (Number.isNaN(d.getTime())) return isoStr;
    return d.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function setMenuOpen(open) {
    if (!wsMenuToggle || !wsMobileMenu) return;
    wsMenuToggle.setAttribute('aria-expanded', String(open));
    wsMobileMenu.hidden = !open;
  }

  function switchView(viewName) {
    if (!views[viewName]) return;
    Object.entries(views).forEach(([key, el]) => {
      if (el) el.hidden = key !== viewName;
    });
    navButtons.forEach((btn) => {
      const current = btn.getAttribute('data-view') === viewName;
      btn.classList.toggle('is-current', current);
      if (current) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });
    setMenuOpen(false);
  }

  function setMeetingsPanelState(mode) {
    if (stateLoading) stateLoading.hidden = mode !== 'loading';
    if (stateEmpty) stateEmpty.hidden = mode !== 'empty';
    if (stateError) stateError.hidden = mode !== 'error';
    if (detailPanel) detailPanel.hidden = mode !== 'detail';
  }

  /* ========================================================================
     Auth & Session Boot
     ======================================================================== */
  function applyAuthenticatedUI(user) {
    currentUser = user;
    if (authSection) authSection.hidden = true;
    if (wsNav) wsNav.hidden = false;
    if (wsUserControls) wsUserControls.hidden = false;
    if (wsUserEmail) wsUserEmail.textContent = user.email;

    /* Sync preference controls with saved DB user */
    if (prefPlatform) prefPlatform.value = user.platform || 'Google Meet';
    if (prefDistribution) prefDistribution.value = user.distribution || 'Hanya pengundang';
    if (prefAudio) prefAudio.value = user.audio_policy || 'Hapus otomatis setelah ringkasan jadi';
    prefTeamSize = Number(user.team_size) || 5;
    syncPrefStepper();

    if (newPlatformSelect && ['Google Meet', 'Zoom', 'Microsoft Teams'].includes(user.platform)) {
      newPlatformSelect.value = user.platform;
    }

    switchView('meetings');
    loadMeetings();
    loadIntegrationStatus();
    loadBots();
  }

  function applyLoggedOutUI() {
    currentUser = null;
    meetings = [];
    selectedMeetingId = null;
    if (wsNav) wsNav.hidden = true;
    if (wsUserControls) wsUserControls.hidden = true;
    Object.values(views).forEach((el) => {
      if (el) el.hidden = true;
    });
    if (authSection) authSection.hidden = false;
    setMenuOpen(false);
  }

  async function boot() {
    try {
      const data = await apiFetch('/api/me');
      aiMode = data.aiMode || 'local';
      if (aiModeBadge) {
        aiModeBadge.textContent = aiMode === 'gemini' ? 'MODE AI GEMINI' : 'MODE LOKAL SQLITE';
      }
      if (data.authenticated && data.user) {
        applyAuthenticatedUI(data.user);
      } else {
        applyLoggedOutUI();
      }
    } catch {
      applyLoggedOutUI();
    }
  }

  /* Password visibility toggles */
  document.querySelectorAll('[data-toggle-pw]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-toggle-pw');
      const input = targetId ? document.getElementById(targetId) : null;
      if (!input) return;
      const showing = input.type === 'text';
      input.type = showing ? 'password' : 'text';
      btn.setAttribute('aria-pressed', String(!showing));
      btn.textContent = showing ? 'Lihat' : 'Tutup';
    });
  });

  function setAuthMode(mode) {
    authMode = mode;
    authModeTabs.forEach((tab) => {
      const active = tab.getAttribute('data-auth-mode') === mode;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
    });
    if (authKicker) authKicker.textContent = mode === 'login' ? 'MASUK RUANG KERJA' : 'DAFTAR AKUN BARU';
    if (authTitle) authTitle.textContent = mode === 'login' ? 'Buka catatan rapat Anda.' : 'Buat ruang kerja Catatin Anda.';
    if (authSubmit) authSubmit.textContent = mode === 'login' ? 'Masuk ke ruang kerja' : 'Buat akun & masuk';
    if (loginPassword) loginPassword.setAttribute('autocomplete', mode === 'login' ? 'current-password' : 'new-password');
    if (loginStatus) loginStatus.textContent = '';
  }

  authModeTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const mode = tab.getAttribute('data-auth-mode');
      if (mode) setAuthMode(mode);
    });
  });

  if (loginForm && loginEmail && loginPassword && loginRow && passwordRow && loginStatus) {
    loginForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const email = loginEmail.value.trim();
      const password = loginPassword.value;

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        loginRow.classList.add('is-invalid');
        loginStatus.textContent = 'Masukkan alamat email yang valid, misalnya nama@perusahaan.com.';
        loginEmail.focus();
        return;
      }
      loginRow.classList.remove('is-invalid');

      if (password.length < 8) {
        passwordRow.classList.add('is-invalid');
        loginStatus.textContent = 'Kata sandi minimal 8 karakter.';
        loginPassword.focus();
        return;
      }
      passwordRow.classList.remove('is-invalid');

      loginStatus.textContent = authMode === 'login' ? 'Memverifikasi akun...' : 'Membuat akun aman...';
      if (authSubmit) authSubmit.disabled = true;

      try {
        const endpoint = authMode === 'login' ? '/api/auth/login' : '/api/auth/register';
        const res = await apiFetch(endpoint, {
          method: 'POST',
          body: JSON.stringify({ email, password })
        });
        loginEmail.value = '';
        loginPassword.value = '';
        loginStatus.textContent = '';
        applyAuthenticatedUI(res.user);
      } catch (err) {
        passwordRow.classList.add('is-invalid');
        loginStatus.textContent = err.message;
      } finally {
        if (authSubmit) authSubmit.disabled = false;
      }
    });
  }

  if (changePwForm && currentPwInput && newPwInput && currentPwRow && newPwRow && pwStatus) {
    changePwForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const currentPassword = currentPwInput.value;
      const newPassword = newPwInput.value;

      if (!currentPassword) {
        currentPwRow.classList.add('is-invalid');
        pwStatus.textContent = 'Masukkan kata sandi saat ini terlebih dahulu.';
        currentPwInput.focus();
        return;
      }
      currentPwRow.classList.remove('is-invalid');

      if (newPassword.length < 8) {
        newPwRow.classList.add('is-invalid');
        pwStatus.textContent = 'Kata sandi baru minimal 8 karakter.';
        newPwInput.focus();
        return;
      }
      newPwRow.classList.remove('is-invalid');

      pwStatus.textContent = 'Memperbarui kata sandi...';
      try {
        const res = await apiFetch('/api/auth/change-password', {
          method: 'POST',
          body: JSON.stringify({ currentPassword, newPassword })
        });
        currentPwInput.value = '';
        newPwInput.value = '';
        pwStatus.textContent = res.message || 'Kata sandi berhasil diperbarui.';
      } catch (err) {
        currentPwRow.classList.add('is-invalid');
        pwStatus.textContent = err.message;
      }
    });
  }

  async function handleLogout() {
    try {
      await apiFetch('/api/logout', { method: 'POST' });
    } catch {
      /* ignore */
    }
    applyLoggedOutUI();
  }

  if (wsLogoutBtn) wsLogoutBtn.addEventListener('click', handleLogout);
  if (wsMobileLogout) wsMobileLogout.addEventListener('click', handleLogout);

  /* ========================================================================
     Meetings CRUD & Rendering
     ======================================================================== */
  async function loadMeetings() {
    setMeetingsPanelState('loading');
    try {
      const data = await apiFetch('/api/meetings');
      meetings = data.meetings || [];
      if (meetings.length === 0) {
        selectedMeetingId = null;
        renderMeetingsList();
        setMeetingsPanelState('empty');
        return;
      }
      if (!selectedMeetingId || !meetings.some((m) => m.id === selectedMeetingId)) {
        selectedMeetingId = meetings[0].id;
      }
      renderMeetingsList();
      renderSelectedMeeting();
    } catch (err) {
      if (errorDetail) errorDetail.textContent = err.message;
      setMeetingsPanelState('error');
    }
  }

  function renderMeetingsList() {
    if (!meetingsListEl) return;
    const query = (meetingSearch ? meetingSearch.value : '').trim().toLowerCase();
    const filtered = meetings.filter((m) => {
      if (!query) return true;
      return m.title.toLowerCase().includes(query) || m.platform.toLowerCase().includes(query);
    });

    meetingsListEl.innerHTML = '';
    if (filtered.length === 0) {
      const p = document.createElement('p');
      p.className = 'body-sm soft-ink';
      p.style.padding = '16px 0';
      p.textContent = meetings.length === 0 ? 'Belum ada rapat.' : 'Tidak ada rapat yang cocok dengan pencarian.';
      meetingsListEl.appendChild(p);
      return;
    }

    filtered.forEach((m) => {
      const doneCount = m.actions.filter((a) => a.done).length;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `ws-meeting-btn${m.id === selectedMeetingId ? ' is-selected' : ''}`;
      btn.setAttribute('role', 'listitem');

      const titleSpan = document.createElement('span');
      titleSpan.className = 'ws-meeting-btn-title';
      titleSpan.textContent = m.title;

      const metaDiv = document.createElement('span');
      metaDiv.className = 'ws-meeting-btn-meta tabular';
      metaDiv.textContent = `${m.platform} · ${doneCount}/${m.actions.length} tugas · ${formatDate(m.createdAt)}`;

      btn.append(titleSpan, metaDiv);
      btn.addEventListener('click', () => {
        selectedMeetingId = m.id;
        renderMeetingsList();
        renderSelectedMeeting();
      });
      meetingsListEl.appendChild(btn);
    });
  }

  function getSelectedMeeting() {
    return meetings.find((m) => m.id === selectedMeetingId) || null;
  }

  function setDetailMode(mode) {
    currentDetailMode = mode;
    if (detailSummaryView) detailSummaryView.hidden = mode !== 'summary';
    if (detailTranscriptView) detailTranscriptView.hidden = mode !== 'transcript';
    detailModeBtns.forEach((btn) => {
      const active = btn.getAttribute('data-detail-mode') === mode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  function renderDetailTranscript(meeting, query = '') {
    if (!detailTranscriptList || !wsTranscriptCount) return;
    const norm = query.trim().toLowerCase();
    const list = (meeting.transcript || []).filter((entry) => {
      if (!norm) return true;
      return entry.text.toLowerCase().includes(norm) || entry.speaker.toLowerCase().includes(norm);
    });

    detailTranscriptList.innerHTML = '';
    if (list.length === 0) {
      const li = document.createElement('li');
      li.className = 'transcript-entry';
      li.innerHTML = '<span class="transcript-time">00:00</span><span class="transcript-speaker">Pencarian</span><p class="body-md soft-ink"></p>';
      li.querySelector('p').textContent = `Tidak ada baris yang cocok dengan "${query.trim()}".`;
      detailTranscriptList.appendChild(li);
      wsTranscriptCount.textContent = `0 dari ${meeting.transcript.length} baris`;
      return;
    }

    list.forEach((entry) => {
      const li = document.createElement('li');
      li.className = 'transcript-entry';

      const t = document.createElement('span');
      t.className = 'transcript-time';
      t.textContent = entry.time;

      const s = document.createElement('span');
      s.className = 'transcript-speaker';
      s.textContent = entry.speaker;

      const p = document.createElement('p');
      p.className = 'body-md';
      p.textContent = entry.text;

      li.append(t, s, p);
      detailTranscriptList.appendChild(li);
    });
    wsTranscriptCount.textContent = `${list.length} dari ${meeting.transcript.length} baris`;
  }

  function renderSelectedMeeting() {
    const meeting = getSelectedMeeting();
    if (!meeting) {
      setMeetingsPanelState('empty');
      return;
    }

    setMeetingsPanelState('detail');
    if (detailFeedback) detailFeedback.textContent = '';
    if (newActionStatus) newActionStatus.textContent = '';

    const engineLabel =
      meeting.summarySource === 'gemini' ? 'RINGKASAN AI GEMINI' : 'RINGKASAN OTOMATIS LOKAL';
    if (detailMeta) detailMeta.textContent = `${meeting.platform.toUpperCase()} · ${engineLabel}`;
    if (detailTitle) detailTitle.textContent = meeting.title;

    if (detailSubmeta) {
      detailSubmeta.textContent = `Disimpan ${formatDate(meeting.createdAt)}`;
      if (meeting.meetingUrl && /^https?:\/\//i.test(meeting.meetingUrl)) {
        const sep = document.createTextNode(' · ');
        const link = document.createElement('a');
        link.href = meeting.meetingUrl;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = 'Buka tautan rapat';
        detailSubmeta.append(sep, link);
      }
    }

    if (detailOverview) detailOverview.textContent = meeting.overview;

    if (detailDecisions) {
      detailDecisions.innerHTML = '';
      meeting.decisions.forEach((d) => {
        const li = document.createElement('li');
        li.innerHTML = '<svg class="icon" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10.5l4 4 8-9" /></svg><span class="body-md"></span>';
        li.querySelector('span').textContent = d;
        detailDecisions.appendChild(li);
      });
    }

    if (detailActions) {
      detailActions.innerHTML = '';
      meeting.actions.forEach((item) => {
        const li = document.createElement('li');
        li.className = `action-item ws-action-row${item.done ? ' is-done' : ''}`;

        const checkboxId = `ws-action-${item.id}`;
        const label = document.createElement('label');
        label.className = 'action-label';
        label.setAttribute('for', checkboxId);

        const input = document.createElement('input');
        input.type = 'checkbox';
        input.id = checkboxId;
        input.className = 'action-checkbox';
        input.checked = item.done;

        input.addEventListener('change', async () => {
          const nextDone = input.checked;
          try {
            await apiFetch(`/api/actions/${item.id}`, {
              method: 'PATCH',
              body: JSON.stringify({ done: nextDone })
            });
            item.done = nextDone;
            li.classList.toggle('is-done', item.done);
            updateDetailProgress(meeting);
            renderMeetingsList();
          } catch {
            input.checked = !nextDone;
          }
        });

        const textWrap = document.createElement('span');
        textWrap.className = 'action-text';
        const titleSpan = document.createElement('span');
        titleSpan.className = 'body-md action-title';
        titleSpan.textContent = item.title;
        const ownerSpan = document.createElement('span');
        ownerSpan.className = 'action-owner';
        ownerSpan.textContent = item.owner;
        textWrap.append(titleSpan, ownerSpan);
        label.append(input, textWrap);

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'ws-action-delete';
        delBtn.setAttribute('aria-label', `Hapus tindak lanjut: ${item.title}`);
        delBtn.innerHTML = '<svg class="icon" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" /></svg>';
        delBtn.addEventListener('click', async () => {
          try {
            await apiFetch(`/api/actions/${item.id}`, { method: 'DELETE' });
            meeting.actions = meeting.actions.filter((a) => a.id !== item.id);
            renderSelectedMeeting();
            renderMeetingsList();
          } catch (err) {
            if (detailFeedback) detailFeedback.textContent = err.message;
          }
        });

        li.append(label, delBtn);
        detailActions.appendChild(li);
      });
    }

    updateDetailProgress(meeting);
    renderDetailTranscript(meeting, wsTranscriptSearch ? wsTranscriptSearch.value : '');
    setDetailMode(currentDetailMode);
  }

  function updateDetailProgress(meeting) {
    if (!detailActionProgress) return;
    const done = meeting.actions.filter((a) => a.done).length;
    detailActionProgress.textContent = `${done} dari ${meeting.actions.length} selesai`;
  }

  function buildMarkdown(meeting) {
    return [
      `# ${meeting.title}`,
      `Platform: ${meeting.platform}`,
      `Tanggal: ${formatDate(meeting.createdAt)}`,
      '',
      '## Ringkasan Singkat',
      meeting.overview,
      '',
      '## Keputusan Rapat',
      ...meeting.decisions.map((d) => `- ${d}`),
      '',
      '## Daftar Tindak Lanjut',
      ...meeting.actions.map((a) => `- [${a.done ? 'x' : ' '}] ${a.title} (${a.owner})`)
    ].join('\n');
  }

  if (detailCopyBtn) {
    detailCopyBtn.addEventListener('click', async () => {
      const m = getSelectedMeeting();
      if (!m || !detailFeedback) return;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(buildMarkdown(m));
        }
        detailFeedback.textContent = 'Ringkasan rapat disalin ke papan klip.';
      } catch {
        detailFeedback.textContent = 'Ringkasan siap disalin secara manual.';
      }
    });
  }

  if (detailDownloadBtn) {
    detailDownloadBtn.addEventListener('click', () => {
      const m = getSelectedMeeting();
      if (!m || !detailFeedback) return;
      const blob = new Blob([buildMarkdown(m)], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `catatin-rapat-${m.id}.md`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      detailFeedback.textContent = `Berkas catatin-rapat-${m.id}.md diunduh.`;
    });
  }

  if (detailDeleteBtn && deleteDialog) {
    detailDeleteBtn.addEventListener('click', () => {
      if (typeof deleteDialog.showModal === 'function') {
        deleteDialog.showModal();
      }
    });
  }

  if (deleteDialog) {
    deleteDialog.querySelectorAll('[data-close-delete]').forEach((btn) => {
      btn.addEventListener('click', () => deleteDialog.close());
    });
  }

  if (confirmDeleteBtn && deleteDialog) {
    confirmDeleteBtn.addEventListener('click', async () => {
      const m = getSelectedMeeting();
      if (!m) return;
      try {
        await apiFetch(`/api/meetings/${m.id}`, { method: 'DELETE' });
        deleteDialog.close();
        meetings = meetings.filter((item) => item.id !== m.id);
        selectedMeetingId = meetings.length > 0 ? meetings[0].id : null;
        renderMeetingsList();
        renderSelectedMeeting();
      } catch (err) {
        deleteDialog.close();
        if (detailFeedback) detailFeedback.textContent = err.message;
      }
    });
  }

  if (addActionForm && newActionInput && newActionRow && newActionStatus) {
    addActionForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const m = getSelectedMeeting();
      if (!m) return;
      const text = newActionInput.value.trim();
      if (!text) {
        newActionRow.classList.add('is-invalid');
        newActionStatus.textContent = 'Tulis isi tindak lanjut terlebih dahulu.';
        newActionInput.focus();
        return;
      }
      newActionRow.classList.remove('is-invalid');
      try {
        const res = await apiFetch(`/api/meetings/${m.id}/actions`, {
          method: 'POST',
          body: JSON.stringify({ title: text, owner: 'Ditambahkan manual' })
        });
        m.actions.push(res.action);
        newActionInput.value = '';
        renderSelectedMeeting();
        renderMeetingsList();
        newActionStatus.textContent = 'Tindak lanjut disimpan ke database.';
      } catch (err) {
        newActionStatus.textContent = err.message;
      }
    });
  }

  if (seedSampleBtn) {
    seedSampleBtn.addEventListener('click', async () => {
      seedSampleBtn.disabled = true;
      try {
        const res = await apiFetch('/api/meetings', {
          method: 'POST',
          body: JSON.stringify({
            title: 'Rapat Perencanaan Rilis Mingguan',
            platform: currentUser ? currentUser.platform : 'Google Meet',
            meetingUrl: '',
            rawTranscript: [
              'Tim Produk: Kita sepakat memprioritaskan perbaikan halaman pencarian dan ekspor Markdown minggu ini.',
              'Tim Desain: Tolong periksa kontras tombol di layar ponsel sebelum hari Rabu.',
              'Tim Teknis: Kita putuskan audio rapat dihapus otomatis setelah ringkasan selesai disusun.',
              'Tim QA: Perlu uji ulang seluruh formulir dengan keyboard sebelum Kamis sore.'
            ].join('\n')
          })
        });
        meetings.unshift(res.meeting);
        selectedMeetingId = res.meeting.id;
        renderMeetingsList();
        renderSelectedMeeting();
      } catch (err) {
        if (errorDetail) errorDetail.textContent = err.message;
        setMeetingsPanelState('error');
      } finally {
        seedSampleBtn.disabled = false;
      }
    });
  }

  if (retryBtn) retryBtn.addEventListener('click', loadMeetings);
  if (meetingSearch) meetingSearch.addEventListener('input', renderMeetingsList);

  detailModeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.getAttribute('data-detail-mode');
      if (mode) setDetailMode(mode);
    });
  });

  if (wsTranscriptSearch) {
    wsTranscriptSearch.addEventListener('input', () => {
      const m = getSelectedMeeting();
      if (m) renderDetailTranscript(m, wsTranscriptSearch.value);
    });
  }

  /* ========================================================================
     New Meeting Form + Live Speech Recognition
     ======================================================================== */
  if (fillDemoBtn && newTitleInput && newTranscriptInput) {
    fillDemoBtn.addEventListener('click', () => {
      if (!newTitleInput.value.trim()) {
        newTitleInput.value = 'Sinkronisasi Peluncuran Fitur Baru';
      }
      newTranscriptInput.value = [
        'Tim Produk: Kita sepakat membuka akses awal untuk gelombang pertama pada hari Senin.',
        'Tim Desain: Tolong kirim revisi tampilan daftar tugas sebelum Rabu siang.',
        'Tim Backend: Kita putuskan menyimpan ringkasan di SQLite lokal agar proses baca tetap cepat.',
        'Tim QA: Perlu uji ekspor berkas Markdown dan hapus permanen sebelum Jumat.'
      ].join('\n');
      if (newStatus) newStatus.textContent = 'Contoh percakapan dimuat. Klik "Simpan & buat ringkasan".';
    });
  }

  if (recordBtn && recordDot && recordLabel && voiceStatus && newTranscriptInput) {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;

    recordBtn.addEventListener('click', () => {
      if (!SpeechRec) {
        voiceStatus.textContent =
          'Browser ini belum mendukung perekaman suara ke teks otomatis. Anda tetap bisa menempel atau mengetik catatan langsung di bawah.';
        return;
      }

      if (isRecording && activeRecognition) {
        activeRecognition.stop();
        return;
      }

      const recognition = new SpeechRec();
      recognition.lang = 'id-ID';
      recognition.continuous = true;
      recognition.interimResults = false;

      recognition.onstart = () => {
        isRecording = true;
        activeRecognition = recognition;
        recordBtn.setAttribute('aria-pressed', 'true');
        recordDot.hidden = false;
        recordLabel.textContent = 'Hentikan rekaman';
        voiceStatus.textContent = 'Mendengarkan mikrofon (bahasa Indonesia). Bicara seperti biasa, teks akan masuk otomatis.';
      };

      recognition.onresult = (event) => {
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          if (event.results[i].isFinal) {
            const spoken = event.results[i][0].transcript.trim();
            if (spoken) {
              const prefix = newTranscriptInput.value.trim() ? '\n' : '';
              newTranscriptInput.value += `${prefix}Pembicara: ${spoken}`;
            }
          }
        }
      };

      recognition.onerror = (event) => {
        voiceStatus.textContent = `Rekaman terhenti (${event.error}). Periksa izin mikrofon atau ketik catatan secara manual.`;
      };

      recognition.onend = () => {
        isRecording = false;
        activeRecognition = null;
        recordBtn.setAttribute('aria-pressed', 'false');
        recordDot.hidden = true;
        recordLabel.textContent = 'Rekam suara (mikrofon)';
        if (voiceStatus.textContent.startsWith('Mendengarkan')) {
          voiceStatus.textContent = 'Rekaman selesai. Periksa teks di bawah lalu simpan ringkasan.';
        }
      };

      recognition.start();
    });
  }

  if (newMeetingForm && newTitleInput && newTitleRow && newTranscriptInput && newStatus) {
    newMeetingForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const title = newTitleInput.value.trim();
      const rawTranscript = newTranscriptInput.value.trim();

      if (!title) {
        newTitleRow.classList.add('is-invalid');
        newStatus.textContent = 'Isi judul rapat terlebih dahulu.';
        newTitleInput.focus();
        return;
      }
      newTitleRow.classList.remove('is-invalid');

      if (!rawTranscript) {
        newStatus.textContent = 'Masukkan teks percakapan atau rekam suara terlebih dahulu.';
        newTranscriptInput.focus();
        return;
      }

      if (newSubmitBtn) newSubmitBtn.disabled = true;
      newStatus.textContent = 'Menyusun ringkasan dan menyimpan ke database...';

      try {
        const res = await apiFetch('/api/meetings', {
          method: 'POST',
          body: JSON.stringify({
            title,
            platform: newPlatformSelect ? newPlatformSelect.value : 'Google Meet',
            meetingUrl: newUrlInput ? newUrlInput.value.trim() : '',
            rawTranscript
          })
        });

        meetings.unshift(res.meeting);
        selectedMeetingId = res.meeting.id;
        newMeetingForm.reset();
        newStatus.textContent = '';
        switchView('meetings');
        renderMeetingsList();
        renderSelectedMeeting();
      } catch (err) {
        newStatus.textContent = err.message;
      } finally {
        if (newSubmitBtn) newSubmitBtn.disabled = false;
      }
    });
  }

  /* ========================================================================
     Preferences View (Persisted via PUT /api/preferences)
     ======================================================================== */
  function syncPrefStepper() {
    if (stepperValue) stepperValue.textContent = String(prefTeamSize);
    if (stepperDec) stepperDec.disabled = prefTeamSize <= 1;
    if (stepperInc) stepperInc.disabled = prefTeamSize >= 50;
  }

  if (stepperDec) {
    stepperDec.addEventListener('click', () => {
      if (prefTeamSize > 1) {
        prefTeamSize -= 1;
        syncPrefStepper();
      }
    });
  }

  if (stepperInc) {
    stepperInc.addEventListener('click', () => {
      if (prefTeamSize < 50) {
        prefTeamSize += 1;
        syncPrefStepper();
      }
    });
  }

  if (prefForm && prefStatus) {
    prefForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      prefStatus.textContent = 'Menyimpan preferensi...';
      try {
        const res = await apiFetch('/api/preferences', {
          method: 'PUT',
          body: JSON.stringify({
            platform: prefPlatform ? prefPlatform.value : 'Google Meet',
            distribution: prefDistribution ? prefDistribution.value : 'Hanya pengundang',
            audioPolicy: prefAudio ? prefAudio.value : 'Hapus otomatis setelah ringkasan jadi',
            teamSize: prefTeamSize
          })
        });
        currentUser = res.user;
        prefStatus.textContent = 'Preferensi berhasil disimpan ke database.';
      } catch (err) {
        prefStatus.textContent = err.message;
      }
    });
  }

  /* ========================================================================
     Bot Zoom & Meet Dispatch, Webhook Sync & Local Simulation
     ======================================================================== */
  const BOT_STATUS_LABELS = {
    joining: 'Menunggu izin masuk',
    in_call: 'Sedang mencatat',
    processing: 'Menyusun ringkasan',
    done: 'Selesai',
    left: 'Dikeluarkan',
    failed: 'Gagal'
  };

  async function loadIntegrationStatus() {
    try {
      const info = await apiFetch('/api/integrations/status');
      if (botNameInput && info.defaultBotName && !botNameInput.value) {
        botNameInput.value = info.defaultBotName;
      }
      if (info.recallConfigured) {
        if (botProviderLabel) botProviderLabel.textContent = `RECALL.AI AKTIF · ${info.recallRegion.toUpperCase()}`;
        if (botModeTitle) botModeTitle.textContent = 'INTEGRASI RECALL.AI TERHUBUNG';
        if (botModeDesc) {
          botModeDesc.textContent = `Bot akan dikirim langsung ke ruang Zoom, Google Meet, atau Microsoft Teams. Endpoint webhook aktif di ${info.webhookPath}.`;
        }
      } else {
        if (botProviderLabel) botProviderLabel.textContent = 'MODE SIMULASI WEBHOOK LOKAL';
        if (botModeTitle) botModeTitle.textContent = 'RECALL_API_KEY BELUM DIISI DI .ENV';
        if (botModeDesc) {
          botModeDesc.textContent =
            'Anda tetap bisa menguji alur kirim tautan rapat hingga ringkasan masuk otomatis ke Daftar Rapat dalam mode simulasi lokal. Isi RECALL_API_KEY di .env untuk mengirim bot sungguhan ke Zoom atau Google Meet.';
        }
      }
    } catch {
      /* ignore */
    }
  }

  async function loadBots() {
    if (!botsListEl) return;
    try {
      const data = await apiFetch('/api/bots');
      botSessions = data.bots || [];
      renderBotsList();
    } catch (err) {
      botsListEl.innerHTML = `<p class="body-sm soft-ink" style="padding:16px 0;">${err.message}</p>`;
    }
  }

  function renderBotsList() {
    if (!botsListEl) return;
    botsListEl.innerHTML = '';

    if (botSessions.length === 0) {
      const p = document.createElement('p');
      p.className = 'body-sm soft-ink';
      p.style.padding = '20px 0';
      p.textContent = 'Belum ada bot yang dikirim. Tempel tautan Google Meet, Zoom, atau Microsoft Teams di sebelah kiri untuk memulai.';
      botsListEl.appendChild(p);
      return;
    }

    botSessions.forEach((bot) => {
      const item = document.createElement('div');
      item.className = 'ws-bot-item';

      const top = document.createElement('div');
      top.className = 'ws-bot-item-top';

      const title = document.createElement('h3');
      title.className = 'headline-sm';
      title.textContent = bot.title;

      const status = document.createElement('span');
      status.className = `ws-bot-status-tag${bot.status === 'done' ? ' is-done' : ''}`;
      status.textContent = `${bot.platform} · ${BOT_STATUS_LABELS[bot.status] || bot.status}`;

      top.append(title, status);

      const meta = document.createElement('p');
      meta.className = 'body-sm soft-ink';
      meta.textContent = `${bot.botName} · ${bot.provider === 'recall' ? 'Recall.ai' : 'Simulasi lokal'} · ${formatDate(bot.createdAt)}`;

      const detail = document.createElement('p');
      detail.className = 'body-sm';
      detail.textContent = bot.statusDetail || bot.meetingUrl;

      const actions = document.createElement('div');
      actions.className = 'ws-bot-item-actions';

      if (bot.status === 'done' && bot.meetingId) {
        const openBtn = document.createElement('button');
        openBtn.type = 'button';
        openBtn.className = 'btn btn-primary';
        openBtn.textContent = 'Buka ringkasan rapat';
        openBtn.addEventListener('click', async () => {
          selectedMeetingId = bot.meetingId;
          switchView('meetings');
          await loadMeetings();
        });
        actions.appendChild(openBtn);
      } else if (bot.status === 'joining' || bot.status === 'in_call' || bot.status === 'processing') {
        const syncBtn = document.createElement('button');
        syncBtn.type = 'button';
        syncBtn.className = 'btn btn-primary';
        syncBtn.textContent =
          bot.provider === 'recall' ? 'Sinkronkan status' : 'Simulasikan selesai & ringkas';
        syncBtn.addEventListener('click', async () => {
          syncBtn.disabled = true;
          try {
            const endpoint =
              bot.provider === 'recall'
                ? `/api/bots/${bot.id}/sync`
                : `/api/bots/${bot.id}/simulate-complete`;
            const res = await apiFetch(endpoint, { method: 'POST', body: JSON.stringify({}) });
            if (res.meeting) {
              selectedMeetingId = res.meeting.id;
              await loadMeetings();
            }
            await loadBots();
          } catch (err) {
            if (botFormStatus) botFormStatus.textContent = err.message;
          } finally {
            syncBtn.disabled = false;
          }
        });

        const leaveBtn = document.createElement('button');
        leaveBtn.type = 'button';
        leaveBtn.className = 'btn-secondary-outline ws-danger-btn';
        leaveBtn.textContent = 'Keluarkan bot';
        leaveBtn.addEventListener('click', async () => {
          leaveBtn.disabled = true;
          try {
            await apiFetch(`/api/bots/${bot.id}/leave`, { method: 'POST' });
            await loadBots();
          } catch (err) {
            if (botFormStatus) botFormStatus.textContent = err.message;
          } finally {
            leaveBtn.disabled = false;
          }
        });

        actions.append(syncBtn, leaveBtn);
      }

      item.append(top, meta, detail, actions);
      botsListEl.appendChild(item);
    });
  }

  if (botJoinForm && botUrlInput && botUrlRow && botFormStatus) {
    botJoinForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const meetingUrl = botUrlInput.value.trim();
      if (!meetingUrl) {
        botUrlRow.classList.add('is-invalid');
        botFormStatus.textContent = 'Tempel tautan rapat Google Meet, Zoom, atau Microsoft Teams terlebih dahulu.';
        botUrlInput.focus();
        return;
      }
      botUrlRow.classList.remove('is-invalid');
      botFormStatus.textContent = 'Mengirim bot ke tautan rapat...';
      if (botSubmitBtn) botSubmitBtn.disabled = true;

      try {
        const res = await apiFetch('/api/bots/join', {
          method: 'POST',
          body: JSON.stringify({
            meetingUrl,
            title: botTitleInput ? botTitleInput.value.trim() : '',
            botName: botNameInput ? botNameInput.value.trim() : ''
          })
        });
        botUrlInput.value = '';
        if (botTitleInput) botTitleInput.value = '';
        botFormStatus.textContent =
          res.bot.provider === 'recall'
            ? `Bot dikirim ke ${res.bot.platform}. Menunggu tuan rumah mengizinkan masuk.`
            : `Sesi simulasi ${res.bot.platform} dibuat. Klik "Simulasikan selesai & ringkas" di panel kanan untuk menguji alur webhook.`;
        await loadBots();
      } catch (err) {
        botUrlRow.classList.add('is-invalid');
        botFormStatus.textContent = err.message;
      } finally {
        if (botSubmitBtn) botSubmitBtn.disabled = false;
      }
    });
  }

  if (refreshBotsBtn) {
    refreshBotsBtn.addEventListener('click', loadBots);
  }

  /* ========================================================================
     Navigation & Mobile Menu Events
     ======================================================================== */
  viewSwitchers.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-view');
      if (target) switchView(target);
    });
  });

  if (wsMenuToggle && wsMobileMenu) {
    wsMenuToggle.addEventListener('click', () => {
      const open = wsMenuToggle.getAttribute('aria-expanded') === 'true';
      setMenuOpen(!open);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && wsMenuToggle.getAttribute('aria-expanded') === 'true') {
        setMenuOpen(false);
        wsMenuToggle.focus();
      }
    });
  }

  boot();
})();
