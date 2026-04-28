const net = require('net');
const iconv = require('iconv-lite');

const PRINTER_COMMANDS = {
  INIT: Buffer.from([0x1b, 0x40]),
  ALIGN_LEFT: Buffer.from([0x1b, 0x61, 0x00]),
  ALIGN_CENTER: Buffer.from([0x1b, 0x61, 0x01]),
  ALIGN_RIGHT: Buffer.from([0x1b, 0x61, 0x02]),
  FONT_NORMAL: Buffer.from([0x1b, 0x45, 0x00]),
  FONT_BOLD: Buffer.from([0x1b, 0x45, 0x01]),
  FONT_DOUBLE_HEIGHT: Buffer.from([0x1b, 0x21, 0x10]),
  FONT_DOUBLE_WIDTH: Buffer.from([0x1b, 0x21, 0x20]),
  FONT_NORMAL_SIZE: Buffer.from([0x1b, 0x21, 0x00]),
  FEED_LINE: Buffer.from([0x0a]),
  FEED_LINES: (n) => Buffer.from([0x1b, 0x64, n]),
  CUT_PAPER: Buffer.from([0x1d, 0x56, 0x41, 0x00]),
  BEEP: Buffer.from([0x1b, 0x42, 0x02, 0x02])
};

class Printer {
  constructor(options = {}) {
    this.host = options.host || '192.168.1.100';
    this.port = options.port || 9100;
    this.timeout = options.timeout || 5000;
    this.encoding = options.encoding || 'GBK';
    this.socket = null;
  }

  async connect() {
    return new Promise((resolve, reject) => {
      if (this.socket && this.socket.connected) {
        resolve();
        return;
      }

      this.socket = new net.Socket();
      this.socket.setTimeout(this.timeout);

      this.socket.on('connect', () => {
        console.log(`打印机已连接: ${this.host}:${this.port}`);
        resolve();
      });

      this.socket.on('error', (err) => {
        console.error('打印机连接错误:', err);
        reject(err);
      });

      this.socket.on('timeout', () => {
        this.socket.destroy();
        reject(new Error('打印机连接超时'));
      });

      this.socket.connect(this.port, this.host);
    });
  }

  disconnect() {
    if (this.socket) {
      this.socket.end();
      this.socket = null;
      console.log('打印机连接已断开');
    }
  }

  async write(buffer) {
    if (!this.socket || !this.socket.connected) {
      await this.connect();
    }

    return new Promise((resolve, reject) => {
      this.socket.write(buffer, (err) => {
        if (err) {
          reject(err);
        } else {
          resolve();
        }
      });
    });
  }

  async printText(text, options = {}) {
    const { align = 'left', bold = false, doubleHeight = false, doubleWidth = false } = options;
    
    let commands = [PRINTER_COMMANDS.INIT];
    
    if (align === 'center') {
      commands.push(PRINTER_COMMANDS.ALIGN_CENTER);
    } else if (align === 'right') {
      commands.push(PRINTER_COMMANDS.ALIGN_RIGHT);
    } else {
      commands.push(PRINTER_COMMANDS.ALIGN_LEFT);
    }

    if (bold) commands.push(PRINTER_COMMANDS.FONT_BOLD);
    if (doubleHeight || doubleWidth) {
      let size = 0x00;
      if (doubleHeight) size |= 0x10;
      if (doubleWidth) size |= 0x20;
      commands.push(Buffer.from([0x1b, 0x21, size]));
    }

    commands.push(iconv.encode(text + '\n', this.encoding));
    commands.push(PRINTER_COMMANDS.FONT_NORMAL_SIZE);
    commands.push(PRINTER_COMMANDS.FONT_NORMAL);
    commands.push(PRINTER_COMMANDS.ALIGN_LEFT);

    await this.write(Buffer.concat(commands));
  }

  async printLine(char = '-', length = 32) {
    const line = char.repeat(length);
    await this.printText(line);
  }

  async printEmptyLine(count = 1) {
    for (let i = 0; i < count; i++) {
      await this.write(PRINTER_COMMANDS.FEED_LINE);
    }
  }

  async cutPaper(full = true) {
    if (full) {
      await this.write(PRINTER_COMMANDS.CUT_PAPER);
    }
  }

  async beep(times = 2) {
    for (let i = 0; i < times; i++) {
      await this.write(PRINTER_COMMANDS.BEEP);
    }
  }
}

class PrintService {
  constructor() {
    this.printers = new Map();
    this.defaultPrinter = null;
  }

  configure(options = {}) {
    if (options.default) {
      this.defaultPrinter = new Printer(options.default);
    }
    if (options.printers) {
      for (const [name, config] of Object.entries(options.printers)) {
        this.printers.set(name, new Printer(config));
      }
    }
  }

  getPrinter(name = null) {
    if (name && this.printers.has(name)) {
      return this.printers.get(name);
    }
    return this.defaultPrinter;
  }

