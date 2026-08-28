const fs = require('fs');
const path = require('path');
const { createCanvas } = require('canvas');
const pdfjsLib = require('pdfjs-dist');

const inputDir = path.join(__dirname, '..', 'public', 'images', 'modules');

async function convertPDFtoJPG(pdfPath, outputPath) {
  const data = new Uint8Array(fs.readFileSync(pdfPath));

  const loadingTask = pdfjsLib.getDocument({
    data: data,
    useSystemFonts: true,
  });

  const pdfDocument = await loadingTask.promise;
  const page = await pdfDocument.getPage(1);

  const scale = 3.0;
  const viewport = page.getViewport({ scale });

  const canvas = createCanvas(viewport.width, viewport.height);
  const context = canvas.getContext('2d');

  const renderContext = {
    canvasContext: context,
    viewport: viewport,
  };

  await page.render(renderContext).promise;

  const buffer = canvas.toBuffer('image/jpeg', { quality: 0.95 });
  fs.writeFileSync(outputPath, buffer);

  return true;
}

async function convertAll() {
  console.log('Конвертация PDF в JPG высокого качества...\n');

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
      await convertPDFtoJPG(pdfPath, jpgPath);
      console.log(`✓ ${outputFile} создан (высокое качество)\n`);
    } catch (error) {
      console.error(`❌ Ошибка при конвертации ${pdfFile}:`, error.message);
    }
  }

  console.log('\n✅ Конвертация завершена!');
  console.log('\nТеперь удалите старые PDF файлы:');
  files.forEach(f => console.log(`  - ${f}`));
  console.log('\nИли запустите: node scripts/cleanup-pdfs.js');
}

convertAll().catch(console.error);
