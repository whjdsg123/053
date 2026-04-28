const express = require('express');
const router = express.Router();
const response = require('../utils/response');
const auth = require('../middleware/auth');
const { Table, Order } = require('../models');

router.get('/', async (req, res, next) => {
  try {
    const { status, area, page = 1, pageSize = 100 } = req.query;

    const where = {};
    if (status) where.status = status;
    if (area) where.area = area;

    const { count, rows } = await Table.findAndCountAll({
      where,
      order: [['sort', 'ASC'], ['tableNumber', 'ASC']],
      limit: parseInt(pageSize),
      offset: (parseInt(page) - 1) * parseInt(pageSize)
    });

    res.json(response.success(response.paginate(rows, count, page, pageSize)));
  } catch (error) {
    next(error);
  }
});

router.get('/status-summary', async (req, res, next) => {
  try {
    const tables = await Table.findAll();

    const summary = {
      total: tables.length,
      available: tables.filter(t => t.status === 'available').length,
      occupied: tables.filter(t => t.status === 'occupied').length,
      reserved: tables.filter(t => t.status === 'reserved').length,
      cleaning: tables.filter(t => t.status === 'cleaning').length
    };

    res.json(response.success(summary));
  } catch (error) {
    next(error);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const table = await Table.findByPk(id, {
      include: [
        {
          model: Order,
          as: 'orders',
          where: { status: { $notIn: ['cancelled', 'refunded'] } },
          required: false,
          limit: 5,
          order: [['createdAt', 'DESC']]
        }
      ]
    });

    if (!table) {
      return res.status(404).json(response.error('餐桌不存在', 404));
    }

    res.json(response.success(table));
  } catch (error) {
    next(error);
  }
});

router.get('/qrcode/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const table = await Table.findByPk(id);
    if (!table) {
      return res.status(404).json(response.error('餐桌不存在', 404));
    }

    res.json(response.success({
      tableId: table.id,
      tableNumber: table.tableNumber,
      tableName: table.tableName,
      qrCode: table.qrCode,
      qrCodeData: table.qrCodeData
    }));
  } catch (error) {
    next(error);
  }
});

router.post('/', auth(['super_admin', 'admin', 'manager']), async (req, res, next) => {
  try {
    const tableData = req.body;

    const existing = await Table.findOne({ where: { tableNumber: tableData.tableNumber } });
    if (existing) {
      return res.status(400).json(response.error('桌号已存在', 400));
    }

    const table = await Table.create(tableData);

    res.json(response.success(table, '餐桌创建成功'));
  } catch (error) {
    next(error);
  }
});

router.put('/:id', auth(['super_admin', 'admin', 'manager']), async (req, res, next) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const table = await Table.findByPk(id);
    if (!table) {
      return res.status(404).json(response.error('餐桌不存在', 404));
    }

    if (updateData.tableNumber && updateData.tableNumber !== table.tableNumber) {
      const existing = await Table.findOne({ where: { tableNumber: updateData.tableNumber } });
      if (existing) {
        return res.status(400).json(response.error('桌号已存在', 400));
      }
    }

    await table.update(updateData);

    res.json(response.success(table, '餐桌更新成功'));
  } catch (error) {
    next(error);
  }
});

router.put('/:id/status', auth(['super_admin', 'admin', 'manager', 'staff']), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const table = await Table.findByPk(id);
    if (!table) {
      return res.status(404).json(response.error('餐桌不存在', 404));
    }

    table.status = status;
    await table.save();

    res.json(response.success(table, '状态更新成功'));
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', auth(['super_admin', 'admin']), async (req, res, next) => {
  try {
    const { id } = req.params;

    const table = await Table.findByPk(id);
    if (!table) {
      return res.status(404).json(response.error('餐桌不存在', 404));
    }

    await table.destroy();

    res.json(response.success(null, '删除成功'));
  } catch (error) {
    next(error);
  }
});

module.exports = router;
