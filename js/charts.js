/**
 * N.A.N.A Analytics Charts Module (Chart.js v4)
 * Elevated Dark Charcoal/Slate Palette:
 * 1) Bar Chart Tren Durasi: vertical linear gradient segar (#2DD4BF -> rgba(20,184,166,0.15)), top rounded 6px
 * 2) Doughnut Chart: tajam tanpa drop-shadow + ringkasan total durasi & top server di tengah lubang donut
 * 3) Hourly Activity Chart: vertical linear gradient teal (normal) vs soft rose (larut malam)
 */
window.NANA = window.NANA || {};

(function initChartsModule() {
  const { Utils } = window.NANA;

  let trendChartInstance = null;
  let serverChartInstance = null;
  let hourlyChartInstance = null;

  const SERVER_COLORS = [
    '#3B82F6', // Primary Blue
    '#38BDF8', // Soft Sky
    '#818CF8', // Soft Indigo
    '#2DD4BF', // Clinical Teal
    '#EAB308', // Warm Amber
    '#FB7185', // Soft Rose
    '#A78BFA', // Soft Violet
    '#7B8794', // Slate
  ];

  function createVerticalGradient(ctx, chartArea, topColor, midColor, bottomColor) {
    if (!chartArea) return topColor;
    const gradient = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
    gradient.addColorStop(0, topColor);
    if (midColor) gradient.addColorStop(0.55, midColor);
    gradient.addColorStop(1, bottomColor);
    return gradient;
  }

  // Custom Plugin Donut Chart: murni teks ringkasan tajam di tengah (tanpa shadowBlur agar cincin tajam)
  const donutCenterSummaryPlugin = {
    id: 'donutCenterSummary',
    afterDraw(chart) {
      const meta = chart.$centerSummary;
      if (!meta) return;

      const { ctx, chartArea } = chart;
      if (!chartArea) return;

      const centerX = (chartArea.left + chartArea.right) / 2;
      const centerY = (chartArea.top + chartArea.bottom) / 2;

      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Angka utama (Total durasi periode)
      ctx.fillStyle = '#EDF2F7';
      ctx.font = '600 17px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(meta.primaryText, centerX, centerY - 8);

      // Subteks ringkas (persentase top server)
      ctx.fillStyle = '#9AA5B1';
      ctx.font = '500 11px "JetBrains Mono", monospace';
      ctx.fillText(meta.secondaryText, centerX, centerY + 12);

      ctx.restore();
    },
  };

  window.NANA.Charts = {
    getServerColor(index) {
      return SERVER_COLORS[index % SERVER_COLORS.length];
    },

    /**
     * 1) Bar Chart Tren Durasi VC dengan Vertical Linear Gradient.
     */
    renderDurationTrendChart(canvasEl, buckets, animate = true) {
      if (!canvasEl || typeof window.Chart === 'undefined') return;

      const labels = buckets.map((b) => b.label);
      const dataMinutes = buckets.map((b) => b.minutes);
      const maxThickness = buckets.length > 20 ? 14 : buckets.length > 10 ? 22 : 36;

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
              backgroundColor(context) {
                const { chart } = context;
                return createVerticalGradient(
                  chart.ctx,
                  chart.chartArea,
                  'rgba(96, 165, 250, 0.88)',
                  'rgba(59, 130, 246, 0.48)',
                  'rgba(59, 130, 246, 0.14)'
                );
              },
              hoverBackgroundColor(context) {
                const { chart } = context;
                return createVerticalGradient(
                  chart.ctx,
                  chart.chartArea,
                  'rgba(147, 197, 253, 0.95)',
                  'rgba(96, 165, 250, 0.62)',
                  'rgba(59, 130, 246, 0.24)'
                );
              },
              borderColor: 'rgba(96, 165, 250, 0.48)',
              borderWidth: { top: 1, right: 0, bottom: 0, left: 0 },
              borderRadius: { topLeft: 6, topRight: 6, bottomLeft: 0, bottomRight: 0 },
              borderSkipped: 'bottom',
              maxBarThickness: maxThickness,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: animate ? { duration: 400 } : false,
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: '#21262B',
              titleColor: '#EDF2F7',
              bodyColor: '#CBD5E1',
              borderColor: '#363E46',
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
                color: '#9AA5B1',
                autoSkip: true,
                maxTicksLimit: 10,
                font: { family: '"Plus Jakarta Sans", sans-serif', size: 11 },
              },
            },
            y: {
              beginAtZero: true,
              suggestedMax: 60,
              grid: { color: 'rgba(154, 165, 177, 0.1)' },
              border: { display: false },
              ticks: {
                color: '#9AA5B1',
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
     * 2) Doughnut Chart Distribusi per Server (Crisp tanpa drop-shadow + Ringkasan di Tengah Donut).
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

      const grandTotalMs = servers.reduce((acc, s) => acc + s.durationMs, 0);
      const topServer = servers[0];
      const centerSummary = {
        primaryText: Utils.formatDurationMs(grandTotalMs),
        secondaryText: topServer ? `Top ${topServer.percentage}%` : '0 Server',
      };

      const labels = chartItems.map((item) => item.name);
      const dataMinutes = chartItems.map((item) => Math.max(item.minutes, 0.1));
      const bgColors = chartItems.map((_, idx) => this.getServerColor(idx));

      if (serverChartInstance) {
        serverChartInstance.data.labels = labels;
        serverChartInstance.data.datasets[0].data = dataMinutes;
        serverChartInstance.data.datasets[0].backgroundColor = bgColors;
        serverChartInstance.$rawItems = chartItems;
        serverChartInstance.$centerSummary = centerSummary;
        serverChartInstance.update(animate ? undefined : 'none');
        return;
      }

      const ctx = canvasEl.getContext('2d');
      serverChartInstance = new window.Chart(ctx, {
        type: 'doughnut',
        plugins: [donutCenterSummaryPlugin],
        data: {
          labels,
          datasets: [
            {
              data: dataMinutes,
              backgroundColor: bgColors,
              borderColor: '#191D21',
              borderWidth: 2,
              hoverOffset: 4,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '73%',
          layout: { padding: 4 },
          animation: animate ? { duration: 400 } : false,
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: '#21262B',
              titleColor: '#EDF2F7',
              bodyColor: '#CBD5E1',
              borderColor: '#363E46',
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
      serverChartInstance.$centerSummary = centerSummary;
    },

    /**
     * 3) Bar Chart Pola Jam Aktif Harian (00:00 - 23:00) dengan Vertical Linear Gradient.
     */
    renderHourlyActivityChart(canvasEl, hourBuckets, animate = true) {
      if (!canvasEl || typeof window.Chart === 'undefined') return;

      const labels = hourBuckets.map((h) => h.label);
      const dataMinutes = hourBuckets.map((h) => h.minutes);

      if (hourlyChartInstance) {
        hourlyChartInstance.data.labels = labels;
        hourlyChartInstance.data.datasets[0].data = dataMinutes;
        hourlyChartInstance.$hourBuckets = hourBuckets;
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
              backgroundColor(context) {
                const { chart, dataIndex } = context;
                const bucket = (chart.$hourBuckets || hourBuckets)[dataIndex];
                if (bucket?.isLateNight) {
                  return createVerticalGradient(
                    chart.ctx,
                    chart.chartArea,
                    'rgba(244, 114, 134, 0.8)',
                    'rgba(190, 75, 95, 0.44)',
                    'rgba(190, 75, 95, 0.14)'
                  );
                }
                return createVerticalGradient(
                  chart.ctx,
                  chart.chartArea,
                  'rgba(96, 165, 250, 0.8)',
                  'rgba(59, 130, 246, 0.42)',
                  'rgba(59, 130, 246, 0.14)'
                );
              },
              hoverBackgroundColor(context) {
                const { chart, dataIndex } = context;
                const bucket = (chart.$hourBuckets || hourBuckets)[dataIndex];
                return bucket?.isLateNight
                  ? 'rgba(251, 113, 133, 0.92)'
                  : 'rgba(147, 197, 253, 0.92)';
              },
              borderRadius: { topLeft: 6, topRight: 6, bottomLeft: 0, bottomRight: 0 },
              borderSkipped: 'bottom',
              maxBarThickness: 22,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: animate ? { duration: 400 } : false,
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: '#21262B',
              titleColor: '#EDF2F7',
              bodyColor: '#CBD5E1',
              borderColor: '#363E46',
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
                color: '#9AA5B1',
                autoSkip: true,
                maxTicksLimit: 12,
                font: { family: '"JetBrains Mono", monospace', size: 10 },
              },
            },
            y: {
              beginAtZero: true,
              suggestedMax: 30,
              grid: { color: 'rgba(154, 165, 177, 0.1)' },
              border: { display: false },
              ticks: {
                color: '#9AA5B1',
                font: { family: '"JetBrains Mono", monospace', size: 10 },
                callback(value) {
                  return Utils.formatMinutesShort(value);
                },
              },
            },
          },
        },
      });
      hourlyChartInstance.$hourBuckets = hourBuckets;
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
