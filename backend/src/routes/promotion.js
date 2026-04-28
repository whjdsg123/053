const express = require('express');
const router = express.Router();
const { Op } = require('sequelize');
const response = require('../utils/response');
const auth = require('../middleware/auth');
const { Promotion } = require('../models');

router.get('/', async (req, res, next) => {
  try {
    const { status, type, active, page = 1, pageSize = 20 } = req.query;

    const where = {};
    if (status) where.status = status;
    if (type) where.type = type;
    if (active === 'true') {
      where.status = 'active';
      where.startTime = { [Op.lte]: new Date() };
      where.endTime = { [Op.gte]: new Date() };
    }

    const { count, rows } = await Promotion.findAndCountAll({
      where,
      order: [
        ['sort', 'ASC'],
        ['createdAt', 'DESC']
      ],
      limit: parseInt(pageSize),
      offset: (parseInt(page) - 1) * parseInt(pageSize)
    });

    res.json(response.success(response.paginate(rows, count, page, pageSize)));
  } catch (error) {
    next(error);
  }
});

router.get('/active', async (req, res, next) => {
  try {
    const now = new Date();

    const promotions = await Promotion.findAll({
      where: {
        status: 'active',
        startTime: { [Op.lte]: now },
        endTime: { [Op.gte]: now }
      },
      order: [
        ['sort', 'ASC'],
        ['createdAt', 'DESC']
      ]
    });

    res.json(response.success(promotions));
  } catch (error) {
    next(error);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const promotion = await Promotion.findByPk(id);

    if (!promotion) {
      return res.status(404).json(response.error('活动不存在', 404));
    }

    res.json(response.success(promotion));
  } catch (error) {
    next(error);
  }
});

router.post('/', auth(['super_admin', 'admin', 'manager']), async (req, res, next) => {
  try {
    const promotionData = req.body;

    const promotion = await Promotion.create(promotionData);

    res.json(response.success(promotion, '活动创建成功'));
  } catch (error) {
    next(error);
  }
});

router.put('/:id', auth(['super_admin', 'admin', 'manager']), async (req, res, next) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const promotion = await Promotion.findByPk(id);
    if (!promotion) {
      return res.status(404).json(response.error('活动不存在', 404));
    }

    await promotion.update(updateData);

    res.json(response.success(promotion, '活动更新成功'));
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', auth(['super_admin', 'admin']), async (req, res, next) => {
  try {
    const { id } = req.params;

    const promotion = await Promotion.findByPk(id);
    if (!promotion) {
      return res.status(404).json(response.error('活动不存在', 404));
    }

    await promotion.destroy();

    res.json(response.success(null, '删除成功'));
  } catch (error) {
    next(error);
  }
});

router.put('/:id/status', auth(['super_admin', 'admin', 'manager']), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const promotion = await Promotion.findByPk(id);
    if (!promotion) {
      return res.status(404).json(response.error('活动不存在', 404));
    }

    promotion.status = status;
    await promotion.save();

    res.json(response.success(promotion, '状态更新成功'));
  } catch (error) {
    next(error);
  }
});

router.post('/calculate', async (req, res, next) => {
  try {
    const { promotionId, items, totalAmount } = req.body;

    if (!promotionId) {
      return res.json(response.success({
        discountAmount: 0,
        finalAmount: totalAmount
      }));
    }

    const promotion = await Promotion.findByPk(promotionId);

    if (!promotion) {
      return res.status(404).json(response.error('活动不存在', 404));
    }

    const now = new Date();
    if (promotion.status !== 'active' ||
        promotion.startTime > now ||
        promotion.endTime < now) {
      return res.status(400).json(response.error('活动已过期或未开始', 400));
    }

    let discountAmount = 0;
    let applicableAmount = totalAmount;

    if (promotion.minAmount && totalAmount < promotion.minAmount) {
      return res.json(response.success({
        discountAmount: 0,
        finalAmount: totalAmount,
        message: `需满${promotion.minAmount}元才能享受优惠`
      }));
    }

    switch (promotion.type) {
      case 'discount':
        discountAmount = totalAmount * (1 - promotion.discountValue);
        break;

      case 'full_reduction':
        if (totalAmount >= promotion.fullAmount) {
          discountAmount = promotion.reductionAmount;
        }
        break;

      case 'special':
        discountAmount = 0;
        break;

      default:
        break;
    }

    discountAmount = Math.round(discountAmount * 100) / 100;
    const finalAmount = Math.round((totalAmount - discountAmount) * 100) / 100;

    res.json(response.success({
      promotionId: promotion.id,
      promotionName: promotion.name,
      promotionType: promotion.type,
      discountAmount,
      finalAmount,
      message: promotion.description
    }));
  } catch (error) {
    next(error);
  }
});

module.exports = router;
