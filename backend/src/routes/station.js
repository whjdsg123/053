const express = require('express');
const router = express.Router();
const response = require('../utils/response');
const auth = require('../middleware/auth');
const { Station, Category, KitchenTask } = require('../models');

router.get('/', async (req, res, next) => {
  try {
    const { status, page = 1, pageSize = 100 } = req.query;

    const where = {};
    if (status !== undefined) where.status = status;

    const { count, rows } = await Station.findAndCountAll({
      where,
      order: [['sort', 'ASC']],
      limit: parseInt(pageSize),
      offset: (parseInt(page) - 1) * parseInt(pageSize)
    });

    res.json(response.success(response.paginate(rows, count, page, pageSize)));
  } catch (error) {
    next(error);
  }
});

router.get('/with-categories', async (req, res, next) => {
  try {
    const stations = await Station.findAll({
      where: { status: 1 },
      include: [
        {
          model: Category,
          as: 'categories',
          where: { status: 1 },
          required: false,
          order: [['sort', 'ASC']]
        }
      ],
      order: [['sort', 'ASC']]
    });

    res.json(response.success(stations));
  } catch (error) {
    next(error);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const station = await Station.findByPk(id, {
      include: [
        {
          model: Category,
          as: 'categories',
          order: [['sort', 'ASC']]
        }
      ]
    });

    if (!station) {
      return res.status(404).json(response.error('档口不存在', 404));
    }

    res.json(response.success(station));
  } catch (error) {
    next(error);
  }
});

router.post('/', auth(['super_admin', 'admin']), async (req, res, next) => {
  try {
    const stationData = req.body;

    if (stationData.code) {
      const existing = await Station.findOne({ where: { code: stationData.code } });
      if (existing) {
        return res.status(400).json(response.error('档口代码已存在', 400));
      }
    }

    const station = await Station.create(stationData);

    res.json(response.success(station, '档口创建成功'));
  } catch (error) {
    next(error);
  }
});

router.put('/:id', auth(['super_admin', 'admin']), async (req, res, next) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const station = await Station.findByPk(id);
    if (!station) {
      return res.status(404).json(response.error('档口不存在', 404));
    }

    if (updateData.code && updateData.code !== station.code) {
      const existing = await Station.findOne({ where: { code: updateData.code } });
      if (existing) {
        return res.status(400).json(response.error('档口代码已存在', 400));
      }
    }

    await station.update(updateData);

    res.json(response.success(station, '档口更新成功'));
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', auth(['super_admin', 'admin']), async (req, res, next) => {
  try {
    const { id } = req.params;

    const station = await Station.findByPk(id, {
      include: [{ model: Category, as: 'categories' }]
    });

    if (!station) {
      return res.status(404).json(response.error('档口不存在', 404));
    }

    if (station.categories && station.categories.length > 0) {
      return res.status(400).json(response.error('该档口下还有分类，无法删除', 400));
    }

    await station.destroy();

    res.json(response.success(null, '删除成功'));
  } catch (error) {
    next(error);
  }
});

module.exports = router;
