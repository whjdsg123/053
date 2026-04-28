const jwt = require('jsonwebtoken');
const config = require('../config');
const response = require('../utils/response');

const auth = (requiredRoles = []) => {
  return (req, res, next) => {
    try {
      const token = req.headers.authorization?.replace('Bearer ', '');
      
      if (!token) {
        return res.status(401).json(response.error('请先登录', 401));
      }

      const decoded = jwt.verify(token, config.jwt.secret);
      req.user = decoded;

      if (requiredRoles.length > 0 && !requiredRoles.includes(decoded.role)) {
        return res.status(403).json(response.error('权限不足', 403));
      }

      next();
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        return res.status(401).json(response.error('登录已过期', 401));
      }
      return res.status(401).json(response.error('无效的令牌', 401));
    }
  };
};

module.exports = auth;
