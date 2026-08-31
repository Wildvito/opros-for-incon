// Миграция: добавление колонки phone в таблицу survey_responses
require('dotenv').config();
const pool = require('../server/config/database');

async function addPhoneColumn() {
  const client = await pool.connect();

  try {
    console.log('Проверка наличия колонки phone...');

    // Проверяем существует ли колонка
    const checkColumn = await client.query(`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_name = 'survey_responses'
      AND column_name = 'phone'
    `);

    if (checkColumn.rows.length > 0) {
      console.log('✓ Колонка phone уже существует');
      return;
    }

    console.log('Добавление колонки phone...');

    await client.query(`
      ALTER TABLE survey_responses
      ADD COLUMN phone VARCHAR(50)
    `);

    console.log('✅ Колонка phone успешно добавлена!');
  } catch (error) {
    console.error('❌ Ошибка при добавлении колонки:', error.message);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

addPhoneColumn();
