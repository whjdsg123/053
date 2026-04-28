require('dotenv').config();

module.exports = {
  port: process.env.PORT || 3000,
  jwt: {
    secret: process.env.JWT_SECRET || 'restaurant_jwt_secret',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  },
  wechat: {
    appId: process.env.WECHAT_APPID || '',
    appSecret: process.env.WECHAT_SECRET || ''
  },
  upload: {
    dir: 'uploads/',
    maxSize: 5 * 1024 * 1024
  }
};
