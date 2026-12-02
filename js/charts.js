/**
 * N.A.N.A Analytics Charts Module (Chart.js v4)
 * Tema Clinical Health-Tech Dark Mode (Medical Teal, Cyan, Emerald, Amber/Rose).
 * Merender:
 * 1) Bar Chart Tren Durasi (7H / 1B / 3B / 1T / Semua)
 * 2) Doughnut Chart Distribusi per Server
 * 3) Bar Chart Pola Jam Aktif Harian (00:00 - 23:00, menyorot jam begadang)
 */
window.NANA = window.NANA || {};

(function initChartsModule() {
  const { Utils } = window.NANA;

  let trendChartInstance = null;
  let serverChartInstance = null;
  let hourlyChartInstance = null;

  const SERVER_COLORS = [
    '#14B8A6', // Medical Teal
    '#38BDF8', // Clinical Sky
    '#5865F2', // Discord Blurple
    '#10B981', // Emerald
    '#F59E0B', // Amber
    '#FB7185', // Soft Rose
    '#A78BFA', // Violet
    '#64748B', // Slate
  ];

  window.NANA.Charts = {
    getServerColor(index) {
      return SERVER_COLORS[index % SERVER_COLORS.length];
    },

    /**
     * 1) Bar Chart Tren Durasi VC (adaptif untuk 7d / 30d / 90d / 1y / all).
     */
    renderDurationTrendChart(canvasEl, buckets, animate = true) {
      if (!canvasEl || typeof window.Chart === 'undefined') return;

      const labels = buckets.map((b) => b.label);
      const dataMinutes = buckets.map((b) => b.minutes);
      const maxThickness = buckets.length > 20 ? 14 : buckets.length > 10 ? 24 : 38;

      if (trendChartInstance) {
        trendChartInstance.data.labels = labels;
        trendChartInstance.data.datasets[0].data = dataMinutes;
        trendChartInstance.data.datasets[0].maxBarThickness = maxThickness;
        trendChartInstance.update(animate ? undefined : 'none');
        return;
      }

      const ctx = canvasEl.getContext('2d');
      trendChartInstance = new window.Chart(ctx, {
        type: 'bar',
        data: {
          labels,
          datasets: [
            {
              label: 'Durasi VC',
              data: dataMinutes,
              backgroundColor: 'rgba(20, 184, 166, 0.72)',
              hoverBackgroundColor: '#2DD4BF',
              borderColor: '#2DD4BF',
              borderWidth: 1,
              borderRadius: 6,
              borderSkipped: false,
              maxBarThickness: maxThickness,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: animate ? { duration: 420 } : false,
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: '#0B1320',
              titleColor: '#F8FAFC',
              bodyColor: '#CBD5E1',
              borderColor: '#1E293B',
              borderWidth: 1,
              padding: 10,
              cornerRadius: 10,
              displayColors: false,
              callbacks: {
                label(context) {
                  const mins = context.parsed.y || 0;
                  return `Durasi: ${Utils.formatMinutesShort(mins)} (${Math.round(mins)} menit)`;
                },
              },
            },
          },
          scales: {
            x: {
              grid: { display: false },
              border: { display: false },
              ticks: {
                color: '#94A3B8',
                autoSkip: true,
                maxTicksLimit: 10,
                font: { family: '"Plus Jakarta Sans", sans-serif', size: 11 },
              },
            },
            y: {
              beginAtZero: true,
              suggestedMax: 60,
              grid: { color: 'rgba(148, 163, 184, 0.08)' },
              border: { display: false },
              ticks: {
                color: '#94A3B8',
                font: { family: '"JetBrains Mono", monospace', size: 11 },
                callback(value) {
                  return Utils.formatMinutesShort(value);
                },
              },
            },
          },
        },
      });
    },

    /**
     * 2) Doughnut Chart Distribusi Durasi per Server.
     */
    renderServerDoughnutChart(canvasEl, servers, animate = true) {
      if (!canvasEl || typeof window.Chart === 'undefined') return;

      const MAX_SLICES = 5;
      const chartItems = servers.slice(0, MAX_SLICES);
      if (servers.length > MAX_SLICES) {
        const othersMs = servers
          .slice(MAX_SLICES)
          .reduce((acc, item) => acc + item.durationMs, 0);
        chartItems.push({
          name: 'Server Lainnya',
          minutes: Math.round((othersMs / 60000) * 10) / 10,
          durationMs: othersMs,
        });
      }

      const labels = chartItems.map((item) => item.name);
      const dataMinutes = chartItems.map((item) => Math.max(item.minutes, 0.1));
      const bgColors = chartItems.map((_, idx) => this.getServerColor(idx));

      if (serverChartInstance) {
        serverChartInstance.data.labels = labels;
        serverChartInstance.data.datasets[0].data = dataMinutes;
        serverChartInstance.data.datasets[0].backgroundColor = bgColors;
        serverChartInstance.$rawItems = chartItems;
        serverChartInstance.update(animate ? undefined : 'none');
        return;
      }

      const ctx = canvasEl.getContext('2d');
      serverChartInstance = new window.Chart(ctx, {
        type: 'doughnut',
        data: {
          labels,
          datasets: [
            {
              data: dataMinutes,
              backgroundColor: bgColors,
              borderColor: '#0F1724',
              borderWidth: 2,
              hoverOffset: 6,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '66%',
          animation: animate ? { duration: 420 } : false,
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: '#0B1320',
              titleColor: '#F8FAFC',
              bodyColor: '#CBD5E1',
              borderColor: '#1E293B',
              borderWidth: 1,
              padding: 10,
              cornerRadius: 10,
              callbacks: {
                label(context) {
                  const items = context.chart.$rawItems || chartItems;
                  const rawItem = items[context.dataIndex];
                  const labelText = rawItem
                    ? Utils.formatDurationMs(rawItem.durationMs)
                    : Utils.formatMinutesShort(context.parsed);
                  return ` ${context.label}: ${labelText}`;
                },
              },
            },
          },
        },
      });
      serverChartInstance.$rawItems = chartItems;
    },

    /**
     * 3) Bar Chart Pola Jam Aktif Harian (00:00 - 23:00).
     * Jam larut malam (22:00 - 04:59) ditandai dengan warna Soft Rose agar mudah memantau pola begadang.
     */
    renderHourlyActivityChart(canvasEl, hourBuckets, animate = true) {
      if (!canvasEl || typeof window.Chart === 'undefined') return;

      const labels = hourBuckets.map((h) => h.label);
      const dataMinutes = hourBuckets.map((h) => h.minutes);
      const bgColors = hourBuckets.map((h) =>
        h.isLateNight ? 'rgba(251, 113, 133, 0.72)' : 'rgba(56, 189, 248, 0.72)'
      );
      const hoverColors = hourBuckets.map((h) => (h.isLateNight ? '#FB7185' : '#38BDF8'));

      if (hourlyChartInstance) {
        hourlyChartInstance.data.labels = labels;
        hourlyChartInstance.data.datasets[0].data = dataMinutes;
        hourlyChartInstance.data.datasets[0].backgroundColor = bgColors;
        hourlyChartInstance.data.datasets[0].hoverBackgroundColor = hoverColors;
        hourlyChartInstance.update(animate ? undefined : 'none');
        return;
      }

      const ctx = canvasEl.getContext('2d');
      hourlyChartInstance = new window.Chart(ctx, {
        type: 'bar',
        data: {
          labels,
          datasets: [
            {
              label: 'Durasi Masuk VC',
              data: dataMinutes,
              backgroundColor: bgColors,
              hoverBackgroundColor: hoverColors,
              borderRadius: 5,
              borderSkipped: false,
              maxBarThickness: 22,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: animate ? { duration: 420 } : false,
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: '#0B1320',
              titleColor: '#F8FAFC',
              bodyColor: '#CBD5E1',
              borderColor: '#1E293B',
              borderWidth: 1,
              padding: 10,
              cornerRadius: 10,
              displayColors: false,
              callbacks: {
                title(items) {
                  const idx = items[0]?.dataIndex ?? 0;
                  const next = (idx + 1) % 24;
                  const tag = idx >= 22 || idx <= 4 ? ' (Jam Larut Malam)' : '';
                  return `Pukul ${String(idx).padStart(2, '0')}:00 – ${String(next).padStart(2, '0')}:00${tag}`;
                },
                label(context) {
                  const mins = context.parsed.y || 0;
                  return `Total durasi: ${Utils.formatMinutesShort(mins)}`;
                },
              },
            },
          },
          scales: {
            x: {
              grid: { display: false },
              border: { display: false },
              ticks: {
                color: '#94A3B8',
                autoSkip: true,
                maxTicksLimit: 12,
                font: { family: '"JetBrains Mono", monospace', size: 10 },
              },
            },
            y: {
              beginAtZero: true,
              suggestedMax: 30,
              grid: { color: 'rgba(148, 163, 184, 0.08)' },
              border: { display: false },
              ticks: {
                color: '#94A3B8',
                font: { family: '"JetBrains Mono", monospace', size: 10 },
                callback(value) {
                  return Utils.formatMinutesShort(value);
                },
              },
            },
          },
        },
      });
    },

    resizeAll() {
      if (trendChartInstance) trendChartInstance.resize();
      if (serverChartInstance) serverChartInstance.resize();
      if (hourlyChartInstance) hourlyChartInstance.resize();
    },

    destroyAll() {
      if (trendChartInstance) {
        trendChartInstance.destroy();
        trendChartInstance = null;
      }
      if (serverChartInstance) {
        serverChartInstance.destroy();
        serverChartInstance = null;
      }
      if (hourlyChartInstance) {
        hourlyChartInstance.destroy();
        hourlyChartInstance = null;
      }
    },
  };
})();
