/**
 * N.A.N.A Configuration
 * Pusat konfigurasi Supabase, zona waktu, preset interval, persona AI, dan nilai default aplikasi.
 */
window.NANA = window.NANA || {};

window.NANA.CONFIG = {
  SUPABASE_URL: 'https://oxzkawqhqptocwgtkuis.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_jWw7T8YvqBrsr0iTUI6Mew_A8qXLBT6',

  // Metadata kebijakan privasi & persetujuan (consent)
  CONSENT_VERSION: 'v1.0',
  DATA_RETENTION_LABEL: '1 tahun (365 hari)',

  // Zona waktu Indonesia yang didukung
  DEFAULT_TIMEZONE: 'Asia/Makassar',
  TIMEZONES: {
    'Asia/Jakarta': { abbr: 'WIB', label: 'WIB — Waktu Indonesia Barat' },
    'Asia/Makassar': { abbr: 'WITA', label: 'WITA — Waktu Indonesia Tengah' },
    'Asia/Jayapura': { abbr: 'WIT', label: 'WIT — Waktu Indonesia Timur' },
  },

  // Preset interval cepat (menit)
  INTERVAL_PRESETS: {
    ringan: [30, 60, 120],
    standar: [60, 180, 300],
    maraton: [90, 240, 360],
  },

  // Daftar 6 Persona AI beserta contoh teks untuk Live Preview Discord
  AI_PERSONAS: {
    default: {
      name: 'N.A.N.A Standar',
      desc: 'Ramah & suportif',
      badge: 'Standar',
      sample:
        'Halo {user}! Kamu sudah berada di Voice Channel selama {menit} menit. Yuk istirahat sejenak, minum air putih, dan regangkan bahumu ya! 🌿',
    },
    kuudere: {
      name: 'Kuudere',
      desc: 'Dingin, singkat, tapi peduli',
      badge: 'Kuudere',
      sample:
        '{user}. Sudah {menit} menit di Voice Channel. Istirahat sebentar dan minum air. Jangan abaikan kesehatanmu.',
    },
    dandere: {
      name: 'Dandere',
      desc: 'Pemalu & lembut',
      badge: 'Dandere',
      sample:
        'U-umm... permisi {user}... kamu sudah {menit} menit di Voice Channel... kalau tidak keberatan, ayo istirahat dan minum air dulu ya... 🌸',
    },
    tsundere: {
      name: 'Tsundere',
      desc: 'Galak tapi perhatian',
      badge: 'Tsundere',
      sample:
        'Hei {user}! Sudah {menit} menit di VC tahu! B-bukan karena aku khawatir, tapi cepat istirahat dan minum air sekarang sebelum matamu lelah!',
    },
    alim: {
      name: 'Alim',
      desc: 'Sopan & islami',
      badge: 'Alim',
      sample:
        "Assalamu'alaikum {user}, masyaAllah sudah {menit} menit di Voice Channel. Yuk rehat sejenak, minum air putih, dan jaga amanah kesehatan tubuh ya. 🤲",
    },
    jawa: {
      name: 'Jawa',
      desc: 'Medok & santai pakai bahasa Jawa',
      badge: 'Jawa',
      sample:
        'Weh {user}, wis {menit} menit nang VC lho! Ayo leren disik, ngombe banyu putih ben ora kesel lan awake tetep seger, monggo~ ☕',
    },
  },

  // Pesan bawaan sistem bila mode Statis Custom dikosongkan
  DEFAULT_STATIC_MESSAGES: {
    1: 'Halo {user}, kamu sudah berada di Voice Channel selama {menit} menit. Yuk minum air putih dan istirahatkan matamu sebentar!',
    2: 'Hai {user}, durasimu di Voice Channel sudah mencapai {menit} menit. Saatnya berdiri, peregangan singkat, dan jeda aktivitas sejenak.',
    3: 'Perhatian {user}! Kamu sudah {menit} menit di Voice Channel. Sebaiknya segera beristirahat yang cukup demi kesehatanmu.',
  },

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

  // Interval pembaruan tampilan durasi sesi aktif (dalam milidetik)
  LIVE_DURATION_TICK_MS: 30000,
};
