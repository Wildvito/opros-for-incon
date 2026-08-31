// Автоматическая инициализация БД при первом запуске
require('dotenv').config();
const pool = require('../server/config/database');
const bcrypt = require('bcrypt');

async function autoInitDB() {
  const client = await pool.connect();

  try {
    // Проверяем существует ли таблица survey_responses
    const tableCheck = await client.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables
        WHERE table_name = 'survey_responses'
      );
    `);

    if (tableCheck.rows[0].exists) {
      console.log('✓ База данных уже инициализирована');

      // Проверяем и добавляем колонку phone если её нет
      const phoneColumnCheck = await client.query(`
        SELECT column_name
        FROM information_schema.columns
        WHERE table_name = 'survey_responses'
        AND column_name = 'phone'
      `);

      if (phoneColumnCheck.rows.length === 0) {
        console.log('Добавление колонки phone...');
        await client.query(`
          ALTER TABLE survey_responses
          ADD COLUMN phone VARCHAR(50)
        `);
        console.log('✅ Колонка phone добавлена');
      }

      return;
    }

    console.log('Инициализация базы данных...');
    await client.query('BEGIN');

    // Создание всех таблиц (копия из init-db.js)
    await client.query(`
      CREATE TABLE IF NOT EXISTS survey_responses (
        id SERIAL PRIMARY KEY,
        full_name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL,
        phone VARCHAR(50),
        submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        ip_address VARCHAR(45),
        user_agent TEXT
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS module_responses (
        id SERIAL PRIMARY KEY,
        response_id INTEGER REFERENCES survey_responses(id) ON DELETE CASCADE,
        module_number INTEGER NOT NULL CHECK (module_number BETWEEN 1 AND 12),
        answer VARCHAR(100) NOT NULL CHECK (answer IN ('Интересен', 'Не интересен', 'Нужна дополнительная информация')),
        UNIQUE(response_id, module_number)
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS modules (
        id SERIAL PRIMARY KEY,
        module_number INTEGER UNIQUE NOT NULL CHECK (module_number BETWEEN 1 AND 12),
        title VARCHAR(255) NOT NULL,
        image_filename VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS admin_users (
        id SERIAL PRIMARY KEY,
        username VARCHAR(50) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS session (
        sid VARCHAR NOT NULL COLLATE "default",
        sess JSON NOT NULL,
        expire TIMESTAMP(6) NOT NULL,
        PRIMARY KEY (sid) NOT DEFERRABLE INITIALLY IMMEDIATE
      );
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS IDX_session_expire ON session (expire);
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_module_responses_module ON module_responses(module_number);
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_survey_responses_submitted ON survey_responses(submitted_at DESC);
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_module_responses_answer ON module_responses(answer);
    `);

    // Seed modules data
    const modulesData = [
      { num: 1, title: 'Мои задачи', filename: '1.jpg' },
      { num: 2, title: 'Звонки', filename: '2.jpg' },
      { num: 3, title: 'Рация', filename: '3.jpg' },
      { num: 4, title: 'Комплаенс', filename: '4.jpg' },
      { num: 5, title: 'Карты (3D цифровой двойник)', filename: '5.jpg' },
      { num: 6, title: 'Охрана труда и промышленная безопасность', filename: '6.jpg' },
      { num: 7, title: 'Медицина', filename: '7.jpg' },
      { num: 8, title: 'Планирование ремонтов и исполнение работ', filename: '8.jpg' },
      { num: 9, title: 'Ситуационный центр', filename: '9.jpg' },
      { num: 10, title: 'Электронная торговая площадка', filename: '10.jpg' },
      { num: 11, title: 'Тикет-система', filename: '11.jpg' },
      { num: 12, title: 'Взаимодействие с контрагентами', filename: '12.jpg' }
    ];

    for (const module of modulesData) {
      await client.query(`
        INSERT INTO modules (module_number, title, image_filename)
        VALUES ($1, $2, $3)
        ON CONFLICT (module_number) DO UPDATE
        SET title = EXCLUDED.title, image_filename = EXCLUDED.image_filename
      `, [module.num, module.title, module.filename]);
    }

    // Create admin user
    const adminUsername = process.env.ADMIN_USERNAME || 'admin';
    const adminPassword = process.env.ADMIN_PASSWORD || 'changeme123';
    const passwordHash = await bcrypt.hash(adminPassword, 10);

    await client.query(`
      INSERT INTO admin_users (username, password_hash)
      VALUES ($1, $2)
      ON CONFLICT (username) DO UPDATE
      SET password_hash = EXCLUDED.password_hash
    `, [adminUsername, passwordHash]);

    await client.query('COMMIT');
    console.log('✅ База данных успешно инициализирована!');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Ошибка при инициализации БД:', error.message);
    throw error;
  } finally {
    client.release();
  }
}

module.exports = autoInitDB;
