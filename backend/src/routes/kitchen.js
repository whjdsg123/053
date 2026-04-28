const express = require('express');
const router = express.Router();
const { Op } = require('sequelize');
const response = require('../utils/response');
const auth = require('../middleware/auth');
const { KitchenTask, Station, Order, OrderItem, Dish, Category } = require('../models');
const wsService = require('../services/websocket');

router.get('/tasks', auth(['super_admin', 'admin', 'manager', 'staff', 'cook']), async (req, res, next) => {
  try {
    const { stationId, status, page = 1, pageSize = 50 } = req.query;

    const where = {};
    if (stationId) where.stationId = stationId;
    if (status) where.status = status;

    const { count, rows } = await KitchenTask.findAndCountAll({
      where,
      include: [
        {
          model: Station,
          as: 'station',
          attributes: ['id', 'name', 'code']
        },
        {
          model: Order,
          as: 'order',
          attributes: ['id', 'orderNo', 'tableNumber', 'peopleCount', 'createdAt']
        },
        {
          model: OrderItem,
          as: 'orderItem',
          include: [
            {
              model: Dish,
              as: 'dish',
              attributes: ['id', 'name', 'image']
            }
          ]
        }
      ],
      order: [
        ['isUrgent', 'DESC'],
        ['priority', 'DESC'],
        ['createdAt', 'ASC']
      ],
      limit: parseInt(pageSize),
      offset: (parseInt(page) - 1) * parseInt(pageSize)
    });

    res.json(response.success(response.paginate(rows, count, page, pageSize)));
  } catch (error) {
    next(error);
  }
});

router.get('/tasks/pending', auth(['super_admin', 'admin', 'manager', 'staff', 'cook']), async (req, res, next) => {
  try {
    const { stationId } = req.query;

    const where = {
      status: { [Op.in]: ['pending', 'preparing'] }
    };
    if (stationId) where.stationId = stationId;

    const tasks = await KitchenTask.findAll({
      where,
      include: [
        {
          model: Station,
          as: 'station',
          attributes: ['id', 'name', 'code']
        },
        {
          model: Order,
          as: 'order',
          attributes: ['id', 'orderNo', 'tableNumber', 'peopleCount', 'createdAt']
        }
      ],
      order: [
        ['isUrgent', 'DESC'],
        ['priority', 'DESC'],
        ['createdAt', 'ASC']
      ]
    });

    const pendingTasks = tasks.filter(t => t.status === 'pending');
    const preparingTasks = tasks.filter(t => t.status === 'preparing');

    res.json(response.success({
      pending: pendingTasks,
      preparing: preparingTasks,
      pendingCount: pendingTasks.length,
      preparingCount: preparingTasks.length
    }));
  } catch (error) {
    next(error);
  }
});

router.put('/tasks/:id/start', auth(['super_admin', 'admin', 'manager', 'staff', 'cook']), async (req, res, next) => {
  try {
    const { id } = req.params;
    const cookUserId = req.user.id;

    const task = await KitchenTask.findByPk(id, {
      include: [
        {
          model: Order,
          as: 'order'
        }
      ]
    });

    if (!task) {
      return res.status(404).json(response.error('任务不存在', 404));
    }

    if (task.status !== 'pending') {
      return res.status(400).json(response.error('任务状态不正确', 400));
    }

    task.status = 'preparing';
    task.cookStatus = 'cooking';
    task.startedAt = new Date();
    task.cookUserId = cookUserId;
    await task.save();

    const orderItem = await OrderItem.findByPk(task.orderItemId);
    if (orderItem) {
      orderItem.status = 'preparing';
      orderItem.cookStatus = 'cooking';
      orderItem.startedAt = new Date();
      await orderItem.save();
    }

    if (task.order && task.order.userId) {
      wsService.sendToUser(task.order.userId, {
        type: 'dish_preparing',
        data: {
          orderId: task.orderId,
          dishName: task.dishName,
          quantity: task.quantity
        }
      });
    }

    res.json(response.success(task, '已开始制作'));
  } catch (error) {
    next(error);
  }
});

