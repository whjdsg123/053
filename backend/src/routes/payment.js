const express = require('express');
const router = express.Router();
const response = require('../utils/response');
const auth = require('../middleware/auth');
const { Order, Payment, OrderItem, Dish } = require('../models');
const wsService = require('../services/websocket');

router.post('/create', auth(), async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { orderId, method = 'wechat' } = req.body;

    const order = await Order.findOne({
      where: { id: orderId, userId }
    });

    if (!order) {
      return res.status(404).json(response.error('订单不存在', 404));
    }

    if (order.paymentStatus === 'paid') {
      return res.status(400).json(response.error('订单已支付', 400));
    }

    const paymentNo = 'P' + Date.now() + Math.random().toString(36).substr(2, 6).toUpperCase();

    const payment = await Payment.create({
      orderId: order.id,
      paymentNo,
      amount: order.payableAmount,
      method,
      status: 'pending',
      expiredAt: new Date(Date.now() + 30 * 60 * 1000)
    });

    res.json(response.success({
      paymentId: payment.id,
      paymentNo: payment.paymentNo,
      amount: payment.amount,
      method: payment.method,
      orderNo: order.orderNo
    }, '支付单创建成功'));
  } catch (error) {
    next(error);
  }
});

router.post('/pay', auth(), async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { paymentId, password } = req.body;

    const payment = await Payment.findByPk(paymentId, {
      include: [
        {
          model: Order,
          as: 'order',
          where: { userId }
        }
      ]
    });

    if (!payment) {
      return res.status(404).json(response.error('支付单不存在', 404));
    }

    if (payment.status === 'success') {
      return res.status(400).json(response.error('支付单已支付', 400));
    }

    payment.status = 'success';
    payment.paidAt = new Date();
    payment.transactionId = 'MOCK_TXN_' + Date.now();
    await payment.save();

    const order = payment.order;
    order.paymentStatus = 'paid';
    order.paidAmount = payment.amount;
    order.paidAt = new Date();
    order.status = 'confirmed';
    await order.save();

    await updateOrderItemStatus(order.id, 'preparing');

    wsService.sendToUser(userId, {
      type: 'payment_success',
      data: {
        orderId: order.id,
        orderNo: order.orderNo,
        amount: payment.amount
      }
    });

    const orderItems = await OrderItem.findAll({
      where: { orderId: order.id },
      include: [
        {
          model: Dish,
          as: 'dish',
          include: [
            {
              model: require('../models/Category').default,
              as: 'category',
              include: [
                {
                  model: require('../models/Station').default,
                  as: 'station'
                }
              ]
            }
          ]
        }
      ]
    });

    for (const item of orderItems) {
      const station = item.dish?.category?.station;
      if (station) {
        wsService.sendToStation(station.id, {
          type: 'order_confirmed',
          data: {
            orderId: order.id,
            orderNo: order.orderNo,
            tableNumber: order.tableNumber,
            dishName: item.dishName,
            quantity: item.quantity
          }
        });
      }
    }

    res.json(response.success({
      orderId: order.id,
      orderNo: order.orderNo,
      amount: payment.amount,
      paidAt: payment.paidAt
    }, '支付成功'));
  } catch (error) {
    next(error);
  }
});

async function updateOrderItemStatus(orderId, status) {
  await require('../models/OrderItem').default.update(
    { status },
    { where: { orderId } }
  );
}

router.get('/:id', auth(), async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const payment = await Payment.findOne({
      where: { id },
      include: [
        {
          model: Order,
          as: 'order',
          where: { userId }
        }
      ]
    });

    if (!payment) {
      return res.status(404).json(response.error('支付单不存在', 404));
    }

    res.json(response.success(payment));
  } catch (error) {
    next(error);
  }
});

router.post('/refund', auth(['super_admin', 'admin', 'manager']), async (req, res, next) => {
  try {
    const { orderId, amount, reason } = req.body;

    const order = await Order.findByPk(orderId, {
      include: [
        { model: Payment, as: 'payment' }
      ]
    });

    if (!order) {
      return res.status(404).json(response.error('订单不存在', 404));
    }

    if (!order.payment || order.payment.status !== 'success') {
      return res.status(400).json(response.error('订单未支付', 400));
    }

    const refundAmount = amount || order.payment.amount;

    if (refundAmount > order.payment.amount) {
      return res.status(400).json(response.error('退款金额不能大于支付金额', 400));
    }

    order.payment.status = 'refunded';
    order.payment.refundAmount = refundAmount;
    order.payment.refundedAt = new Date();
    order.payment.refundReason = reason;
    await order.payment.save();

    order.paymentStatus = 'refunded';
    order.status = 'refunded';
    await order.save();

    if (order.userId) {
      wsService.sendToUser(order.userId, {
        type: 'refund_success',
        data: {
          orderId: order.id,
          orderNo: order.orderNo,
          refundAmount
        }
      });
    }

    res.json(response.success({
      orderId: order.id,
      orderNo: order.orderNo,
      refundAmount,
      refundedAt: order.payment.refundedAt
    }, '退款成功'));
  } catch (error) {
    next(error);
  }
});

module.exports = router;
