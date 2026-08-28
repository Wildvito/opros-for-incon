const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const util = require('util');
const execPromise = util.promisify(exec);

const inputDir = path.join(__dirname, '..', 'public', 'images', 'modules');

async function convertPDFsToJPG() {
  console.log('Конвертация PDF в JPG...\n');

  // Найти все PDF файлы
  const files = fs.readdirSync(inputDir)
    .filter(f => f.endsWith('.pdf'))
    .sort((a, b) => {
      const numA = parseInt(a.match(/\d+/)[0]);
      const numB = parseInt(b.match(/\d+/)[0]);
      return numA - numB;
    });

  console.log(`Найдено ${files.length} PDF файлов`);

  if (files.length !== 12) {
    console.warn(`⚠️  Внимание: найдено ${files.length} файлов, ожидается 12`);
  }

  // Установить magick если нужно
  console.log('\nПроверка ImageMagick...');

  try {
    await execPromise('magick -version');
    console.log('✓ ImageMagick найден\n');
  } catch (error) {
    console.log('❌ ImageMagick не найден');
    console.log('\nУстановите ImageMagick:');
    console.log('1. Скачайте с https://imagemagick.org/script/download.php');
    console.log('2. Или используйте: winget install ImageMagick.ImageMagick');
    console.log('\nИли используйте онлайн конвертер: https://pdf2jpg.net/\n');
    process.exit(1);
  }

  // Конвертировать каждый PDF
  for (let i = 0; i < files.length; i++) {
    const pdfFile = files[i];
    const outputFile = `${i + 1}.jpg`;
    const pdfPath = path.join(inputDir, pdfFile);
    const jpgPath = path.join(inputDir, outputFile);

    console.log(`Конвертация ${pdfFile} → ${outputFile}...`);

    try {
      // ImageMagick конвертация в высоком качестве
      const cmd = `magick -density 300 "${pdfPath}" -quality 95 -background white -alpha remove "${jpgPath}"`;
      await execPromise(cmd);
      console.log(`✓ ${outputFile} создан`);
    } catch (error) {
      console.error(`❌ Ошибка при конвертации ${pdfFile}:`, error.message);
    }
  }

  console.log('\n✅ Конвертация завершена!');
  console.log('\nТеперь можно удалить PDF файлы:');
  files.forEach(f => console.log(`  - ${f}`));
}

convertPDFsToJPG();
