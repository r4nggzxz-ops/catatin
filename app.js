(() => {
  'use strict';

  /* ========================================================================
     1. Sample Meeting Scenarios + Raw Transcripts (honest labeled examples)
     ======================================================================== */
  const SCENARIOS = {
    produk: {
      meta: 'CONTOH RINGKASAN · RAPAT PRODUK',
      title: 'Penentuan prioritas rilis bulan depan',
      overview:
        'Tim menyepakati bahwa perbaikan waktu muat halaman utama dan ekspor catatan ke dokumen menjadi fokus rilis berikutnya. Pembaruan pengaturan notifikasi digeser ke siklus selanjutnya agar cakupan tetap terkendali.',
      decisions: [
        'Ekspor ringkasan ke format dokumen diprioritaskan pada rilis terdekat.',
        'Pembaruan preferensi notifikasi ditunda hingga pengujian ekspor selesai.',
        'Uji coba internal dilakukan dua hari sebelum rilis dibuka untuk pengguna.'
      ],
      actions: [
        {
          id: 'p1',
          title: 'Siapkan draf templat ekspor ringkasan rapat',
          owner: 'Tim Desain · Target Kamis',
          done: false
        },
        {
          id: 'p2',
          title: 'Ukur waktu muat halaman daftar rapat pada koneksi lambat',
          owner: 'Tim Teknis · Target Jumat',
          done: true
        },
        {
          id: 'p3',
          title: 'Bagikan jadwal uji coba internal ke kanal tim',
          owner: 'Tim Produk · Target Senin',
          done: false
        }
      ],
      transcript: [
        {
          time: '00:02',
          speaker: 'Tim Produk',
          text: 'Kita perlu pilih dua pekerjaan utama untuk rilis bulan depan supaya tidak melebar. Kandidatnya ekspor dokumen, perbaikan loading daftar rapat, dan pengaturan notifikasi.'
        },
        {
          time: '00:08',
          speaker: 'Tim Teknis',
          text: 'Kalau tiga-tiganya masuk, waktu uji coba akan mepet. Paling realistis kita kerjakan perbaikan waktu muat dan ekspor ke dokumen dulu, lalu notifikasi kita geser ke rilis berikutnya.'
        },
        {
          time: '00:15',
          speaker: 'Tim Desain',
          text: 'Setuju. Aku bisa siapkan draf templat ekspor ringkasan rapat paling lambat hari Kamis supaya bisa langsung diuji.'
        },
        {
          time: '00:21',
          speaker: 'Tim Produk',
          text: 'Sepakat berarti ekspor dokumen dan waktu muat jadi prioritas. Kita jadwalkan uji coba internal dua hari sebelum rilis, nanti aku bagikan jadwalnya hari Senin.'
        }
      ]
    },
    klien: {
      meta: 'CONTOH RINGKASAN · DISKUSI KLIEN',
      title: 'Penyesuaian ruang lingkup halaman onboarding',
      overview:
        'Klien meminta penyederhanaan formulir pendaftaran dari dua tahap menjadi satu layar ringkas. Penyesuaian tampilan disetujui tanpa mengubah jadwal peluncuran yang sudah disepakati.',
      decisions: [
        'Formulir pendaftaran digabung menjadi satu layar dengan validasi langsung.',
        'Salinan teks panduan dikirim klien paling lambat akhir pekan ini.',
        'Jadwal peluncuran tetap sesuai kesepakatan awal.'
      ],
      actions: [
        {
          id: 'k1',
          title: 'Kirim revisi tata letak formulir satu layar untuk ditinjau',
          owner: 'Tim Desain · Target Rabu',
          done: false
        },
        {
          id: 'k2',
          title: 'Konfirmasi daftar kolom wajib bersama pihak klien',
          owner: 'Penanggung Jawab Akun · Target Kamis',
          done: false
        }
      ],
      transcript: [
        {
          time: '00:03',
          speaker: 'Pihak Klien',
          text: 'Dari hasil tinjauan internal, pengguna kami sering berhenti di langkah kedua pendaftaran. Bisakah semua kolom digabung di satu layar saja?'
        },
        {
          time: '00:11',
          speaker: 'Tim Desain',
          text: 'Bisa, selama kolom yang tidak wajib kita pangkas. Revisi tata letak satu layar bisa kami kirim hari Rabu untuk dicek.'
        },
        {
          time: '00:19',
          speaker: 'Penanggung Jawab Akun',
          text: 'Kalau begitu saya konfirmasi daftar kolom wajibnya hari Kamis. Untuk teks panduan apakah bisa dikirim akhir pekan ini agar jadwal peluncuran tidak bergeser?'
        },
        {
          time: '00:24',
          speaker: 'Pihak Klien',
          text: 'Siap, teks panduan kami kirim sebelum Minggu sore dan jadwal peluncuran tetap sesuai rencana awal.'
        }
      ]
    },
    mingguan: {
      meta: 'CONTOH RINGKASAN · SINKRONISASI TIM',
      title: 'Tindak lanjut kendala integrasi kalender',
      overview:
        'Rapat membahas laporan sinkronisasi kalender yang terlambat memperbarui jadwal saat tautan rapat diubah mendadak. Tim sepakat menambah pengecekan ulang lima menit sebelum rapat dimulai.',
      decisions: [
        'Tambahkan pengecekan ulang tautan rapat otomatis sebelum panggilan dimulai.',
        'Tampilkan pesan status yang jelas apabila tautan rapat tidak dapat diakses.'
      ],
      actions: [
        {
          id: 'm1',
          title: 'Implementasikan pengecekan ulang tautan kalender',
          owner: 'Tim Backend · Target Selasa',
          done: false
        },
        {
          id: 'm2',
          title: 'Tulis pesan galat yang menjelaskan langkah perbaikan bagi pengguna',
          owner: 'Tim Produk · Target Rabu',
          done: false
        },
        {
          id: 'm3',
          title: 'Verifikasi ulang kasus perubahan tautan mendadak di lingkungan uji',
          owner: 'Tim QA · Target Kamis',
          done: false
        }
      ],
      transcript: [
        {
          time: '00:01',
          speaker: 'Tim QA',
          text: 'Kemarin ada kasus tautan Google Meet diganti sepuluh menit sebelum rapat, dan sistem masih mencoba membuka tautan yang lama.'
        },
        {
          time: '00:07',
          speaker: 'Tim Backend',
          text: 'Sinkronisasi kalender saat ini jalan tiap tiga puluh menit. Kita bisa tambah pengecekan ulang otomatis lima menit sebelum jadwal mulai, saya kerjakan target Selasa.'
        },
        {
          time: '00:14',
          speaker: 'Tim Produk',
          text: 'Kalau tautannya memang tidak bisa dibuka, pengguna juga perlu lihat pesan status yang jelas. Saya bantu tulis teks pesannya hari Rabu lalu QA bisa uji hari Kamis.'
        }
      ]
    },
    sendiri: {
      meta: 'SIMULASI LOKAL · RINGKASAN TEKS ANDA',
      title: 'Hasil ringkasan dari percakapan yang Anda masukkan',
      overview:
        'Tempel catatan atau potongan percakapan rapat di kotak atas, lalu klik "Susun ringkasan" untuk melihat bagaimana Catatin memisahkan pokok bahasan, keputusan, dan daftar tindak lanjut.',
      decisions: [
        'Gunakan kata seperti "sepakat", "putuskan", atau "prioritas" agar kalimat terdeteksi sebagai keputusan.'
      ],
      actions: [
        {
          id: 's1',
          title: 'Klik "Isi contoh percakapan" lalu klik "Susun ringkasan" untuk mencoba langsung',
          owner: 'Simulasi Browser · Siap dicoba',
          done: false
        }
      ],
      transcript: [
        {
          time: '00:00',
          speaker: 'Panduan',
          text: 'Belum ada transkrip kustom yang diproses. Masukkan teks percakapan Anda di kotak atas.'
        }
      ]
    }
  };

  const SAMPLE_CUSTOM_TRANSCRIPT = [
    'Tim Produk: Kita sepakat rilis versi uji coba Catatin dibuka untuk 20 tim pertama minggu depan.',
    'Tim Desain: Tolong rapikan alur undangan tautan Google Meet sebelum hari Rabu.',
    'Tim Teknis: Kita putuskan audio rapat dihapus otomatis setelah ringkasan selesai kecuali pengguna memilih arsip.',
    'Tim QA: Perlu uji ulang tombol salin ringkasan dan ekspor Markdown di layar ponsel sebelum Kamis.'
  ].join('\n');

  let activeScenarioKey = 'produk';
  let activeViewState = 'ready';
  let activeDocMode = 'summary';

  /* ========================================================================
     2. Mobile Menu Toggle (Escape + outside click + focus return)
     ======================================================================== */
  const menuToggle = document.getElementById('menu-toggle');
  const mobileMenu = document.getElementById('mobile-menu');

  function setMenuOpen(open) {
    if (!menuToggle || !mobileMenu) return;
    menuToggle.setAttribute('aria-expanded', String(open));
    mobileMenu.hidden = !open;
  }

  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener('click', () => {
      const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
      setMenuOpen(!isOpen);
    });

    mobileMenu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setMenuOpen(false));
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
        setMenuOpen(false);
        menuToggle.focus();
      }
    });

    document.addEventListener('click', (event) => {
      if (
        menuToggle.getAttribute('aria-expanded') === 'true' &&
        !mobileMenu.contains(event.target) &&
        !menuToggle.contains(event.target)
      ) {
        setMenuOpen(false);
      }
    });
  }

  /* Focus email input when CTA scrolls to #mulai */
  document.querySelectorAll('[data-focus-target]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const targetId = trigger.getAttribute('data-focus-target');
      const targetEl = targetId ? document.getElementById(targetId) : null;
      if (targetEl) {
        window.setTimeout(() => targetEl.focus({ preventScroll: true }), 350);
      }
    });
  });

  /* ========================================================================
     3. Interactive Summary Tabs, Transcript Comparison, Live Parser & Export
     ======================================================================== */
  const tabButtons = Array.from(document.querySelectorAll('[role="tab"]'));
  const summaryPanel = document.getElementById('panel-ringkasan');
  const customWorkbench = document.getElementById('custom-workbench');
  const summaryMeta = document.getElementById('summary-meta');
  const summaryTitle = document.getElementById('summary-title');
  const summaryOverview = document.getElementById('summary-overview');
  const decisionList = document.getElementById('decision-list');
  const actionList = document.getElementById('action-list');
  const actionProgress = document.getElementById('action-progress');
  const copyBtn = document.getElementById('copy-summary-btn');
  const downloadBtn = document.getElementById('download-summary-btn');
  const copyFeedback = document.getElementById('copy-feedback');

  const docModeButtons = Array.from(document.querySelectorAll('[data-doc-mode]'));
  const docSummaryView = document.getElementById('doc-summary-view');
  const docTranscriptView = document.getElementById('doc-transcript-view');
  const transcriptList = document.getElementById('transcript-list');
  const transcriptSearch = document.getElementById('transcript-search');
  const transcriptCount = document.getElementById('transcript-count');

  const addActionForm = document.getElementById('add-action-form');
  const newActionInput = document.getElementById('new-action-input');
  const newActionRow = document.getElementById('new-action-row');
  const newActionStatus = document.getElementById('new-action-status');

  const customParseForm = document.getElementById('custom-parse-form');
  const customTranscriptInput = document.getElementById('custom-transcript-input');
  const customParseStatus = document.getElementById('custom-parse-status');
  const fillSampleBtn = document.getElementById('fill-sample-transcript');

  const stateChips = Array.from(document.querySelectorAll('[data-view-state]'));
  const stateViews = {
    ready: document.getElementById('state-ready'),
    loading: document.getElementById('state-loading'),
    empty: document.getElementById('state-empty'),
    error: document.getElementById('state-error')
  };

  function updateActionProgress(scenario) {
    if (!actionProgress) return;
    const total = scenario.actions.length;
    const doneCount = scenario.actions.filter((item) => item.done).length;
    actionProgress.textContent = `${doneCount} dari ${total} selesai`;
  }

  function renderTranscript(scenario, query = '') {
    if (!transcriptList || !transcriptCount) return;
    const normalized = query.trim().toLowerCase();
    const items = scenario.transcript.filter((entry) => {
      if (!normalized) return true;
      return (
        entry.text.toLowerCase().includes(normalized) ||
        entry.speaker.toLowerCase().includes(normalized)
      );
    });

    transcriptList.innerHTML = '';
    if (items.length === 0) {
      const li = document.createElement('li');
      li.className = 'transcript-entry';
      li.innerHTML = '<span class="transcript-time">00:00</span><span class="transcript-speaker">Pencarian</span><p class="body-md soft-ink"></p>';
      li.querySelector('p').textContent = `Tidak ada baris transkrip yang cocok dengan "${query.trim()}".`;
      transcriptList.appendChild(li);
      transcriptCount.textContent = `0 dari ${scenario.transcript.length} baris`;
      return;
    }

    items.forEach((entry) => {
      const li = document.createElement('li');
      li.className = 'transcript-entry';

      const timeEl = document.createElement('span');
      timeEl.className = 'transcript-time';
      timeEl.textContent = entry.time;

      const speakerEl = document.createElement('span');
      speakerEl.className = 'transcript-speaker';
      speakerEl.textContent = entry.speaker;

      const textEl = document.createElement('p');
      textEl.className = 'body-md';
      textEl.textContent = entry.text;

      li.append(timeEl, speakerEl, textEl);
      transcriptList.appendChild(li);
    });

    transcriptCount.textContent = `${items.length} dari ${scenario.transcript.length} baris`;
  }

  function renderScenario(key) {
    const scenario = SCENARIOS[key];
    if (!scenario) return;
    activeScenarioKey = key;

    if (customWorkbench) {
      customWorkbench.hidden = key !== 'sendiri';
    }

    if (summaryMeta) summaryMeta.textContent = scenario.meta;
    if (summaryTitle) summaryTitle.textContent = scenario.title;
    if (summaryOverview) summaryOverview.textContent = scenario.overview;
    if (copyFeedback) copyFeedback.textContent = '';
    if (newActionStatus) newActionStatus.textContent = '';

    if (decisionList) {
      decisionList.innerHTML = '';
      scenario.decisions.forEach((text) => {
        const li = document.createElement('li');
        li.innerHTML = `
          <svg class="icon" viewBox="0 0 20 20" aria-hidden="true">
            <path d="M4 10.5l4 4 8-9" />
          </svg>
          <span class="body-md"></span>
        `;
        li.querySelector('span').textContent = text;
        decisionList.appendChild(li);
      });
    }

    if (actionList) {
      actionList.innerHTML = '';
      scenario.actions.forEach((item) => {
        const li = document.createElement('li');
        li.className = `action-item${item.done ? ' is-done' : ''}`;

        const checkboxId = `action-${item.id}`;
        const label = document.createElement('label');
        label.className = 'action-label';
        label.setAttribute('for', checkboxId);

        const input = document.createElement('input');
        input.type = 'checkbox';
        input.id = checkboxId;
        input.className = 'action-checkbox';
        input.checked = item.done;

        input.addEventListener('change', () => {
          item.done = input.checked;
          li.classList.toggle('is-done', item.done);
          updateActionProgress(scenario);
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
        li.appendChild(label);
        actionList.appendChild(li);
      });
    }

    updateActionProgress(scenario);
    renderTranscript(scenario, transcriptSearch ? transcriptSearch.value : '');
  }

  function setDocMode(mode) {
    activeDocMode = mode;
    if (docSummaryView) docSummaryView.hidden = mode !== 'summary';
    if (docTranscriptView) docTranscriptView.hidden = mode !== 'transcript';
    docModeButtons.forEach((btn) => {
      const active = btn.getAttribute('data-doc-mode') === mode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  function setViewState(stateName) {
    if (!stateViews[stateName]) return;
    activeViewState = stateName;
    Object.entries(stateViews).forEach(([key, el]) => {
      if (el) el.hidden = key !== stateName;
    });
    stateChips.forEach((chip) => {
      const isActive = chip.getAttribute('data-view-state') === stateName;
      chip.classList.toggle('is-active', isActive);
      chip.setAttribute('aria-pressed', String(isActive));
    });
  }

  function activateTab(tab) {
    const scenarioKey = tab.getAttribute('data-scenario');
    if (!scenarioKey) return;

    tabButtons.forEach((btn) => {
      const selected = btn === tab;
      btn.setAttribute('aria-selected', String(selected));
      btn.tabIndex = selected ? 0 : -1;
    });

    if (summaryPanel) {
      summaryPanel.setAttribute('aria-labelledby', tab.id);
    }

    if (transcriptSearch) transcriptSearch.value = '';
    renderScenario(scenarioKey);
    if (activeViewState !== 'ready') {
      setViewState('ready');
    }
  }

  tabButtons.forEach((tab, index) => {
    tab.addEventListener('click', () => activateTab(tab));

    tab.addEventListener('keydown', (event) => {
      let nextIndex = null;
      if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabButtons.length;
      if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabButtons.length) % tabButtons.length;
      if (event.key === 'Home') nextIndex = 0;
      if (event.key === 'End') nextIndex = tabButtons.length - 1;

      if (nextIndex !== null) {
        event.preventDefault();
        tabButtons[nextIndex].focus();
        activateTab(tabButtons[nextIndex]);
      }
    });
  });

  docModeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.getAttribute('data-doc-mode');
      if (mode) {
        setDocMode(mode);
        if (activeViewState !== 'ready') setViewState('ready');
      }
    });
  });

  if (transcriptSearch) {
    transcriptSearch.addEventListener('input', () => {
      renderTranscript(SCENARIOS[activeScenarioKey], transcriptSearch.value);
    });
  }

  stateChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const nextState = chip.getAttribute('data-view-state');
      if (nextState) setViewState(nextState);
    });
  });

  document.querySelectorAll('[data-restore-state]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-restore-state') || 'ready';
      setViewState(target);
    });
  });

  /* Add new action item to active scenario */
  if (addActionForm && newActionInput && newActionRow && newActionStatus) {
    addActionForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const text = newActionInput.value.trim();
      if (!text) {
        newActionRow.classList.add('is-invalid');
        newActionStatus.textContent = 'Tulis isi tindak lanjut terlebih dahulu.';
        newActionInput.focus();
        return;
      }

      newActionRow.classList.remove('is-invalid');
      const scenario = SCENARIOS[activeScenarioKey];
      scenario.actions.push({
        id: `custom-${Date.now()}`,
        title: text,
        owner: 'Ditambahkan manual',
        done: false
      });
      newActionInput.value = '';
      renderScenario(activeScenarioKey);
      newActionStatus.textContent = 'Tindak lanjut baru ditambahkan ke daftar.';
    });

    newActionInput.addEventListener('input', () => {
      if (newActionRow.classList.contains('is-invalid')) {
        newActionRow.classList.remove('is-invalid');
        newActionStatus.textContent = '';
      }
    });
  }

  /* Custom transcript local parser */
  function parseCustomTranscript(rawText) {
    const lines = rawText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const transcript = [];
    const decisions = [];
    const actions = [];
    const decisionPattern = /(sepakat|putuskan|setuju|prioritas|fokus|tetap|ditunda|dihapus|dibuka)/i;
    const actionPattern = /(tolong|perlu|siapkan|rapikan|kirim|uji|buat|cek|konfirmasi|sebelum|target)/i;

    lines.forEach((line, idx) => {
      const colonIdx = line.indexOf(':');
      let speaker = 'Peserta';
      let content = line;
      if (colonIdx > 0 && colonIdx < 28) {
        speaker = line.slice(0, colonIdx).trim();
        content = line.slice(colonIdx + 1).trim();
      }
      const minutes = String(idx * 2).padStart(2, '0');
      transcript.push({ time: `00:${minutes}`, speaker, text: content });

      if (decisionPattern.test(content)) {
        decisions.push(content);
      }
      if (actionPattern.test(content)) {
        actions.push({
          id: `parsed-${idx}-${Date.now()}`,
          title: content,
          owner: `${speaker} · Terdeteksi dari teks`,
          done: false
        });
      }
    });

    if (decisions.length === 0 && transcript.length > 0) {
      decisions.push(transcript[0].text);
    }
    if (actions.length === 0 && transcript.length > 0) {
      const last = transcript[transcript.length - 1];
      actions.push({
        id: `parsed-fallback-${Date.now()}`,
        title: last.text,
        owner: `${last.speaker} · Tindak lanjut`,
        done: false
      });
    }

    const overview = `Ringkasan lokal dari ${lines.length} baris percakapan: ditemukan ${decisions.length} poin keputusan dan ${actions.length} butir tindak lanjut yang siap dibagikan.`;

    return {
      meta: 'SIMULASI LOKAL · HASIL RINGKASAN ANDA',
      title: 'Ringkasan percakapan kustom',
      overview,
      decisions,
      actions,
      transcript
    };
  }

  if (fillSampleBtn && customTranscriptInput) {
    fillSampleBtn.addEventListener('click', () => {
      customTranscriptInput.value = SAMPLE_CUSTOM_TRANSCRIPT;
      if (customParseStatus) {
        customParseStatus.textContent = 'Contoh percakapan dimuat. Klik "Susun ringkasan" untuk melihat hasilnya.';
      }
      customTranscriptInput.focus();
    });
  }

  if (customParseForm && customTranscriptInput && customParseStatus) {
    customParseForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const raw = customTranscriptInput.value.trim();
      if (!raw) {
        customParseStatus.textContent = 'Masukkan minimal satu baris teks percakapan rapat terlebih dahulu.';
        customTranscriptInput.focus();
        return;
      }

      customParseStatus.textContent = 'Menyusun ringkasan di server...';
      try {
        const res = await fetch('/api/summarize-preview', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ rawText: raw })
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          throw new Error(data.error || 'Gagal menyusun ringkasan.');
        }
        const s = data.summary;
        SCENARIOS.sendiri = {
          meta: s.source === 'gemini' ? 'RINGKASAN AI GEMINI · TEKS ANDA' : 'RINGKASAN OTOMATIS SERVER · TEKS ANDA',
          title: s.title,
          overview: s.overview,
          decisions: s.decisions,
          actions: s.actions.map((a, i) => ({
            id: `srv-${i}-${Date.now()}`,
            title: a.title,
            owner: a.owner,
            done: false
          })),
          transcript: s.transcript
        };
        customParseStatus.textContent =
          s.source === 'gemini'
            ? 'Ringkasan AI berhasil disusun dari teks Anda.'
            : 'Ringkasan berhasil disusun oleh server dari teks Anda.';
      } catch {
        SCENARIOS.sendiri = parseCustomTranscript(raw);
        customParseStatus.textContent = 'Ringkasan lokal berhasil disusun dari teks Anda.';
      }

      renderScenario('sendiri');
      setViewState('ready');
      setDocMode('summary');
    });
  }

  /* Format summary for Copy & Markdown Download */
  function buildMarkdownSummary(scenario) {
    return [
      `# ${scenario.title}`,
      '',
      '## Ringkasan Singkat',
      scenario.overview,
      '',
      '## Keputusan Rapat',
      ...scenario.decisions.map((d) => `- ${d}`),
      '',
      '## Daftar Tindak Lanjut',
      ...scenario.actions.map((a) => `- [${a.done ? 'x' : ' '}] ${a.title} (${a.owner})`)
    ].join('\n');
  }

  if (copyBtn && copyFeedback) {
    copyBtn.addEventListener('click', async () => {
      const text = buildMarkdownSummary(SCENARIOS[activeScenarioKey]);
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(text);
        }
        copyFeedback.textContent = 'Ringkasan disalin ke papan klip.';
      } catch {
        copyFeedback.textContent = 'Ringkasan siap disalin secara manual.';
      }
    });
  }

  if (downloadBtn && copyFeedback) {
    downloadBtn.addEventListener('click', () => {
      const scenario = SCENARIOS[activeScenarioKey];
      const md = buildMarkdownSummary(scenario);
      const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `catatin-${activeScenarioKey}.md`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      copyFeedback.textContent = `Berkas catatin-${activeScenarioKey}.md diunduh.`;
    });
  }

  renderScenario(activeScenarioKey);

  /* ========================================================================
     4. Section 03: Meeting Preference Panel (Selects + Stepper + Prefill)
     ======================================================================== */
  const setupForm = document.getElementById('setup-form');
  const prefPlatform = document.getElementById('pref-platform');
  const prefDistribution = document.getElementById('pref-distribution');
  const prefAudio = document.getElementById('pref-audio');
  const stepperDec = document.getElementById('stepper-dec');
  const stepperInc = document.getElementById('stepper-inc');
  const stepperValue = document.getElementById('stepper-value');
  const prefSeatDisplay = document.getElementById('pref-seat-display');
  const sumPlatform = document.getElementById('sum-platform');
  const sumDistribution = document.getElementById('sum-distribution');
  const sumAudio = document.getElementById('sum-audio');
  const waitlistPrefNote = document.getElementById('waitlist-pref-note');

  let teamSize = 5;
  let savedPrefs = null;

  function syncPreferencesUI() {
    if (stepperValue) stepperValue.textContent = String(teamSize);
    if (prefSeatDisplay) prefSeatDisplay.textContent = `${teamSize} orang`;
    if (stepperDec) stepperDec.disabled = teamSize <= 1;
    if (stepperInc) stepperInc.disabled = teamSize >= 50;
    if (sumPlatform && prefPlatform) sumPlatform.textContent = prefPlatform.value;
    if (sumDistribution && prefDistribution) sumDistribution.textContent = prefDistribution.value;
    if (sumAudio && prefAudio) sumAudio.textContent = prefAudio.value;
  }

  if (prefPlatform) prefPlatform.addEventListener('change', syncPreferencesUI);
  if (prefDistribution) prefDistribution.addEventListener('change', syncPreferencesUI);
  if (prefAudio) prefAudio.addEventListener('change', syncPreferencesUI);

  if (stepperDec) {
    stepperDec.addEventListener('click', () => {
      if (teamSize > 1) {
        teamSize -= 1;
        syncPreferencesUI();
      }
    });
  }

  if (stepperInc) {
    stepperInc.addEventListener('click', () => {
      if (teamSize < 50) {
        teamSize += 1;
        syncPreferencesUI();
      }
    });
  }

  if (setupForm) {
    setupForm.addEventListener('submit', (event) => {
      event.preventDefault();
      savedPrefs = {
        platform: prefPlatform ? prefPlatform.value : 'Google Meet',
        distribution: prefDistribution ? prefDistribution.value : 'Hanya pengundang',
        audio: prefAudio ? prefAudio.value : 'Hapus otomatis setelah ringkasan jadi',
        teamSize
      };

      if (waitlistPrefNote) {
        waitlistPrefNote.textContent = `Preferensi tersimpan: ${savedPrefs.platform}, tim ${savedPrefs.teamSize} orang, penerima "${savedPrefs.distribution}". Masukkan email kerja Anda di bawah untuk menyelesaikan permintaan akses awal.`;
      }

      const footerEl = document.getElementById('mulai');
      const emailEl = document.getElementById('email-akses');
      if (footerEl) footerEl.scrollIntoView({ behavior: 'smooth' });
      if (emailEl) window.setTimeout(() => emailEl.focus({ preventScroll: true }), 400);
    });
  }

  syncPreferencesUI();

  /* ========================================================================
     5. Accordion (Arrow keys + Home/End + accessible toggle)
     ======================================================================== */
  const accordionTriggers = Array.from(document.querySelectorAll('.accordion-trigger'));

  function toggleAccordion(trigger) {
    const expanded = trigger.getAttribute('aria-expanded') === 'true';
    const panelId = trigger.getAttribute('aria-controls');
    const panel = panelId ? document.getElementById(panelId) : null;
    trigger.setAttribute('aria-expanded', String(!expanded));
    if (panel) panel.hidden = expanded;
  }

  accordionTriggers.forEach((trigger, index) => {
    trigger.addEventListener('click', () => toggleAccordion(trigger));

    trigger.addEventListener('keydown', (event) => {
      let targetIndex = null;
      if (event.key === 'ArrowDown') targetIndex = (index + 1) % accordionTriggers.length;
      if (event.key === 'ArrowUp') targetIndex = (index - 1 + accordionTriggers.length) % accordionTriggers.length;
      if (event.key === 'Home') targetIndex = 0;
      if (event.key === 'End') targetIndex = accordionTriggers.length - 1;

      if (targetIndex !== null) {
        event.preventDefault();
        accordionTriggers[targetIndex].focus();
      }
    });
  });

  /* ========================================================================
     6. Waitlist Form Validation (R-26, R-39, non-color-only feedback)
     ======================================================================== */
  const waitlistForm = document.getElementById('waitlist-form');
  const emailInput = document.getElementById('email-akses');
  const passwordInput = document.getElementById('password-akses');
  const emailRow = document.getElementById('email-row');
  const passwordRow = document.getElementById('password-row');
  const emailStatus = document.getElementById('email-status');
  const workspaceLaunchWrap = document.getElementById('workspace-launch-wrap');
  const navWorkspaceLink = document.getElementById('nav-workspace-link');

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

  /* Check if user already has an active session */
  fetch('/api/me')
    .then((r) => (r.ok ? r.json() : null))
    .then((data) => {
      if (data && data.authenticated && data.user) {
        if (navWorkspaceLink) navWorkspaceLink.textContent = 'Buka Ruang Kerja';
        if (workspaceLaunchWrap) workspaceLaunchWrap.hidden = false;
      }
    })
    .catch(() => {});

  if (waitlistForm && emailInput && passwordInput && emailRow && passwordRow && emailStatus) {
    const submitBtn = waitlistForm.querySelector('button[type="submit"]');

    waitlistForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const email = emailInput.value.trim();
      const password = passwordInput.value;
      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (!email) {
        emailRow.classList.add('is-invalid');
        emailInput.setAttribute('aria-invalid', 'true');
        emailStatus.className = 'form-status body-sm is-error';
        emailStatus.textContent = 'Isi alamat email terlebih dahulu sebelum mendaftar.';
        emailInput.focus();
        return;
      }

      if (!emailPattern.test(email)) {
        emailRow.classList.add('is-invalid');
        emailInput.setAttribute('aria-invalid', 'true');
        emailStatus.className = 'form-status body-sm is-error';
        emailStatus.textContent = 'Format email belum sesuai. Gunakan format seperti nama@perusahaan.com.';
        emailInput.focus();
        return;
      }

      emailRow.classList.remove('is-invalid');
      emailInput.removeAttribute('aria-invalid');

      if (password.length < 8) {
        passwordRow.classList.add('is-invalid');
        passwordInput.setAttribute('aria-invalid', 'true');
        emailStatus.className = 'form-status body-sm is-error';
        emailStatus.textContent = 'Kata sandi minimal 8 karakter agar akun Anda aman.';
        passwordInput.focus();
        return;
      }

      passwordRow.classList.remove('is-invalid');
      passwordInput.removeAttribute('aria-invalid');
      emailStatus.className = 'form-status body-sm';
      emailStatus.textContent = 'Membuat akun aman dan menyiapkan ruang kerja Anda...';
      if (submitBtn) submitBtn.disabled = true;

      try {
        const payload = {
          email,
          password,
          platform: savedPrefs ? savedPrefs.platform : (prefPlatform ? prefPlatform.value : 'Google Meet'),
          distribution: savedPrefs ? savedPrefs.distribution : (prefDistribution ? prefDistribution.value : 'Hanya pengundang'),
          audioPolicy: savedPrefs ? savedPrefs.audio : (prefAudio ? prefAudio.value : 'Hapus otomatis setelah ringkasan jadi'),
          teamSize: savedPrefs ? savedPrefs.teamSize : teamSize
        };

        const response = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await response.json();

        if (!response.ok || !data.ok) {
          throw new Error(data.error || 'Gagal membuat akun.');
        }

        emailStatus.className = 'form-status body-sm is-success';
        emailStatus.textContent = `Akun aktif untuk ${data.user.email} (Platform: ${data.user.platform}, ${data.user.team_size} orang). Ruang kerja Catatin Anda sudah siap dibuka.`;
        emailInput.value = '';
        passwordInput.value = '';
        if (workspaceLaunchWrap) workspaceLaunchWrap.hidden = false;
        if (navWorkspaceLink) navWorkspaceLink.textContent = 'Buka Ruang Kerja';
      } catch (err) {
        emailRow.classList.add('is-invalid');
        emailStatus.className = 'form-status body-sm is-error';
        emailStatus.textContent = err.message || 'Gagal terhubung ke server Catatin. Coba beberapa saat lagi.';
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });

    emailInput.addEventListener('input', () => {
      if (emailRow.classList.contains('is-invalid')) {
        emailRow.classList.remove('is-invalid');
        emailInput.removeAttribute('aria-invalid');
        emailStatus.textContent = '';
      }
    });

    passwordInput.addEventListener('input', () => {
      if (passwordRow.classList.contains('is-invalid')) {
        passwordRow.classList.remove('is-invalid');
        passwordInput.removeAttribute('aria-invalid');
        emailStatus.textContent = '';
      }
    });
  }

  /* ========================================================================
     7. Legal Dialogs (native <dialog> with Escape & backdrop close)
     ======================================================================== */
  document.querySelectorAll('[data-open-dialog]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-open-dialog');
      const dialog = id ? document.getElementById(id) : null;
      if (dialog && typeof dialog.showModal === 'function') {
        dialog.showModal();
      }
    });
  });

  document.querySelectorAll('.legal-dialog').forEach((dialog) => {
    const closeBtn = dialog.querySelector('[data-close-dialog]');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => dialog.close());
    }
    dialog.addEventListener('click', (event) => {
      const rect = dialog.getBoundingClientRect();
      const clickedOutside =
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom;
      if (clickedOutside) dialog.close();
    });
  });

  /* ========================================================================
     8. Scroll-driven Marquee Drift (disabled under prefers-reduced-motion)
     ======================================================================== */
  const marqueeTrack = document.getElementById('marquee-track');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  if (marqueeTrack && !reducedMotion.matches) {
    let ticking = false;
    const updateMarquee = () => {
      const rect = marqueeTrack.getBoundingClientRect();
      const progress = (window.innerHeight - rect.top) / (window.innerHeight + rect.height);
      const clamped = Math.max(0, Math.min(1, progress));
      const shift = -clamped * 180;
      marqueeTrack.style.transform = `translate3d(${shift}px, 0, 0)`;
      ticking = false;
    };

    window.addEventListener(
      'scroll',
      () => {
        if (!ticking) {
          ticking = true;
          window.requestAnimationFrame(updateMarquee);
        }
      },
      { passive: true }
    );
    updateMarquee();
  }
})();
