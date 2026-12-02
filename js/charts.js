/**
 * N.A.N.A Analytics Charts Module (Chart.js v4)
 * Palet Low Eye-Strain Dark Charcoal + Desaturated Mint/Teal (#2D6A5B).
 * Merender:
 * 1) Bar Chart Tren Durasi (7H / 1B / 3B / 1T / Semua)
 * 2) Doughnut Chart Distribusi per Server (cincin tipis & muted)
 * 3) Bar Chart Pola Jam Aktif Harian (00:00 - 23:00)
 */
window.NANA = window.NANA || {};

(function initChartsModule() {
  const { Utils } = window.NANA;

  let trendChartInstance = null;
  let serverChartInstance = null;
  let hourlyChartInstance = null;

  // Palet desaturated yang tenang di mata pada background charcoal #141718
  const SERVER_COLORS = [
    '#2F7A6A', // Muted Teal
    '#3B6E8C', // Muted Steel Blue
    '#5260A8', // Muted Indigo
    '#4A7C59', // Muted Sage
    '#9A7B4F', // Muted Ochre
    '#8C4F5C', // Muted Rose
    '#6B5B8C', // Muted Violet
    '#525B63', // Muted Slate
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
      const maxThickness = buckets.length > 20 ? 14 : buckets.length > 10 ? 22 : 34;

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
              backgroundColor: '#2A6F68',
              hoverBackgroundColor: '#3A8B82',
              borderColor: 'rgba(45, 212, 191, 0.25)',
              borderWidth: 1,
              borderRadius: 4,
              borderSkipped: false,
              maxBarThickness: maxThickness,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: animate ? { duration: 380 } : false,
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: '#1A1E20',
              titleColor: '#E5E7EB',
              bodyColor: '#9CA3AF',
              borderColor: 'rgba(255, 255, 255, 0.1)',
              borderWidth: 1,
              padding: 10,
              cornerRadius: 8,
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
                color: '#8B949E',
                autoSkip: true,
                maxTicksLimit: 10,
                font: { family: '"Plus Jakarta Sans", sans-serif', size: 11 },
              },
            },
            y: {
              beginAtZero: true,
              suggestedMax: 60,
              grid: { color: 'rgba(255, 255, 255, 0.05)' },
              border: { display: false },
              ticks: {
                color: '#8B949E',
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
     * 2) Doughnut Chart Distribusi Durasi per Server (cincin tipis 76%).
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
              borderColor: '#141718',
              borderWidth: 2,
              hoverOffset: 4,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '76%',
          animation: animate ? { duration: 380 } : false,
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: '#1A1E20',
              titleColor: '#E5E7EB',
              bodyColor: '#9CA3AF',
              borderColor: 'rgba(255, 255, 255, 0.1)',
              borderWidth: 1,
              padding: 10,
              cornerRadius: 8,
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
     * Jam normal memakai muted teal (#2D6A5B), jam larut malam memakai muted rose (#7F444E).
     */
    renderHourlyActivityChart(canvasEl, hourBuckets, animate = true) {
      if (!canvasEl || typeof window.Chart === 'undefined') return;

      const labels = hourBuckets.map((h) => h.label);
      const dataMinutes = hourBuckets.map((h) => h.minutes);
      const bgColors = hourBuckets.map((h) => (h.isLateNight ? '#7F444E' : '#2D6A5B'));
      const hoverColors = hourBuckets.map((h) => (h.isLateNight ? '#A15865' : '#3C8876'));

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
              borderRadius: 4,
              borderSkipped: false,
              maxBarThickness: 20,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: animate ? { duration: 380 } : false,
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: '#1A1E20',
              titleColor: '#E5E7EB',
              bodyColor: '#9CA3AF',
              borderColor: 'rgba(255, 255, 255, 0.1)',
              borderWidth: 1,
              padding: 10,
              cornerRadius: 8,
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
                color: '#8B949E',
                autoSkip: true,
                maxTicksLimit: 12,
                font: { family: '"JetBrains Mono", monospace', size: 10 },
              },
            },
            y: {
              beginAtZero: true,
              suggestedMax: 30,
              grid: { color: 'rgba(255, 255, 255, 0.05)' },
              border: { display: false },
              ticks: {
                color: '#8B949E',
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
