const { Op } = require('sequelize');
const { Dish, OrderItem, Order } = require('../models');
const response = require('../utils/response');

class InventoryService {
  constructor() {
    this.autoSoldout = true;
    this.lowStockThreshold = 5;
  }

  configure(options = {}) {
    if (options.autoSoldout !== undefined) this.autoSoldout = options.autoSoldout;
    if (options.lowStockThreshold !== undefined) this.lowStockThreshold = options.lowStockThreshold;
  }

  async checkDishStock(dishId, quantity = 1) {
    const dish = await Dish.findByPk(dishId);
    if (!dish) {
      return { available: false, reason: '菜品不存在' };
    }

    if (dish.status === 'disabled') {
      return { available: false, reason: '菜品已下架' };
    }

    if (dish.status === 'soldout') {
      return { available: false, reason: '菜品已售罄' };
    }

    if (dish.stock === -1) {
      return { available: true, stock: Infinity, unlimited: true };
    }

    if (dish.stock < quantity) {
      return { 
        available: false, 
        reason: `库存不足，当前剩余: ${dish.stock}`,
        currentStock: dish.stock
      };
    }

    const isLowStock = dish.stock - quantity <= this.lowStockThreshold;
    
    return {
      available: true,
      stock: dish.stock,
      isLowStock,
      lowStockThreshold: this.lowStockThreshold,
      afterOrder: dish.stock - quantity
    };
  }

  async deductStock(orderItems) {
    const results = [];
    
    for (const item of orderItems) {
      const dish = await Dish.findByPk(item.dishId);
      if (!dish || dish.stock === -1) {
        results.push({ dishId: item.dishId, success: true, unlimited: true });
        continue;
      }

      const checkResult = await this.checkDishStock(item.dishId, item.quantity);
      if (!checkResult.available) {
        results.push({ 
          dishId: item.dishId, 
          success: false, 
          reason: checkResult.reason 
        });
        continue;
      }

      const newStock = dish.stock - item.quantity;
      dish.stock = newStock;

      if (this.autoSoldout && newStock <= 0) {
        dish.status = 'soldout';
      }

      await dish.save();

      results.push({
        dishId: item.dishId,
        dishName: dish.name,
        success: true,
        oldStock: checkResult.stock,
        newStock,
        soldOut: newStock <= 0,
        isLowStock: newStock <= this.lowStockThreshold
      });
    }

    return results;
  }

  async restoreStock(orderItems) {
    const results = [];

    for (const item of orderItems) {
      const dish = await Dish.findByPk(item.dishId);
      if (!dish || item.unlimited) {
        results.push({ dishId: item.dishId, success: true });
        continue;
      }

      const newStock = dish.stock + item.quantity;
      dish.stock = newStock;

      if (dish.status === 'soldout' && newStock > 0) {
        dish.status = 'available';
      }

      await dish.save();

      results.push({
        dishId: item.dishId,
        dishName: dish.name,
        success: true,
        oldStock: dish.stock - item.quantity,
        newStock,
        restored: dish.status === 'available' && item.status === 'soldout'
      });
    }

    return results;
  }

  async updateDishStock(dishId, stock, reason = '') {
    const dish = await Dish.findByPk(dishId);
    if (!dish) {
      return { success: false, reason: '菜品不存在' };
    }

    const oldStock = dish.stock;
    dish.stock = stock;

    if (this.autoSoldout) {
      if (stock <= 0 && dish.status === 'available') {
        dish.status = 'soldout';
      } else if (stock > 0 && dish.status === 'soldout') {
        dish.status = 'available';
      }
    }

    await dish.save();

    return {
      success: true,
      dishId,
      dishName: dish.name,
      oldStock,
      newStock: stock,
      statusChanged: dish.status !== (stock > 0 ? 'available' : 'soldout'),
      reason
    };
  }

  async setDishSoldout(dishId, isSoldout = true) {
    const dish = await Dish.findByPk(dishId);
    if (!dish) {
      return { success: false, reason: '菜品不存在' };
    }

    if (isSoldout) {
      dish.status = 'soldout';
    } else {
      if (dish.stock === 0) {
        return { success: false, reason: '库存为0，无法恢复' };
      }
      dish.status = 'available';
    }

    await dish.save();

    return {
      success: true,
      dishId,
      dishName: dish.name,
      status: dish.status
    };
  }

  async getLowStockDishes() {
    const dishes = await Dish.findAll({
      where: {
        status: 'available',
        stock: {
          [Op.gt]: -1,
          [Op.lte]: this.lowStockThreshold
        }
      },
      order: [['stock', 'ASC']]
    });

    return {
      threshold: this.lowStockThreshold,
      count: dishes.length,
      dishes: dishes.map(d => ({
        id: d.id,
        name: d.name,
        stock: d.stock,
        price: d.price,
        image: d.image,
        categoryId: d.categoryId
      }))
    };
  }

  async getSoldoutDishes() {
    const dishes = await Dish.findAll({
      where: {
        status: 'soldout'
      },
      order: [['updatedAt', 'DESC']]
    });

    return {
      count: dishes.length,
      dishes: dishes.map(d => ({
        id: d.id,
        name: d.name,
        stock: d.stock,
        price: d.price,
        image: d.image,
        soldoutAt: d.updatedAt,
        categoryId: d.categoryId
      }))
    };
  }

  async getInventoryStatistics() {
    const totalCount = await Dish.count({ where: { stock: { [Op.ne]: -1 } } });
    const unlimitedCount = await Dish.count({ where: { stock: -1 } });
    const lowStockCount = await Dish.count({ 
      where: { 
        status: 'available',
        stock: { [Op.gt]: -1, [Op.lte]: this.lowStockThreshold } 
      } 
    });
    const soldoutCount = await Dish.count({ where: { status: 'soldout' } });
    const availableCount = await Dish.count({ where: { status: 'available' } });
    const disabledCount = await Dish.count({ where: { status: 'disabled' } });

    return {
      total: totalCount + unlimitedCount,
      unlimited: unlimitedCount,
      limited: totalCount,
      available: availableCount,
      soldout: soldoutCount,
      lowStock: lowStockCount,
      disabled: disabledCount,
      threshold: this.lowStockThreshold,
      autoSoldout: this.autoSoldout
    };
  }

  async batchUpdateStock(updates) {
    const results = [];

    for (const update of updates) {
      const result = await this.updateDishStock(
        update.dishId,
        update.stock,
        update.reason || '批量更新'
      );
      results.push(result);
    }

    return results;
  }
}

const inventoryService = new InventoryService();

module.exports = {
  InventoryService,
  inventoryService
};
