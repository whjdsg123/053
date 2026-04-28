const express = require('express');
const router = express.Router();
const { Op, Sequelize } = require('sequelize');
const response = require('../utils/response');
const auth = require('../middleware/auth');
const { Order, OrderItem, Dish, Category, User, Table, KitchenTask, Station, Queue, Payment } = require('../models');

router.get('/overview', auth(['super_admin', 'admin', 'manager']), async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const where = {};
    if (startDate) {
      where.createdAt = { [Op.gte]: new Date(startDate) };
    }
    if (endDate) {
      where.createdAt = {
        ...where.createdAt,
        [Op.lte]: new Date(new Date(endDate).setHours(23, 59, 59))
      };
    }

    const todayWhere = {
      createdAt: { [Op.between]: [today, tomorrow] }
    };

    const [
      todayOrderCount,
      todayRevenue,
      totalOrderCount,
      totalRevenue,
      customerCount,
      pendingOrders,
      occupiedTables,
      activeQueues
    ] = await Promise.all([
      Order.count({ where: { ...todayWhere, status: { [Op.notIn]: ['cancelled', 'refunded'] } } }),
      Order.sum('paidAmount', { where: { ...todayWhere, paymentStatus: 'paid' } }),
      Order.count({ where: { ...where, status: { [Op.notIn]: ['cancelled', 'refunded'] } } }),
      Order.sum('paidAmount', { where: { ...where, paymentStatus: 'paid' } }),
      User.count(),
      Order.count({ where: { status: { [Op.in]: ['confirmed', 'preparing'] } } }),
      Table.count({ where: { status: 'occupied' } }),
      Queue.count({ where: { status: { [Op.in]: ['waiting', 'calling'] } } })
    ]);

    res.json(response.success({
      today: {
        orderCount: todayOrderCount || 0,
        revenue: todayRevenue || 0
      },
      period: {
        orderCount: totalOrderCount || 0,
        revenue: totalRevenue || 0
      },
      summary: {
        customerCount: customerCount || 0,
        pendingOrders: pendingOrders || 0,
        occupiedTables: occupiedTables || 0,
        activeQueues: activeQueues || 0
      }
    }));
  } catch (error) {
    next(error);
  }
});

router.get('/sales-trend', auth(['super_admin', 'admin', 'manager']), async (req, res, next) => {
  try {
    const { type = 'day', startDate, endDate } = req.query;

    const where = {
      paymentStatus: 'paid',
      status: { [Op.notIn]: ['cancelled', 'refunded'] }
    };

    if (startDate) {
      where.createdAt = { [Op.gte]: new Date(startDate) };
    }
    if (endDate) {
      where.createdAt = {
        ...where.createdAt,
        [Op.lte]: new Date(new Date(endDate).setHours(23, 59, 59))
      };
    }

    let dateFormat;
    switch (type) {
      case 'hour':
        dateFormat = '%Y-%m-%d %H:00';
        break;
      case 'day':
        dateFormat = '%Y-%m-%d';
        break;
      case 'week':
        dateFormat = '%Y-%u';
        break;
      case 'month':
        dateFormat = '%Y-%m';
        break;
      default:
        dateFormat = '%Y-%m-%d';
    }

    const data = await Order.findAll({
      where,
      attributes: [
        [Sequelize.fn('DATE_FORMAT', Sequelize.col('createdAt'), dateFormat), 'date'],
        [Sequelize.fn('COUNT', Sequelize.col('id')), 'orderCount'],
        [Sequelize.fn('SUM', Sequelize.col('paidAmount')), 'revenue']
      ],
      group: ['date'],
      order: [['date', 'ASC']]
    });

    res.json(response.success(data));
  } catch (error) {
    next(error);
  }
});

router.get('/top-dishes', auth(['super_admin', 'admin', 'manager']), async (req, res, next) => {
  try {
    const { limit = 10, startDate, endDate, categoryId } = req.query;

    const where = {};
    if (categoryId) where.categoryId = categoryId;

    const orderItemWhere = {};
    if (startDate) {
      orderItemWhere.createdAt = { [Op.gte]: new Date(startDate) };
    }
    if (endDate) {
      orderItemWhere.createdAt = {
        ...orderItemWhere.createdAt,
        [Op.lte]: new Date(new Date(endDate).setHours(23, 59, 59))
      };
    }

    const data = await OrderItem.findAll({
      where: orderItemWhere,
      attributes: [
        'dishId',
        'dishName',
        [Sequelize.fn('SUM', Sequelize.col('quantity')), 'totalQuantity'],
        [Sequelize.fn('SUM', Sequelize.col('subtotal')), 'totalRevenue']
      ],
      include: [
        {
          model: Dish,
          as: 'dish',
          attributes: ['id', 'name', 'image', 'categoryId'],
          include: [
            {
              model: Category,
              as: 'category',
              attributes: ['id', 'name']
            }
          ],
          where
        }
      ],
      group: ['dishId', 'dishName'],
      order: [[Sequelize.literal('totalQuantity'), 'DESC']],
      limit: parseInt(limit)
    });

    res.json(response.success(data));
  } catch (error) {
    next(error);
  }
});

