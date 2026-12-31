/**
 * N.A.N.A Dashboard Application Controller
 * Mengatur Landing Page, Consent Modal wajib, Dashboard 3 Tab (Analitik Multi-Periode,
 * Pengaturan dengan Unsaved Guard & Floating Save Bar, Live Preview Discord autentik, dan Privasi/CSV).
 */
(function initNanaApp() {
  const { API, Utils, Charts, CONFIG } = window.NANA;

  // State aplikasi terpusat
  const state = {
    session: null,
    profile: null,
    userSettings: null,
    pendingExistingUser: null,
    voiceSessions: [],

    activeTab: 'analytics',
    analyticsRange: '7d', // '7d' | '30d' | '90d' | '1y' | 'all'
    historyServerFilter: 'all',
    historyVisibleLimit: CONFIG.HISTORY_PAGE_SIZE,

    selectedPersona: CONFIG.DEFAULT_USER_SETTINGS.ai_persona,
    previewMode: 'reminder', // 'reminder' | 'silent'
    previewStage: 1, // 1 | 2 | 3
    selectedSilentId: 'self_unmute',

    isSettingsDirty: false,
    isIntervalValid: true,
    isSavingSettings: false,
    pendingNavigationAction: null, // fungsi tujuan saat diblokir unsaved guard

    liveTimerId: null,
    loadedDiscordId: null,
    isConsentModalOpen: false,
    isWithdrawModalOpen: false,
    isUnsavedModalOpen: false,
    isTzDropdownOpen: false,
  };

  // Referensi elemen DOM
  const els = {
    loadingView: document.getElementById('loading-view'),
    loadingText: document.getElementById('loading-text'),

    landingView: document.getElementById('landing-view'),
    loginError: document.getElementById('login-error'),
    loginButtons: document.querySelectorAll('[data-discord-login]'),
    faqItems: document.querySelectorAll('.faq-item'),
    retentionTexts: document.querySelectorAll('[data-retention-text]'),

    // Consent Modal
    consentModal: document.getElementById('consent-modal'),
    consentModalVersion: document.getElementById('consent-modal-version'),
    consentUserName: document.getElementById('consent-user-name'),
    consentUserId: document.getElementById('consent-user-id'),
    consentCheckAge: document.getElementById('consent-check-age'),
    consentCheckAgree: document.getElementById('consent-check-agree'),
    consentError: document.getElementById('consent-error'),
    btnConsentDecline: document.getElementById('btn-consent-decline'),
    btnConsentAccept: document.getElementById('btn-consent-accept'),
    consentAcceptSpinner: document.getElementById('consent-accept-spinner'),
    consentAcceptText: document.getElementById('consent-accept-text'),

    // Withdraw Confirmation Modal
    withdrawModal: document.getElementById('withdraw-modal'),
    withdrawError: document.getElementById('withdraw-error'),
    btnOpenWithdrawModal: document.getElementById('btn-open-withdraw-modal'),
    btnWithdrawCancel: document.getElementById('btn-withdraw-cancel'),
    btnWithdrawConfirm: document.getElementById('btn-withdraw-confirm'),
    withdrawConfirmSpinner: document.getElementById('withdraw-confirm-spinner'),
    withdrawConfirmText: document.getElementById('withdraw-confirm-text'),

    // Unsaved Changes Guard Modal & Floating Save Bar
    unsavedModal: document.getElementById('unsaved-modal'),
    btnUnsavedSaveContinue: document.getElementById('btn-unsaved-save-continue'),
    btnUnsavedStay: document.getElementById('btn-unsaved-stay'),
    btnUnsavedDiscard: document.getElementById('btn-unsaved-discard'),
    navUnsavedDot: document.getElementById('nav-unsaved-dot'),
    settingsDirtyBadge: document.getElementById('settings-dirty-badge'),
    floatingSaveBar: document.getElementById('floating-save-bar'),
    floatingSaveCard: document.getElementById('floating-save-card'),
    floatingSaveDot: document.getElementById('floating-save-dot'),
    floatingSaveStatusText: document.getElementById('floating-save-status-text'),
    btnFloatingReset: document.getElementById('btn-floating-reset'),
    btnFloatingSave: document.getElementById('btn-floating-save'),
    btnFloatingSpinner: document.getElementById('btn-floating-spinner'),
    btnFloatingSaveText: document.getElementById('btn-floating-save-text'),

    // Dashboard Shell & Tabs
    dashboardView: document.getElementById('dashboard-view'),
    dashboardError: document.getElementById('dashboard-error'),
    dashboardErrorText: document.getElementById('dashboard-error-text'),
    tabButtons: document.querySelectorAll('[data-tab-target]'),
    tabPanels: {
      analytics: document.getElementById('tab-panel-analytics'),
      settings: document.getElementById('tab-panel-settings'),
      privacy: document.getElementById('tab-panel-privacy'),
    },

    // Header Profile
    btnCopyDiscordId: document.getElementById('btn-copy-discord-id'),
    userAvatar: document.getElementById('user-avatar'),
    userAvatarFallback: document.getElementById('user-avatar-fallback'),
    userName: document.getElementById('user-name'),
    userDiscordId: document.getElementById('user-discord-id'),
    greetingName: document.getElementById('greeting-name'),
    liveVcIndicator: document.getElementById('live-vc-indicator'),
    btnLogout: document.getElementById('btn-logout'),

    // Tab 1: Range Filter, Stats, Health Insights, Charts, Table
    rangeButtons: document.querySelectorAll('[data-range]'),
    statTotalSessions: document.getElementById('stat-total-sessions'),
    statActiveDays: document.getElementById('stat-active-days'),
    statTotalDuration: document.getElementById('stat-total-duration'),
    statDailyAvg: document.getElementById('stat-daily-avg'),
    statAvgDuration: document.getElementById('stat-avg-duration'),
    statLongestSession: document.getElementById('stat-longest-session'),
    statReminderStatus: document.getElementById('stat-reminder-status'),
    statReminderMode: document.getElementById('stat-reminder-mode'),
    statReminderIconWrap: document.getElementById('stat-reminder-icon-wrap'),

    insightPeakHour: document.getElementById('insight-peak-hour'),
    insightBusiestDay: document.getElementById('insight-busiest-day'),
    insightOverR1: document.getElementById('insight-over-r1'),
    insightLateNight: document.getElementById('insight-late-night'),

    trendChartTitle: document.getElementById('trend-chart-title'),
    analyticsWeeklyTz: document.getElementById('analytics-weekly-tz'),
    analyticsHistoryTz: document.getElementById('analytics-history-tz'),
    weeklyTotalBadge: document.getElementById('weekly-total-badge'),
    chartWeeklyCanvas: document.getElementById('chart-weekly-duration'),
    chartServerCanvas: document.getElementById('chart-server-distribution'),
    chartHourlyCanvas: document.getElementById('chart-hourly-activity'),
    serverChartEmpty: document.getElementById('server-chart-empty'),
    serverChartContent: document.getElementById('server-chart-content'),
    topServersList: document.getElementById('top-servers-list'),

    historyServerFilter: document.getElementById('history-server-filter'),
    btnRefreshSessions: document.getElementById('btn-refresh-sessions'),
    refreshIcon: document.getElementById('refresh-icon'),
    sessionsTableBody: document.getElementById('sessions-table-body'),
    sessionsPagination: document.getElementById('sessions-pagination'),
    sessionsCountLabel: document.getElementById('sessions-count-label'),
    btnLoadMoreSessions: document.getElementById('btn-load-more-sessions'),
    sessionsEmpty: document.getElementById('sessions-empty'),

    // Tab 2: Settings Form
    settingsSystemNote: document.getElementById('settings-system-note'),
    btnDismissSystemNote: document.getElementById('btn-dismiss-system-note'),
    settingsForm: document.getElementById('settings-form'),
    toggleIsActive: document.getElementById('toggle-is-active'),
    selectTimezone: document.getElementById('select-timezone'),
    timezoneAbbrBadge: document.getElementById('timezone-abbr-badge'),
    tzDropdown: document.getElementById('tz-dropdown'),
    tzDropdownTrigger: document.getElementById('tz-dropdown-trigger'),
    tzDropdownMenu: document.getElementById('tz-dropdown-menu'),
    tzTriggerAbbr: document.getElementById('tz-trigger-abbr'),
    tzTriggerName: document.getElementById('tz-trigger-name'),
    tzTriggerMeta: document.getElementById('tz-trigger-meta'),
    tzOptionButtons: document.querySelectorAll('[data-tz-option]'),
    tzClockLabels: document.querySelectorAll('[data-tz-clock]'),
    presetButtons: document.querySelectorAll('[data-preset]'),
    intervalsWrapper: document.getElementById('intervals-wrapper'),
    inputR1: document.getElementById('input-reminder-1'),
    inputR2: document.getElementById('input-reminder-2'),
    inputR3: document.getElementById('input-reminder-3'),
    previewR1: document.getElementById('preview-r1'),
    previewR2: document.getElementById('preview-r2'),
    previewR3: document.getElementById('preview-r3'),
    intervalTimelinePreview: document.getElementById('interval-timeline-preview'),
    intervalValidationError: document.getElementById('interval-validation-error'),
    intervalValidationErrorText: document.getElementById('interval-validation-error-text'),

    messageModeWrapper: document.getElementById('message-mode-wrapper'),
    toggleAiReminder: document.getElementById('toggle-ai-reminder'),
    aiPersonaSection: document.getElementById('ai-persona-section'),
    personaCards: document.querySelectorAll('[data-persona]'),
    customMessagesSection: document.getElementById('custom-messages-section'),
    inputCustomMsg1: document.getElementById('input-custom-msg-1'),
    inputCustomMsg2: document.getElementById('input-custom-msg-2'),
    inputCustomMsg3: document.getElementById('input-custom-msg-3'),

    vcNotifyWrapper: document.getElementById('vc-notify-wrapper'),
    vcNotifyInactiveNote: document.getElementById('vc-notify-inactive-note'),
    toggleNotifyVcActivity: document.getElementById('toggle-notify-vc-activity'),
    toggleNotifyScreenShare: document.getElementById('toggle-notify-screen-share'),
    toggleNotifyCamera: document.getElementById('toggle-notify-camera'),
    toggleNotifyMute: document.getElementById('toggle-notify-mute'),
    toggleNotifyDeafen: document.getElementById('toggle-notify-deafen'),

    formValidationError: document.getElementById('form-validation-error'),
    btnSaveSettings: document.getElementById('btn-save-settings'),
    btnSaveSpinner: document.getElementById('btn-save-spinner'),
    btnSaveText: document.getElementById('btn-save-text'),

    // Tab 2: Live Preview Discord
    previewModeBadge: document.getElementById('preview-mode-badge'),
    previewModeButtons: document.querySelectorAll('[data-preview-mode]'),
    previewStageBar: document.getElementById('preview-stage-bar'),
    previewStageButtons: document.querySelectorAll('[data-preview-stage]'),
    previewSilentPicker: document.getElementById('preview-silent-picker'),
    previewDiscordTime: document.getElementById('preview-discord-time'),
    previewSilentBell: document.getElementById('preview-silent-bell'),
    previewPlainMessage: document.getElementById('preview-plain-message'),
    previewEmbedBox: document.getElementById('preview-embed-box'),
    previewEmbedTitle: document.getElementById('preview-embed-title'),
    previewEmbedDesc: document.getElementById('preview-embed-desc'),
    previewEmbedThumb: document.getElementById('preview-embed-thumb'),
    previewEmbedThumbImg: document.getElementById('preview-embed-thumb-img'),
    previewEmbedThumbFallback: document.getElementById('preview-embed-thumb-fallback'),
    previewEmbedFooter: document.getElementById('preview-embed-footer'),
    previewCaption: document.getElementById('preview-caption'),

    // Tab 3: Privacy & Export
    privacyConsentStatus: document.getElementById('privacy-consent-status'),
    privacyConsentVersion: document.getElementById('privacy-consent-version'),
    privacyConsentedAt: document.getElementById('privacy-consented-at'),
    privacyRetention: document.getElementById('privacy-retention'),
    btnExportCsv: document.getElementById('btn-export-csv'),

    toastContainer: document.getElementById('toast-container'),
  };

  /* =========================================================
     Helpers: Active User Timezone, Views, Tabs, Modals, Toast
     ========================================================= */

  function getActiveTimezone() {
    return Utils.resolveTimezone(state.userSettings?.timezone);
  }

  function showView(viewName) {
    els.loadingView.classList.toggle('hidden', viewName !== 'loading');
    els.landingView.classList.toggle('hidden', viewName !== 'landing');
    els.dashboardView.classList.toggle('hidden', viewName !== 'dashboard');

    if (viewName === 'landing' && window.NANA?.Reveal) {
      window.NANA.Reveal.refresh();
    }
  }

  function setActiveTab(tabName, bypassGuard = false) {
    if (!els.tabPanels[tabName]) return;
    if (tabName === state.activeTab) return;

    closeTimezoneDropdown();

    // Blokir perpindahan tab jika ada perubahan belum disimpan di Pengaturan Reminder
    if (!bypassGuard && state.activeTab === 'settings' && state.isSettingsDirty) {
      openUnsavedModal(() => setActiveTab(tabName, true));
      return;
    }

    state.activeTab = tabName;

    els.tabButtons.forEach((btn) => {
      const isActive = btn.dataset.tabTarget === tabName;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-selected', String(isActive));
    });

    Object.entries(els.tabPanels).forEach(([key, panel]) => {
      panel.classList.toggle('hidden', key !== tabName);
    });

    updateFloatingSaveBarVisibility();

    if (tabName === 'analytics') {
      requestAnimationFrame(() => Charts.resizeAll());
    } else if (tabName === 'settings') {
      renderDiscordLivePreview();
    }
  }

  function openConsentModal(profile, existingUser) {
    state.pendingExistingUser = existingUser || null;
    state.isConsentModalOpen = true;

    els.consentModalVersion.textContent = CONFIG.CONSENT_VERSION;
    els.consentUserName.textContent = profile.displayName;
    els.consentUserId.textContent = profile.discordId ? `(${profile.discordId})` : '';
    els.consentCheckAge.checked = false;
    els.consentCheckAgree.checked = false;
    els.btnConsentAccept.disabled = true;
    els.consentError.classList.add('hidden');
    els.consentError.textContent = '';

    els.loadingView.classList.add('hidden');
    els.dashboardView.classList.add('hidden');
    els.landingView.classList.add('hidden');
    els.consentModal.classList.remove('hidden');
  }

  function closeConsentModal() {
    state.isConsentModalOpen = false;
    els.consentModal.classList.add('hidden');
  }

  function openWithdrawModal() {
    state.isWithdrawModalOpen = true;
    els.withdrawError.classList.add('hidden');
    els.withdrawError.textContent = '';
    els.withdrawModal.classList.remove('hidden');
  }

  function closeWithdrawModal() {
    state.isWithdrawModalOpen = false;
    els.withdrawModal.classList.add('hidden');
  }

  function openUnsavedModal(onContinue) {
    state.pendingNavigationAction = onContinue;
    state.isUnsavedModalOpen = true;
    syncSaveButtonsDisabledState();
    els.unsavedModal.classList.remove('hidden');

    // Beri efek getar lembut pada sticky save bar
    els.floatingSaveCard.classList.remove('shake-attention');
    void els.floatingSaveCard.offsetWidth;
    els.floatingSaveCard.classList.add('shake-attention');
  }

  function closeUnsavedModal() {
    state.isUnsavedModalOpen = false;
    state.pendingNavigationAction = null;
    els.unsavedModal.classList.add('hidden');
  }

  function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    const isSuccess = type === 'success';
    const isError = type === 'error';

    const colorClass = isSuccess
      ? 'bg-surface-900 border-emerald-500/35 text-emerald-300'
      : isError
      ? 'bg-surface-900 border-rose-500/35 text-rose-300'
      : 'bg-surface-900 border-line-hover text-ink-primary';

    const dotClass = isSuccess
      ? 'bg-emerald-400'
      : isError
      ? 'bg-rose-400'
      : 'bg-mint';

    toast.className = `toast-item flex items-center gap-3 px-4 py-3 rounded-xl border shadow-xl shadow-black/40 text-xs sm:text-sm ${colorClass}`;

    const dot = document.createElement('span');
    dot.className = `w-2 h-2 rounded-full shrink-0 ${dotClass}`;

    const text = document.createElement('span');
    text.textContent = message;

    toast.appendChild(dot);
    toast.appendChild(text);
    els.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('toast-exit');
      setTimeout(() => toast.remove(), 220);
    }, 4000);
  }

  function showDashboardError(message) {
    if (!message) {
      els.dashboardError.classList.add('hidden');
      els.dashboardErrorText.textContent = '';
      return;
    }
    els.dashboardErrorText.textContent = message;
    els.dashboardError.classList.remove('hidden');
  }

  function showFormError(message) {
    if (!message) {
      els.formValidationError.classList.add('hidden');
      els.formValidationError.textContent = '';
      return;
    }
    els.formValidationError.textContent = message;
    els.formValidationError.classList.remove('hidden');
  }

  function setLoginButtonsLoading(isLoading) {
    els.loginButtons.forEach((btn) => {
      btn.disabled = isLoading;
      const label = btn.querySelector('[data-login-label]');
      if (label) {
        label.textContent = isLoading ? 'Mengarahkan ke Discord...' : 'Login with Discord';
      }
    });
  }

  /* =========================================================
     Dirty State Detection & Floating Sticky Save Bar
     ========================================================= */

  function getSavedSettingsSnapshot() {
    const s = state.userSettings || {};
    const d = CONFIG.DEFAULT_USER_SETTINGS;
    return {
      is_active: Boolean(s.is_active),
      timezone: Utils.resolveTimezone(s.timezone),
      reminder_1_minutes: Number(s.reminder_1_minutes ?? d.reminder_1_minutes),
      reminder_2_minutes: Number(s.reminder_2_minutes ?? d.reminder_2_minutes),
      reminder_3_minutes: Number(s.reminder_3_minutes ?? d.reminder_3_minutes),
      ai_reminder_enabled: Boolean(s.ai_reminder_enabled),
      ai_persona: s.ai_persona || d.ai_persona,
      custom_msg_1: String(s.custom_msg_1 || '').trim(),
      custom_msg_2: String(s.custom_msg_2 || '').trim(),
      custom_msg_3: String(s.custom_msg_3 || '').trim(),
      notify_vc_activity:
        typeof s.notify_vc_activity === 'boolean' ? s.notify_vc_activity : d.notify_vc_activity,
      notify_screen_share: Boolean(s.notify_screen_share),
      notify_camera: Boolean(s.notify_camera),
      notify_mute: Boolean(s.notify_mute),
      notify_deafen: Boolean(s.notify_deafen),
    };
  }

  function getFormSettingsSnapshot() {
    return {
      is_active: els.toggleIsActive.checked,
      timezone: Utils.resolveTimezone(els.selectTimezone.value),
      reminder_1_minutes: Number(els.inputR1.value),
      reminder_2_minutes: Number(els.inputR2.value),
      reminder_3_minutes: Number(els.inputR3.value),
      ai_reminder_enabled: els.toggleAiReminder.checked,
      ai_persona: state.selectedPersona,
      custom_msg_1: String(els.inputCustomMsg1.value || '').trim(),
      custom_msg_2: String(els.inputCustomMsg2.value || '').trim(),
      custom_msg_3: String(els.inputCustomMsg3.value || '').trim(),
      notify_vc_activity: els.toggleNotifyVcActivity.checked,
      notify_screen_share: els.toggleNotifyScreenShare.checked,
      notify_camera: els.toggleNotifyCamera.checked,
      notify_mute: els.toggleNotifyMute.checked,
      notify_deafen: els.toggleNotifyDeafen.checked,
    };
  }

  function updateFloatingSaveBarVisibility() {
    const shouldShow = state.isSettingsDirty && state.activeTab === 'settings';
    els.floatingSaveBar.classList.toggle('hidden', !shouldShow);
    els.settingsDirtyBadge.classList.toggle('hidden', !state.isSettingsDirty);
    els.navUnsavedDot.classList.toggle('hidden', !state.isSettingsDirty);
  }

  function checkSettingsDirty() {
    if (!state.userSettings) {
      state.isSettingsDirty = false;
      updateFloatingSaveBarVisibility();
      return;
    }
    const saved = getSavedSettingsSnapshot();
    const current = getFormSettingsSnapshot();
    state.isSettingsDirty = JSON.stringify(saved) !== JSON.stringify(current);
    updateFloatingSaveBarVisibility();
  }

  function syncSaveButtonsDisabledState() {
    const disabled = state.isSavingSettings || !state.isIntervalValid;
    els.btnSaveSettings.disabled = disabled;
    els.btnFloatingSave.disabled = disabled;
    if (els.btnUnsavedSaveContinue) {
      els.btnUnsavedSaveContinue.disabled = disabled;
    }

    if (els.floatingSaveDot && els.floatingSaveStatusText) {
      if (!state.isIntervalValid) {
        els.floatingSaveDot.className = 'w-2 h-2 rounded-full bg-rose-400 shrink-0';
        els.floatingSaveStatusText.textContent =
          'Interval reminder belum valid — perbaiki sebelum menyimpan.';
      } else {
        els.floatingSaveDot.className = 'w-2 h-2 rounded-full bg-amber-400 shrink-0';
        els.floatingSaveStatusText.textContent =
          'Ada perubahan pengaturan yang belum disimpan.';
      }
    }
  }

  function validateIntervalFieldsLive() {
    const result = Utils.validateReminderInputs(
      els.inputR1.value,
      els.inputR2.value,
      els.inputR3.value
    );
    state.isIntervalValid = result.valid;

    const inputByIndex = { 1: els.inputR1, 2: els.inputR2, 3: els.inputR3 };
    const invalidSet = new Set(result.invalidFields || []);

    [1, 2, 3].forEach((idx) => {
      const inputEl = inputByIndex[idx];
      if (!inputEl) return;
      const isBad = invalidSet.has(idx);
      inputEl.classList.toggle('input-invalid', isBad);
      inputEl.setAttribute('aria-invalid', String(isBad));
    });

    if (!result.valid) {
      if (els.intervalValidationErrorText) {
        els.intervalValidationErrorText.textContent = result.error;
      }
      if (els.intervalValidationError) {
        els.intervalValidationError.classList.remove('hidden');
      }
      if (els.intervalTimelinePreview) {
        els.intervalTimelinePreview.classList.add('hidden');
      }
    } else {
      if (els.intervalValidationError) {
        els.intervalValidationError.classList.add('hidden');
      }
      if (els.intervalValidationErrorText) {
        els.intervalValidationErrorText.textContent = '';
      }
      if (els.intervalTimelinePreview) {
        const { r1, r2, r3 } = result.values;
        const gap12 = r2 - r1;
        const gap23 = r3 - r2;
        els.intervalTimelinePreview.innerHTML =
          `<span class="text-ink-primary font-medium">R1: ${Utils.formatMinutesPreview(r1)}</span>` +
          `<span class="text-ink-muted">&rarr; (+${Utils.formatMinutesPreview(gap12)})</span>` +
          `<span class="text-ink-primary font-medium">R2: ${Utils.formatMinutesPreview(r2)}</span>` +
          `<span class="text-ink-muted">&rarr; (+${Utils.formatMinutesPreview(gap23)})</span>` +
          `<span class="text-ink-primary font-medium">R3: ${Utils.formatMinutesPreview(r3)}</span>`;
        els.intervalTimelinePreview.classList.remove('hidden');
      }
    }

    syncSaveButtonsDisabledState();
    return result;
  }

  function setSaveButtonsLoading(isLoading) {
    state.isSavingSettings = isLoading;
    els.btnSaveSpinner.classList.toggle('hidden', !isLoading);
    els.btnSaveText.textContent = isLoading ? 'Menyimpan...' : 'Simpan Pengaturan';

    els.btnFloatingReset.disabled = isLoading;
    els.btnFloatingSpinner.classList.toggle('hidden', !isLoading);
    els.btnFloatingSaveText.textContent = isLoading ? 'Menyimpan...' : 'Simpan Perubahan';

    syncSaveButtonsDisabledState();
  }

  /* =========================================================
     Render Functions: Profile, Settings, Live Preview Discord
     ========================================================= */

  function syncRetentionLabels() {
    els.retentionTexts.forEach((el) => {
      el.textContent = CONFIG.DATA_RETENTION_LABEL;
    });
  }

  function renderSilentPickerChips() {
    els.previewSilentPicker.innerHTML = '';
    const fragment = document.createDocumentFragment();

    CONFIG.SILENT_EMBED_EXAMPLES.forEach((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.silentId = item.id;
      btn.className = `silent-chip px-2 py-1 rounded-md bg-surface-850 border border-line hover:border-line-hover text-[11px] text-ink-secondary hover:text-ink-primary transition-colors cursor-pointer ${
        item.id === state.selectedSilentId ? 'is-active' : ''
      }`;
      btn.textContent = item.label;
      btn.addEventListener('click', () => {
        state.selectedSilentId = item.id;
        renderSilentPickerChips();
        renderDiscordLivePreview();
      });
      fragment.appendChild(btn);
    });

    els.previewSilentPicker.appendChild(fragment);
  }

  function renderUserProfile(profile) {
    els.userName.textContent = profile.displayName;
    els.greetingName.textContent = profile.displayName;
    els.userDiscordId.textContent = `ID: ${profile.discordId || '-'}`;

    if (profile.avatarUrl) {
      els.userAvatar.src = profile.avatarUrl;
      els.userAvatar.classList.remove('hidden');
      els.userAvatarFallback.classList.add('hidden');
      els.userAvatar.onerror = () => {
        els.userAvatar.classList.add('hidden');
        els.userAvatarFallback.textContent = Utils.getInitials(profile.displayName);
        els.userAvatarFallback.classList.remove('hidden');
      };
    } else {
      els.userAvatar.classList.add('hidden');
      els.userAvatarFallback.textContent = Utils.getInitials(profile.displayName);
      els.userAvatarFallback.classList.remove('hidden');
    }
  }

  function updateMinutePreviews() {
    els.previewR1.textContent = Utils.formatMinutesPreview(els.inputR1.value);
    els.previewR2.textContent = Utils.formatMinutesPreview(els.inputR2.value);
    els.previewR3.textContent = Utils.formatMinutesPreview(els.inputR3.value);
    updatePresetHighlight();
  }

  function updatePresetHighlight() {
    const r1 = Number(els.inputR1.value);
    const r2 = Number(els.inputR2.value);
    const r3 = Number(els.inputR3.value);

    els.presetButtons.forEach((btn) => {
      const preset = CONFIG.INTERVAL_PRESETS[btn.dataset.preset];
      const isMatch =
        Array.isArray(preset) && preset[0] === r1 && preset[1] === r2 && preset[2] === r3;
      btn.classList.toggle('is-active', isMatch);
    });
  }

  function updateActiveVisualState() {
    const active = els.toggleIsActive.checked;
    els.intervalsWrapper.classList.toggle('opacity-60', !active);
    els.messageModeWrapper.classList.toggle('opacity-60', !active);
    els.vcNotifyWrapper.classList.toggle('opacity-60', !active);
    els.vcNotifyInactiveNote.classList.toggle('hidden', active);
  }

  function updateAiVsCustomVisibility() {
    const isAi = els.toggleAiReminder.checked;
    els.aiPersonaSection.classList.toggle('hidden', !isAi);
    els.customMessagesSection.classList.toggle('hidden', isAi);
    renderDiscordLivePreview();
  }

  function setSelectedPersona(personaKey) {
    const validKey = CONFIG.AI_PERSONAS[personaKey]
      ? personaKey
      : CONFIG.DEFAULT_USER_SETTINGS.ai_persona;
    state.selectedPersona = validKey;

    els.personaCards.forEach((card) => {
      card.classList.toggle('is-selected', card.dataset.persona === validKey);
    });
  }

  function setPreviewMode(mode) {
    state.previewMode = mode === 'silent' ? 'silent' : 'reminder';
    els.previewModeButtons.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.previewMode === state.previewMode);
    });
    renderDiscordLivePreview();
  }

  function setPreviewStage(stageNum) {
    const stage = [1, 2, 3].includes(Number(stageNum)) ? Number(stageNum) : 1;
    state.previewStage = stage;

    els.previewStageButtons.forEach((btn) => {
      const active = Number(btn.dataset.previewStage) === stage;
      btn.className = active
        ? 'preview-stage-btn px-2 py-0.5 rounded bg-mint/15 text-[#93C5FD] border border-mint/40 font-mono cursor-pointer'
        : 'preview-stage-btn px-2 py-0.5 rounded bg-surface-850 text-ink-secondary border border-line hover:border-line-hover font-mono cursor-pointer';
    });
    renderDiscordLivePreview();
  }

  function getMostVisitedServerName() {
    const sessions = state.voiceSessions || [];
    if (sessions.length === 0) return 'Server Discord';

    const countMap = new Map();
    for (const s of sessions) {
      const key = s.guild_id ? String(s.guild_id) : '__unknown__';
      const name = Utils.getServerDisplayName(s);
      if (!countMap.has(key)) {
        countMap.set(key, { name, count: 0, durationMs: 0 });
      }
      const entry = countMap.get(key);
      entry.count += 1;
      entry.durationMs += Utils.getSessionDurationMs(s);
      if (s.guild_name && String(s.guild_name).trim() && entry.name === key) {
        entry.name = String(s.guild_name).trim();
      }
    }

    const sorted = Array.from(countMap.values()).sort(
      (a, b) => b.count - a.count || b.durationMs - a.durationMs
    );
    return sorted[0]?.name || 'Server Discord';
  }

  function renderDiscordLivePreview() {
    const displayName = state.profile?.displayName || state.profile?.username || 'Discord User';
    const tz = Utils.resolveTimezone(els.selectTimezone.value || getActiveTimezone());
    const nowTimeStr = Utils.formatTime(new Date().toISOString(), tz, true);

    els.timezoneAbbrBadge.textContent = Utils.getTimezoneAbbr(tz);
    els.previewDiscordTime.textContent = `Hari ini pukul ${nowTimeStr}`;

    const isAi = els.toggleAiReminder.checked;
    const isSilentMode = state.previewMode === 'silent';

    els.previewStageBar.classList.toggle('hidden', isSilentMode || isAi);
    els.previewSilentPicker.classList.toggle('hidden', !isSilentMode);
    els.previewSilentBell.classList.toggle('hidden', !isSilentMode);

    if (isSilentMode) {
      // MODE SILENT DM: EMBED COMPACT (color: 5793266 / #5865F2)
      els.previewPlainMessage.classList.add('hidden');
      els.previewEmbedBox.classList.remove('hidden');

      const item =
        CONFIG.SILENT_EMBED_EXAMPLES.find((x) => x.id === state.selectedSilentId) ||
        CONFIG.SILENT_EMBED_EXAMPLES[0];

      els.previewModeBadge.textContent = 'Silent Embed';
      els.previewEmbedTitle.textContent = Utils.renderTemplateText(item.title, displayName, 60);
      els.previewEmbedFooter.textContent = `Hari ini pukul ${nowTimeStr}`;

      if (item.kind === 'vc') {
        const topServerName = getMostVisitedServerName();

        // Render "Dari / Di [Server > 🔊 General-vc]" dengan highlight biru khas Discord
        els.previewEmbedDesc.innerHTML = '';
        const prefixText = document.createTextNode(`${item.prefix || 'Di'} `);
        const mentionPill = document.createElement('span');
        mentionPill.className = 'discord-channel-mention';
        mentionPill.textContent = `${topServerName} › 🔊 ${item.descChannel || 'General-vc'}`;
        els.previewEmbedDesc.appendChild(prefixText);
        els.previewEmbedDesc.appendChild(mentionPill);
        els.previewEmbedDesc.classList.remove('hidden');

        // Thumbnail PFP User untuk Join VC & Keluar VC
        els.previewEmbedThumb.classList.remove('hidden');
        const userAvatarUrl = state.profile?.avatarUrl;
        if (userAvatarUrl) {
          els.previewEmbedThumbImg.src = userAvatarUrl;
          els.previewEmbedThumbImg.classList.remove('hidden');
          els.previewEmbedThumbFallback.classList.add('hidden');
          els.previewEmbedThumbImg.onerror = () => {
            els.previewEmbedThumbImg.classList.add('hidden');
            els.previewEmbedThumbFallback.textContent = Utils.getInitials(displayName);
            els.previewEmbedThumbFallback.classList.remove('hidden');
          };
        } else {
          els.previewEmbedThumbImg.classList.add('hidden');
          els.previewEmbedThumbFallback.textContent = Utils.getInitials(displayName);
          els.previewEmbedThumbFallback.classList.remove('hidden');
        }
      } else {
        els.previewEmbedDesc.classList.add('hidden');
        els.previewEmbedThumb.classList.add('hidden');
      }

      els.previewCaption.innerHTML =
        'Notifikasi status &amp; log aktivitas VC dikirim sebagai <strong class="text-ink-secondary">Silent DM Embed</strong> (tanpa ping/suara notifikasi).';
      return;
    }

    // MODE PESAN REMINDER (AI & STATIS): CHAT BIASA NON-EMBED PERSIS SCREENSHOT ASLI
    els.previewPlainMessage.classList.remove('hidden');
    els.previewEmbedBox.classList.add('hidden');

    const r1Val = Number(els.inputR1.value) > 0 ? Number(els.inputR1.value) : 60;
    const r2Val = Number(els.inputR2.value) > 0 ? Number(els.inputR2.value) : 180;
    const r3Val = Number(els.inputR3.value) > 0 ? Number(els.inputR3.value) : 300;

    if (isAi) {
      const persona = CONFIG.AI_PERSONAS[state.selectedPersona] || CONFIG.AI_PERSONAS.default;
      els.previewModeBadge.textContent = `AI • ${persona.badge}`;
      els.previewPlainMessage.textContent = Utils.renderTemplateText(
        persona.sample,
        displayName,
        r1Val
      );
      els.previewCaption.innerHTML =
        'Pesan reminder AI dikirim sebagai <strong class="text-ink-secondary">chat teks biasa (non-embed)</strong> menyesuaikan gaya persona pilihanmu.';
    } else {
      const stage = state.previewStage;
      const minutesByStage = { 1: r1Val, 2: r2Val, 3: r3Val };
      const customInputs = {
        1: els.inputCustomMsg1.value,
        2: els.inputCustomMsg2.value,
        3: els.inputCustomMsg3.value,
      };
      const rawCustom = String(customInputs[stage] || '').trim();
      const usingCustom = rawCustom.length > 0;
      const template = usingCustom ? rawCustom : CONFIG.DEFAULT_STATIC_MESSAGES[stage];
      const stageMinutes = minutesByStage[stage];

      els.previewModeBadge.textContent = usingCustom ? `Custom R${stage}` : `Bawaan R${stage}`;
      els.previewPlainMessage.textContent = Utils.renderTemplateText(
        template,
        displayName,
        stageMinutes
      );
      els.previewCaption.innerHTML = usingCustom
        ? 'Menampilkan <strong class="text-ink-secondary">pesan statis buatanmu sendiri</strong> dalam format chat biasa.'
        : 'Kolom pesan dikosongkan — menampilkan <strong class="text-ink-secondary">pesan bawaan sistem</strong>.';
    }
  }

  function updateTimezoneClockPreviews() {
    if (!els.tzClockLabels || els.tzClockLabels.length === 0) return;
    const nowIso = new Date().toISOString();
    els.tzClockLabels.forEach((el) => {
      const tzKey = el.dataset.tzClock;
      if (tzKey) {
        el.textContent = Utils.formatTime(nowIso, tzKey, false);
      }
    });
  }

  function syncCustomTimezoneUI(rawTz) {
    const tz = Utils.resolveTimezone(rawTz);
    const meta = CONFIG.TIMEZONES[tz] || CONFIG.TIMEZONES[CONFIG.DEFAULT_TIMEZONE];

    if (els.selectTimezone) {
      els.selectTimezone.value = tz;
    }
    if (els.timezoneAbbrBadge) {
      els.timezoneAbbrBadge.textContent = meta.abbr;
    }
    if (els.tzTriggerAbbr) {
      els.tzTriggerAbbr.textContent = meta.abbr;
    }
    if (els.tzTriggerName) {
      els.tzTriggerName.textContent = meta.name || meta.label;
    }
    if (els.tzTriggerMeta) {
      els.tzTriggerMeta.textContent = `${meta.offset || ''} • ${tz}`;
    }

    if (els.tzOptionButtons) {
      els.tzOptionButtons.forEach((btn) => {
        const isSelected = btn.dataset.tzOption === tz;
        btn.classList.toggle('is-selected', isSelected);
        btn.setAttribute('aria-selected', String(isSelected));
      });
    }
  }

  function openTimezoneDropdown() {
    if (!els.tzDropdownMenu || !els.tzDropdownTrigger) return;
    updateTimezoneClockPreviews();
    state.isTzDropdownOpen = true;
    els.tzDropdownMenu.classList.add('is-open');
    els.tzDropdownTrigger.setAttribute('aria-expanded', 'true');
  }

  function closeTimezoneDropdown(returnFocus = false) {
    if (!state.isTzDropdownOpen) return;
    state.isTzDropdownOpen = false;
    if (els.tzDropdownMenu) {
      els.tzDropdownMenu.classList.remove('is-open');
    }
    if (els.tzDropdownTrigger) {
      els.tzDropdownTrigger.setAttribute('aria-expanded', 'false');
      if (returnFocus) {
        els.tzDropdownTrigger.focus();
      }
    }
  }

  function toggleTimezoneDropdown() {
    if (state.isTzDropdownOpen) {
      closeTimezoneDropdown(false);
    } else {
      openTimezoneDropdown();
    }
  }

  function selectTimezoneValue(tzValue) {
    syncCustomTimezoneUI(tzValue);
    closeTimezoneDropdown(true);
    renderDiscordLivePreview();
    checkSettingsDirty();
  }

  function renderSettingsForm(settings) {
    const defaults = CONFIG.DEFAULT_USER_SETTINGS;

    els.toggleIsActive.checked = Boolean(settings.is_active);
    syncCustomTimezoneUI(settings.timezone);
    els.inputR1.value = settings.reminder_1_minutes ?? defaults.reminder_1_minutes;
    els.inputR2.value = settings.reminder_2_minutes ?? defaults.reminder_2_minutes;
    els.inputR3.value = settings.reminder_3_minutes ?? defaults.reminder_3_minutes;

    els.toggleAiReminder.checked = Boolean(settings.ai_reminder_enabled);
    setSelectedPersona(settings.ai_persona || defaults.ai_persona);
    els.inputCustomMsg1.value = settings.custom_msg_1 || '';
    els.inputCustomMsg2.value = settings.custom_msg_2 || '';
    els.inputCustomMsg3.value = settings.custom_msg_3 || '';

    els.toggleNotifyVcActivity.checked =
      typeof settings.notify_vc_activity === 'boolean'
        ? settings.notify_vc_activity
        : defaults.notify_vc_activity;
    els.toggleNotifyScreenShare.checked = Boolean(settings.notify_screen_share);
    els.toggleNotifyCamera.checked = Boolean(settings.notify_camera);
    els.toggleNotifyMute.checked = Boolean(settings.notify_mute);
    els.toggleNotifyDeafen.checked = Boolean(settings.notify_deafen);

    showFormError('');
    updateMinutePreviews();
    validateIntervalFieldsLive();
    updateActiveVisualState();
    updateAiVsCustomVisibility();
    renderReminderStatusCard(settings);
    renderPrivacyInfo(settings);

    // Setelah load / reset dari database, tandai bersih (tidak dirty)
    state.isSettingsDirty = false;
    updateFloatingSaveBarVisibility();
  }

  function renderReminderStatusCard(settings) {
    const isActive = Boolean(settings.is_active);
    const isAi = Boolean(settings.ai_reminder_enabled);
    const personaName =
      CONFIG.AI_PERSONAS[settings.ai_persona]?.badge || CONFIG.AI_PERSONAS.default.badge;

    els.statReminderStatus.textContent = isActive ? 'Aktif' : 'Nonaktif';
    els.statReminderStatus.className = `text-2xl sm:text-[26px] font-semibold tracking-tight ${
      isActive ? 'text-mint' : 'text-ink-secondary'
    }`;

    els.statReminderMode.textContent = isActive
      ? isAi
        ? `Mode: AI (${personaName})`
        : 'Mode: Pesan Statis'
      : 'Pengingat sedang dijeda';

    els.statReminderIconWrap.className = isActive
      ? 'status-pulse-dot shrink-0'
      : 'w-2 h-2 rounded-full bg-ink-muted shrink-0';
  }

  function renderPrivacyInfo(settings) {
    const tz = Utils.resolveTimezone(settings.timezone);
    els.privacyConsentStatus.textContent = settings.consent_status ? 'Disetujui' : 'Belum Disetujui';
    els.privacyConsentVersion.textContent = settings.consent_version || CONFIG.CONSENT_VERSION;
    els.privacyConsentedAt.textContent = Utils.formatDateTime(settings.consented_at, tz);
    els.privacyRetention.textContent = CONFIG.DATA_RETENTION_LABEL;
  }

  /* =========================================================
     Render Functions: Multi-Range Analytics & History Table
     ========================================================= */

  function setAnalyticsRange(rangeKey) {
    if (!CONFIG.ANALYTICS_RANGES[rangeKey]) return;
    state.analyticsRange = rangeKey;
    state.historyVisibleLimit = CONFIG.HISTORY_PAGE_SIZE;

    els.rangeButtons.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.range === rangeKey);
    });

    renderVoiceSessionsAndAnalytics(state.voiceSessions, true);
  }

  function syncHistoryServerFilterOptions(sessions) {
    const currentValue = state.historyServerFilter;
    const serverMap = new Map();

    for (const s of sessions) {
      const key = s.guild_id ? String(s.guild_id) : '__unknown__';
      const name = Utils.getServerDisplayName(s);
      if (!serverMap.has(key) || (s.guild_name && serverMap.get(key) === key)) {
        serverMap.set(key, name);
      }
    }

    els.historyServerFilter.innerHTML = '';
    const optAll = document.createElement('option');
    optAll.value = 'all';
    optAll.textContent = 'Semua Server';
    els.historyServerFilter.appendChild(optAll);

    Array.from(serverMap.entries())
      .sort((a, b) => a[1].localeCompare(b[1]))
      .forEach(([key, name]) => {
        const opt = document.createElement('option');
        opt.value = key;
        opt.textContent = name;
        els.historyServerFilter.appendChild(opt);
      });

    if (currentValue !== 'all' && serverMap.has(currentValue)) {
      els.historyServerFilter.value = currentValue;
    } else {
      state.historyServerFilter = 'all';
      els.historyServerFilter.value = 'all';
    }
  }

  function renderTopServersList(servers) {
    els.topServersList.innerHTML = '';
    const fragment = document.createDocumentFragment();

    servers.forEach((srv, idx) => {
      const row = document.createElement('div');
      row.className =
        'flex items-center justify-between gap-3 px-2.5 py-2 rounded-lg bg-surface-850 border border-line hover:border-line-hover transition-colors';

      const left = document.createElement('div');
      left.className = 'flex items-center gap-2.5 min-w-0';

      const dot = document.createElement('span');
      dot.className = 'w-2 h-2 rounded-full shrink-0';
      dot.style.backgroundColor = Charts.getServerColor(idx);

      const avatar = Utils.createServerAvatarElement(srv.name, srv.iconUrl, 'w-6 h-6 text-[10px]');

      const meta = document.createElement('div');
      meta.className = 'min-w-0';

      const nameEl = document.createElement('p');
      nameEl.className = 'text-xs font-medium text-ink-primary truncate';
      nameEl.textContent = srv.name;
      nameEl.title = srv.name;

      const subEl = document.createElement('p');
      subEl.className = 'text-[10px] text-ink-muted';
      subEl.textContent = `${srv.sessionCount} sesi`;

      meta.appendChild(nameEl);
      meta.appendChild(subEl);

      left.appendChild(dot);
      left.appendChild(avatar);
      left.appendChild(meta);

      const right = document.createElement('div');
      right.className = 'text-right shrink-0';

      const durEl = document.createElement('p');
      durEl.className = 'text-xs font-mono font-medium text-ink-primary';
      durEl.textContent = Utils.formatDurationMs(srv.durationMs);

      const pctEl = document.createElement('p');
      pctEl.className = 'text-[10px] font-mono text-ink-secondary';
      pctEl.textContent = `${srv.percentage}%`;

      right.appendChild(durEl);
      right.appendChild(pctEl);

      row.appendChild(left);
      row.appendChild(right);
      fragment.appendChild(row);
    });

    els.topServersList.appendChild(fragment);
  }

  function renderHistoryTableRows(filteredSessions) {
    const tz = getActiveTimezone();
    const r1Ms =
      (Number(state.userSettings?.reminder_1_minutes) ||
        CONFIG.DEFAULT_USER_SETTINGS.reminder_1_minutes) * 60000;
    const r3Ms =
      (Number(state.userSettings?.reminder_3_minutes) ||
        CONFIG.DEFAULT_USER_SETTINGS.reminder_3_minutes) * 60000;

    // Terapkan filter server
    const displayList =
      state.historyServerFilter === 'all'
        ? filteredSessions
        : filteredSessions.filter(
            (s) => (s.guild_id ? String(s.guild_id) : '__unknown__') === state.historyServerFilter
          );

    els.sessionsTableBody.innerHTML = '';

    if (displayList.length === 0) {
      els.sessionsEmpty.classList.remove('hidden');
      els.sessionsPagination.classList.add('hidden');
      return;
    }

    els.sessionsEmpty.classList.add('hidden');

    const visibleItems = displayList.slice(0, state.historyVisibleLimit);
    const fragment = document.createDocumentFragment();

    for (const s of visibleItems) {
      const tr = document.createElement('tr');
      tr.className = 'hover:bg-surface-850/60 transition-colors';

      const isOngoing = !s.left_at;
      const durationMs = Utils.getSessionDurationMs(s);
      const serverName = Utils.getServerDisplayName(s);

      // Kolom 1: Tanggal
      const tdDate = document.createElement('td');
      tdDate.className = 'py-3.5 px-5 text-ink-primary whitespace-nowrap font-medium text-xs sm:text-sm';
      tdDate.textContent = Utils.formatDate(s.joined_at, tz);

      // Kolom 2: Server
      const tdServer = document.createElement('td');
      tdServer.className = 'py-3.5 px-4 whitespace-nowrap';
      const serverWrap = document.createElement('div');
      serverWrap.className = 'flex items-center gap-2.5 max-w-[210px]';

      const serverAvatar = Utils.createServerAvatarElement(
        serverName,
        s.guild_icon_url,
        'w-6 h-6 text-[10px]'
      );
      const serverText = document.createElement('span');
      serverText.className = 'text-xs sm:text-sm text-ink-primary truncate';
      serverText.textContent = serverName;
      serverText.title = serverName;

      serverWrap.appendChild(serverAvatar);
      serverWrap.appendChild(serverText);
      tdServer.appendChild(serverWrap);

      // Kolom 3: Jam Masuk + Label Zona Waktu
      const tdIn = document.createElement('td');
      tdIn.className = 'py-3.5 px-4 text-ink-secondary font-mono text-xs whitespace-nowrap';
      tdIn.textContent = Utils.formatTime(s.joined_at, tz, true);

      // Kolom 4: Jam Keluar / Badge "Sedang di VC"
      const tdOut = document.createElement('td');
      tdOut.className = 'py-3.5 px-4 whitespace-nowrap';

      if (isOngoing) {
        const badge = document.createElement('span');
        badge.className =
          'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20';

        const dot = document.createElement('span');
        dot.className = 'w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse';

        const label = document.createElement('span');
        label.textContent = 'Sedang di VC';

        badge.appendChild(dot);
        badge.appendChild(label);
        tdOut.appendChild(badge);
      } else {
        tdOut.classList.add('text-ink-secondary', 'font-mono', 'text-xs');
        tdOut.textContent = Utils.formatTime(s.left_at, tz, true);
      }

      // Kolom 5: Durasi (+ pewarnaan kesehatan halus)
      const durColor = isOngoing
        ? 'text-emerald-400 font-semibold'
        : durationMs >= r3Ms
        ? 'text-rose-300/90 font-medium'
        : durationMs >= r1Ms
        ? 'text-amber-300/90'
        : 'text-ink-primary';

      const tdDur = document.createElement('td');
      tdDur.className = `py-3.5 px-5 text-right font-mono text-xs whitespace-nowrap ${durColor}`;
      tdDur.textContent = Utils.formatDurationMs(durationMs);

      tr.appendChild(tdDate);
      tr.appendChild(tdServer);
      tr.appendChild(tdIn);
      tr.appendChild(tdOut);
      tr.appendChild(tdDur);
      fragment.appendChild(tr);
    }

    els.sessionsTableBody.appendChild(fragment);

    // Pagination footer
    if (displayList.length > CONFIG.HISTORY_PAGE_SIZE) {
      els.sessionsPagination.classList.remove('hidden');
      els.sessionsCountLabel.textContent = `Menampilkan ${visibleItems.length} dari ${displayList.length} sesi`;
      const hasMore = visibleItems.length < displayList.length;
      els.btnLoadMoreSessions.classList.toggle('hidden', !hasMore);
    } else {
      els.sessionsPagination.classList.add('hidden');
    }
  }

  function renderVoiceSessionsAndAnalytics(allSessions, animateCharts = true) {
    const tz = getActiveTimezone();
    const tzAbbr = Utils.getTimezoneAbbr(tz);
    const rangeCfg = CONFIG.ANALYTICS_RANGES[state.analyticsRange] || CONFIG.ANALYTICS_RANGES['7d'];

    // Live VC badge global (dari seluruh sesi, tidak terpengaruh filter periode)
    const hasActiveSession = (allSessions || []).some((s) => !s.left_at);
    els.liveVcIndicator.classList.toggle('hidden', !hasActiveSession);

    // Sinkronkan label zona waktu & judul grafik
    els.trendChartTitle.textContent = rangeCfg.title;
    els.analyticsWeeklyTz.textContent = tzAbbr;
    els.analyticsHistoryTz.textContent = tzAbbr;

    // Filter sesi sesuai periode terpilih
    const filteredSessions = Utils.filterSessionsByRange(allSessions, state.analyticsRange, tz);

    // 1. Hitung Metrik Kesehatan & KPI Cards
    const r1Mins =
      state.userSettings?.reminder_1_minutes ?? CONFIG.DEFAULT_USER_SETTINGS.reminder_1_minutes;
    const metrics = Utils.buildHealthMetrics(filteredSessions, r1Mins, tz);

    els.statTotalSessions.textContent = metrics.totalSessions.toLocaleString('id-ID');
    els.statActiveDays.textContent = `${metrics.activeDaysCount} hari aktif`;

    els.statTotalDuration.textContent =
      metrics.totalSessions > 0 ? Utils.formatDurationMs(metrics.totalDurationMs) : '0m';
    els.statDailyAvg.textContent = `Rata-rata: ${Utils.formatDurationMs(metrics.avgPerActiveDayMs)} / hari aktif`;

    els.statAvgDuration.textContent =
      metrics.totalSessions > 0 ? Utils.formatDurationMs(metrics.avgSessionMs) : '0m';
    els.statLongestSession.textContent = `Terpanjang: ${Utils.formatDurationMs(metrics.longestSessionMs)}`;

    // 2. Hitung Pola Jam Aktif 24 Jam & Update Health Insights Strip
    const hourlyStats = Utils.buildHourlyActivityStats(filteredSessions, tz);
    els.insightPeakHour.textContent =
      hourlyStats.peakRangeLabel === '-' ? '-' : `${hourlyStats.peakRangeLabel} ${tzAbbr}`;
    els.insightBusiestDay.textContent = metrics.busiestDay;
    els.insightOverR1.textContent = `${metrics.overR1Count} sesi (${100 - metrics.healthyPct}%)`;
    els.insightLateNight.textContent = `${hourlyStats.lateNightSessions} sesi`;

    // 3. Render Bar Chart Tren Multi-Periode
    const trendBuckets = Utils.buildDurationTrendStats(filteredSessions, state.analyticsRange, tz);
    const trendTotalMs = trendBuckets.reduce((sum, b) => sum + b.durationMs, 0);
    els.weeklyTotalBadge.textContent = `Total: ${Utils.formatDurationMs(trendTotalMs)}`;
    Charts.renderDurationTrendChart(els.chartWeeklyCanvas, trendBuckets, animateCharts);

    // 4. Render Doughnut Chart & Top Server List
    const { servers } = Utils.buildServerStats(filteredSessions);
    if (servers.length === 0) {
      els.serverChartEmpty.classList.remove('hidden');
      els.serverChartContent.classList.add('hidden');
    } else {
      els.serverChartEmpty.classList.add('hidden');
      els.serverChartContent.classList.remove('hidden');
      Charts.renderServerDoughnutChart(els.chartServerCanvas, servers, animateCharts);
      renderTopServersList(servers);
    }

    // 5. Render Bar Chart Pola Jam Aktif 24 Jam
    Charts.renderHourlyActivityChart(els.chartHourlyCanvas, hourlyStats.hours, animateCharts);

    // 6. Sinkronkan dropdown server & render tabel histori
    syncHistoryServerFilterOptions(filteredSessions);
    renderHistoryTableRows(filteredSessions);

    manageLiveDurationTimer(hasActiveSession);
  }

  function manageLiveDurationTimer(hasActiveSession) {
    if (state.liveTimerId) {
      clearInterval(state.liveTimerId);
      state.liveTimerId = null;
    }

    if (hasActiveSession) {
      state.liveTimerId = setInterval(() => {
        renderVoiceSessionsAndAnalytics(state.voiceSessions, false);
      }, CONFIG.LIVE_DURATION_TICK_MS);
    }
  }

  /* =========================================================
     Auth, Consent Gate & Data Loading
     ========================================================= */

  async function enterDashboardWithUser(profile, userSettings) {
    els.loadingText.textContent = 'Memuat analitik Voice Channel...';
    closeConsentModal();
    showView('loading');
    showDashboardError('');

    try {
      const sessions = await API.getVoiceSessions(profile.discordId);
      state.userSettings = userSettings;
      state.voiceSessions = sessions;
      state.loadedDiscordId = profile.discordId;

      renderUserProfile(profile);
      renderSettingsForm(userSettings);

      showView('dashboard');
      state.activeTab = 'analytics';
      els.tabButtons.forEach((btn) => {
        const isActive = btn.dataset.tabTarget === 'analytics';
        btn.classList.toggle('is-active', isActive);
        btn.setAttribute('aria-selected', String(isActive));
      });
      Object.entries(els.tabPanels).forEach(([key, panel]) => {
        panel.classList.toggle('hidden', key !== 'analytics');
      });

      renderVoiceSessionsAndAnalytics(sessions, true);
    } catch (err) {
      console.error('[N.A.N.A] Dashboard load error:', err);
      state.userSettings = userSettings;
      renderUserProfile(profile);
      renderSettingsForm(userSettings);
      showView('dashboard');
      showDashboardError(
        `${err.message}. Pastikan RLS policy Supabase mengizinkan akses untuk pengguna terautentikasi.`
      );
    }
  }

  async function handleAuthenticatedSession(session) {
    const profile = API.extractDiscordProfile(session);
    state.session = session;
    state.profile = profile;

    if (!profile.discordId) {
      resetToLanding();
      els.loginError.textContent =
        'Discord ID (provider_id) tidak ditemukan pada sesi login. Pastikan login menggunakan akun Discord yang valid.';
      els.loginError.classList.remove('hidden');
      return;
    }

    if (state.loadedDiscordId === profile.discordId && !state.isConsentModalOpen) {
      showView('dashboard');
      return;
    }

    els.loadingText.textContent = 'Memeriksa status persetujuan akun...';
    showView('loading');

    try {
      const existingUser = await API.getUserSettings(profile.discordId);

      // CONSENT GATE WAJIB
      if (!existingUser || existingUser.consent_status !== true) {
        openConsentModal(profile, existingUser);
        return;
      }

      await enterDashboardWithUser(profile, existingUser);
    } catch (err) {
      console.error('[N.A.N.A] Auth check error:', err);
      resetToLanding();
      els.loginError.textContent = `Gagal memeriksa data akun: ${err.message}`;
      els.loginError.classList.remove('hidden');
    }
  }

  function resetToLanding() {
    if (state.liveTimerId) {
      clearInterval(state.liveTimerId);
      state.liveTimerId = null;
    }
    Charts.destroyAll();
    closeConsentModal();
    closeWithdrawModal();
    closeUnsavedModal();

    state.session = null;
    state.profile = null;
    state.userSettings = null;
    state.pendingExistingUser = null;
    state.voiceSessions = [];
    state.loadedDiscordId = null;
    state.isSettingsDirty = false;
    updateFloatingSaveBarVisibility();

    setLoginButtonsLoading(false);
    showDashboardError('');
    showFormError('');
    showView('landing');
  }

  /* =========================================================
     Event Handlers
     ========================================================= */

  async function handleLoginClick() {
    els.loginError.classList.add('hidden');
    setLoginButtonsLoading(true);

    try {
      await API.signInWithDiscord();
    } catch (err) {
      console.error('[N.A.N.A] Login error:', err);
      els.loginError.textContent = `Gagal memulai login Discord: ${err.message}`;
      els.loginError.classList.remove('hidden');
      setLoginButtonsLoading(false);
    }
  }

  async function performLogout() {
    els.btnLogout.disabled = true;
    try {
      await API.signOut();
      resetToLanding();
      showToast('Berhasil keluar dari akun.', 'info');
    } catch (err) {
      console.error('[N.A.N.A] Logout error:', err);
      showToast(`Gagal logout: ${err.message}`, 'error');
    } finally {
      els.btnLogout.disabled = false;
    }
  }

  function handleLogoutClick() {
    if (state.isSettingsDirty) {
      openUnsavedModal(() => performLogout());
      return;
    }
    performLogout();
  }

  function updateConsentAcceptState() {
    const bothChecked = els.consentCheckAge.checked && els.consentCheckAgree.checked;
    els.btnConsentAccept.disabled = !bothChecked;
  }

  async function handleConsentAccept() {
    if (!state.profile?.discordId) return;
    if (!(els.consentCheckAge.checked && els.consentCheckAgree.checked)) return;

    els.consentError.classList.add('hidden');
    els.btnConsentAccept.disabled = true;
    els.btnConsentDecline.disabled = true;
    els.consentAcceptSpinner.classList.remove('hidden');
    els.consentAcceptText.textContent = 'Menyimpan...';

    try {
      const savedUser = await API.grantConsent(
        state.profile.discordId,
        state.profile.username,
        state.pendingExistingUser
      );
      await enterDashboardWithUser(state.profile, savedUser);
      showToast('Persetujuan disimpan. Selamat datang di N.A.N.A!', 'success');
    } catch (err) {
      console.error('[N.A.N.A] Consent save error:', err);
      els.consentError.textContent = err.message;
      els.consentError.classList.remove('hidden');
      els.btnConsentAccept.disabled = false;
    } finally {
      els.btnConsentDecline.disabled = false;
      els.consentAcceptSpinner.classList.add('hidden');
      els.consentAcceptText.textContent = 'Setuju & Lanjutkan';
      updateConsentAcceptState();
    }
  }

  async function handleConsentDecline() {
    els.btnConsentDecline.disabled = true;
    els.btnConsentAccept.disabled = true;

    try {
      await API.signOut();
      resetToLanding();
      showToast('Persetujuan ditolak. Kamu telah keluar dari akun.', 'info');
    } catch (err) {
      console.error('[N.A.N.A] Consent decline error:', err);
      els.consentError.textContent = `Gagal keluar dari akun: ${err.message}`;
      els.consentError.classList.remove('hidden');
      els.btnConsentDecline.disabled = false;
      updateConsentAcceptState();
    }
  }

  async function saveSettingsNow() {
    showFormError('');

    if (!state.profile?.discordId) {
      showToast('Sesi pengguna tidak valid. Silakan login ulang.', 'error');
      return false;
    }

    const validation = validateIntervalFieldsLive();

    if (!validation.valid) {
      if (els.intervalValidationError) {
        els.intervalValidationError.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return false;
    }

    setSaveButtonsLoading(true);

    try {
      const updated = await API.updateUserSettings(state.profile.discordId, {
        is_active: els.toggleIsActive.checked,
        ai_reminder_enabled: els.toggleAiReminder.checked,
        ai_persona: state.selectedPersona,
        custom_msg_1: els.inputCustomMsg1.value,
        custom_msg_2: els.inputCustomMsg2.value,
        custom_msg_3: els.inputCustomMsg3.value,
        timezone: Utils.resolveTimezone(els.selectTimezone.value),
        reminder_1_minutes: validation.values.r1,
        reminder_2_minutes: validation.values.r2,
        reminder_3_minutes: validation.values.r3,
        notify_vc_activity: els.toggleNotifyVcActivity.checked,
        notify_screen_share: els.toggleNotifyScreenShare.checked,
        notify_camera: els.toggleNotifyCamera.checked,
        notify_mute: els.toggleNotifyMute.checked,
        notify_deafen: els.toggleNotifyDeafen.checked,
      });

      state.userSettings = updated;
      renderSettingsForm(updated);
      renderVoiceSessionsAndAnalytics(state.voiceSessions, false);
      showToast('Pengaturan reminder berhasil disimpan!', 'success');
      return true;
    } catch (err) {
      console.error('[N.A.N.A] Save settings error:', err);
      showFormError(err.message);
      showToast('Gagal menyimpan pengaturan.', 'error');
      return false;
    } finally {
      setSaveButtonsLoading(false);
    }
  }

  async function handleSaveSettingsSubmit(event) {
    event.preventDefault();
    await saveSettingsNow();
  }

  async function handleCopyDiscordId() {
    const id = state.profile?.discordId;
    if (!id) return;

    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(id);
      } else {
        const tmp = document.createElement('textarea');
        tmp.value = id;
        tmp.style.position = 'fixed';
        tmp.style.opacity = '0';
        document.body.appendChild(tmp);
        tmp.select();
        document.execCommand('copy');
        document.body.removeChild(tmp);
      }
      showToast(`Discord ID (${id}) disalin ke clipboard.`, 'info');
    } catch {
      showToast('Gagal menyalin Discord ID.', 'error');
    }
  }

  function handleResetUnsavedSettings() {
    if (!state.userSettings) return;
    renderSettingsForm(state.userSettings);
    showToast('Perubahan dibatalkan.', 'info');
  }

  async function handleRefreshSessions() {
    if (!state.profile?.discordId) return;

    els.btnRefreshSessions.disabled = true;
    els.refreshIcon.classList.add('animate-spin');

    try {
      const sessions = await API.getVoiceSessions(state.profile.discordId);
      state.voiceSessions = sessions;
      renderVoiceSessionsAndAnalytics(sessions, true);
      showToast('Data analitik & histori diperbarui.', 'info');
    } catch (err) {
      console.error('[N.A.N.A] Refresh sessions error:', err);
      showToast(`Gagal memuat histori: ${err.message}`, 'error');
    } finally {
      els.btnRefreshSessions.disabled = false;
      els.refreshIcon.classList.remove('animate-spin');
    }
  }

  function handleExportCsv() {
    if (!state.voiceSessions || state.voiceSessions.length === 0) {
      showToast('Belum ada data riwayat Voice Channel untuk diunduh.', 'info');
      return;
    }

    try {
      Utils.exportSessionsToCsv(state.voiceSessions, getActiveTimezone());
      showToast(
        `Berhasil mengunduh ${state.voiceSessions.length} data sesi dalam format CSV.`,
        'success'
      );
    } catch (err) {
      console.error('[N.A.N.A] CSV export error:', err);
      showToast(`Gagal mengekspor CSV: ${err.message}`, 'error');
    }
  }

  async function handleConfirmWithdraw() {
    if (!state.profile?.discordId) return;

    els.withdrawError.classList.add('hidden');
    els.btnWithdrawConfirm.disabled = true;
    els.btnWithdrawCancel.disabled = true;
    els.withdrawConfirmSpinner.classList.remove('hidden');
    els.withdrawConfirmText.textContent = 'Menghapus data...';

    try {
      await API.withdrawConsentAndDeleteData(state.profile.discordId);
      await API.signOut();
      resetToLanding();
      showToast(
        'Persetujuan berhasil ditarik dan seluruh riwayat Voice Channel kamu telah dihapus.',
        'info'
      );
    } catch (err) {
      console.error('[N.A.N.A] Withdraw error:', err);
      els.withdrawError.textContent = err.message;
      els.withdrawError.classList.remove('hidden');
    } finally {
      els.btnWithdrawConfirm.disabled = false;
      els.btnWithdrawCancel.disabled = false;
      els.withdrawConfirmSpinner.classList.add('hidden');
      els.withdrawConfirmText.textContent = 'Ya, Hapus Data & Keluar';
    }
  }

  function bindEvents() {
    // Login buttons
    els.loginButtons.forEach((btn) => {
      btn.addEventListener('click', handleLoginClick);
    });

    // FAQ Accordion (smooth CSS Grid height transition)
    els.faqItems.forEach((item) => {
      const trigger = item.querySelector('.faq-trigger');
      if (!trigger) return;

      trigger.addEventListener('click', () => {
        const wasOpen = item.classList.contains('is-open');
        els.faqItems.forEach((other) => {
          other.classList.remove('is-open');
          const otherTrigger = other.querySelector('.faq-trigger');
          if (otherTrigger) otherTrigger.setAttribute('aria-expanded', 'false');
        });
        if (!wasOpen) {
          item.classList.add('is-open');
          trigger.setAttribute('aria-expanded', 'true');
        }
      });
    });

    // Consent Modal
    els.consentCheckAge.addEventListener('change', updateConsentAcceptState);
    els.consentCheckAgree.addEventListener('change', updateConsentAcceptState);
    els.btnConsentAccept.addEventListener('click', handleConsentAccept);
    els.btnConsentDecline.addEventListener('click', handleConsentDecline);

    // Dashboard Tabs
    els.tabButtons.forEach((btn) => {
      btn.addEventListener('click', () => setActiveTab(btn.dataset.tabTarget));
    });

    // Analytics Range Pills, Server Filter, Pagination
    els.rangeButtons.forEach((btn) => {
      btn.addEventListener('click', () => setAnalyticsRange(btn.dataset.range));
    });

    els.historyServerFilter.addEventListener('change', () => {
      state.historyServerFilter = els.historyServerFilter.value;
      state.historyVisibleLimit = CONFIG.HISTORY_PAGE_SIZE;
      const filtered = Utils.filterSessionsByRange(
        state.voiceSessions,
        state.analyticsRange,
        getActiveTimezone()
      );
      renderHistoryTableRows(filtered);
    });

    els.btnLoadMoreSessions.addEventListener('click', () => {
      state.historyVisibleLimit += CONFIG.HISTORY_PAGE_SIZE;
      const filtered = Utils.filterSessionsByRange(
        state.voiceSessions,
        state.analyticsRange,
        getActiveTimezone()
      );
      renderHistoryTableRows(filtered);
    });

    // Dashboard Actions
    if (els.btnCopyDiscordId) {
      els.btnCopyDiscordId.addEventListener('click', handleCopyDiscordId);
    }
    els.btnLogout.addEventListener('click', handleLogoutClick);
    els.settingsForm.addEventListener('submit', handleSaveSettingsSubmit);
    els.btnRefreshSessions.addEventListener('click', handleRefreshSessions);
    els.btnExportCsv.addEventListener('click', handleExportCsv);

    if (els.btnDismissSystemNote && els.settingsSystemNote) {
      els.btnDismissSystemNote.addEventListener('click', () => {
        els.settingsSystemNote.classList.add('hidden');
      });
    }

    // Floating Save Bar Actions
    els.btnFloatingSave.addEventListener('click', () => saveSettingsNow());
    els.btnFloatingReset.addEventListener('click', handleResetUnsavedSettings);

    // Unsaved Changes Guard Modal Actions
    els.btnUnsavedStay.addEventListener('click', closeUnsavedModal);
    els.btnUnsavedDiscard.addEventListener('click', () => {
      const nextAction = state.pendingNavigationAction;
      closeUnsavedModal();
      if (state.userSettings) renderSettingsForm(state.userSettings);
      if (typeof nextAction === 'function') nextAction();
    });
    els.btnUnsavedSaveContinue.addEventListener('click', async () => {
      const nextAction = state.pendingNavigationAction;
      closeUnsavedModal();
      const saved = await saveSettingsNow();
      if (saved && typeof nextAction === 'function') {
        nextAction();
      }
    });

    // Preset Interval Cepat
    els.presetButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const preset = CONFIG.INTERVAL_PRESETS[btn.dataset.preset];
        if (!preset) return;
        els.inputR1.value = preset[0];
        els.inputR2.value = preset[1];
        els.inputR3.value = preset[2];
        showFormError('');
        updateMinutePreviews();
        validateIntervalFieldsLive();
        renderDiscordLivePreview();
        checkSettingsDirty();
      });
    });

    // Interval Inputs -> live validation, preview & dirty check
    [els.inputR1, els.inputR2, els.inputR3].forEach((input) => {
      input.addEventListener('input', () => {
        updateMinutePreviews();
        showFormError('');
        validateIntervalFieldsLive();
        renderDiscordLivePreview();
        checkSettingsDirty();
      });
    });

    // Timezone select (native fallback & custom console dropdown)
    els.selectTimezone.addEventListener('change', () => {
      syncCustomTimezoneUI(els.selectTimezone.value);
      renderDiscordLivePreview();
      checkSettingsDirty();
    });

    if (els.tzDropdownTrigger && els.tzDropdownMenu) {
      els.tzDropdownTrigger.addEventListener('click', () => {
        toggleTimezoneDropdown();
      });

      els.tzDropdownTrigger.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (!state.isTzDropdownOpen) {
            openTimezoneDropdown();
          }
          const options = Array.from(els.tzOptionButtons);
          const selectedIdx = options.findIndex((btn) => btn.classList.contains('is-selected'));
          const targetBtn = options[selectedIdx >= 0 ? selectedIdx : 0];
          if (targetBtn) targetBtn.focus();
        }
      });

      const tzOptions = Array.from(els.tzOptionButtons);
      tzOptions.forEach((btn, idx) => {
        btn.addEventListener('click', () => {
          selectTimezoneValue(btn.dataset.tzOption);
        });

        btn.addEventListener('keydown', (e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            tzOptions[(idx + 1) % tzOptions.length]?.focus();
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            tzOptions[(idx - 1 + tzOptions.length) % tzOptions.length]?.focus();
          } else if (e.key === 'Home') {
            e.preventDefault();
            tzOptions[0]?.focus();
          } else if (e.key === 'End') {
            e.preventDefault();
            tzOptions[tzOptions.length - 1]?.focus();
          } else if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            selectTimezoneValue(btn.dataset.tzOption);
          } else if (e.key === 'Escape') {
            e.preventDefault();
            closeTimezoneDropdown(true);
          }
        });
      });

      document.addEventListener('click', (e) => {
        if (state.isTzDropdownOpen && els.tzDropdown && !els.tzDropdown.contains(e.target)) {
          closeTimezoneDropdown(false);
        }
      });
    }

    // Toggle Active & Toggle AI
    els.toggleIsActive.addEventListener('change', () => {
      updateActiveVisualState();
      checkSettingsDirty();
    });

    els.toggleAiReminder.addEventListener('change', () => {
      setPreviewMode('reminder');
      updateAiVsCustomVisibility();
      checkSettingsDirty();
    });

    // 6 AI Persona Cards -> live preview & dirty check
    els.personaCards.forEach((card) => {
      card.addEventListener('click', () => {
        setSelectedPersona(card.dataset.persona);
        setPreviewMode('reminder');
        checkSettingsDirty();
      });
    });

    // 3 Custom Message Textareas
    [
      [els.inputCustomMsg1, 1],
      [els.inputCustomMsg2, 2],
      [els.inputCustomMsg3, 3],
    ].forEach(([textarea, stage]) => {
      textarea.addEventListener('focus', () => {
        if (state.previewMode !== 'reminder') setPreviewMode('reminder');
        setPreviewStage(stage);
      });
      textarea.addEventListener('input', () => {
        if (state.previewMode !== 'reminder') setPreviewMode('reminder');
        if (state.previewStage !== stage) setPreviewStage(stage);
        else renderDiscordLivePreview();
        checkSettingsDirty();
      });
    });

    // Silent DM Toggles -> auto preview contoh embed terkait & dirty check
    const silentToggleToExample = [
      [els.toggleNotifyVcActivity, 'vc_join'],
      [els.toggleNotifyScreenShare, 'share_on'],
      [els.toggleNotifyCamera, 'cam_on'],
      [els.toggleNotifyMute, 'self_mute'],
      [els.toggleNotifyDeafen, 'deafen'],
    ];

    silentToggleToExample.forEach(([toggle, exampleId]) => {
      toggle.addEventListener('change', () => {
        checkSettingsDirty();
        if (toggle.checked) {
          state.selectedSilentId = exampleId;
          renderSilentPickerChips();
          if (state.previewMode === 'silent') {
            renderDiscordLivePreview();
          }
        }
      });
    });

    // Live Preview Mode & Stage Switchers
    els.previewModeButtons.forEach((btn) => {
      btn.addEventListener('click', () => setPreviewMode(btn.dataset.previewMode));
    });
    els.previewStageButtons.forEach((btn) => {
      btn.addEventListener('click', () => setPreviewStage(btn.dataset.previewStage));
    });

    // Withdraw Confirmation Modal
    els.btnOpenWithdrawModal.addEventListener('click', openWithdrawModal);
    els.btnWithdrawCancel.addEventListener('click', closeWithdrawModal);
    els.btnWithdrawConfirm.addEventListener('click', handleConfirmWithdraw);
    els.withdrawModal.addEventListener('click', (e) => {
      if (e.target === els.withdrawModal && !els.btnWithdrawConfirm.disabled) {
        closeWithdrawModal();
      }
    });

    // Browser beforeunload guard saat ada pengaturan belum disimpan
    window.addEventListener('beforeunload', (e) => {
      if (state.isSettingsDirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    });

    // Keyboard shortcuts: Ctrl/Cmd+S (simpan di tab Pengaturan) & ESC handler
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        if (state.activeTab === 'settings' && !els.dashboardView.classList.contains('hidden')) {
          e.preventDefault();
          if (!state.isIntervalValid) {
            showToast('Perbaiki interval reminder yang belum valid terlebih dahulu.', 'error');
            return;
          }
          if (state.isSettingsDirty && !state.isSavingSettings) {
            saveSettingsNow();
          }
        }
        return;
      }

      if (e.key === 'Escape') {
        if (state.isTzDropdownOpen) {
          closeTimezoneDropdown(true);
          return;
        }
        if (state.isConsentModalOpen) {
          e.preventDefault();
          return;
        }
        if (state.isUnsavedModalOpen) {
          closeUnsavedModal();
          return;
        }
        if (state.isWithdrawModalOpen && !els.btnWithdrawConfirm.disabled) {
          closeWithdrawModal();
        }
      }
    });
  }

  /* =========================================================
     Bootstrap Application
     ========================================================= */

  async function bootstrap() {
    syncRetentionLabels();
    syncCustomTimezoneUI(CONFIG.DEFAULT_TIMEZONE);
    renderSilentPickerChips();
    bindEvents();

    const urlParams = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const authErrorDesc = urlParams.get('error_description') || hashParams.get('error_description');

    if (authErrorDesc) {
      els.loginError.textContent = `Login Discord dibatalkan atau gagal: ${authErrorDesc}`;
      els.loginError.classList.remove('hidden');
      window.history.replaceState({}, document.title, window.location.pathname);
    }

    try {
      const session = await API.getSession();
      if (session) {
        if (
          window.location.search.includes('code=') ||
          window.location.hash.includes('access_token')
        ) {
          window.history.replaceState({}, document.title, window.location.pathname);
        }
        await handleAuthenticatedSession(session);
      } else {
        resetToLanding();
      }
    } catch (err) {
      console.error('[N.A.N.A] Init session error:', err);
      resetToLanding();
      els.loginError.textContent = `Gagal memeriksa sesi: ${err.message}`;
      els.loginError.classList.remove('hidden');
    }

    API.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_IN' && session) {
        if (
          window.location.search.includes('code=') ||
          window.location.hash.includes('access_token')
        ) {
          window.history.replaceState({}, document.title, window.location.pathname);
        }
        await handleAuthenticatedSession(session);
      } else if (event === 'SIGNED_OUT') {
        resetToLanding();
      }
    });
  }

  document.addEventListener('DOMContentLoaded', bootstrap);
})();
