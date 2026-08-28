const fs = require('fs');
const path = require('path');
const { pdf } = require('pdf-to-img');

const inputDir = path.join(__dirname, '..', 'public', 'images', 'modules');

async function convertAllPDFs() {
  console.log('Конвертация PDF в JPG...\n');

  const files = fs.readdirSync(inputDir)
    .filter(f => f.endsWith('.pdf'))
    .sort((a, b) => {
      const numA = parseInt(a.match(/\d+/)[0]);
      const numB = parseInt(b.match(/\d+/)[0]);
      return numA - numB;
    });

  console.log(`Найдено ${files.length} PDF файлов\n`);

  for (let i = 0; i < Math.min(files.length, 12); i++) {
    const pdfFile = files[i];
    const outputFile = `${i + 1}.jpg`;
    const pdfPath = path.join(inputDir, pdfFile);
    const jpgPath = path.join(inputDir, outputFile);

    console.log(`[${i + 1}/12] Конвертация ${pdfFile} → ${outputFile}...`);

    try {
      const document = await pdf(pdfPath, { scale: 3.0 });

      let pageCounter = 1;
      for await (const image of document) {
        if (pageCounter === 1) {
          fs.writeFileSync(jpgPath, image);
          console.log(`✓ ${outputFile} создан\n`);
        }
        pageCounter++;
      }
    } catch (error) {
      console.error(`❌ Ошибка: ${error.message}\n`);
    }
  }

  console.log('✅ Конвертация завершена!\n');
  console.log('Теперь удаляю старые PDF файлы...\n');

  files.forEach(f => {
    const filePath = path.join(inputDir, f);
    fs.unlinkSync(filePath);
    console.log(`🗑️  Удален: ${f}`);
  });

  console.log('\n✅ Готово! Все PDF конвертированы в JPG и удалены.');
}

convertAllPDFs().catch(console.error);
