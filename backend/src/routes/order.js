const express = require('express');
const router = express.Router();
const { Op } = require('sequelize');
const response = require('../utils/response');
const auth = require('../middleware/auth');
const { Order, OrderItem, Dish, User, Table, Payment, Station, Category, KitchenTask } = require('../models');
const { wsService, wechatService, paymentService, printService, inventoryService } = require('../services');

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

router.get('/table/:tableId/pending', auth(), async (req, res, next) => {
  try {
    const { tableId } = req.params;

    const orders = await Order.findAll({
      where: {
        tableId,
        status: { [Op.in]: ['pending', 'confirmed', 'preparing'] }
      },
      include: [
        {
          model: OrderItem,
          as: 'items'
        },
        {
          model: User,
          as: 'user',
          attributes: ['id', 'nickname', 'avatar']
        }
      ],
      order: [['createdAt', 'ASC']]
    });

    res.json(response.success(orders));
  } catch (error) {
    next(error);
  }
});

router.post('/', auth(), async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { tableId, tableNumber, items, peopleCount, remark, type = 'dinein', mergeOrderIds } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json(response.error('请选择菜品', 400));
    }

    for (const item of items) {
      const stockCheck = await inventoryService.checkDishStock(item.dishId, item.quantity);
      if (!stockCheck.available) {
        return res.status(400).json(response.error(stockCheck.reason, 400, stockCheck));
      }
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

    let parentOrderId = null;
    if (mergeOrderIds && mergeOrderIds.length > 0) {
      const existingOrders = await Order.findAll({
        where: {
          id: { [Op.in]: mergeOrderIds },
          tableId
        }
      });

      if (existingOrders.length > 0) {
        parentOrderId = existingOrders[0].id;
        totalAmount += existingOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
      }
    }

    const order = await Order.create({
      userId,
      tableId,
      tableNumber,
      peopleCount,
      type,
      parentOrderId,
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

    await inventoryService.deductStock(items);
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

router.post('/:id/merge', auth(), async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const { targetOrderId } = req.body;

    const sourceOrder = await Order.findOne({
      where: { id, userId },
      include: [{ model: OrderItem, as: 'items' }]
    });

    const targetOrder = await Order.findOne({
      where: { id: targetOrderId, userId },
      include: [{ model: OrderItem, as: 'items' }]
    });

    if (!sourceOrder || !targetOrder) {
      return res.status(404).json(response.error('订单不存在', 404));
    }

    if (sourceOrder.status !== 'pending' || targetOrder.status !== 'pending') {
      return res.status(400).json(response.error('只能合并待支付订单', 400));
    }

    for (const item of sourceOrder.items) {
      const newItem = item.toJSON();
      delete newItem.id;
      newItem.orderId = targetOrderId;
      await OrderItem.create(newItem);
    }

    targetOrder.totalAmount += sourceOrder.totalAmount;
    targetOrder.payableAmount += sourceOrder.payableAmount;
    targetOrder.peopleCount = (targetOrder.peopleCount || 1) + (sourceOrder.peopleCount || 1);
    await targetOrder.save();

    sourceOrder.status = 'merged';
    sourceOrder.parentOrderId = targetOrderId;
    await sourceOrder.save();

    res.json(response.success({
      targetOrderId,
      mergedOrderId: id,
      newTotal: targetOrder.totalAmount
    }, '订单合并成功'));
  } catch (error) {
    next(error);
  }
});

router.post('/:id/pay', auth(), async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const { paymentMethod = 'wechat' } = req.body;

    const order = await Order.findOne({
      where: { id, userId },
      include: [
        { model: OrderItem, as: 'items' },
        { model: User, as: 'user' }
      ]
    });

    if (!order) {
      return res.status(404).json(response.error('订单不存在', 404));
    }

    if (order.paymentStatus === 'paid') {
      return res.status(400).json(response.error('订单已支付', 400));
    }

    const amount = order.payableAmount;

    try {
      const paymentResult = await paymentService.createPayment(
        order.id,
        order.orderNo,
        amount,
        order.user?.openId,
        '点餐支付'
      );

      const payment = await Payment.create({
        orderId: order.id,
        userId,
        paymentNo: paymentResult.paymentNo || 'PAY' + Date.now(),
        amount,
        method: paymentMethod,
        status: paymentResult.isMock ? 'paid' : 'pending',
        transactionId: paymentResult.prepayId || ''
      });

      if (paymentResult.isMock) {
        order.paymentStatus = 'paid';
        order.status = 'confirmed';
        order.paidAmount = amount;
        order.paidAt = new Date();
        await order.save();

        printService.printService.printOrder(order.toJSON()).catch(e => console.log('打印失败:', e));

        if (order.user?.openId) {
          wechatService.sendPaymentSuccessNotification(
            order.user.openId,
            order.orderNo,
            amount,
            order.tableNumber
          ).catch(e => console.log('订阅消息发送失败:', e));
        }
      }

      res.json(response.success({
        paymentId: payment.id,
        paymentNo: payment.paymentNo,
        amount,
        isMock: paymentResult.isMock,
        payParams: paymentResult.payParams
      }, paymentResult.isMock ? '支付成功' : '请在微信中完成支付'));
    } catch (error) {
      console.error('创建支付失败:', error);
      return res.status(500).json(response.error('支付创建失败', 500));
    }
  } catch (error) {
    next(error);
  }
});

