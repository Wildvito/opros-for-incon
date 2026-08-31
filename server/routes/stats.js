const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { requireAuth } = require('../middleware/auth');

router.get('/summary', requireAuth, async (req, res) => {
  try {
    const totalCount = await pool.query('SELECT COUNT(*) as count FROM survey_responses');

    const latest = await pool.query(
      'SELECT submitted_at FROM survey_responses ORDER BY submitted_at DESC LIMIT 1'
    );

    const moduleStats = await pool.query(`
      SELECT
        m.module_number,
        m.title,
        COUNT(CASE WHEN mr.answer = 'Интересен' THEN 1 END) as interested,
        COUNT(CASE WHEN mr.answer = 'Не интересен' THEN 1 END) as not_interested,
        COUNT(CASE WHEN mr.answer = 'Нужна дополнительная информация' THEN 1 END) as needs_info,
        COUNT(*) as total
      FROM modules m
      LEFT JOIN module_responses mr ON m.module_number = mr.module_number
      GROUP BY m.module_number, m.title
      ORDER BY m.module_number
    `);

    res.json({
      totalResponses: parseInt(totalCount.rows[0].count),
      latestSubmission: latest.rows[0]?.submitted_at || null,
      moduleStats: moduleStats.rows
    });
  } catch (error) {
    console.error('Stats summary error:', error);
    res.status(500).json({ error: 'Ошибка при получении статистики' });
  }
});

router.get('/responses', requireAuth, async (req, res) => {
  try {
    const responses = await pool.query(`
      SELECT
        sr.id,
        sr.full_name,
        sr.email,
        sr.phone,
        sr.submitted_at,
        json_agg(
          json_build_object(
            'moduleNumber', mr.module_number,
            'answer', mr.answer
          ) ORDER BY mr.module_number
        ) as modules
      FROM survey_responses sr
      LEFT JOIN module_responses mr ON sr.id = mr.response_id
      GROUP BY sr.id
      ORDER BY sr.submitted_at DESC
    `);

    console.log('Sample response data:', JSON.stringify(responses.rows[0], null, 2));
    res.json({ responses: responses.rows });
  } catch (error) {
    console.error('Responses fetch error:', error);
    res.status(500).json({ error: 'Ошибка при получении ответов' });
  }
});

router.get('/export', requireAuth, async (req, res) => {
  try {
    const responses = await pool.query(`
      SELECT
        sr.id,
        sr.full_name,
        sr.email,
        sr.phone,
        sr.submitted_at,
        m.module_number,
        m.title,
        mr.answer
      FROM survey_responses sr
      JOIN module_responses mr ON sr.id = mr.response_id
      JOIN modules m ON mr.module_number = m.module_number
      ORDER BY sr.submitted_at DESC, m.module_number
    `);

    let csv = 'ID,ФИО,Email,Телефон,Дата отправки,Номер модуля,Название модуля,Ответ\n';

    responses.rows.forEach(row => {
      csv += `${row.id},"${row.full_name}","${row.email}","${row.phone || ''}","${row.submitted_at}",${row.module_number},"${row.title}","${row.answer}"\n`;
    });

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename=survey-results.csv');
    res.send('\ufeff' + csv);
  } catch (error) {
    console.error('Export error:', error);
    res.status(500).json({ error: 'Ошибка при экспорте данных' });
  }
});

module.exports = router;
