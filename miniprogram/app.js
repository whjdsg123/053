App({
  globalData: {
    userInfo: null,
    token: null,
    tableInfo: null,
    baseUrl: 'http://localhost:3000/api',
    wsUrl: 'ws://localhost:3000/ws',
    wsConnected: false,
    ws: null,
    cart: []
  },

  onLaunch() {
    this.checkLoginStatus();
    this.loadCart();
  },

  checkLoginStatus() {
    const token = wx.getStorageSync('token');
    const userInfo = wx.getStorageSync('userInfo');
    
    if (token && userInfo) {
      this.globalData.token = token;
      this.globalData.userInfo = userInfo;
    }
  },

  async login() {
    return new Promise((resolve, reject) => {
      wx.login({
        success: async (res) => {
          if (res.code) {
            try {
              const result = await this.request({
                url: '/auth/login',
                method: 'POST',
                data: {
                  code: res.code
                },
                noAuth: true
              });

              if (result.success) {
                const { token, user } = result.data;
                this.globalData.token = token;
                this.globalData.userInfo = user;
                wx.setStorageSync('token', token);
                wx.setStorageSync('userInfo', user);
                resolve(user);
              } else {
                reject(new Error(result.message));
              }
            } catch (error) {
              reject(error);
            }
          } else {
            reject(new Error('登录失败'));
          }
        },
        fail: (error) => {
          reject(error);
        }
      });
    });
  },

  request(options) {
    return new Promise((resolve, reject) => {
      const { url, method = 'GET', data, noAuth = false } = options;

      const header = {
        'Content-Type': 'application/json'
      };

      if (!noAuth && this.globalData.token) {
        header['Authorization'] = `Bearer ${this.globalData.token}`;
      }

      wx.request({
        url: this.globalData.baseUrl + url,
        method,
        header,
        data,
        success: (res) => {
          if (res.statusCode === 200) {
            resolve(res.data);
          } else if (res.statusCode === 401) {
            this.globalData.token = null;
            this.globalData.userInfo = null;
            wx.removeStorageSync('token');
            wx.removeStorageSync('userInfo');
            wx.showToast({
              title: '登录已过期，请重新登录',
              icon: 'none'
            });
            reject(new Error('登录已过期'));
          } else {
            reject(new Error(res.data?.message || '请求失败'));
          }
        },
        fail: (error) => {
          reject(error);
        }
      });
    });
  },

  connectWebSocket() {
    if (this.globalData.wsConnected) {
      return;
    }

    const ws = wx.connectSocket({
      url: this.globalData.wsUrl,
      header: {
        token: this.globalData.token
      }
    });

    ws.onOpen(() => {
      console.log('WebSocket连接成功');
      this.globalData.wsConnected = true;
      this.globalData.ws = ws;
    });

    ws.onMessage((res) => {
      try {
        const data = JSON.parse(res.data);
        this.handleWebSocketMessage(data);
      } catch (error) {
        console.error('WebSocket消息解析失败:', error);
      }
    });

    ws.onClose(() => {
      console.log('WebSocket连接关闭');
      this.globalData.wsConnected = false;
      this.globalData.ws = null;
    });

    ws.onError((error) => {
      console.error('WebSocket连接错误:', error);
      this.globalData.wsConnected = false;
    });
  },

  handleWebSocketMessage(data) {
    const { type, data: msgData } = data;

    switch (type) {
      case 'order_status_change':
        wx.showToast({
          title: `订单状态: ${this.getStatusText(msgData.newStatus)}`,
          icon: 'none'
        });
        break;

      case 'payment_success':
        wx.showToast({
          title: '支付成功',
          icon: 'success'
        });
        break;

      case 'dish_preparing':
        wx.showToast({
          title: `${msgData.dishName} 开始制作`,
          icon: 'none'
        });
        break;

      case 'dish_ready':
        wx.showToast({
          title: `${msgData.dishName} 已做好`,
          icon: 'success'
        });
        break;

      case 'order_ready':
        wx.showModal({
          title: '取餐通知',
          content: msgData.message || '您的订单已全部制作完成！',
          showCancel: false
        });
        break;

      case 'refund_success':
        wx.showToast({
          title: '退款成功',
          icon: 'success'
        });
        break;

      default:
        console.log('未知消息类型:', type);
    }
  },

  getStatusText(status) {
    const statusMap = {
      'pending': '待确认',
      'confirmed': '已确认',
      'preparing': '制作中',
      'ready': '已准备好',
      'completed': '已完成',
      'cancelled': '已取消',
      'refunded': '已退款'
    };
    return statusMap[status] || status;
  },

  addToCart(item) {
    const cart = this.globalData.cart;
    const existingIndex = cart.findIndex(c => 
      c.dishId === item.dishId && 
      JSON.stringify(c.specification) === JSON.stringify(item.specification)
    );

    if (existingIndex > -1) {
      cart[existingIndex].quantity += item.quantity || 1;
    } else {
      cart.push({
        ...item,
        quantity: item.quantity || 1,
        cartId: Date.now() + Math.random()
      });
    }

    this.globalData.cart = cart;
    this.saveCart();

    wx.showToast({
      title: '已加入购物车',
      icon: 'success'
    });
  },

  updateCartItem(cartId, quantity) {
    const cart = this.globalData.cart;
    const index = cart.findIndex(c => c.cartId === cartId);

    if (index > -1) {
      if (quantity <= 0) {
        cart.splice(index, 1);
      } else {
        cart[index].quantity = quantity;
      }
      this.globalData.cart = cart;
      this.saveCart();
    }
  },

  removeFromCart(cartId) {
    const cart = this.globalData.cart;
    const index = cart.findIndex(c => c.cartId === cartId);

    if (index > -1) {
      cart.splice(index, 1);
      this.globalData.cart = cart;
      this.saveCart();
    }
  },

  clearCart() {
    this.globalData.cart = [];
    this.saveCart();
  },

  saveCart() {
    wx.setStorageSync('cart', this.globalData.cart);
  },

  loadCart() {
    const cart = wx.getStorageSync('cart') || [];
    this.globalData.cart = cart;
  },

  getCartTotal() {
    const cart = this.globalData.cart;
    let totalQuantity = 0;
    let totalAmount = 0;

    cart.forEach(item => {
      totalQuantity += item.quantity;
      totalAmount += (item.price || 0) * item.quantity;
    });

    return {
      totalQuantity,
      totalAmount: Math.round(totalAmount * 100) / 100
    };
  },

  setTableInfo(tableInfo) {
    this.globalData.tableInfo = tableInfo;
    wx.setStorageSync('tableInfo', tableInfo);
  },

  getTableInfo() {
    if (!this.globalData.tableInfo) {
      this.globalData.tableInfo = wx.getStorageSync('tableInfo');
    }
    return this.globalData.tableInfo;
  },

  clearTableInfo() {
    this.globalData.tableInfo = null;
    wx.removeStorageSync('tableInfo');
  }
});