router.post('/pay/notify', async (req, res, next) => {
  try {
    const xmlData = req.body;
    const result = await paymentService.handleNotify(xmlData);

    if (!result.success) {
      res.send(paymentService.generateFailResponse(result.message));
      return;
    }

    const order = await Order.findOne({
      where: { orderNo: result.orderNo },
      include: [
        { model: OrderItem, as: 'items' },
        { model: User, as: 'user' }
      ]
    });

    if (!order) {
      res.send(paymentService.generateSuccessResponse());
      return;
    }

    if (order.paymentStatus === 'paid') {
      res.send(paymentService.generateSuccessResponse());
      return;
    }

    order.paymentStatus = 'paid';
    order.status = 'confirmed';
    order.paidAmount = result.amount;
    order.paidAt = new Date();
    await order.save();

    const payment = await Payment.findOne({ where: { orderId: order.id } });
    if (payment) {
      payment.status = 'paid';
      payment.transactionId = result.transactionId;
      payment.paidAt = new Date();
      await payment.save();
    }

    printService.printService.printOrder(order.toJSON()).catch(e => console.log('打印失败:', e));

    if (order.user?.openId) {
      wechatService.sendPaymentSuccessNotification(
        order.user.openId,
        order.orderNo,
        result.amount,
        order.tableNumber
      ).catch(e => console.log('订阅消息发送失败:', e));
    }

    res.send(paymentService.generateSuccessResponse());
  } catch (error) {
    console.error('支付回调处理失败:', error);
    res.send(paymentService.generateFailResponse('处理失败'));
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
      const task = await KitchenTask.create({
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
          taskId: task.id,
          orderId,
          tableNumber: order.tableNumber,
          dishName: item.dishName,
          quantity: item.quantity,
          estimatedTime: dish.averageCookTime || 10
        }
      });

      printService.printService.printKitchenTask(task.toJSON()).catch(e => console.log('后厨单打印失败:', e));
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

      const orderItems = await OrderItem.findAll({ where: { orderId: id } });
      await inventoryService.restoreStock(orderItems.map(item => ({
        dishId: item.dishId,
        quantity: item.quantity
      })));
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

    const orderItems = await OrderItem.findAll({ where: { orderId: id } });
    await inventoryService.restoreStock(orderItems.map(item => ({
      dishId: item.dishId,
      quantity: item.quantity
    })));

    res.json(response.success(order, '订单已取消'));
  } catch (error) {
    next(error);
  }
});

module.exports = router;
