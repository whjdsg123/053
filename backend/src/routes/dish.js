const express = require('express');
const router = express.Router();
const { Op } = require('sequelize');
const response = require('../utils/response');
const auth = require('../middleware/auth');
const { Dish, Category, Station } = require('../models');

router.get('/', async (req, res, next) => {
  try {
    const { categoryId, keyword, status, isHot, isRecommended, page = 1, pageSize = 20 } = req.query;

    const where = {};

    if (categoryId) where.categoryId = categoryId;
    if (keyword) {
      where[Op.or] = [
        { name: { [Op.like]: `%${keyword}%` } },
        { description: { [Op.like]: `%${keyword}%` } }
      ];
    }
    if (status) where.status = status;
    if (isHot) where.isHot = isHot === 'true';
    if (isRecommended) where.isRecommended = isRecommended === 'true';

    const { count, rows } = await Dish.findAndCountAll({
      where,
      include: [
        {
          model: Category,
          as: 'category',
          attributes: ['id', 'name', 'icon']
        }
      ],
      order: [
        ['sort', 'ASC'],
        ['sales', 'DESC'],
        ['id', 'DESC']
      ],
      limit: parseInt(pageSize),
      offset: (parseInt(page) - 1) * parseInt(pageSize)
    });

    res.json(response.success(response.paginate(rows, count, page, pageSize)));
  } catch (error) {
    next(error);
  }
});

router.get('/by-category', async (req, res, next) => {
  try {
    const categories = await Category.findAll({
      where: { status: 1 },
      include: [
        {
          model: Dish,
          as: 'dishes',
          where: { status: 'available' },
          required: false,
          order: [['sort', 'ASC'], ['sales', 'DESC']]
        }
      ],
      order: [['sort', 'ASC']]
    });

    const result = categories.map(cat => ({
      id: cat.id,
      name: cat.name,
      icon: cat.icon,
      color: cat.color,
      dishes: cat.dishes || []
    })).filter(cat => cat.dishes.length > 0);

    res.json(response.success(result));
  } catch (error) {
    next(error);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const dish = await Dish.findByPk(id, {
      include: [
        {
          model: Category,
          as: 'category',
          attributes: ['id', 'name', 'icon'],
          include: [
            {
              model: Station,
              as: 'station',
              attributes: ['id', 'name', 'code']
            }
          ]
        }
      ]
    });

    if (!dish) {
      return res.status(404).json(response.error('菜品不存在', 404));
    }

    res.json(response.success(dish));
  } catch (error) {
    next(error);
  }
});

router.post('/', auth(['super_admin', 'admin', 'manager']), async (req, res, next) => {
  try {
    const dishData = req.body;

    const dish = await Dish.create(dishData);

    res.json(response.success(dish, '创建成功'));
  } catch (error) {
    next(error);
  }
});

router.put('/:id', auth(['super_admin', 'admin', 'manager']), async (req, res, next) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const dish = await Dish.findByPk(id);
    if (!dish) {
      return res.status(404).json(response.error('菜品不存在', 404));
    }

    await dish.update(updateData);

    res.json(response.success(dish, '更新成功'));
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', auth(['super_admin', 'admin']), async (req, res, next) => {
  try {
    const { id } = req.params;

    const dish = await Dish.findByPk(id);
    if (!dish) {
      return res.status(404).json(response.error('菜品不存在', 404));
    }

    await dish.destroy();

    res.json(response.success(null, '删除成功'));
  } catch (error) {
    next(error);
  }
});

router.put('/:id/status', auth(['super_admin', 'admin', 'manager']), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const dish = await Dish.findByPk(id);
    if (!dish) {
      return res.status(404).json(response.error('菜品不存在', 404));
    }

    dish.status = status;
    await dish.save();

    res.json(response.success(dish, '状态更新成功'));
  } catch (error) {
    next(error);
  }
});

module.exports = router;
