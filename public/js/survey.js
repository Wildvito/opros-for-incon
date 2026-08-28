const modules = [
  { number: 1, title: 'Мои задачи', image: '/images/modules/1.jpg' },
  { number: 2, title: 'Звонки', image: '/images/modules/2.jpg' },
  { number: 3, title: 'Рация', image: '/images/modules/3.jpg' },
  { number: 4, title: 'Комплаенс', image: '/images/modules/4.jpg' },
  { number: 5, title: 'Карты (3D цифровой двойник)', image: '/images/modules/5.jpg' },
  { number: 6, title: 'Охрана труда и промышленная безопасность', image: '/images/modules/6.jpg' },
  { number: 7, title: 'Медицина', image: '/images/modules/7.jpg' },
  { number: 8, title: 'Планирование ремонтов и исполнение работ', image: '/images/modules/8.jpg' },
  { number: 9, title: 'Ситуационный центр', image: '/images/modules/9.jpg' },
  { number: 10, title: 'Электронная торговая площадка', image: '/images/modules/10.jpg' },
  { number: 11, title: 'Тикет-система', image: '/images/modules/11.jpg' },
  { number: 12, title: 'Взаимодействие с контрагентами', image: '/images/modules/12.jpg' }
];

const answerOptions = ['Интересен', 'Не интересен', 'Нужна дополнительная информация'];

function renderModules() {
  const container = document.getElementById('modulesContainer');
  container.innerHTML = '';

  modules.forEach(module => {
    const moduleDiv = document.createElement('div');
    moduleDiv.className = 'module-item';
    moduleDiv.innerHTML = `
      <h3>${module.title}</h3>
      <div class="module-image-container">
        <img src="${module.image}" alt="${module.title}" class="module-image" loading="lazy">
        <div class="image-hint">Кликните для увеличения</div>
      </div>
      <div class="module-options">
        ${answerOptions.map((option, idx) => `
          <label class="radio-option">
            <input type="radio" name="module${module.number}" value="${option}" required>
            <span>${option}</span>
          </label>
        `).join('')}
      </div>
    `;
    container.appendChild(moduleDiv);
  });
}

function showMessage(type, text) {
  const successMsg = document.getElementById('successMessage');
  const errorMsg = document.getElementById('errorMessage');
  const form = document.getElementById('surveyForm');

  if (type === 'success') {
    form.style.display = 'none';
    successMsg.classList.remove('hidden');
    errorMsg.classList.add('hidden');
  } else if (type === 'error') {
    document.getElementById('errorText').textContent = text;
    errorMsg.classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

document.getElementById('surveyForm').addEventListener('submit', async (e) => {
  e.preventDefault();

  const formData = {
    fullName: document.getElementById('fullName').value.trim(),
    email: document.getElementById('email').value.trim(),
    modules: []
  };

  modules.forEach(module => {
    const selectedOption = document.querySelector(`input[name="module${module.number}"]:checked`);
    if (selectedOption) {
      formData.modules.push({
        moduleNumber: module.number,
        answer: selectedOption.value
      });
    }
  });

  if (formData.modules.length !== 12) {
    showMessage('error', 'Пожалуйста, ответьте на все вопросы (выберите вариант для каждого модуля)');
    return;
  }

  const submitButton = document.querySelector('.btn-submit');
  submitButton.disabled = true;
  submitButton.textContent = 'Отправка...';

  try {
    const response = await fetch('/api/survey/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData)
    });

    const data = await response.json();

    if (response.ok) {
      showMessage('success');
    } else {
      showMessage('error', data.error || 'Неизвестная ошибка при отправке');
      submitButton.disabled = false;
      submitButton.textContent = 'Отправить';
    }
  } catch (error) {
    console.error('Submission error:', error);
    showMessage('error', 'Ошибка при отправке формы. Пожалуйста, попробуйте снова.');
    submitButton.disabled = false;
    submitButton.textContent = 'Отправить';
  }
});

document.addEventListener('DOMContentLoaded', () => {
  renderModules();
});
