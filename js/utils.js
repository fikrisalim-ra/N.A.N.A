/**
 * N.A.N.A Utility Functions
 * Formatting waktu berbasis timezone, durasi, analitik multi-periode (7H/1B/3B/1T/Semua),
 * metrik kesehatan, pola jam aktif 24 jam, validasi, avatar server, & ekspor CSV.
 */
window.NANA = window.NANA || {};

window.NANA.Utils = {
  resolveTimezone(tz) {
    const map = window.NANA.CONFIG?.TIMEZONES || {};
    if (tz && map[tz]) return tz;
    return window.NANA.CONFIG?.DEFAULT_TIMEZONE || 'Asia/Makassar';
  },

  getTimezoneAbbr(tz) {
    const resolved = this.resolveTimezone(tz);
    return window.NANA.CONFIG?.TIMEZONES?.[resolved]?.abbr || 'WITA';
  },

  formatDurationMs(ms) {
    if (!Number.isFinite(ms) || ms < 0) return '0m';

    const totalMinutes = Math.floor(ms / 60000);
    if (totalMinutes < 1) {
      const seconds = Math.floor(ms / 1000);
      return seconds > 0 ? `${seconds}d` : '0m';
    }

    const days = Math.floor(totalMinutes / 1440);
    const hours = Math.floor((totalMinutes % 1440) / 60);
    const minutes = totalMinutes % 60;

    const parts = [];
    if (days > 0) parts.push(`${days}h`);
    if (hours > 0) parts.push(`${hours}j`);
    if (minutes > 0 || parts.length === 0) parts.push(`${minutes}m`);

    return parts.join(' ');
  },

  formatMinutesShort(minutes) {
    const val = Math.round(Number(minutes) || 0);
    if (val <= 0) return '0m';
    const hours = Math.floor(val / 60);
    const rem = val % 60;
    if (hours === 0) return `${rem}m`;
    if (rem === 0) return `${hours}j`;
    return `${hours}j ${rem}m`;
  },

  formatMinutesPreview(minutes) {
    const val = Number(minutes);
    if (!Number.isFinite(val) || val <= 0) return '—';

    const hours = Math.floor(val / 60);
    const rem = val % 60;

    if (hours === 0) return `${rem} mnt`;
    if (rem === 0) return `${hours} jam`;
    return `${hours} jam ${rem} mnt`;
  },

  formatDate(isoString, timeZone) {
    if (!isoString) return '-';
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return '-';

    const tz = this.resolveTimezone(timeZone);
    return date.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: tz,
    });
  },

  formatDateTime(isoString, timeZone) {
    if (!isoString) return '-';
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return '-';

    const tz = this.resolveTimezone(timeZone);
    const abbr = this.getTimezoneAbbr(tz);

    const datePart = date.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      timeZone: tz,
    });
    const timePart = date.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: tz,
    });
    return `${datePart}, ${timePart} ${abbr}`;
  },

  formatTime(isoString, timeZone, includeTzAbbr = false) {
    if (!isoString) return '-';
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return '-';

    const tz = this.resolveTimezone(timeZone);
    const formatted = date.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: tz,
    });

    return includeTzAbbr ? `${formatted} ${this.getTimezoneAbbr(tz)}` : formatted;
  },

  getDatePartsInTimezone(dateObj, timeZone) {
    const tz = this.resolveTimezone(timeZone);
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: tz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(dateObj);

    const get = (type) => Number(parts.find((p) => p.type === type)?.value || 0);
    return {
      year: get('year'),
      month: get('month'),
      day: get('day'),
      hour: get('hour') % 24,
    };
  },

  getDateKeyInTimezone(dateObj, timeZone) {
    const p = this.getDatePartsInTimezone(dateObj, timeZone);
    return `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
  },

  getMonthKeyInTimezone(dateObj, timeZone) {
    const p = this.getDatePartsInTimezone(dateObj, timeZone);
    return `${p.year}-${String(p.month).padStart(2, '0')}`;
  },

  getSessionDurationMs(session) {
    if (!session || !session.joined_at) return 0;
    const start = new Date(session.joined_at).getTime();
    const end = session.left_at ? new Date(session.left_at).getTime() : Date.now();
    if (Number.isNaN(start) || Number.isNaN(end)) return 0;
    return Math.max(0, end - start);
  },

  validateReminderInputs(rawR1, rawR2, rawR3) {
    const limits = window.NANA.CONFIG?.INTERVAL_LIMITS || {
      MIN_R1: 15,
      MAX_R3: 720,
      MIN_GAP: 15,
    };
    const { MIN_R1, MAX_R3, MIN_GAP } = limits;
    const maxR1 = MAX_R3 - 2 * MIN_GAP; // 690
    const maxR2 = MAX_R3 - MIN_GAP; // 705

    const str1 = String(rawR1 ?? '').trim();
    const str2 = String(rawR2 ?? '').trim();
    const str3 = String(rawR3 ?? '').trim();

    const r1 = Number(str1);
    const r2 = Number(str2);
    const r3 = Number(str3);

    const invalidEmptyOrNonInt = [];
    if (str1 === '' || !Number.isInteger(r1)) invalidEmptyOrNonInt.push(1);
    if (str2 === '' || !Number.isInteger(r2)) invalidEmptyOrNonInt.push(2);
    if (str3 === '' || !Number.isInteger(r3)) invalidEmptyOrNonInt.push(3);

    if (invalidEmptyOrNonInt.length > 0) {
      return {
        valid: false,
        invalidFields: invalidEmptyOrNonInt,
        error: 'Semua interval reminder harus diisi dengan bilangan bulat (menit).',
      };
    }

    if (r1 < MIN_R1) {
      return {
        valid: false,
        invalidFields: [1],
        error: `Reminder 1 minimal ${MIN_R1} menit.`,
      };
    }

    if (r1 > maxR1) {
      return {
        valid: false,
        invalidFields: [1],
        error: `Reminder 1 maksimal ${maxR1} menit agar tetap tersedia jarak minimal ${MIN_GAP} menit hingga Reminder 3 (maks ${MAX_R3} menit).`,
      };
    }

    if (r2 < r1 + MIN_GAP) {
      return {
        valid: false,
        invalidFields: [2],
        error: `Jarak antara Reminder 1 dan Reminder 2 minimal ${MIN_GAP} menit (Reminder 2 minimal ${r1 + MIN_GAP} menit).`,
      };
    }

    if (r2 > maxR2) {
      return {
        valid: false,
        invalidFields: [2],
        error: `Reminder 2 maksimal ${maxR2} menit agar tetap tersedia jarak minimal ${MIN_GAP} menit sebelum Reminder 3 (maks ${MAX_R3} menit).`,
      };
    }

    if (r3 < r2 + MIN_GAP) {
      return {
        valid: false,
        invalidFields: [3],
        error: `Jarak antara Reminder 2 dan Reminder 3 minimal ${MIN_GAP} menit (Reminder 3 minimal ${r2 + MIN_GAP} menit).`,
      };
    }

    if (r3 > MAX_R3) {
      return {
        valid: false,
        invalidFields: [3],
        error: `Reminder 3 maksimal ${MAX_R3} menit (12 jam).`,
      };
    }

    return {
      valid: true,
      invalidFields: [],
      values: { r1, r2, r3 },
    };
  },

  getInitials(name) {
    if (!name) return '?';
    const cleaned = String(name).trim();
    if (!cleaned) return '?';
    const parts = cleaned.split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  },

  getServerDisplayName(session) {
    if (session?.guild_name && String(session.guild_name).trim()) {
      return String(session.guild_name).trim();
    }
    if (session?.guild_id) {
      return String(session.guild_id);
    }
    return 'Server Tidak Diketahui';
  },

  getAvatarColorClass(seed) {
    const palette = [
      'bg-teal-500/20 text-teal-300 border-teal-500/30',
      'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
      'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
      'bg-sky-500/20 text-sky-300 border-sky-500/30',
      'bg-indigo-500/20 text-indigo-300 border-indigo-500/30',
      'bg-amber-500/20 text-amber-300 border-amber-500/30',
    ];
    const str = String(seed || 'server');
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = (hash * 31 + str.charCodeAt(i)) | 0;
    }
    return palette[Math.abs(hash) % palette.length];
  },

  createServerAvatarElement(name, iconUrl, sizeClass = 'w-7 h-7 text-[10px]') {
    const wrapper = document.createElement('div');
    wrapper.className = `${sizeClass} rounded-full shrink-0 overflow-hidden flex items-center justify-center border ${this.getAvatarColorClass(name)} font-bold select-none`;

    const initials = this.getInitials(name);

    if (iconUrl && String(iconUrl).trim()) {
      const img = document.createElement('img');
      img.src = iconUrl;
      img.alt = name;
      img.className = 'w-full h-full object-cover';
      img.loading = 'lazy';
      img.onerror = () => {
        wrapper.textContent = initials;
      };
      wrapper.appendChild(img);
    } else {
      wrapper.textContent = initials;
    }

    return wrapper;
  },

  /**
   * Filter array voice_sessions berdasarkan rentang periode (7d, 30d, 90d, 1y, all) sesuai timezone user.
   */
  filterSessionsByRange(sessions, rangeKey, timeZone) {
    if (!Array.isArray(sessions) || sessions.length === 0) return [];
    if (rangeKey === 'all') return sessions.slice();

    const tz = this.resolveTimezone(timeZone);
    const nowParts = this.getDatePartsInTimezone(new Date(), tz);
    let cutoffDateKey = null;

    if (rangeKey === '7d' || rangeKey === '30d' || rangeKey === '90d') {
      const days = rangeKey === '7d' ? 6 : rangeKey === '30d' ? 29 : 89;
      const ref = new Date(Date.UTC(nowParts.year, nowParts.month - 1, nowParts.day - days, 12, 0, 0));
      cutoffDateKey = this.getDateKeyInTimezone(ref, tz);
    } else if (rangeKey === '1y') {
      const ref = new Date(Date.UTC(nowParts.year, nowParts.month - 12, 1, 12, 0, 0));
      cutoffDateKey = this.getDateKeyInTimezone(ref, tz);
    }

    if (!cutoffDateKey) return sessions.slice();

    return sessions.filter((s) => {
      if (!s.joined_at) return false;
      const d = new Date(s.joined_at);
      if (Number.isNaN(d.getTime())) return false;
      return this.getDateKeyInTimezone(d, tz) >= cutoffDateKey;
    });
  },

  /**
   * Bangun bucket tren durasi sesuai rentang periode:
   * - 7d  -> 7 batang harian
   * - 30d -> 30 batang harian
   * - 90d -> 13 batang mingguan (7 hari per bucket)
   * - 1y  -> 12 batang bulanan
   * - all -> bulanan dari bulan paling awal hingga bulan ini (min 6 bulan)
   */
  buildDurationTrendStats(sessions, rangeKey, timeZone) {
    const tz = this.resolveTimezone(timeZone);
    const nowParts = this.getDatePartsInTimezone(new Date(), tz);
    const buckets = [];
    const bucketMap = new Map();

    if (rangeKey === '7d' || rangeKey === '30d') {
      const totalDays = rangeKey === '7d' ? 7 : 30;
      for (let i = totalDays - 1; i >= 0; i--) {
        const refUtc = new Date(Date.UTC(nowParts.year, nowParts.month - 1, nowParts.day - i, 12, 0, 0));
        const key = this.getDateKeyInTimezone(refUtc, tz);
        const label =
          i === 0
            ? 'Hari ini'
            : rangeKey === '7d'
            ? refUtc.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', timeZone: tz })
            : refUtc.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', timeZone: tz });
        const entry = { key, label, durationMs: 0, minutes: 0, sessions: 0 };
        buckets.push(entry);
        bucketMap.set(key, entry);
      }

      for (const s of sessions || []) {
        if (!s.joined_at) continue;
        const d = new Date(s.joined_at);
        if (Number.isNaN(d.getTime())) continue;
        const bucket = bucketMap.get(this.getDateKeyInTimezone(d, tz));
        if (bucket) {
          bucket.durationMs += this.getSessionDurationMs(s);
          bucket.sessions += 1;
        }
      }
    } else if (rangeKey === '90d') {
      // 13 minggu (91 hari)
      const numWeeks = 13;
      const startDayOffset = numWeeks * 7 - 1;
      for (let w = 0; w < numWeeks; w++) {
        const offsetStart = startDayOffset - w * 7;
        const offsetEnd = Math.max(0, offsetStart - 6);
        const startUtc = new Date(Date.UTC(nowParts.year, nowParts.month - 1, nowParts.day - offsetStart, 12, 0, 0));
        const endUtc = new Date(Date.UTC(nowParts.year, nowParts.month - 1, nowParts.day - offsetEnd, 12, 0, 0));
        const startKey = this.getDateKeyInTimezone(startUtc, tz);
        const endKey = this.getDateKeyInTimezone(endUtc, tz);
        const label = startUtc.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', timeZone: tz });
        buckets.push({ startKey, endKey, label, durationMs: 0, minutes: 0, sessions: 0 });
      }

      for (const s of sessions || []) {
        if (!s.joined_at) continue;
        const d = new Date(s.joined_at);
        if (Number.isNaN(d.getTime())) continue;
        const dk = this.getDateKeyInTimezone(d, tz);
        const bucket = buckets.find((b) => dk >= b.startKey && dk <= b.endKey);
        if (bucket) {
          bucket.durationMs += this.getSessionDurationMs(s);
          bucket.sessions += 1;
        }
      }
    } else {
      // '1y' (12 bulan terakhir) atau 'all' (bulanan dari data paling awal hingga bulan ini)
      let monthsCount = 12;
      if (rangeKey === 'all' && sessions && sessions.length > 0) {
        let earliestKey = this.getMonthKeyInTimezone(new Date(), tz);
        for (const s of sessions) {
          if (!s.joined_at) continue;
          const d = new Date(s.joined_at);
          if (Number.isNaN(d.getTime())) continue;
          const mk = this.getMonthKeyInTimezone(d, tz);
          if (mk < earliestKey) earliestKey = mk;
        }
        const [ey, em] = earliestKey.split('-').map(Number);
        const diffMonths = (nowParts.year - ey) * 12 + (nowParts.month - em) + 1;
        monthsCount = Math.min(24, Math.max(6, diffMonths));
      }

      for (let i = monthsCount - 1; i >= 0; i--) {
        const refUtc = new Date(Date.UTC(nowParts.year, nowParts.month - 1 - i, 15, 12, 0, 0));
        const key = this.getMonthKeyInTimezone(refUtc, tz);
        const label = refUtc.toLocaleDateString('id-ID', {
          month: 'short',
          year: '2-digit',
          timeZone: tz,
        });
        const entry = { key, label, durationMs: 0, minutes: 0, sessions: 0 };
        buckets.push(entry);
        bucketMap.set(key, entry);
      }

      for (const s of sessions || []) {
        if (!s.joined_at) continue;
        const d = new Date(s.joined_at);
        if (Number.isNaN(d.getTime())) continue;
        const bucket = bucketMap.get(this.getMonthKeyInTimezone(d, tz));
        if (bucket) {
          bucket.durationMs += this.getSessionDurationMs(s);
          bucket.sessions += 1;
        }
      }
    }

    for (const b of buckets) {
      b.minutes = Math.round((b.durationMs / 60000) * 10) / 10;
    }

    return buckets;
  },

  /**
   * Distribusi jam aktif harian (00:00 - 23:00) berdasarkan jam masuk sesi pada timezone user.
   */
  buildHourlyActivityStats(sessions, timeZone) {
    const tz = this.resolveTimezone(timeZone);
    const hours = Array.from({ length: 24 }, (_, h) => ({
      hour: h,
      label: `${String(h).padStart(2, '0')}:00`,
      durationMs: 0,
      minutes: 0,
      sessions: 0,
      isLateNight: h >= 22 || h <= 4,
    }));

    let lateNightSessions = 0;

    for (const s of sessions || []) {
      if (!s.joined_at) continue;
      const d = new Date(s.joined_at);
      if (Number.isNaN(d.getTime())) continue;
      const { hour } = this.getDatePartsInTimezone(d, tz);
      const bucket = hours[hour];
      if (bucket) {
        bucket.durationMs += this.getSessionDurationMs(s);
        bucket.sessions += 1;
        if (bucket.isLateNight) lateNightSessions += 1;
      }
    }

    let peakBucket = null;
    for (const h of hours) {
      h.minutes = Math.round((h.durationMs / 60000) * 10) / 10;
      if (h.durationMs > 0 && (!peakBucket || h.durationMs > peakBucket.durationMs)) {
        peakBucket = h;
      }
    }

    const peakRangeLabel = peakBucket
      ? `${String(peakBucket.hour).padStart(2, '0')}:00 – ${String((peakBucket.hour + 1) % 24).padStart(2, '0')}:00`
      : '-';

    return {
      hours,
      peakRangeLabel,
      lateNightSessions,
    };
  },

  /**
   * Metrik kesehatan & ringkasan untuk periode terpilih.
   */
  buildHealthMetrics(sessions, reminder1Minutes, timeZone) {
    const tz = this.resolveTimezone(timeZone);
    const list = sessions || [];
    const totalSessions = list.length;
    const r1Ms = (Number(reminder1Minutes) > 0 ? Number(reminder1Minutes) : 60) * 60000;

    let totalDurationMs = 0;
    let longestSessionMs = 0;
    let overR1Count = 0;
    const activeDayKeys = new Set();
    const weekdayDuration = new Map();

    for (const s of list) {
      const dur = this.getSessionDurationMs(s);
      totalDurationMs += dur;
      if (dur > longestSessionMs) longestSessionMs = dur;
      if (dur >= r1Ms) overR1Count += 1;

      if (s.joined_at) {
        const d = new Date(s.joined_at);
        if (!Number.isNaN(d.getTime())) {
          activeDayKeys.add(this.getDateKeyInTimezone(d, tz));
          const dayName = d.toLocaleDateString('id-ID', { weekday: 'long', timeZone: tz });
          weekdayDuration.set(dayName, (weekdayDuration.get(dayName) || 0) + dur);
        }
      }
    }

    const activeDaysCount = activeDayKeys.size;
    const avgSessionMs = totalSessions > 0 ? Math.floor(totalDurationMs / totalSessions) : 0;
    const avgPerActiveDayMs = activeDaysCount > 0 ? Math.floor(totalDurationMs / activeDaysCount) : 0;
    const healthyPct =
      totalSessions > 0 ? Math.round(((totalSessions - overR1Count) / totalSessions) * 100) : 100;

    let busiestDay = '-';
    let maxDayDur = 0;
    for (const [dayName, dur] of weekdayDuration.entries()) {
      if (dur > maxDayDur) {
        maxDayDur = dur;
        busiestDay = dayName;
      }
    }

    return {
      totalSessions,
      totalDurationMs,
      avgSessionMs,
      avgPerActiveDayMs,
      longestSessionMs,
      activeDaysCount,
      overR1Count,
      healthyPct,
      busiestDay,
    };
  },

  buildServerStats(sessions) {
    const serverMap = new Map();
    let grandTotalMs = 0;

    for (const s of sessions || []) {
      const durationMs = this.getSessionDurationMs(s);
      grandTotalMs += durationMs;

      const guildKey = s.guild_id ? String(s.guild_id) : '__unknown__';
      const displayName = this.getServerDisplayName(s);

      if (!serverMap.has(guildKey)) {
        serverMap.set(guildKey, {
          guildId: guildKey,
          name: displayName,
          iconUrl: s.guild_icon_url || null,
          durationMs: 0,
          sessionCount: 0,
        });
      }

      const item = serverMap.get(guildKey);
      item.durationMs += durationMs;
      item.sessionCount += 1;

      if (s.guild_name && String(s.guild_name).trim() && item.name === item.guildId) {
        item.name = String(s.guild_name).trim();
      }
      if (!item.iconUrl && s.guild_icon_url) {
        item.iconUrl = s.guild_icon_url;
      }
    }

    const list = Array.from(serverMap.values())
      .sort((a, b) => b.durationMs - a.durationMs)
      .map((item) => ({
        ...item,
        minutes: Math.round((item.durationMs / 60000) * 10) / 10,
        percentage: grandTotalMs > 0 ? Math.round((item.durationMs / grandTotalMs) * 100) : 0,
      }));

    return {
      servers: list,
      grandTotalMs,
    };
  },

  renderTemplateText(template, username, minutes) {
    return String(template || '')
      .replace(/\{user\}/gi, username || 'Discord User')
      .replace(/\{menit\}/gi, String(minutes || 60));
  },

  escapeCsvCell(value) {
    const str = value === null || value === undefined ? '' : String(value);
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  },

  exportSessionsToCsv(sessions, timeZone) {
    const tz = this.resolveTimezone(timeZone);
    const headers = ['tanggal', 'server', 'jam_masuk', 'jam_keluar', 'durasi_menit'];
    const rows = [headers.join(',')];

    for (const s of sessions || []) {
      const tanggal = this.formatDate(s.joined_at, tz);
      const server = this.getServerDisplayName(s);
      const jamMasuk = this.formatTime(s.joined_at, tz, true);
      const jamKeluar = s.left_at ? this.formatTime(s.left_at, tz, true) : 'Sedang di VC';
      const durasiMenit = Math.round((this.getSessionDurationMs(s) / 60000) * 10) / 10;

      rows.push(
        [tanggal, server, jamMasuk, jamKeluar, durasiMenit]
          .map((cell) => this.escapeCsvCell(cell))
          .join(',')
      );
    }

    const csvContent = '\uFEFF' + rows.join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);

    const todayKey = this.getDateKeyInTimezone(new Date(), tz);
    const link = document.createElement('a');
    link.href = url;
    link.download = `nana-voice-sessions-${todayKey}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },
};
