const express = require('express');
const router = express.Router();

const authRouter = require('./auth');
const userRouter = require('./user');
const tableRouter = require('./table');
const categoryRouter = require('./category');
const dishRouter = require('./dish');
const orderRouter = require('./order');
const paymentRouter = require('./payment');
const stationRouter = require('./station');
const kitchenRouter = require('./kitchen');
const promotionRouter = require('./promotion');
const queueRouter = require('./queue');
const adminRouter = require('./admin');
const statisticsRouter = require('./statistics');

router.get('/health', (req, res) => {
  res.json({ success: true, message: '服务运行正常', timestamp: Date.now() });
});

router.use('/auth', authRouter);
router.use('/users', userRouter);
router.use('/tables', tableRouter);
router.use('/categories', categoryRouter);
router.use('/dishes', dishRouter);
router.use('/orders', orderRouter);
router.use('/payments', paymentRouter);
router.use('/stations', stationRouter);
router.use('/kitchen', kitchenRouter);
router.use('/promotions', promotionRouter);
router.use('/queues', queueRouter);
router.use('/admin', adminRouter);
router.use('/statistics', statisticsRouter);

module.exports = router;
