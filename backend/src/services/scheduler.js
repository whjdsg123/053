const cron = require('node-cron');
const { Op } = require('sequelize');
const { KitchenTask, Order, Station } = require('../models');
const wsService = require('./websocket');
const config = require('../config');

const taskConfig = {
  timeoutWarningMinutes: config.kitchen?.timeoutWarningMinutes || 15,
  timeoutCriticalMinutes: config.kitchen?.timeoutCriticalMinutes || 25,
  checkIntervalMinutes: config.kitchen?.checkIntervalMinutes || 1
};

const activeTimers = new Map();

const checkTimeoutTasks = async () => {
  console.log('检查出餐超时任务...');

  try {
    const now = new Date();
    
    const warningThreshold = new Date(now - taskConfig.timeoutWarningMinutes * 60000);
    const criticalThreshold = new Date(now - taskConfig.timeoutCriticalMinutes * 60000);

    const tasks = await KitchenTask.findAll({
      where: {
        status: { [Op.in]: ['pending', 'preparing'] }
      },
      include: [
        {
          model: Station,
          as: 'station',
          attributes: ['id', 'name', 'code']
        },
        {
          model: Order,
          as: 'order',
          attributes: ['id', 'orderNo', 'tableNumber']
        }
      ]
    });

    for (const task of tasks) {
      const taskId = task.id;
      const startTime = task.startedAt || task.createdAt;
      const elapsedMinutes = Math.floor((now - startTime) / 60000);

      if (elapsedMinutes >= taskConfig.timeoutCriticalMinutes) {
        if (!activeTimers.has(`${taskId}_critical`)) {
          activeTimers.set(`${taskId}_critical`, true);
          await sendTimeoutAlert(task, 'critical', elapsedMinutes);
        }
      } else if (elapsedMinutes >= taskConfig.timeoutWarningMinutes) {
        if (!activeTimers.has(`${taskId}_warning`)) {
          activeTimers.set(`${taskId}_warning`, true);
          await sendTimeoutAlert(task, 'warning', elapsedMinutes);
        }
      }
    }

    console.log(`检查完成，共检查 ${tasks.length} 个任务`);
  } catch (error) {
    console.error('检查超时任务失败:', error);
  }
};

const sendTimeoutAlert = async (task, level, elapsedMinutes) => {
  const station = task.station;
  const order = task.order;

  console.log(`[${level.toUpperCase()}] 超时告警: 任务ID=${task.id}, 桌号=${order?.tableNumber}, 菜品=${task.dishName}, 已耗时=${elapsedMinutes}分钟`);

  if (station) {
    const message = {
      type: level === 'critical' ? 'task_timeout_critical' : 'task_timeout_warning',
      data: {
        taskId: task.id,
        dishName: task.dishName,
        tableNumber: order?.tableNumber,
        orderNo: order?.orderNo,
        elapsedMinutes,
        level,
        createdAt: task.createdAt,
        startedAt: task.startedAt
      }
    };

    wsService.sendToStation(station.id, message);
  }

  if (task.isUrgent) {
    wsService.broadcast({
      type: 'urgent_task_timeout',
      data: {
        taskId: task.id,
        dishName: task.dishName,
        tableNumber: order?.tableNumber,
        elapsedMinutes,
        level
      }
    });
  }
};

const markTaskCompleted = async (taskId) => {
  activeTimers.delete(`${taskId}_warning`);
  activeTimers.delete(`${taskId}_critical`);
  console.log(`任务 ${taskId} 已完成，清除超时计时`);
};

const getTaskTimeouts = async (stationId = null) => {
  const where = {
    status: { [Op.in]: ['pending', 'preparing'] }
  };
  
  if (stationId) {
    where.stationId = stationId;
  }

  const tasks = await KitchenTask.findAll({
    where,
    include: [
      {
        model: Station,
        as: 'station',
        attributes: ['id', 'name']
      },
      {
        model: Order,
        as: 'order',
        attributes: ['id', 'orderNo', 'tableNumber']
      }
    ]
  });

  const now = new Date();
  const timeoutTasks = {
    warning: [],
    critical: []
  };

  for (const task of tasks) {
    const startTime = task.startedAt || task.createdAt;
    const elapsedMinutes = Math.floor((now - startTime) / 60000);

    if (elapsedMinutes >= taskConfig.timeoutCriticalMinutes) {
      timeoutTasks.critical.push({
        ...task.toJSON(),
        elapsedMinutes
      });
    } else if (elapsedMinutes >= taskConfig.timeoutWarningMinutes) {
      timeoutTasks.warning.push({
        ...task.toJSON(),
        elapsedMinutes
      });
    }
  }

  return {
    total: timeoutTasks.warning.length + timeoutTasks.critical.length,
    warning: timeoutTasks.warning,
    critical: timeoutTasks.critical,
    config: taskConfig
  };
};

const scheduledJobs = [];

const startScheduledTasks = () => {
  console.log('启动定时任务...');

  const checkJob = cron.schedule(`*/${taskConfig.checkIntervalMinutes} * * * *`, checkTimeoutTasks);
  scheduledJobs.push(checkJob);

  console.log(`定时任务已启动: 每 ${taskConfig.checkIntervalMinutes} 分钟检查一次超时任务`);
};

const stopScheduledTasks = () => {
  console.log('停止定时任务...');
  scheduledJobs.forEach(job => job.stop());
  scheduledJobs.length = 0;
  console.log('定时任务已停止');
};

const restartScheduledTasks = (newConfig = {}) => {
  Object.assign(taskConfig, newConfig);
  stopScheduledTasks();
  startScheduledTasks();
};

const getTimeoutConfig = () => {
  return { ...taskConfig };
};

const updateTimeoutConfig = (newConfig) => {
  Object.assign(taskConfig, newConfig);
  restartScheduledTasks();
  return { ...taskConfig };
};

module.exports = {
  checkTimeoutTasks,
  markTaskCompleted,
  getTaskTimeouts,
  startScheduledTasks,
  stopScheduledTasks,
  restartScheduledTasks,
  getTimeoutConfig,
  updateTimeoutConfig,
  taskConfig
};
