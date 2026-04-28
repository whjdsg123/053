-- 餐厅自助点餐系统数据库初始化脚本
-- 数据库: restaurant
-- 创建时间: 2024

-- 创建数据库
CREATE DATABASE IF NOT EXISTS restaurant DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE restaurant;

-- 用户表
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  openId VARCHAR(100) UNIQUE COMMENT '微信openid',
  unionId VARCHAR(100) COMMENT '微信unionid',
  nickname VARCHAR(50) COMMENT '昵称',
  avatar VARCHAR(255) COMMENT '头像URL',
  phone VARCHAR(20) COMMENT '手机号',
  gender TINYINT DEFAULT 0 COMMENT '性别 0未知 1男 2女',
  role ENUM('customer', 'staff', 'admin') DEFAULT 'customer' COMMENT '角色',
  status TINYINT DEFAULT 1 COMMENT '状态 0禁用 1正常',
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deletedAt DATETIME NULL,
  INDEX idx_openid (openId),
  INDEX idx_phone (phone)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户表';

-- 餐桌表
CREATE TABLE IF NOT EXISTS tables (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tableNumber VARCHAR(20) UNIQUE NOT NULL COMMENT '桌号',
  tableName VARCHAR(50) COMMENT '桌名',
  qrCode VARCHAR(255) COMMENT '二维码图片URL',
  qrCodeData TEXT COMMENT '二维码数据（base64）',
  capacity INT DEFAULT 4 COMMENT '座位数',
  area VARCHAR(50) COMMENT '区域（大厅/包厢等）',
  status ENUM('available', 'occupied', 'reserved', 'cleaning') DEFAULT 'available' COMMENT '状态',
  currentOrderId INT COMMENT '当前订单ID',
  sort INT DEFAULT 0 COMMENT '排序',
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_tableNumber (tableNumber),
  INDEX idx_status (status),
  INDEX idx_area (area)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='餐桌表';

-- 后厨档口表
CREATE TABLE IF NOT EXISTS stations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL COMMENT '档口名称',
  code VARCHAR(50) UNIQUE COMMENT '档口代码',
  description VARCHAR(255) COMMENT '描述',
  sort INT DEFAULT 0 COMMENT '排序',
  status TINYINT DEFAULT 1 COMMENT '状态 0禁用 1启用',
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='后厨档口表';

-- 菜品分类表
CREATE TABLE IF NOT EXISTS categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL COMMENT '分类名称',
  icon VARCHAR(255) COMMENT '分类图标',
  color VARCHAR(20) DEFAULT '#333333' COMMENT '分类颜色',
  stationId INT COMMENT '所属后厨档口ID',
  sort INT DEFAULT 0 COMMENT '排序',
  status TINYINT DEFAULT 1 COMMENT '状态 0禁用 1启用',
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_stationId (stationId),
  FOREIGN KEY (stationId) REFERENCES stations(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='菜品分类表';

-- 菜品表
CREATE TABLE IF NOT EXISTS dishes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL COMMENT '菜品名称',
  description TEXT COMMENT '菜品描述',
  image VARCHAR(255) COMMENT '菜品图片URL',
  images TEXT COMMENT '菜品多图（JSON数组）',
  price DECIMAL(10,2) NOT NULL DEFAULT 0.00 COMMENT '原价',
  discountPrice DECIMAL(10,2) NULL COMMENT '折扣价',
  memberPrice DECIMAL(10,2) NULL COMMENT '会员价',
  categoryId INT NOT NULL COMMENT '分类ID',
  unit VARCHAR(20) DEFAULT '份' COMMENT '单位',
  spiciness INT DEFAULT 0 COMMENT '辣度 0不辣 1微辣 2中辣 3特辣',
  tags VARCHAR(255) COMMENT '标签（热门、推荐、新品等，逗号分隔）',
  specification TEXT COMMENT '规格选项（JSON）',
  stock INT DEFAULT -1 COMMENT '库存 -1表示不限',
  sales INT DEFAULT 0 COMMENT '销量',
  averageCookTime INT DEFAULT 10 COMMENT '平均制作时间（分钟）',
  sort INT DEFAULT 0 COMMENT '排序',
  status ENUM('available', 'soldout', 'disabled') DEFAULT 'available' COMMENT '状态',
  isRecommended BOOLEAN DEFAULT FALSE COMMENT '是否推荐',
  isHot BOOLEAN DEFAULT FALSE COMMENT '是否热门',
  isNew BOOLEAN DEFAULT FALSE COMMENT '是否新品',
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deletedAt DATETIME NULL,
  INDEX idx_categoryId (categoryId),
  INDEX idx_status (status),
  INDEX idx_sales (sales),
  FOREIGN KEY (categoryId) REFERENCES categories(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='菜品表';

-- 订单表
CREATE TABLE IF NOT EXISTS orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  orderNo VARCHAR(32) UNIQUE NOT NULL COMMENT '订单编号',
  userId INT COMMENT '下单用户ID',
  tableId INT COMMENT '餐桌ID',
  tableNumber VARCHAR(20) COMMENT '桌号',
  customerName VARCHAR(50) COMMENT '顾客名称',
  customerPhone VARCHAR(20) COMMENT '顾客电话',
  peopleCount INT DEFAULT 1 COMMENT '用餐人数',
  type ENUM('dinein', 'takeout', 'queue') DEFAULT 'dinein' COMMENT '订单类型',
  totalAmount DECIMAL(10,2) DEFAULT 0.00 COMMENT '订单总金额',
  discountAmount DECIMAL(10,2) DEFAULT 0.00 COMMENT '优惠金额',
  payableAmount DECIMAL(10,2) DEFAULT 0.00 COMMENT '应付金额',
  paidAmount DECIMAL(10,2) DEFAULT 0.00 COMMENT '实付金额',
  status ENUM('pending', 'confirmed', 'preparing', 'ready', 'completed', 'cancelled', 'refunded') DEFAULT 'pending' COMMENT '订单状态',
  paymentStatus ENUM('unpaid', 'paid', 'refunded') DEFAULT 'unpaid' COMMENT '支付状态',
  paymentMethod ENUM('wechat', 'alipay', 'cash', 'card') COMMENT '支付方式',
  paidAt DATETIME COMMENT '支付时间',
  remark TEXT COMMENT '订单备注',
  merchantRemark TEXT COMMENT '商家备注',
  promotionId INT COMMENT '活动ID',
  queueNumber INT COMMENT '取号排队号',
  estimatedWaitTime INT COMMENT '预计等待时间（分钟）',
  servedAt DATETIME COMMENT '上菜时间',
  completedAt DATETIME COMMENT '完成时间',
  cancelledAt DATETIME COMMENT '取消时间',
  cancelReason VARCHAR(255) COMMENT '取消原因',
  createdBy INT COMMENT '创建人（管理员代开单）',
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deletedAt DATETIME NULL,
  INDEX idx_orderNo (orderNo),
  INDEX idx_userId (userId),
  INDEX idx_tableId (tableId),
  INDEX idx_status (status),
  INDEX idx_paymentStatus (paymentStatus),
  INDEX idx_createdAt (createdAt),
  FOREIGN KEY (userId) REFERENCES users(id),
  FOREIGN KEY (tableId) REFERENCES tables(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='订单表';

-- 订单明细表
CREATE TABLE IF NOT EXISTS order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  orderId INT NOT NULL COMMENT '订单ID',
  dishId INT NOT NULL COMMENT '菜品ID',
  dishName VARCHAR(100) NOT NULL COMMENT '菜品名称',
  dishImage VARCHAR(255) COMMENT '菜品图片',
  price DECIMAL(10,2) NOT NULL COMMENT '单价',
  originalPrice DECIMAL(10,2) COMMENT '原价',
  quantity INT DEFAULT 1 COMMENT '数量',
  subtotal DECIMAL(10,2) COMMENT '小计',
  specification TEXT COMMENT '规格选项（JSON）',
  specificationText VARCHAR(255) COMMENT '规格文本描述',
  remark VARCHAR(500) COMMENT '口味备注',
  spiciness INT DEFAULT 0 COMMENT '辣度',
  status ENUM('pending', 'preparing', 'ready', 'completed', 'cancelled') DEFAULT 'pending' COMMENT '制作状态',
  cookStatus ENUM('waiting', 'cooking', 'done') DEFAULT 'waiting' COMMENT '厨师制作状态',
  startedAt DATETIME COMMENT '开始制作时间',
  completedAt DATETIME COMMENT '完成时间',
  cookTime INT COMMENT '实际制作时间（分钟）',
  cookUserId INT COMMENT '制作厨师ID',
  sort INT DEFAULT 0 COMMENT '排序',
  isUrgent BOOLEAN DEFAULT FALSE COMMENT '是否加急',
  isGift BOOLEAN DEFAULT FALSE COMMENT '是否赠送',
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_orderId (orderId),
  INDEX idx_dishId (dishId),
  INDEX idx_status (status),
  FOREIGN KEY (orderId) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (dishId) REFERENCES dishes(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='订单明细表';

-- 支付记录表
CREATE TABLE IF NOT EXISTS payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  orderId INT NOT NULL COMMENT '订单ID',
  paymentNo VARCHAR(64) UNIQUE NOT NULL COMMENT '支付流水号',
  transactionId VARCHAR(64) COMMENT '第三方交易号',
  amount DECIMAL(10,2) NOT NULL COMMENT '支付金额',
  method ENUM('wechat', 'alipay', 'cash', 'card', 'member') COMMENT '支付方式',
  status ENUM('pending', 'success', 'failed', 'refunded') DEFAULT 'pending' COMMENT '支付状态',
  paidAt DATETIME COMMENT '支付时间',
  expiredAt DATETIME COMMENT '支付超时时间',
  refundAmount DECIMAL(10,2) DEFAULT 0.00 COMMENT '退款金额',
  refundedAt DATETIME COMMENT '退款时间',
  refundReason VARCHAR(255) COMMENT '退款原因',
  notifyData TEXT COMMENT '回调数据（JSON）',
  remark VARCHAR(255) COMMENT '备注',
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_orderId (orderId),
  INDEX idx_paymentNo (paymentNo),
  INDEX idx_status (status),
  FOREIGN KEY (orderId) REFERENCES orders(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='支付记录表';

-- 后厨任务表
CREATE TABLE IF NOT EXISTS kitchen_tasks (
  id INT AUTO_INCREMENT PRIMARY KEY,
  orderId INT NOT NULL COMMENT '订单ID',
  orderItemId INT NOT NULL COMMENT '订单项ID',
  stationId INT NOT NULL COMMENT '档口ID',
  tableNumber VARCHAR(20) COMMENT '桌号',
  orderNo VARCHAR(32) COMMENT '订单号',
  dishName VARCHAR(100) NOT NULL COMMENT '菜品名称',
  dishImage VARCHAR(255) COMMENT '菜品图片',
  quantity INT DEFAULT 1 COMMENT '数量',
  specification TEXT COMMENT '规格选项',
  specificationText VARCHAR(255) COMMENT '规格文本',
  remark VARCHAR(500) COMMENT '口味备注',
  spiciness INT DEFAULT 0 COMMENT '辣度',
  status ENUM('pending', 'preparing', 'ready', 'completed', 'cancelled') DEFAULT 'pending' COMMENT '任务状态',
  priority INT DEFAULT 0 COMMENT '优先级',
  isUrgent BOOLEAN DEFAULT FALSE COMMENT '是否加急',
  estimatedTime INT DEFAULT 10 COMMENT '预计制作时间',
  startedAt DATETIME COMMENT '开始制作时间',
  completedAt DATETIME COMMENT '完成时间',
  actualTime INT COMMENT '实际制作时间',
  cookUserId INT COMMENT '制作厨师ID',
  cookName VARCHAR(50) COMMENT '制作厨师名称',
  sort INT DEFAULT 0 COMMENT '排序',
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_orderId (orderId),
  INDEX idx_stationId (stationId),
  INDEX idx_status (status),
  INDEX idx_createdAt (createdAt),
  FOREIGN KEY (orderId) REFERENCES orders(id),
  FOREIGN KEY (orderItemId) REFERENCES order_items(id),
  FOREIGN KEY (stationId) REFERENCES stations(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='后厨任务表';

-- 活动折扣表
CREATE TABLE IF NOT EXISTS promotions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL COMMENT '活动名称',
  type ENUM('discount', 'full_reduction', 'special', 'coupon') NOT NULL COMMENT '活动类型',
  description TEXT COMMENT '活动描述',
  discountValue DECIMAL(5,2) COMMENT '折扣值',
  fullAmount DECIMAL(10,2) COMMENT '满减门槛金额',
  reductionAmount DECIMAL(10,2) COMMENT '减免金额',
  specialPrice DECIMAL(10,2) COMMENT '特价金额',
  applicableScope ENUM('all', 'category', 'dish') DEFAULT 'all' COMMENT '适用范围',
  applicableIds TEXT COMMENT '适用的分类或菜品ID',
  startTime DATETIME NOT NULL COMMENT '开始时间',
  endTime DATETIME NOT NULL COMMENT '结束时间',
  useLimit INT DEFAULT -1 COMMENT '使用限制次数',
  usedCount INT DEFAULT 0 COMMENT '已使用次数',
  perUserLimit INT DEFAULT -1 COMMENT '每人限制次数',
  minAmount DECIMAL(10,2) DEFAULT 0.00 COMMENT '最低消费金额',
  isStackable BOOLEAN DEFAULT FALSE COMMENT '是否可叠加',
  status ENUM('draft', 'active', 'paused', 'expired') DEFAULT 'draft' COMMENT '状态',
  sort INT DEFAULT 0 COMMENT '排序',
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_type (type),
  INDEX idx_status (status),
  INDEX idx_startTime (startTime),
  INDEX idx_endTime (endTime)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='活动折扣表';

-- 排队取号表
CREATE TABLE IF NOT EXISTS queues (
  id INT AUTO_INCREMENT PRIMARY KEY,
  queueNumber INT NOT NULL COMMENT '排队号',
  queueType ENUM('small', 'medium', 'large') DEFAULT 'medium' COMMENT '排队类型',
  customerName VARCHAR(50) COMMENT '顾客姓名',
  phone VARCHAR(20) COMMENT '联系电话',
  peopleCount INT DEFAULT 2 COMMENT '用餐人数',
  userId INT COMMENT '用户ID',
  status ENUM('waiting', 'calling', 'seated', 'cancelled', 'passed') DEFAULT 'waiting' COMMENT '状态',
  calledAt DATETIME COMMENT '叫号时间',
  seatedAt DATETIME COMMENT '入座时间',
  cancelledAt DATETIME COMMENT '取消时间',
  estimatedWaitTime INT COMMENT '预计等待时间',
  actualWaitTime INT COMMENT '实际等待时间',
  tableId INT COMMENT '安排的餐桌ID',
  tableNumber VARCHAR(20) COMMENT '安排的桌号',
  orderId INT COMMENT '关联订单ID',
  remark VARCHAR(255) COMMENT '备注',
  callCount INT DEFAULT 0 COMMENT '叫号次数',
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_queueNumber (queueNumber),
  INDEX idx_queueType (queueType),
  INDEX idx_status (status),
  INDEX idx_createdAt (createdAt),
  FOREIGN KEY (userId) REFERENCES users(id),
  FOREIGN KEY (tableId) REFERENCES tables(id),
  FOREIGN KEY (orderId) REFERENCES orders(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='排队取号表';

-- 管理员表
CREATE TABLE IF NOT EXISTS admins (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL COMMENT '用户名',
  password VARCHAR(255) NOT NULL COMMENT '密码',
  name VARCHAR(50) COMMENT '姓名',
  avatar VARCHAR(255) COMMENT '头像',
  phone VARCHAR(20) COMMENT '手机号',
  email VARCHAR(100) COMMENT '邮箱',
  role ENUM('super_admin', 'admin', 'manager', 'staff', 'cook') DEFAULT 'staff' COMMENT '角色',
  stationId INT COMMENT '所属档口ID',
  permissions TEXT COMMENT '权限列表',
  status TINYINT DEFAULT 1 COMMENT '状态 0禁用 1启用',
  lastLoginAt DATETIME COMMENT '最后登录时间',
  lastLoginIp VARCHAR(50) COMMENT '最后登录IP',
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deletedAt DATETIME NULL,
  INDEX idx_username (username),
  INDEX idx_role (role),
  FOREIGN KEY (stationId) REFERENCES stations(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='管理员表';

-- 初始化数据

-- 插入后厨档口
INSERT INTO stations (name, code, description, sort, status) VALUES
('凉菜间', 'cold_dish', '负责凉菜制作', 1, 1),
('热菜间', 'hot_dish', '负责热菜制作', 2, 1),
('主食间', 'staple', '负责主食、点心制作', 3, 1),
('饮品间', 'drink', '负责饮品制作', 4, 1);

-- 插入菜品分类
INSERT INTO categories (name, icon, color, stationId, sort, status) VALUES
('热销推荐', '🔥', '#FF6B6B', NULL, 1, 1),
('凉菜', '🥗', '#4ECDC4', 1, 2, 1),
('热菜', '🍲', '#FF6B6B', 2, 3, 1),
('主食', '🍚', '#95E1D3', 3, 4, 1),
('饮品', '🍹', '#A8E6CF', 4, 5, 1),
('甜点', '🍰', '#FFD93D', 3, 6, 1);

-- 插入示例菜品
INSERT INTO dishes (name, description, image, price, discountPrice, categoryId, unit, spiciness, tags, stock, sales, averageCookTime, sort, status, isRecommended, isHot, isNew) VALUES
('宫保鸡丁', '经典川菜，鸡肉鲜嫩，花生酥脆，麻辣鲜香', 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=%E5%AE%AB%E4%BF%9D%E9%B8%A1%E4%B8%81%20%E4%B8%AD%E5%9B%BD%E8%8F%9C%20%E7%BE%8E%E9%A3%9F%E6%8B%8D%E6%91%84&image_size=square_hd', 48.00, NULL, 3, '份', 2, '热门,推荐', -1, 1256, 15, 1, 'available', 1, 1, 0),
('麻婆豆腐', '四川名菜，豆腐嫩滑，麻辣鲜香，下饭神器', 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=%E9%BA%BB%E5%A9%86%E8%B1%86%E8%85%90%20%E5%9B%9B%E5%B7%9D%E8%8F%9C%20%E7%BE%8E%E9%A3%9F%E6%8B%8D%E6%91%84&image_size=square_hd', 32.00, 28.00, 3, '份', 2, '热销,推荐', -1, 987, 10, 2, 'available', 1, 1, 0),
('水煮鱼', '鲜嫩鱼片，麻辣过瘾，配菜丰富', 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=%E6%B0%B4%E7%85%AE%E9%B1%BC%20%E8%8F%9C%E8%B0%B1%E7%85%A7%E7%89%87%20%E7%BE%8E%E9%A3%9F%E6%8B%8D%E6%91%84&image_size=square_hd', 88.00, NULL, 3, '份', 3, '招牌', -1, 654, 25, 3, 'available', 0, 0, 0),
('凉拌黄瓜', '清爽开胃，蒜香浓郁，夏季必备', 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=%E5%87%89%E6%8B%8C%E9%BB%84%E7%93%9C%20%E5%87%89%E8%8F%9C%20%E7%BE%8E%E9%A3%9F%E6%8B%8D%E6%91%84&image_size=square_hd', 18.00, NULL, 2, '份', 0, '开胃', -1, 432, 5, 1, 'available', 0, 0, 0),
('口水鸡', '麻辣鲜香，鸡肉嫩滑，经典凉菜', 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=%E5%8F%A3%E6%B0%B4%E9%B8%A1%20%E5%87%89%E8%8F%9C%20%E5%B7%9D%E8%8F%9C%20%E7%BE%8E%E9%A3%9F%E6%8B%8D%E6%91%84&image_size=square_hd', 45.00, NULL, 2, '份', 2, '招牌', -1, 567, 10, 2, 'available', 1, 0, 0),
('蛋炒饭', '粒粒分明，蛋香浓郁，简单美味', 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=%E8%9B%8B%E7%82%92%E9%A5%AD%20%E4%B8%BB%E9%A3%9F%20%E7%BE%8E%E9%A3%9F%E6%8B%8D%E6%91%84&image_size=square_hd', 16.00, NULL, 4, '份', 0, '主食', -1, 892, 8, 1, 'available', 0, 0, 0),
('扬州炒饭', '配料丰富，色香味俱全，经典炒饭', 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=%E6%9D%A8%E5%B7%9E%E7%82%92%E9%A5%AD%20%E4%B8%BB%E9%A3%9F%20%E7%BE%8E%E9%A3%9F%E6%8B%8D%E6%91%84&image_size=square_hd', 22.00, NULL, 4, '份', 0, '推荐', -1, 756, 12, 2, 'available', 0, 0, 0),
('珍珠奶茶', 'Q弹珍珠，香浓奶茶，口感丝滑', 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=%E7%8F%8D%E7%8F%A0%E5%A5%B6%E8%8C%B6%20%E9%A5%AE%E5%93%81%20%E7%BE%8E%E9%A3%9F%E6%8B%8D%E6%91%84&image_size=square_hd', 18.00, 15.00, 5, '杯', 0, '热销', -1, 1567, 5, 1, 'available', 0, 1, 0),
('鲜榨西瓜汁', '新鲜西瓜鲜榨，清甜解暑', 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=%E8%A5%BF%E7%93%9C%E6%B1%81%20%E9%A5%AE%E5%93%81%20%E7%BE%8E%E9%A3%9F%E6%8B%8D%E6%91%84&image_size=square_hd', 25.00, NULL, 5, '杯', 0, '解暑', -1, 432, 3, 2, 'available', 0, 0, 0),
('芒果布丁', '香甜芒果，细腻布丁，入口即化', 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=%E8%8A%92%E6%9E%9C%E5%B8%83%E4%B8%81%20%E7%94%9C%E7%82%B9%20%E7%BE%8E%E9%A3%9F%E6%8B%8D%E6%91%84&image_size=square_hd', 28.00, NULL, 6, '份', 0, '甜点', -1, 234, 20, 1, 'available', 0, 0, 1);

-- 插入餐桌
INSERT INTO tables (tableNumber, tableName, capacity, area, status, sort) VALUES
('A01', 'A区1号桌', 4, '大厅', 'available', 1),
('A02', 'A区2号桌', 4, '大厅', 'available', 2),
('A03', 'A区3号桌', 4, '大厅', 'available', 3),
('A04', 'A区4号桌', 4, '大厅', 'available', 4),
('A05', 'A区5号桌', 6, '大厅', 'available', 5),
('B01', 'B区1号桌', 8, '包厢', 'available', 6),
('B02', 'B区2号桌', 10, '包厢', 'available', 7),
('C01', 'C区1号桌', 2, '情侣区', 'available', 8),
('C02', 'C区2号桌', 2, '情侣区', 'available', 9);

-- 插入管理员账号（密码: admin123，需加密）
INSERT INTO admins (username, password, name, phone, email, role, status) VALUES
('admin', '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6Z5E', '超级管理员', '13800138000', 'admin@restaurant.com', 'super_admin', 1),
('manager', '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6Z5E', '张经理', '13800138001', 'manager@restaurant.com', 'manager', 1),
('cook1', '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6Z5E', '李厨师', '13800138002', NULL, 'cook', 1);

-- 插入示例活动
INSERT INTO promotions (name, type, description, discountValue, fullAmount, reductionAmount, applicableScope, startTime, endTime, useLimit, perUserLimit, minAmount, isStackable, status, sort) VALUES
('新用户专享8折', 'discount', '新用户首次下单享受8折优惠', 0.80, NULL, NULL, 'all', NOW(), DATE_ADD(NOW(), INTERVAL 30 DAY), 100, 1, 0.00, 0, 'active', 1),
('满100减20', 'full_reduction', '满100元减20元，可叠加', NULL, 100.00, 20.00, 'all', NOW(), DATE_ADD(NOW(), INTERVAL 7 DAY), -1, -1, 100.00, 1, 'active', 2);
