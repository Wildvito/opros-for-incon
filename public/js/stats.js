let charts = [];
let responsesData = [];
const moduleTitles = [
  'Мои задачи', 'Звонки', 'Рация', 'Комплаенс', 'Карты (3D цифровой двойник)',
  'Охрана труда и промышленная безопасность', 'Медицина',
  'Планирование ремонтов и исполнение работ', 'Ситуационный центр',
  'Электронная торговая площадка', 'Тикет-система', 'Взаимодействие с контрагентами'
];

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

    console.log('Loaded responses:', responsesData.length);
    if (responsesData.length > 0) {
      console.log('Sample response:', JSON.stringify(responsesData[0], null, 2));
      console.log('Sample modules:', responsesData[0].modules);
    }

    populateModuleFilter();
    renderSummaryTable(responsesData);
    renderResponsesTable(responsesData);
  } catch (error) {
    console.error('Error loading responses:', error);
  }
}

function populateModuleFilter() {
  const filterModule = document.getElementById('filterModule');
  filterModule.innerHTML = '<option value="">Все модули</option>';

  moduleTitles.forEach((title, index) => {
    const option = document.createElement('option');
    option.value = index + 1;
    option.textContent = `${index + 1}. ${title}`;
    filterModule.appendChild(option);
  });
}

function renderSummaryTable(responses, filterModule = null, filterAnswer = null) {
  const thead = document.getElementById('summaryTableHead');
  const tbody = document.getElementById('summaryTableBody');

  // Build table header
  let headerHtml = '<tr><th>ФИО</th><th>Email</th><th>Телефон</th><th>Дата</th>';

  if (filterModule) {
    // Show only filtered module
    headerHtml += `<th>${filterModule}. ${moduleTitles[filterModule - 1]}</th>`;
  } else {
    // Show all modules
    moduleTitles.forEach((title, index) => {
      headerHtml += `<th>${index + 1}. ${title}</th>`;
    });
  }

  headerHtml += '</tr>';
  thead.innerHTML = headerHtml;

  // Filter responses
  let filteredResponses = responses;

  if (filterModule && filterAnswer) {
    filteredResponses = responses.filter(response => {
      const moduleAnswer = response.modules.find(m => m.moduleNumber == filterModule);
      return moduleAnswer && moduleAnswer.answer === filterAnswer;
    });
  }

  // Build table body
  tbody.innerHTML = '';

  if (filteredResponses.length === 0) {
    tbody.innerHTML = `<tr><td colspan="${filterModule ? 5 : moduleTitles.length + 4}" style="text-align: center;">Нет данных</td></tr>`;
    return;
  }

  filteredResponses.forEach((response, idx) => {
    const date = new Date(response.submitted_at);

    if (idx === 0) {
      console.log('First response modules:', response.modules);
      console.log('Looking for modules 1-12...');
      for (let i = 1; i <= 12; i++) {
        const moduleAnswer = response.modules.find(m => m.moduleNumber == i);
        console.log(`Module ${i}:`, moduleAnswer);
      }
    }

    let rowHtml = `
      <td>${response.full_name}</td>
      <td>${response.email}</td>
      <td>${response.phone || '-'}</td>
      <td>${date.toLocaleString('ru-RU')}</td>
    `;

    if (filterModule) {
      const moduleAnswer = response.modules.find(m => m.moduleNumber == filterModule);
      rowHtml += `<td>${moduleAnswer ? moduleAnswer.answer : '-'}</td>`;
    } else {
      for (let i = 1; i <= 12; i++) {
        const moduleAnswer = response.modules.find(m => m.moduleNumber == i);
        rowHtml += `<td>${moduleAnswer ? moduleAnswer.answer : '-'}</td>`;
      }
    }

    const tr = document.createElement('tr');
    tr.innerHTML = rowHtml;
    tbody.appendChild(tr);
  });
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
    <p><strong>Телефон:</strong> ${response.phone || '-'}</p>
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

  response.modules.forEach((module) => {
    const title = moduleTitles[module.moduleNumber - 1] || `Модуль ${module.moduleNumber}`;
    html += `
      <tr>
        <td>${module.moduleNumber}. ${title}</td>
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

document.getElementById('applyFilters')?.addEventListener('click', () => {
  const filterModule = document.getElementById('filterModule').value;
  const filterAnswer = document.getElementById('filterAnswer').value;

  renderSummaryTable(
    responsesData,
    filterModule ? parseInt(filterModule) : null,
    filterAnswer || null
  );
});

document.getElementById('resetFilters')?.addEventListener('click', () => {
  document.getElementById('filterModule').value = '';
  document.getElementById('filterAnswer').value = '';
  renderSummaryTable(responsesData);
});

document.getElementById('exportExcel')?.addEventListener('click', () => {
  const filterModule = document.getElementById('filterModule').value;
  const filterAnswer = document.getElementById('filterAnswer').value;

  exportToExcel(
    filterModule ? parseInt(filterModule) : null,
    filterAnswer || null
  );
});

function exportToExcel(filterModule = null, filterAnswer = null) {
  // Filter responses
  let filteredResponses = responsesData;

  if (filterModule && filterAnswer) {
    filteredResponses = responsesData.filter(response => {
      const moduleAnswer = response.modules.find(m => m.moduleNumber == filterModule);
      return moduleAnswer && moduleAnswer.answer === filterAnswer;
    });
  }

  // Prepare data
  const data = [];

  // Header row
  const header = ['ФИО', 'Email', 'Телефон', 'Дата'];
  if (filterModule) {
    header.push(`${filterModule}. ${moduleTitles[filterModule - 1]}`);
  } else {
    moduleTitles.forEach((title, index) => {
      header.push(`${index + 1}. ${title}`);
    });
  }
  data.push(header);

  // Data rows
  filteredResponses.forEach(response => {
    const date = new Date(response.submitted_at);
    const row = [
      response.full_name,
      response.email,
      response.phone || '-',
      date.toLocaleString('ru-RU')
    ];

    if (filterModule) {
      const moduleAnswer = response.modules.find(m => m.moduleNumber == filterModule);
      row.push(moduleAnswer ? moduleAnswer.answer : '-');
    } else {
      for (let i = 1; i <= 12; i++) {
        const moduleAnswer = response.modules.find(m => m.moduleNumber == i);
        row.push(moduleAnswer ? moduleAnswer.answer : '-');
      }
    }

    data.push(row);
  });

  // Create workbook and worksheet
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(data);

  // Set column widths
  const colWidths = [
    { wch: 25 }, // ФИО
    { wch: 30 }, // Email
    { wch: 20 }, // Телефон
    { wch: 20 }  // Дата
  ];

  if (filterModule) {
    colWidths.push({ wch: 30 });
  } else {
    for (let i = 0; i < 12; i++) {
      colWidths.push({ wch: 30 });
    }
  }

  ws['!cols'] = colWidths;

  // Add worksheet to workbook
  XLSX.utils.book_append_sheet(wb, ws, 'Ответы');

  // Generate filename
  let filename = 'qollab-survey';
  if (filterModule && filterAnswer) {
    filename += `-module${filterModule}-${filterAnswer}`;
  }
  filename += '.xlsx';

  // Save file
  XLSX.writeFile(wb, filename);
}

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
