let charts = [];
let responsesData = [];

async function loadStats() {
  try {
    const response = await fetch('/api/stats/summary');
    if (!response.ok) {
      if (response.status === 302 || response.status === 401) {
        window.location.href = '/login';
        return;
      }
      throw new Error('Failed to load stats');
    }

    const data = await response.json();

    document.getElementById('totalResponses').textContent = data.totalResponses;

    if (data.latestSubmission) {
      const date = new Date(data.latestSubmission);
      document.getElementById('latestSubmission').textContent = date.toLocaleString('ru-RU');
    } else {
      document.getElementById('latestSubmission').textContent = 'Нет данных';
    }

    renderCharts(data.moduleStats);
  } catch (error) {
    console.error('Error loading stats:', error);
  }
}

function renderCharts(moduleStats) {
  const container = document.getElementById('chartsContainer');
  container.innerHTML = '';

  charts.forEach(chart => chart.destroy());
  charts = [];

  moduleStats.forEach(module => {
    const chartDiv = document.createElement('div');
    chartDiv.className = 'chart-item';

    const canvas = document.createElement('canvas');
    canvas.id = `chart-${module.module_number}`;

    const title = document.createElement('h3');
    title.textContent = `${module.module_number}. ${module.title}`;

    chartDiv.appendChild(title);
    chartDiv.appendChild(canvas);
    container.appendChild(chartDiv);

    const ctx = canvas.getContext('2d');
    const chart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: ['Интересен', 'Не интересен', 'Нужна доп. информация'],
        datasets: [{
          label: 'Количество ответов',
          data: [
            parseInt(module.interested) || 0,
            parseInt(module.not_interested) || 0,
            parseInt(module.needs_info) || 0
          ],
          backgroundColor: ['#4CAF50', '#F44336', '#FFC107'],
          borderWidth: 0
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: function(context) {
                const total = parseInt(module.total) || 0;
                const value = context.parsed.x;
                const percentage = total > 0 ? ((value / total) * 100).toFixed(1) : 0;
                return `${value} (${percentage}%)`;
              }
            }
          }
        },
        scales: {
          x: {
            beginAtZero: true,
            ticks: { stepSize: 1 }
          }
        }
      }
    });

    charts.push(chart);
  });
}

async function loadResponses() {
  try {
    const response = await fetch('/api/stats/responses');
    if (!response.ok) throw new Error('Failed to load responses');

    const data = await response.json();
    responsesData = data.responses;

    renderResponsesTable(responsesData);
  } catch (error) {
    console.error('Error loading responses:', error);
  }
}

function renderResponsesTable(responses) {
  const tbody = document.getElementById('responsesBody');
  tbody.innerHTML = '';

  if (responses.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align: center;">Нет данных</td></tr>';
    return;
  }

  responses.forEach(response => {
    const tr = document.createElement('tr');
    const date = new Date(response.submitted_at);

    tr.innerHTML = `
      <td>${response.id}</td>
      <td>${response.full_name}</td>
      <td>${response.email}</td>
      <td>${date.toLocaleString('ru-RU')}</td>
      <td><button class="btn-details" data-id="${response.id}">Детали</button></td>
    `;

    tbody.appendChild(tr);
  });

  document.querySelectorAll('.btn-details').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = parseInt(e.target.dataset.id);
      showResponseDetails(id);
    });
  });
}

function showResponseDetails(id) {
  const response = responsesData.find(r => r.id === id);
  if (!response) return;

  const modal = document.getElementById('detailModal');
  const modalBody = document.getElementById('modalBody');

  let html = `
    <p><strong>ФИО:</strong> ${response.full_name}</p>
    <p><strong>Email:</strong> ${response.email}</p>
    <p><strong>Дата:</strong> ${new Date(response.submitted_at).toLocaleString('ru-RU')}</p>
    <h3>Ответы по модулям:</h3>
    <table class="details-table">
      <thead>
        <tr>
          <th>Модуль</th>
          <th>Ответ</th>
        </tr>
      </thead>
      <tbody>
  `;

  const moduleTitles = [
    'Мои задачи', 'Звонки', 'Рация', 'Комплаенс', 'Карты (3D цифровой двойник)',
    'Охрана труда и промышленная безопасность', 'Медицина',
    'Планирование ремонтов и исполнение работ', 'Ситуационный центр',
    'Электронная торговая площадка', 'Тикет-система', 'Взаимодействие с контрагентами'
  ];

  response.modules.forEach((module) => {
    const title = moduleTitles[module.modulenumber - 1] || `Модуль ${module.modulenumber}`;
    html += `
      <tr>
        <td>${module.modulenumber}. ${title}</td>
        <td>${module.answer}</td>
      </tr>
    `;
  });

  html += '</tbody></table>';
  modalBody.innerHTML = html;
  modal.classList.remove('hidden');
}

document.querySelector('.modal-close')?.addEventListener('click', () => {
  document.getElementById('detailModal').classList.add('hidden');
});

document.getElementById('detailModal')?.addEventListener('click', (e) => {
  if (e.target.id === 'detailModal') {
    e.target.classList.add('hidden');
  }
});

document.getElementById('refreshBtn')?.addEventListener('click', () => {
  loadStats();
  loadResponses();
});

document.getElementById('exportBtn')?.addEventListener('click', () => {
  window.location.href = '/api/stats/export';
});

document.getElementById('logoutBtn')?.addEventListener('click', async () => {
  try {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/login';
  } catch (error) {
    console.error('Logout error:', error);
    window.location.href = '/login';
  }
});

document.addEventListener('DOMContentLoaded', () => {
  loadStats();
  loadResponses();
});
