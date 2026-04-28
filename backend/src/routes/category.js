const express = require('express');
const router = express.Router();
const response = require('../utils/response');
const auth = require('../middleware/auth');
const { Category, Dish, Station } = require('../models');

router.get('/', async (req, res, next) => {
  try {
    const { status, stationId, page = 1, pageSize = 100 } = req.query;

    const where = {};
    if (status !== undefined) where.status = status;
    if (stationId) where.stationId = stationId;

    const { count, rows } = await Category.findAndCountAll({
      where,
      include: [
        {
          model: Station,
          as: 'station',
          attributes: ['id', 'name', 'code']
        }
      ],
      order: [['sort', 'ASC']],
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

    const category = await Category.findByPk(id, {
      include: [
        {
          model: Station,
          as: 'station',
          attributes: ['id', 'name', 'code']
        },
        {
          model: Dish,
          as: 'dishes',
          order: [['sort', 'ASC']]
        }
      ]
    });

    if (!category) {
      return res.status(404).json(response.error('分类不存在', 404));
    }

    res.json(response.success(category));
  } catch (error) {
    next(error);
  }
});

router.post('/', auth(['super_admin', 'admin', 'manager']), async (req, res, next) => {
  try {
    const categoryData = req.body;

    const category = await Category.create(categoryData);

    res.json(response.success(category, '分类创建成功'));
  } catch (error) {
    next(error);
  }
});

router.put('/:id', auth(['super_admin', 'admin', 'manager']), async (req, res, next) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const category = await Category.findByPk(id);
    if (!category) {
      return res.status(404).json(response.error('分类不存在', 404));
    }

    await category.update(updateData);

    res.json(response.success(category, '分类更新成功'));
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', auth(['super_admin', 'admin']), async (req, res, next) => {
  try {
    const { id } = req.params;

    const category = await Category.findByPk(id, {
      include: [{ model: Dish, as: 'dishes' }]
    });

    if (!category) {
      return res.status(404).json(response.error('分类不存在', 404));
    }

    if (category.dishes && category.dishes.length > 0) {
      return res.status(400).json(response.error('该分类下还有菜品，无法删除', 400));
    }

    await category.destroy();

    res.json(response.success(null, '删除成功'));
  } catch (error) {
    next(error);
  }
});

module.exports = router;
