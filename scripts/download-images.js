const https = require('https');
const http = require('http');
const fs = require('fs');
const path = require('path');

const imageUrls = [
  // ИНСТРУКЦИЯ: Вставьте сюда URL изображений из Google Forms
  // Пример: 'https://lh3.googleusercontent.com/...',
  // Чтобы получить URL:
  // 1. Откройте вашу форму в режиме редактирования
  // 2. Кликните правой кнопкой на изображение -> "Открыть изображение в новой вкладке"
  // 3. Скопируйте URL из адресной строки
  // 4. Вставьте URL ниже в правильном порядке (1-12)

  '', // Модуль 1: Мои задачи
  '', // Модуль 2: Звонки
  '', // Модуль 3: Рация
  '', // Модуль 4: Комплаенс
  '', // Модуль 5: Карты (3D цифровой двойник)
  '', // Модуль 6: Охрана труда и промышленная безопасность
  '', // Модуль 7: Медицина
  '', // Модуль 8: Планирование ремонтов и исполнение работ
  '', // Модуль 9: Ситуационный центр
  '', // Модуль 10: Электронная торговая площадка
  '', // Модуль 11: Тикет-система
  ''  // Модуль 12: Взаимодействие с контрагентами
];

const outputDir = path.join(__dirname, '..', 'public', 'images', 'modules');

if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

function downloadImage(url, filename) {
  return new Promise((resolve, reject) => {
    if (!url || url.trim() === '') {
      console.log(`⚠️  Пропуск ${filename}: URL не указан`);
      return resolve();
    }

    const protocol = url.startsWith('https') ? https : http;
    const filepath = path.join(outputDir, filename);

    const file = fs.createWriteStream(filepath);

    protocol.get(url, (response) => {
      if (response.statusCode !== 200) {
        reject(new Error(`Не удалось загрузить ${filename}: ${response.statusCode}`));
        return;
      }

      response.pipe(file);

      file.on('finish', () => {
        file.close();
        console.log(`✅ Загружено: ${filename}`);
        resolve();
      });
    }).on('error', (err) => {
      fs.unlink(filepath, () => {});
      reject(err);
    });

    file.on('error', (err) => {
      fs.unlink(filepath, () => {});
      reject(err);
    });
  });
}

async function downloadAll() {
  console.log('Начало загрузки изображений...\n');

  const validUrls = imageUrls.filter(url => url && url.trim() !== '');

  if (validUrls.length === 0) {
    console.log('❌ Ошибка: Не указаны URL изображений!');
    console.log('\nИнструкция по получению URL изображений:');
    console.log('1. Откройте вашу Google Form в режиме редактирования');
    console.log('2. Для каждого изображения:');
    console.log('   - Кликните правой кнопкой мыши на изображение');
    console.log('   - Выберите "Открыть изображение в новой вкладке"');
    console.log('   - Скопируйте URL из адресной строки');
    console.log('3. Откройте файл scripts/download-images.js');
    console.log('4. Вставьте URL в массив imageUrls в правильном порядке (1-12)');
    console.log('5. Запустите скрипт снова: node scripts/download-images.js\n');
    return;
  }

  console.log(`Найдено ${validUrls.length} URL для загрузки\n`);

  for (let i = 0; i < imageUrls.length; i++) {
    const url = imageUrls[i];
    const filename = `${i + 1}.jpg`;

    try {
      await downloadImage(url, filename);
    } catch (error) {
      console.error(`❌ Ошибка при загрузке ${filename}:`, error.message);
    }
  }

  console.log('\n✅ Загрузка завершена!');
  console.log(`Изображения сохранены в: ${outputDir}`);
}

downloadAll();
