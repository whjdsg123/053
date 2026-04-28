const express = require('express');
const router = express.Router();
const { Op } = require('sequelize');
const response = require('../utils/response');
const auth = require('../middleware/auth');
const { User, Order, OrderItem, Dish } = require('../models');

router.get('/', auth(['super_admin', 'admin', 'manager']), async (req, res, next) => {
  try {
    const { keyword, role, status, page = 1, pageSize = 20 } = req.query;

    const where = {};
    if (keyword) {
      where[Op.or] = [
        { nickname: { [Op.like]: `%${keyword}%` } },
        { phone: { [Op.like]: `%${keyword}%` } }
      ];
    }
    if (role) where.role = role;
    if (status !== undefined) where.status = status;

    const { count, rows } = await User.findAndCountAll({
      where,
      attributes: { exclude: ['password', 'deletedAt'] },
      order: [['createdAt', 'DESC']],
      limit: parseInt(pageSize),
      offset: (parseInt(page) - 1) * parseInt(pageSize)
    });

    res.json(response.success(response.paginate(rows, count, page, pageSize)));
  } catch (error) {
    next(error);
  }
});

router.get('/profile', auth(), async (req, res, next) => {
  try {
    const userId = req.user.id;

    const user = await User.findByPk(userId, {
      attributes: { exclude: ['password', 'deletedAt'] }
    });

    if (!user) {
      return res.status(404).json(response.error('用户不存在', 404));
    }

    const [orderCount, totalSpent] = await Promise.all([
      Order.count({ where: { userId, status: { [Op.notIn]: ['cancelled'] } } }),
      Order.sum('paidAmount', { where: { userId, paymentStatus: 'paid' } })
    ]);

    const stats = {
      orderCount: orderCount || 0,
      totalSpent: totalSpent || 0
    };

    res.json(response.success({
      ...user.toJSON(),
      stats
    }));
  } catch (error) {
    next(error);
  }
});

router.put('/profile', auth(), async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { nickname, avatar, phone, gender } = req.body;

    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json(response.error('用户不存在', 404));
    }

    if (nickname) user.nickname = nickname;
    if (avatar) user.avatar = avatar;
    if (phone) user.phone = phone;
    if (gender !== undefined) user.gender = gender;

    await user.save();

    res.json(response.success(user, '更新成功'));
  } catch (error) {
    next(error);
  }
});

router.get('/orders', auth(), async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { status, page = 1, pageSize = 20 } = req.query;

    const where = { userId };
    if (status) where.status = status;

    const { count, rows } = await Order.findAndCountAll({
      where,
      include: [
        {
          model: OrderItem,
          as: 'items',
          include: [
            {
              model: Dish,
              as: 'dish',
              attributes: ['id', 'name', 'image']
            }
          ]
        },
        {
          model: require('../models/Table').default,
          as: 'table',
          attributes: ['id', 'tableNumber', 'tableName']
        }
      ],
      order: [['createdAt', 'DESC']],
      limit: parseInt(pageSize),
      offset: (parseInt(page) - 1) * parseInt(pageSize)
    });

    res.json(response.success(response.paginate(rows, count, page, pageSize)));
  } catch (error) {
    next(error);
  }
});

router.get('/orders/:id', auth(), async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const order = await Order.findOne({
      where: { id, userId },
      include: [
        {
          model: OrderItem,
          as: 'items',
          include: [
            {
              model: Dish,
              as: 'dish',
              attributes: ['id', 'name', 'image']
            }
          ]
        },
        {
          model: require('../models/Table').default,
          as: 'table',
          attributes: ['id', 'tableNumber', 'tableName']
        },
        {
          model: require('../models/Payment').default,
          as: 'payment',
          attributes: ['id', 'paymentNo', 'amount', 'method', 'status', 'paidAt']
        }
      ]
    });

    if (!order) {
      return res.status(404).json(response.error('订单不存在', 404));
    }

    res.json(response.success(order));
  } catch (error) {
    next(error);
  }
});

router.put('/status/:id', auth(['super_admin', 'admin']), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json(response.error('用户不存在', 404));
    }

    user.status = status;
    await user.save();

    res.json(response.success(user, '状态更新成功'));
  } catch (error) {
    next(error);
  }
});

module.exports = router;
