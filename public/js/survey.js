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

let currentStep = 1;
const totalSteps = 13; // 1 step for personal info + 12 modules

function renderModules() {
  const container = document.getElementById('modulesContainer');
  container.innerHTML = '';

  modules.forEach((module, index) => {
    const stepNumber = index + 2; // Steps 2-13
    const stepDiv = document.createElement('div');
    stepDiv.className = 'form-step';
    stepDiv.setAttribute('data-step', stepNumber);
    stepDiv.innerHTML = `
      <h2>${module.title}</h2>
      <div class="module-image-container">
        <img src="${module.image}" alt="${module.title}" class="module-image" loading="lazy">
        <div class="image-hint">Кликните для увеличения</div>
      </div>
      <div class="module-question">
        <p><strong>Оцените данный модуль:</strong></p>
        <div class="module-options">
          ${answerOptions.map((option) => `
            <label class="radio-option">
              <input type="radio" name="module${module.number}" value="${option}" required>
              <span>${option}</span>
            </label>
          `).join('')}
        </div>
      </div>
    `;
    container.appendChild(stepDiv);
  });
}

function showStep(step) {
  // Hide all steps
  const steps = document.querySelectorAll('.form-step');
  steps.forEach(s => s.classList.remove('active'));

  // Show current step
  const currentStepEl = document.querySelector(`.form-step[data-step="${step}"]`);
  if (currentStepEl) {
    currentStepEl.classList.add('active');
  }

  // Update progress bar
  const progress = (step / totalSteps) * 100;
  document.getElementById('progressBar').style.width = progress + '%';
  document.getElementById('progressText').textContent = `Шаг ${step} из ${totalSteps}`;

  // Update buttons visibility
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');
  const submitBtn = document.getElementById('submitBtn');

  prevBtn.classList.toggle('hidden', step === 1);
  nextBtn.classList.toggle('hidden', step === totalSteps);
  submitBtn.classList.toggle('hidden', step !== totalSteps);

  // Scroll to top
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function validateCurrentStep() {
  const currentStepEl = document.querySelector(`.form-step[data-step="${currentStep}"]`);
  if (!currentStepEl) return false;

  // Step 1: Personal info
  if (currentStep === 1) {
    const fullName = document.getElementById('fullName');
    const email = document.getElementById('email');

    if (!fullName.value.trim() || fullName.value.trim().length < 2) {
      showError('Пожалуйста, введите ФИО (минимум 2 символа)');
      fullName.focus();
      return false;
    }

    const emailValue = email.value.trim();
    // Простая проверка: должен быть @ и символы до и после него
    if (!emailValue || !emailValue.includes('@') || emailValue.indexOf('@') === 0 || emailValue.indexOf('@') === emailValue.length - 1) {
      showError('Пожалуйста, введите корректный email (например: name@company.com)');
      email.focus();
      return false;
    }

    return true;
  }

  // Steps 2-13: Modules
  const moduleNumber = currentStep - 1;
  const selectedOption = document.querySelector(`input[name="module${moduleNumber}"]:checked`);

  if (!selectedOption) {
    showError('Пожалуйста, выберите один из вариантов ответа');
    return false;
  }

  return true;
}

function showError(message) {
  const errorMsg = document.getElementById('errorMessage');
  const errorText = document.getElementById('errorText');
  errorText.textContent = message;
  errorMsg.classList.remove('hidden');
  setTimeout(() => {
    errorMsg.classList.add('hidden');
  }, 3000);
}

function nextStep() {
  if (!validateCurrentStep()) {
    return;
  }

  if (currentStep < totalSteps) {
    currentStep++;
    showStep(currentStep);
  }
}

function prevStep() {
  if (currentStep > 1) {
    currentStep--;
    showStep(currentStep);
  }
}

function collectFormData() {
  const formData = {
    fullName: document.getElementById('fullName').value.trim(),
    email: document.getElementById('email').value.trim(),
    phone: document.getElementById('phone').value.trim() || null,
    modules: []
  };

  console.log('Available modules:', modules);

  modules.forEach(module => {
    const selectedOption = document.querySelector(`input[name="module${module.number}"]:checked`);
    console.log(`Module ${module.number} (${module.title}):`, selectedOption ? selectedOption.value : 'NOT SELECTED');
    if (selectedOption) {
      formData.modules.push({
        moduleNumber: module.number,
        answer: selectedOption.value
      });
    }
  });

  return formData;
}

async function submitForm(e) {
  e.preventDefault();

  if (!validateCurrentStep()) {
    return;
  }

  const formData = collectFormData();

  console.log('Form data collected:', formData);
  console.log('Modules count:', formData.modules.length);

  if (formData.modules.length !== 12) {
    showError(`Пожалуйста, ответьте на все вопросы (заполнено ${formData.modules.length} из 12)`);
    return;
  }

  const submitButton = document.getElementById('submitBtn');
  submitButton.disabled = true;
  submitButton.textContent = 'Отправка...';

  try {
    console.log('Sending request to server...');
    const response = await fetch('/api/survey/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData)
    });

    console.log('Response status:', response.status);
    const data = await response.json();
    console.log('Response data:', data);

    if (response.ok) {
      document.getElementById('surveyForm').style.display = 'none';
      document.querySelector('.progress-container').style.display = 'none';
      document.getElementById('successMessage').classList.remove('hidden');
    } else {
      showError(data.error || 'Неизвестная ошибка при отправке');
      submitButton.disabled = false;
      submitButton.textContent = 'Отправить';
    }
  } catch (error) {
    console.error('Submission error:', error);
    showError('Ошибка при отправке формы. Пожалуйста, попробуйте снова.');
    submitButton.disabled = false;
    submitButton.textContent = 'Отправить';
  }
}

// Preload module images
function preloadImages() {
  console.log('Preloading module images...');
  modules.forEach(module => {
    const img = new Image();
    img.src = module.image;
    console.log(`Preloading: ${module.image}`);
  });
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  renderModules();
  showStep(1);

  // Preload images while user fills in personal info
  preloadImages();

  // Event listeners
  document.getElementById('prevBtn').addEventListener('click', prevStep);
  document.getElementById('nextBtn').addEventListener('click', nextStep);
  document.getElementById('surveyForm').addEventListener('submit', submitForm);

  // Allow Enter key to go to next step
  document.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA') {
      e.preventDefault();
      if (currentStep < totalSteps) {
        nextStep();
      }
    }
  });
});
