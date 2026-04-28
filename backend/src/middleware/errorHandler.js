const response = require('../utils/response');

const errorHandler = (err, req, res, next) => {
  console.error('Error:', err);

  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map(e => e.message);
    return res.status(400).json(response.error('数据验证失败', 400, errors));
  }

  if (err.name === 'SequelizeUniqueConstraintError') {
    return res.status(400).json(response.error('数据已存在', 400));
  }

  if (err.name === 'SequelizeForeignKeyConstraintError') {
    return res.status(400).json(response.error('关联数据不存在', 400));
  }

  res.status(500).json(response.error('服务器内部错误', 500));
};

module.exports = errorHandler;
