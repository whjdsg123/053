const express = require('express');
const router = express.Router();
const { Op } = require('sequelize');
const response = require('../utils/response');
const auth = require('../middleware/auth');
const { Queue, Table, Order } = require('../models');

router.get('/', auth(['super_admin', 'admin', 'manager', 'staff']), async (req, res, next) => {
  try {
    const { status, queueType, date, page = 1, pageSize = 50 } = req.query;

    const where = {};
    if (status) where.status = status;
    if (queueType) where.queueType = queueType;
    if (date) {
      const startDate = new Date(date);
      const endDate = new Date(startDate);
      endDate.setHours(23, 59, 59, 999);
      where.createdAt = { [Op.between]: [startDate, endDate] };
    }

    const { count, rows } = await Queue.findAndCountAll({
      where,
      include: [
        {
          model: Table,
          as: 'table',
          attributes: ['id', 'tableNumber', 'tableName']
        },
        {
          model: Order,
          as: 'order',
          attributes: ['id', 'orderNo', 'status']
        }
      ],
      order: [
        ['status', 'ASC'],
        ['queueNumber', 'ASC']
      ],
      limit: parseInt(pageSize),
      offset: (parseInt(page) - 1) * parseInt(pageSize)
    });

    res.json(response.success(response.paginate(rows, count, page, pageSize)));
  } catch (error) {
    next(error);
  }
});

router.get('/current', async (req, res, next) => {
  try {
    const { queueType } = req.query;

    const where = {
      status: { [Op.in]: ['waiting', 'calling'] }
    };
    if (queueType) where.queueType = queueType;

    const queues = await Queue.findAll({
      where,
      order: [['queueNumber', 'ASC']]
    });

    const waitingQueues = queues.filter(q => q.status === 'waiting');
    const callingQueues = queues.filter(q => q.status === 'calling');

    const summary = {
      total: queues.length,
      waiting: waitingQueues.length,
      calling: callingQueues.length,
      currentCalling: callingQueues.length > 0 ? callingQueues[callingQueues.length - 1].queueNumber : null,
      estimatedWaitTime: waitingQueues.length > 0 ? waitingQueues.length * 15 : 0
    };

    res.json(response.success({
      summary,
      waitingList: waitingQueues,
      callingList: callingQueues
    }));
  } catch (error) {
    next(error);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const queue = await Queue.findByPk(id, {
      include: [
        {
          model: Table,
          as: 'table',
          attributes: ['id', 'tableNumber', 'tableName']
        },
        {
          model: Order,
          as: 'order',
          attributes: ['id', 'orderNo', 'status']
        }
      ]
    });

    if (!queue) {
      return res.status(404).json(response.error('排队记录不存在', 404));
    }

    const aheadCount = await Queue.count({
      where: {
        queueType: queue.queueType,
        status: 'waiting',
        queueNumber: { [Op.lt]: queue.queueNumber }
      }
    });

    const result = {
      ...queue.toJSON(),
      aheadCount,
      estimatedWaitTime: aheadCount * 15
    };

    res.json(response.success(result));
  } catch (error) {
    next(error);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { customerName, phone, peopleCount, queueType, userId } = req.body;

    const type = queueType || (peopleCount <= 2 ? 'small' : peopleCount <= 4 ? 'medium' : 'large');

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const maxQueue = await Queue.max('queueNumber', {
      where: {
        createdAt: { [Op.between]: [today, tomorrow] }
      }
    });

    const queueNumber = (maxQueue || 0) + 1;

    const queue = await Queue.create({
      queueNumber,
      queueType: type,
      customerName,
      phone,
      peopleCount,
      userId,
      status: 'waiting'
    });

    const aheadCount = await Queue.count({
      where: {
        queueType: type,
        status: 'waiting',
        queueNumber: { [Op.lt]: queueNumber }
      }
    });

    res.json(response.success({
      ...queue.toJSON(),
      aheadCount,
      estimatedWaitTime: aheadCount * 15
    }, '取号成功'));
  } catch (error) {
    next(error);
  }
});

router.put('/:id/call', auth(['super_admin', 'admin', 'manager', 'staff']), async (req, res, next) => {
  try {
    const { id } = req.params;

    const queue = await Queue.findByPk(id);
    if (!queue) {
      return res.status(404).json(response.error('排队记录不存在', 404));
    }

    if (queue.status !== 'waiting') {
      return res.status(400).json(response.error('该排队号不可叫号', 400));
    }

    queue.status = 'calling';
    queue.calledAt = new Date();
    queue.callCount = (queue.callCount || 0) + 1;
    await queue.save();

    res.json(response.success(queue, '叫号成功'));
  } catch (error) {
    next(error);
  }
});

router.put('/:id/seat', auth(['super_admin', 'admin', 'manager', 'staff']), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { tableId, tableNumber } = req.body;

    const queue = await Queue.findByPk(id);
    if (!queue) {
      return res.status(404).json(response.error('排队记录不存在', 404));
    }

    if (!['waiting', 'calling'].includes(queue.status)) {
      return res.status(400).json(response.error('该排队号不可入座', 400));
    }

    queue.status = 'seated';
    queue.seatedAt = new Date();
    queue.tableId = tableId;
    queue.tableNumber = tableNumber;

    if (queue.calledAt) {
      queue.actualWaitTime = Math.round((queue.seatedAt - queue.calledAt) / 60000);
    }

    await queue.save();

    res.json(response.success(queue, '入座成功'));
  } catch (error) {
    next(error);
  }
});

router.put('/:id/cancel', async (req, res, next) => {
  try {
    const { id } = req.params;

    const queue = await Queue.findByPk(id);
    if (!queue) {
      return res.status(404).json(response.error('排队记录不存在', 404));
    }

    if (!['waiting', 'calling'].includes(queue.status)) {
      return res.status(400).json(response.error('该排队号不可取消', 400));
    }

    queue.status = 'cancelled';
    queue.cancelledAt = new Date();
    await queue.save();

    res.json(response.success(queue, '取消成功'));
  } catch (error) {
    next(error);
  }
});

router.put('/:id/pass', auth(['super_admin', 'admin', 'manager', 'staff']), async (req, res, next) => {
  try {
    const { id } = req.params;

    const queue = await Queue.findByPk(id);
    if (!queue) {
      return res.status(404).json(response.error('排队记录不存在', 404));
    }

    queue.status = 'passed';
    await queue.save();

    res.json(response.success(queue, '过号处理成功'));
  } catch (error) {
    next(error);
  }
});

module.exports = router;
