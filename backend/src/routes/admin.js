const express = require('express');
const router = express.Router();
const { Op } = require('sequelize');
const response = require('../utils/response');
const auth = require('../middleware/auth');
const { Admin, Station } = require('../models');

router.get('/', auth(['super_admin', 'admin']), async (req, res, next) => {
  try {
    const { keyword, role, status, page = 1, pageSize = 20 } = req.query;

    const where = {};
    if (keyword) {
      where[Op.or] = [
        { username: { [Op.like]: `%${keyword}%` } },
        { name: { [Op.like]: `%${keyword}%` } },
        { phone: { [Op.like]: `%${keyword}%` } }
      ];
    }
    if (role) where.role = role;
    if (status !== undefined) where.status = status;

    const { count, rows } = await Admin.findAndCountAll({
      where,
      attributes: { exclude: ['password', 'deletedAt'] },
      include: [
        {
          model: Station,
          as: 'station',
          attributes: ['id', 'name', 'code']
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

router.get('/:id', auth(['super_admin', 'admin']), async (req, res, next) => {
  try {
    const { id } = req.params;

    const admin = await Admin.findByPk(id, {
      attributes: { exclude: ['password', 'deletedAt'] },
      include: [
        {
          model: Station,
          as: 'station',
          attributes: ['id', 'name', 'code']
        }
      ]
    });

    if (!admin) {
      return res.status(404).json(response.error('管理员不存在', 404));
    }

    res.json(response.success(admin));
  } catch (error) {
    next(error);
  }
});

router.post('/', auth(['super_admin', 'admin']), async (req, res, next) => {
  try {
    const { username, password, name, phone, email, role, stationId } = req.body;

    if (!username || !password) {
      return res.status(400).json(response.error('用户名和密码不能为空', 400));
    }

    const existing = await Admin.findOne({ where: { username } });
    if (existing) {
      return res.status(400).json(response.error('用户名已存在', 400));
    }

    const admin = await Admin.create({
      username,
      password,
      name,
      phone,
      email,
      role: role || 'staff',
      stationId
    });

    const result = admin.toJSON();
    delete result.password;

    res.json(response.success(result, '管理员创建成功'));
  } catch (error) {
    next(error);
  }
});

router.put('/:id', auth(['super_admin', 'admin']), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { password, ...updateData } = req.body;

    const admin = await Admin.findByPk(id);
    if (!admin) {
      return res.status(404).json(response.error('管理员不存在', 404));
    }

    if (updateData.username && updateData.username !== admin.username) {
      const existing = await Admin.findOne({ where: { username: updateData.username } });
      if (existing) {
        return res.status(400).json(response.error('用户名已存在', 400));
      }
    }

    if (password) {
      updateData.password = password;
    }

    await admin.update(updateData);

    const result = admin.toJSON();
    delete result.password;

    res.json(response.success(result, '管理员更新成功'));
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', auth(['super_admin']), async (req, res, next) => {
  try {
    const { id } = req.params;

    const admin = await Admin.findByPk(id);
    if (!admin) {
      return res.status(404).json(response.error('管理员不存在', 404));
    }

    if (admin.role === 'super_admin') {
      return res.status(400).json(response.error('超级管理员不可删除', 400));
    }

    await admin.destroy();

    res.json(response.success(null, '删除成功'));
  } catch (error) {
    next(error);
  }
});

router.put('/:id/status', auth(['super_admin', 'admin']), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const admin = await Admin.findByPk(id);
    if (!admin) {
      return res.status(404).json(response.error('管理员不存在', 404));
    }

    if (admin.role === 'super_admin' && status === 0) {
      return res.status(400).json(response.error('超级管理员不可禁用', 400));
    }

    admin.status = status;
    await admin.save();

    const result = admin.toJSON();
    delete result.password;

    res.json(response.success(result, '状态更新成功'));
  } catch (error) {
    next(error);
  }
});

router.put('/:id/reset-password', auth(['super_admin', 'admin']), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { newPassword } = req.body;

    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json(response.error('密码长度不能少于6位', 400));
    }

    const admin = await Admin.findByPk(id);
    if (!admin) {
      return res.status(404).json(response.error('管理员不存在', 404));
    }

    admin.password = newPassword;
    await admin.save();

    res.json(response.success(null, '密码重置成功'));
  } catch (error) {
    next(error);
  }
});

module.exports = router;