router.put('/tasks/:id/complete', auth(['super_admin', 'admin', 'manager', 'staff', 'cook']), async (req, res, next) => {
  try {
    const { id } = req.params;

    const task = await KitchenTask.findByPk(id, {
      include: [
        {
          model: Order,
          as: 'order'
        }
      ]
    });

    if (!task) {
      return res.status(404).json(response.error('任务不存在', 404));
    }

    if (task.status !== 'preparing') {
      return res.status(400).json(response.error('任务状态不正确', 400));
    }

    const completedAt = new Date();
    task.status = 'completed';
    task.cookStatus = 'done';
    task.completedAt = completedAt;

    if (task.startedAt) {
      task.actualTime = Math.round((completedAt - task.startedAt) / 60000);
    }

    await task.save();

    const orderItem = await OrderItem.findByPk(task.orderItemId);
    if (orderItem) {
      orderItem.status = 'completed';
      orderItem.cookStatus = 'done';
      orderItem.completedAt = completedAt;
      if (task.actualTime) orderItem.cookTime = task.actualTime;
      await orderItem.save();
    }

    if (task.order && task.order.userId) {
      wsService.sendToUser(task.order.userId, {
        type: 'dish_ready',
        data: {
          orderId: task.orderId,
          dishName: task.dishName,
          quantity: task.quantity
        }
      });
    }

    await checkOrderAllCompleted(task.orderId);

    res.json(response.success(task, '已完成制作'));
  } catch (error) {
    next(error);
  }
});

async function checkOrderAllCompleted(orderId) {
  const order = await Order.findByPk(orderId, {
    include: [
      {
        model: KitchenTask,
        as: 'tasks'
      }
    ]
  });

  if (!order) return;

  const allCompleted = order.tasks.every(task =>
    task.status === 'completed' || task.status === 'cancelled'
  );

  if (allCompleted && order.status !== 'completed') {
    order.status = 'ready';
    order.servedAt = new Date();
    await order.save();

    if (order.userId) {
      wsService.sendToUser(order.userId, {
        type: 'order_ready',
        data: {
          orderId: order.id,
          orderNo: order.orderNo,
          message: '您的订单已全部制作完成，请取餐！'
        }
      });
    }
  }
}

router.put('/tasks/:id/cancel', auth(['super_admin', 'admin', 'manager']), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const task = await KitchenTask.findByPk(id);
    if (!task) {
      return res.status(404).json(response.error('任务不存在', 404));
    }

    task.status = 'cancelled';
    await task.save();

    const orderItem = await OrderItem.findByPk(task.orderItemId);
    if (orderItem) {
      orderItem.status = 'cancelled';
      await orderItem.save();
    }

    res.json(response.success(task, '任务已取消'));
  } catch (error) {
    next(error);
  }
});

router.put('/tasks/:id/urgent', auth(['super_admin', 'admin', 'manager']), async (req, res, next) => {
  try {
    const { id } = req.params;

    const task = await KitchenTask.findByPk(id);
    if (!task) {
      return res.status(404).json(response.error('任务不存在', 404));
    }

    task.isUrgent = true;
    task.priority = 100;
    await task.save();

    wsService.sendToStation(task.stationId, {
      type: 'task_urgent',
      data: {
        taskId: task.id,
        dishName: task.dishName,
        tableNumber: task.tableNumber
      }
    });

    res.json(response.success(task, '已设为加急'));
  } catch (error) {
    next(error);
  }
});

router.get('/statistics', auth(['super_admin', 'admin', 'manager']), async (req, res, next) => {
  try {
    const { stationId, startDate, endDate } = req.query;

    const where = {
      status: 'completed'
    };
    if (stationId) where.stationId = stationId;
    if (startDate) where.createdAt = { [Op.gte]: new Date(startDate) };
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
      ]
    });

    const stationStats = {};
    tasks.forEach(task => {
      const stationName = task.station?.name || '未知';
      if (!stationStats[stationName]) {
        stationStats[stationName] = {
          stationId: task.stationId,
          stationName,
          total: 0,
          totalTime: 0,
          avgTime: 0
        };
      }
      stationStats[stationName].total++;
      if (task.actualTime) {
        stationStats[stationName].totalTime += task.actualTime;
      }
    });

    const statsList = Object.values(stationStats).map(s => ({
      ...s,
      avgTime: s.total > 0 ? Math.round(s.totalTime / s.total) : 0
    }));

    const totalTasks = tasks.length;
    const totalTime = tasks.reduce((sum, t) => sum + (t.actualTime || 0), 0);
    const avgTime = totalTasks > 0 ? Math.round(totalTime / totalTasks) : 0;

    res.json(response.success({
      summary: {
        totalTasks,
        totalTime,
        avgTime
      },
      byStation: statsList
    }));
  } catch (error) {
    next(error);
  }
});

module.exports = router;
