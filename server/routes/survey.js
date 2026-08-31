const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const pool = require('../config/database');

const validateSurvey = [
  body('fullName').trim().isLength({ min: 2, max: 255 }).escape(),
  body('email').trim().notEmpty().withMessage('Email обязателен').isLength({ max: 255 }),
  body('phone').optional({ nullable: true, checkFalsy: true }).trim().isLength({ max: 50 }),
  body('modules').isArray({ min: 12, max: 12 }),
  body('modules.*.moduleNumber').isInt({ min: 1, max: 12 }),
  body('modules.*.answer').isIn(['Интересен', 'Не интересен', 'Нужна дополнительная информация'])
];

router.post('/submit', validateSurvey, async (req, res) => {
  console.log('Received survey submission:', {
    fullName: req.body.fullName,
    email: req.body.email,
    modulesCount: req.body.modules?.length,
    modules: req.body.modules
  });

  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    console.error('Validation errors:', JSON.stringify(errors.array(), null, 2));
    return res.status(400).json({
      error: 'Ошибка валидации данных. Проверьте правильность заполнения формы.',
      details: errors.array()
    });
  }

  const { fullName, email, phone, modules } = req.body;
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const responseResult = await client.query(
      'INSERT INTO survey_responses (full_name, email, phone, ip_address, user_agent) VALUES ($1, $2, $3, $4, $5) RETURNING id',
      [fullName, email, phone || null, req.ip, req.get('user-agent')]
    );

    const responseId = responseResult.rows[0].id;

    for (const module of modules) {
      await client.query(
        'INSERT INTO module_responses (response_id, module_number, answer) VALUES ($1, $2, $3)',
        [responseId, module.moduleNumber, module.answer]
      );
    }

    await client.query('COMMIT');
    console.log('Survey submitted successfully, response ID:', responseId);
    res.status(201).json({ success: true, message: 'Опрос успешно отправлен' });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Survey submission error:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ error: 'Не удалось отправить опрос', details: error.message });
  } finally {
    client.release();
  }
});

module.exports = router;
