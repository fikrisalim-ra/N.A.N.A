/**
 * N.A.N.A Configuration
 * Pusat konfigurasi Supabase, zona waktu, rentang analitik, preset interval, persona AI, dan preview Discord.
 */
window.NANA = window.NANA || {};

window.NANA.CONFIG = {
  SUPABASE_URL: 'https://oxzkawqhqptocwgtkuis.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_jWw7T8YvqBrsr0iTUI6Mew_A8qXLBT6',

  // Metadata kebijakan privasi & persetujuan (consent)
  CONSENT_VERSION: 'v1.0',
  DATA_RETENTION_LABEL: '1 tahun (365 hari)',

  // Aset & warna autentik Discord
  BOT_AVATAR_URL: 'assets/nana%20pfp%20white%20500x500.jpg',
  DISCORD_EMBED_COLOR_DEC: 5793266,
  DISCORD_EMBED_COLOR_HEX: '#5865F2',

  // Rentang periode analitik (mendukung retensi data hingga 1 tahun)
  ANALYTICS_RANGES: {
    '7d': { label: '7 Hari', title: 'Durasi VC 7 Hari Terakhir' },
    '30d': { label: '1 Bulan', title: 'Durasi VC 30 Hari Terakhir' },
    '90d': { label: '3 Bulan', title: 'Durasi VC 3 Bulan Terakhir (Mingguan)' },
    '1y': { label: '1 Tahun', title: 'Durasi VC 1 Tahun Terakhir (Bulanan)' },
    all: { label: 'Semua', title: 'Tren Durasi VC Keseluruhan (Bulanan)' },
  },

  // Zona waktu Indonesia yang didukung
  DEFAULT_TIMEZONE: 'Asia/Makassar',
  TIMEZONES: {
    'Asia/Jakarta': {
      abbr: 'WIB',
      offset: 'UTC+7',
      name: 'Waktu Indonesia Barat',
      label: 'WIB — Waktu Indonesia Barat',
    },
    'Asia/Makassar': {
      abbr: 'WITA',
      offset: 'UTC+8',
      name: 'Waktu Indonesia Tengah',
      label: 'WITA — Waktu Indonesia Tengah',
    },
    'Asia/Jayapura': {
      abbr: 'WIT',
      offset: 'UTC+9',
      name: 'Waktu Indonesia Timur',
      label: 'WIT — Waktu Indonesia Timur',
    },
  },

  // Batas validasi interval pengingat (menit)
  INTERVAL_LIMITS: {
    MIN_R1: 15,
    MAX_R3: 720,
    MIN_GAP: 15,
  },

  // Preset interval cepat (menit) — mematuhi MIN_R1 >= 15, jarak >= 15, MAX_R3 <= 720
  INTERVAL_PRESETS: {
    ringan: [30, 60, 120],
    standar: [60, 180, 300],
    maraton: [90, 240, 360],
  },

  // Daftar 6 Persona AI (format chat biasa / non-embed sesuai DM asli N.A.N.A)
  AI_PERSONAS: {
    default: {
      name: 'N.A.N.A Standar',
      desc: 'Ramah & suportif',
      badge: 'Standar',
      sample:
        '{user}, kamu sudah {menit} menit berada di voice channel. Saatnya istirahat sejenak, regangkan badan, dan minum air putih ya.',
    },
    kuudere: {
      name: 'Kuudere',
      desc: 'Dingin, singkat, tapi peduli',
      badge: 'Kuudere',
      sample:
        '{user}. Sudah {menit} menit di voice channel. Berdiri sebentar, minum air. Jangan abaikan kesehatanmu.',
    },
    dandere: {
      name: 'Dandere',
      desc: 'Pemalu & lembut',
      badge: 'Dandere',
      sample:
        'U-umm... {user}, kamu sudah {menit} menit di voice channel... kalau tidak keberatan, istirahat sebentar dan minum air putih dulu ya...',
    },
    tsundere: {
      name: 'Tsundere',
      desc: 'Galak tapi perhatian',
      badge: 'Tsundere',
      sample:
        'Hei {user}! Kamu sudah {menit} menit di voice channel tahu! B-bukan karena aku khawatir, tapi cepat istirahat dan minum air sekarang!',
    },
    alim: {
      name: 'Alim',
      desc: 'Sopan & islami',
      badge: 'Alim',
      sample:
        '{user}, kamu sudah {menit} menit di voice channel, saatnya istirahat sejenak. Rasulullah ﷺ bersabda, "Sesungguhnya bagi jasadmu ada hak atas dirimu" (HR. Bukhari), jadi berdirilah, regangkan badan, dan minum air putih ya.',
    },
    jawa: {
      name: 'Jawa',
      desc: 'Medok & santai pakai bahasa Jawa',
      badge: 'Jawa',
      sample:
        'Weh {user}, wis {menit} menit nang voice channel lho. Ayo leren disik, ngombe banyu putih lan nglemeske awak ben tetep seger ya.',
    },
  },

  // Pesan bawaan sistem bila mode Statis Custom dikosongkan
  DEFAULT_STATIC_MESSAGES: {
    1: '{user}, kamu sudah {menit} menit di voice channel. Yuk istirahatkan mata sebentar dan minum air putih.',
    2: '{user}, durasimu di voice channel sudah mencapai {menit} menit. Luangkan waktu untuk berdiri dan peregangan singkat ya.',
    3: '{user}, kamu sudah {menit} menit berada di voice channel. Sebaiknya segera beristirahat yang cukup demi kesehatanmu.',
  },

  // Daftar contoh pesan Silent DM Embed (border color: 5793266 / #5865F2)
  SILENT_EMBED_EXAMPLES: [
    { id: 'self_unmute', toggleKey: 'notify_mute', label: 'Self Unmute', title: '🔊 {user} self unmute', kind: 'status' },
    { id: 'self_mute', toggleKey: 'notify_mute', label: 'Self Mute', title: '🔇 {user} self mute', kind: 'status' },
    { id: 'share_on', toggleKey: 'notify_screen_share', label: 'Share Screen On', title: '🍿 {user} turn on share screen', kind: 'status' },
    { id: 'share_off', toggleKey: 'notify_screen_share', label: 'Share Screen Off', title: '🛁 {user} turn off share screen', kind: 'status' },
    { id: 'cam_on', toggleKey: 'notify_camera', label: 'Camera On', title: '🎥 {user} turn on camera', kind: 'status' },
    { id: 'cam_off', toggleKey: 'notify_camera', label: 'Camera Off', title: '🛌 {user} turn off camera', kind: 'status' },
    { id: 'deafen', toggleKey: 'notify_deafen', label: 'Self Deafen', title: '💤 {user} self deafen', kind: 'status' },
    { id: 'undeafen', toggleKey: 'notify_deafen', label: 'Self Undeafen', title: '🎧 {user} self undeafen', kind: 'status' },
    { id: 'vc_join', toggleKey: 'notify_vc_activity', label: 'Join VC', title: '{user} join VC', prefix: 'Di', descChannel: 'General-vc', kind: 'vc' },
    { id: 'vc_leave', toggleKey: 'notify_vc_activity', label: 'Keluar VC', title: '{user} keluar VC', prefix: 'Dari', descChannel: 'General-vc', kind: 'vc' },
  ],

  // Nilai default saat user Discord pertama kali menyetujui dan masuk ke dashboard
  DEFAULT_USER_SETTINGS: {
    is_active: true,
    ai_reminder_enabled: false,
    ai_persona: 'default',
    custom_msg_1: null,
    custom_msg_2: null,
    custom_msg_3: null,
    timezone: 'Asia/Makassar',
    reminder_1_minutes: 60,
    reminder_2_minutes: 180,
    reminder_3_minutes: 300,
    notify_vc_activity: true,
    notify_screen_share: false,
    notify_camera: false,
    notify_mute: false,
    notify_deafen: false,
  },

  // Pagination tabel histori
  HISTORY_PAGE_SIZE: 15,

  // Interval pembaruan tampilan durasi sesi aktif (dalam milidetik)
  LIVE_DURATION_TICK_MS: 30000,
};