  async printOrder(order, printerName = null) {
    const printer = this.getPrinter(printerName);
    if (!printer) {
      throw new Error('打印机未配置');
    }

    try {
      await printer.connect();

      await printer.printText('收银小票', { align: 'center', doubleHeight: true, bold: true });
      await printer.printEmptyLine();

      await printer.printLine('=');
      await printer.printText(`订单号: ${order.orderNo}`);
      await printer.printText(`桌号: ${order.tableNumber || '到店取餐'}`);
      await printer.printText(`下单时间: ${formatDateTime(order.createdAt)}`);
      await printer.printLine('-');

      if (order.items && order.items.length > 0) {
        await printer.printText('菜品明细:', { bold: true });
        for (const item of order.items) {
          const spec = item.specificationText ? `(${item.specificationText})` : '';
          const line = `${item.dishName}${spec}  x${item.quantity}  ¥${(item.price * item.quantity).toFixed(2)}`;
          await printer.printText(line);
          if (item.remark) {
            await printer.printText(`  备注: ${item.remark}`, { bold: false });
          }
        }
      }

      await printer.printLine('-');
      await printer.printText(`菜品数量: ${order.items?.length || 0}份`);
      await printer.printText(`总金额: ¥${order.totalAmount?.toFixed(2)}`, { bold: true });
      if (order.discountAmount > 0) {
        await printer.printText(`优惠金额: -¥${order.discountAmount?.toFixed(2)}`);
      }
      await printer.printText(`实付金额: ¥${order.payAmount?.toFixed(2)}`, { bold: true, doubleHeight: true });
      
      await printer.printLine('=');
      
      if (order.remark) {
        await printer.printText(`订单备注: ${order.remark}`);
      }
      
      await printer.printText('感谢光临！', { align: 'center' });
      await printer.printEmptyLine(2);
      await printer.cutPaper();

      console.log(`订单 ${order.orderNo} 打印成功`);
      return { success: true };
    } catch (error) {
      console.error('打印订单失败:', error);
      return { success: false, error: error.message };
    } finally {
      printer.disconnect();
    }
  }

  async printKitchenTask(task, printerName = null) {
    const printer = this.getPrinter(printerName);
    if (!printer) {
      throw new Error('打印机未配置');
    }

    try {
      await printer.connect();

      await printer.printText('后厨单', { align: 'center', doubleHeight: true, doubleWidth: true, bold: true });
      await printer.printEmptyLine();

      await printer.printLine('*');
      await printer.printText(`桌号: ${task.tableNumber}`, { bold: true, doubleHeight: true });
      await printer.printText(`时间: ${formatDateTime(task.createdAt)}`);
      await printer.printLine('-');

      await printer.printText(task.dishName, { align: 'center', doubleHeight: true, doubleWidth: true, bold: true });
      
      if (task.specificationText || task.specification) {
        await printer.printText(`规格: ${task.specificationText || task.specification}`, { align: 'center' });
      }

      if (task.remark) {
        await printer.printText(`备注: ${task.remark}`, { align: 'center', bold: true });
      }

      if (task.spiciness > 0) {
        const spicy = '🌶️'.repeat(task.spiciness);
        await printer.printText(`辣度: ${spicy}`, { align: 'center' });
      }

      await printer.printText(`数量: ${task.quantity}份`, { align: 'center', doubleHeight: true, bold: true });
      
      await printer.printLine('*');
      await printer.printEmptyLine(3);
      await printer.cutPaper();

      console.log(`后厨任务 ${task.id} 打印成功`);
      return { success: true };
    } catch (error) {
      console.error('打印后厨单失败:', error);
      return { success: false, error: error.message };
    } finally {
      printer.disconnect();
    }
  }

  async printQueue(queue, printerName = null) {
    const printer = this.getPrinter(printerName);
    if (!printer) {
      throw new Error('打印机未配置');
    }

    try {
      await printer.connect();

      await printer.printText('排队号', { align: 'center', doubleHeight: true, doubleWidth: true, bold: true });
      await printer.printEmptyLine();

      await printer.printLine('=');
      const queueType = { small: '小桌', medium: '中桌', large: '大桌' };
      await printer.printText(`${queueType[queue.queueType] || '排队'} - ${queue.queueNumber}号`, { 
        align: 'center', 
        doubleHeight: true, 
        doubleWidth: true, 
        bold: true 
      });
      
      await printer.printLine('-');
      
      await printer.printText(`顾客姓名: ${queue.customerName}`);
      await printer.printText(`联系电话: ${queue.phone}`);
      await printer.printText(`用餐人数: ${queue.peopleCount}人`);
      await printer.printText(`取号时间: ${formatDateTime(queue.createdAt)}`);
      
      if (queue.estimatedWaitTime) {
        await printer.printText(`预计等待: ${queue.estimatedWaitTime}分钟`);
      }
      
      await printer.printLine('=');
      await printer.printText('请等待叫号', { align: 'center', bold: true });
      await printer.printEmptyLine(2);
      await printer.cutPaper();

      console.log(`排队号 ${queue.queueNumber} 打印成功`);
      return { success: true };
    } catch (error) {
      console.error('打印排队号失败:', error);
      return { success: false, error: error.message };
    } finally {
      printer.disconnect();
    }
  }
}

function formatDateTime(date) {
  if (!date) return '';
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

const printService = new PrintService();

module.exports = {
  Printer,
  PrintService,
  printService,
  PRINTER_COMMANDS
};
