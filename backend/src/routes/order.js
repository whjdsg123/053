const express = require('express');
const router = express.Router();
const { Op } = require('sequelize');
const response = require('../utils/response');
const auth = require('../middleware/auth');
const { Order, OrderItem, Dish, User, Table, Payment, Station, Category, KitchenTask } = require('../models');
const wsService = require('../services/websocket');

router.get('/', auth(), async (req, res, next) => {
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
          model: Table,
          as: 'table',
          attributes: ['id', 'tableNumber', 'tableName']
        },
        {
          model: Payment,
          as: 'payment',
          attributes: ['id', 'paymentNo', 'amount', 'method', 'status', 'paidAt']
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

router.get('/admin/list', auth(['super_admin', 'admin', 'manager', 'staff']), async (req, res, next) => {
  try {
    const { status, tableId, keyword, startDate, endDate, page = 1, pageSize = 20 } = req.query;

    const where = {};
    if (status) where.status = status;
    if (tableId) where.tableId = tableId;
    if (keyword) {
      where[Op.or] = [
        { orderNo: { [Op.like]: `%${keyword}%` } },
        { customerName: { [Op.like]: `%${keyword}%` } },
        { customerPhone: { [Op.like]: `%${keyword}%` } }
      ];
    }
    if (startDate) {
      where.createdAt = { [Op.gte]: new Date(startDate) };
    }
    if (endDate) {
      where.createdAt = {
        ...where.createdAt,
        [Op.lte]: new Date(new Date(endDate).setHours(23, 59, 59))
      };
    }

    const { count, rows } = await Order.findAndCountAll({
      where,
      include: [
        {
          model: OrderItem,
          as: 'items'
        },
        {
          model: Table,
          as: 'table',
          attributes: ['id', 'tableNumber', 'tableName']
        },
        {
          model: User,
          as: 'user',
          attributes: ['id', 'nickname', 'avatar', 'phone']
        },
        {
          model: Payment,
          as: 'payment',
          attributes: ['id', 'paymentNo', 'amount', 'method', 'status']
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

router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const order = await Order.findByPk(id, {
      include: [
        {
          model: OrderItem,
          as: 'items',
          include: [
            {
              model: Dish,
              as: 'dish',
              attributes: ['id', 'name', 'image', 'spiciness']
            }
          ]
        },
        {
          model: Table,
          as: 'table',
          attributes: ['id', 'tableNumber', 'tableName', 'area']
        },
        {
          model: User,
          as: 'user',
          attributes: ['id', 'nickname', 'avatar']
        },
        {
          model: Payment,
          as: 'payment'
        },
        {
          model: KitchenTask,
          as: 'tasks',
          include: [
            {
              model: Station,
              as: 'station',
              attributes: ['id', 'name']
            }
          ]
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

router.post('/', auth(), async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { tableId, tableNumber, items, peopleCount, remark, type = 'dinein' } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json(response.error('请选择菜品', 400));
    }

    let totalAmount = 0;
    const orderItems = [];

    for (const item of items) {
      const dish = await Dish.findByPk(item.dishId);
      if (!dish) {
        return res.status(400).json(response.error(`菜品ID ${item.dishId} 不存在`, 400));
      }
      if (dish.status !== 'available') {
        return res.status(400).json(response.error(`菜品「${dish.name}」已下架或售罄`, 400));
      }

      const price = dish.discountPrice || dish.price;
      const subtotal = price * item.quantity;
      totalAmount += subtotal;

      orderItems.push({
        dishId: dish.id,
        dishName: dish.name,
        dishImage: dish.image,
        price,
        originalPrice: dish.price,
        quantity: item.quantity,
        subtotal,
        specification: item.specification,
        specificationText: item.specificationText,
        remark: item.remark,
        spiciness: item.spiciness || dish.spiciness
      });
    }

    const order = await Order.create({
      userId,
      tableId,
      tableNumber,
      peopleCount,
      type,
      totalAmount,
      discountAmount: 0,
      payableAmount: totalAmount,
      paidAmount: 0,
      status: 'pending',
      paymentStatus: 'unpaid',
      remark
    });

    for (const item of orderItems) {
      item.orderId = order.id;
      await OrderItem.create(item);
    }

    await createKitchenTasks(order.id);

    res.json(response.success({
      orderId: order.id,
      orderNo: order.orderNo,
      totalAmount: order.totalAmount,
      payableAmount: order.payableAmount
    }, '订单创建成功'));
  } catch (error) {
    next(error);
  }
});

async function createKitchenTasks(orderId) {
  const order = await Order.findByPk(orderId, {
    include: [
      {
        model: OrderItem,
        as: 'items'
      }
    ]
  });

  if (!order) return;

  for (const item of order.items) {
    const dish = await Dish.findByPk(item.dishId, {
      include: [
        {
          model: Category,
          as: 'category',
          include: [
            {
              model: Station,
              as: 'station'
            }
          ]
        }
      ]
    });

    const station = dish?.category?.station;
    if (station) {
      await KitchenTask.create({
        orderId,
        orderItemId: item.id,
        stationId: station.id,
        tableNumber: order.tableNumber,
        orderNo: order.orderNo,
        dishName: item.dishName,
        dishImage: item.dishImage,
        quantity: item.quantity,
        specification: item.specification,
        specificationText: item.specificationText,
        remark: item.remark,
        spiciness: item.spiciness,
        status: 'pending',
        estimatedTime: dish.averageCookTime || 10
      });

      wsService.sendToStation(station.id, {
        type: 'new_task',
        data: {
          orderId,
          tableNumber: order.tableNumber,
          dishName: item.dishName,
          quantity: item.quantity
        }
      });
    }
  }
}

router.put('/:id/status', auth(['super_admin', 'admin', 'manager', 'staff']), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, remark } = req.body;

    const order = await Order.findByPk(id);
    if (!order) {
      return res.status(404).json(response.error('订单不存在', 404));
    }

    const oldStatus = order.status;
    order.status = status;

    if (status === 'confirmed') {
    } else if (status === 'completed') {
      order.completedAt = new Date();
    } else if (status === 'cancelled') {
      order.cancelledAt = new Date();
      order.cancelReason = remark;
    }

    await order.save();

    if (order.userId) {
      wsService.sendToUser(order.userId, {
        type: 'order_status_change',
        data: {
          orderId: order.id,
          orderNo: order.orderNo,
          oldStatus,
          newStatus: status
        }
      });
    }

    res.json(response.success(order, '订单状态更新成功'));
  } catch (error) {
    next(error);
  }
});

router.post('/:id/cancel', auth(), async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const { reason } = req.body;

    const order = await Order.findOne({
      where: { id, userId }
    });

    if (!order) {
      return res.status(404).json(response.error('订单不存在', 404));
    }

    if (!['pending', 'confirmed'].includes(order.status)) {
      return res.status(400).json(response.error('该订单无法取消', 400));
    }

    order.status = 'cancelled';
    order.cancelledAt = new Date();
    order.cancelReason = reason;
    await order.save();

    res.json(response.success(order, '订单已取消'));
  } catch (error) {
    next(error);
  }
});

module.exports = router;
