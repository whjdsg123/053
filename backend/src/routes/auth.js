const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const config = require('../config');
const response = require('../utils/response');
const auth = require('../middleware/auth');
const { User, Admin } = require('../models');

router.post('/login', async (req, res, next) => {
  try {
    const { code, userInfo } = req.body;

    let user = null;
    let token = null;

    if (code) {
      const openId = `mock_openid_${Date.now()}`;
      user = await User.findOne({ where: { openId } });

      if (!user) {
        user = await User.create({
          openId,
          nickname: userInfo?.nickName || `顾客${Math.floor(Math.random() * 10000)}`,
          avatar: userInfo?.avatarUrl || '',
          role: 'customer'
        });
      }

      token = jwt.sign(
        { id: user.id, openId: user.openId, role: user.role },
        config.jwt.secret,
        { expiresIn: config.jwt.expiresIn }
      );
    }

    res.json(response.success({
      token,
      user: {
        id: user?.id,
        nickname: user?.nickname,
        avatar: user?.avatar,
        phone: user?.phone,
        role: user?.role
      }
    }, '登录成功'));
  } catch (error) {
    next(error);
  }
});

router.post('/admin/login', async (req, res, next) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json(response.error('用户名和密码不能为空', 400));
    }

    const admin = await Admin.findOne({ where: { username } });

    if (!admin) {
      return res.status(401).json(response.error('用户名或密码错误', 401));
    }

    if (admin.status !== 1) {
      return res.status(403).json(response.error('账户已被禁用', 403));
    }

    const isValid = await admin.validatePassword(password);

    if (!isValid) {
      return res.status(401).json(response.error('用户名或密码错误', 401));
    }

    const token = jwt.sign(
      { id: admin.id, username: admin.username, role: admin.role, type: 'admin' },
      config.jwt.secret,
      { expiresIn: config.jwt.expiresIn }
    );

    admin.lastLoginAt = new Date();
    await admin.save();

    res.json(response.success({
      token,
      admin: {
        id: admin.id,
        username: admin.username,
        name: admin.name,
        avatar: admin.avatar,
        phone: admin.phone,
        role: admin.role,
        stationId: admin.stationId
      }
    }, '登录成功'));
  } catch (error) {
    next(error);
  }
});

router.get('/profile', auth(), async (req, res, next) => {
  try {
    const userId = req.user.id;
    const user = await User.findByPk(userId, {
      attributes: { exclude: ['password', 'deletedAt'] }
    });

    if (!user) {
      return res.status(404).json(response.error('用户不存在', 404));
    }

    res.json(response.success(user));
  } catch (error) {
    next(error);
  }
});

router.put('/profile', auth(), async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { nickname, avatar, phone, gender } = req.body;

    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json(response.error('用户不存在', 404));
    }

    if (nickname) user.nickname = nickname;
    if (avatar) user.avatar = avatar;
    if (phone) user.phone = phone;
    if (gender !== undefined) user.gender = gender;

    await user.save();

    res.json(response.success(user, '更新成功'));
  } catch (error) {
    next(error);
  }
});

router.get('/admin/profile', auth(['super_admin', 'admin', 'manager', 'staff', 'cook']), async (req, res, next) => {
  try {
    const adminId = req.user.id;
    const admin = await Admin.findByPk(adminId, {
      attributes: { exclude: ['password', 'deletedAt'] }
    });

    if (!admin) {
      return res.status(404).json(response.error('管理员不存在', 404));
    }

    res.json(response.success(admin));
  } catch (error) {
    next(error);
  }
});

module.exports = router;