router.get('/cook-time', auth(['super_admin', 'admin', 'manager']), async (req, res, next) => {
  try {
    const { stationId, startDate, endDate } = req.query;

    const where = {
      status: 'completed',
      actualTime: { [Op.ne]: null }
    };

    if (stationId) where.stationId = stationId;
    if (startDate) {
      where.createdAt = { [Op.gte]: new Date(startDate) };
    }
    if (endDate) {
      where.createdAt = {
        ...where.createdAt,
        [Op.lte]: new Date(new Date(endDate).setHours(23, 59, 59))
      };
    }

    const tasks = await KitchenTask.findAll({
      where,
      include: [
        {
          model: Station,
          as: 'station',
          attributes: ['id', 'name']
        }
      ],
      attributes: [
        'stationId',
        [Sequelize.fn('COUNT', Sequelize.col('id')), 'totalTasks'],
        [Sequelize.fn('AVG', Sequelize.col('actualTime')), 'avgTime'],
        [Sequelize.fn('MIN', Sequelize.col('actualTime')), 'minTime'],
        [Sequelize.fn('MAX', Sequelize.col('actualTime')), 'maxTime']
      ],
      group: ['stationId']
    });

    const overallStats = await KitchenTask.findOne({
      where,
      attributes: [
        [Sequelize.fn('COUNT', Sequelize.col('id')), 'totalTasks'],
        [Sequelize.fn('AVG', Sequelize.col('actualTime')), 'avgTime'],
        [Sequelize.fn('MIN', Sequelize.col('actualTime')), 'minTime'],
        [Sequelize.fn('MAX', Sequelize.col('actualTime')), 'maxTime']
      ]
    });

    res.json(response.success({
      overall: overallStats,
      byStation: tasks
    }));
  } catch (error) {
    next(error);
  }
});

router.get('/table-usage', auth(['super_admin', 'admin', 'manager']), async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;

    const where = {
      status: { [Op.notIn]: ['cancelled', 'refunded'] }
    };

    if (startDate) {
      where.createdAt = { [Op.gte]: new Date(startDate) };
    }
    if (endDate) {
      where.createdAt = {
        ...where.createdAt,
        [Op.lte]: new Date(new Date(endDate).setHours(23, 59, 59))
      };
    }

    const data = await Order.findAll({
      where,
      attributes: [
        'tableId',
        'tableNumber',
        [Sequelize.fn('COUNT', Sequelize.col('id')), 'orderCount'],
        [Sequelize.fn('SUM', Sequelize.col('paidAmount')), 'totalRevenue']
      ],
      include: [
        {
          model: Table,
          as: 'table',
          attributes: ['id', 'tableNumber', 'tableName', 'area', 'capacity']
        }
      ],
      group: ['tableId', 'tableNumber'],
      order: [[Sequelize.literal('totalRevenue'), 'DESC']]
    });

    res.json(response.success(data));
  } catch (error) {
    next(error);
  }
});

router.get('/payment-methods', auth(['super_admin', 'admin', 'manager']), async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;

    const where = {
      status: 'success'
    };

    if (startDate) {
      where.paidAt = { [Op.gte]: new Date(startDate) };
    }
    if (endDate) {
      where.paidAt = {
        ...where.paidAt,
        [Op.lte]: new Date(new Date(endDate).setHours(23, 59, 59))
      };
    }

    const data = await Payment.findAll({
      where,
      attributes: [
        'method',
        [Sequelize.fn('COUNT', Sequelize.col('id')), 'count'],
        [Sequelize.fn('SUM', Sequelize.col('amount')), 'totalAmount']
      ],
      group: ['method']
    });

    res.json(response.success(data));
  } catch (error) {
    next(error);
  }
});

module.exports = router;
