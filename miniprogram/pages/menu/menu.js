const app = getApp();

Page({
  data: {
    categories: [],
    currentCategoryId: null,
    dishes: [],
    allDishes: [],
    cart: [],
    cartTotal: { totalQuantity: 0, totalAmount: 0 },
    loading: true,
    currentDish: null,
    showDishDetail: false,
    currentQuantity: 1,
    tableInfo: null
  },

  onLoad(options) {
    this.init();
    this.loadData();
  },

  onShow() {
    this.setData({
      cart: app.globalData.cart,
      cartTotal: app.getCartTotal(),
      tableInfo: app.getTableInfo()
    });
  },

  init() {
    this.setData({
      cart: app.globalData.cart,
      cartTotal: app.getCartTotal(),
      tableInfo: app.getTableInfo()
    });
  },

  async loadData() {
    this.setData({ loading: true });

    try {
      await this.loadCategories();
      await this.loadDishes();
    } catch (error) {
      console.error('加载数据失败:', error);
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      });
    } finally {
      this.setData({ loading: false });
    }
  },

  async loadCategories() {
    try {
      const result = await app.request({
        url: '/categories',
        method: 'GET',
        data: { status: 1 }
      });

      if (result.success) {
        const categories = result.data.list || result.data || [];
        
        const allCategory = {
          id: null,
          name: '全部',
          icon: '🍽️'
        };
        
        this.setData({
          categories: [allCategory, ...categories],
          currentCategoryId: categories.length > 0 ? null : null
        });
      }
    } catch (error) {
      console.error('加载分类失败:', error);
    }
  },

  async loadDishes(categoryId = null) {
    try {
      const params = { status: 'available', pageSize: 100 };
      if (categoryId) {
        params.categoryId = categoryId;
      }

      const result = await app.request({
        url: '/dishes',
        method: 'GET',
        data: params
      });

      if (result.success) {
        const dishes = result.data.list || result.data || [];
        
        const dishesWithCart = dishes.map(dish => {
          const cartItems = this.data.cart.filter(c => c.dishId === dish.id);
          const cartQuantity = cartItems.reduce((sum, c) => sum + c.quantity, 0);
          return {
            ...dish,
            cartQuantity,
            price: dish.discountPrice || dish.price
          };
        });

        this.setData({
          dishes: dishesWithCart
        });

        if (!categoryId) {
          this.setData({ allDishes: dishesWithCart });
        }
      }
    } catch (error) {
      console.error('加载菜品失败:', error);
    }
  },

  selectCategory(e) {
    const { id } = e.currentTarget.dataset;
    this.setData({ currentCategoryId: id });
    this.loadDishes(id);
  },

  showDishDetail(e) {
    const { dish } = e.currentTarget.dataset;
    this.setData({
      currentDish: dish,
      showDishDetail: true,
      currentQuantity: 1
    });
  },

  closeDishDetail() {
    this.setData({
      showDishDetail: false,
      currentDish: null
    });
  },

  decreaseQuantity() {
    if (this.data.currentQuantity > 1) {
      this.setData({
        currentQuantity: this.data.currentQuantity - 1
      });
    }
  },

  increaseQuantity() {
    this.setData({
      currentQuantity: this.data.currentQuantity + 1
    });
  },

  addDishToCart() {
    const { currentDish, currentQuantity } = this.data;
    
    if (!currentDish) return;

    const isLoggedIn = !!app.globalData.token;
    if (!isLoggedIn) {
      wx.showModal({
        title: '提示',
        content: '请先登录后再点餐',
        success: (res) => {
          if (res.confirm) {
            app.login().then(() => {
              this.doAddToCart();
            });
          }
        }
      });
      return;
    }

    this.doAddToCart();
  },

  doAddToCart() {
    const { currentDish, currentQuantity } = this.data;
    
    app.addToCart({
      dishId: currentDish.id,
      dishName: currentDish.name,
      dishImage: currentDish.image,
      price: currentDish.discountPrice || currentDish.price,
      originalPrice: currentDish.price,
      spiciness: currentDish.spiciness,
      specification: null,
      quantity: currentQuantity
    });

    this.updateDishesCartQuantity();
    this.setData({
      cart: app.globalData.cart,
      cartTotal: app.getCartTotal()
    });

    this.closeDishDetail();
  },

  quickAdd(e) {
    const { dish } = e.currentTarget.dataset;

    const isLoggedIn = !!app.globalData.token;
    if (!isLoggedIn) {
      wx.showModal({
        title: '提示',
        content: '请先登录后再点餐',
        success: (res) => {
          if (res.confirm) {
            app.login();
          }
        }
      });
      return;
    }

    app.addToCart({
      dishId: dish.id,
      dishName: dish.name,
      dishImage: dish.image,
      price: dish.discountPrice || dish.price,
      originalPrice: dish.price,
      spiciness: dish.spiciness,
      specification: null,
      quantity: 1
    });

    this.updateDishesCartQuantity();
    this.setData({
      cart: app.globalData.cart,
      cartTotal: app.getCartTotal()
    });
  },

  quickRemove(e) {
    const { dish } = e.currentTarget.dataset;
    
    const cart = this.data.cart;
    const index = cart.findIndex(c => c.dishId === dish.id);
    
    if (index > -1) {
      if (cart[index].quantity > 1) {
        app.updateCartItem(cart[index].cartId, cart[index].quantity - 1);
      } else {
        app.removeFromCart(cart[index].cartId);
      }
      
      this.updateDishesCartQuantity();
      this.setData({
        cart: app.globalData.cart,
        cartTotal: app.getCartTotal()
      });
    }
  },

  updateDishesCartQuantity() {
    const dishes = this.data.dishes.map(dish => {
      const cartItems = app.globalData.cart.filter(c => c.dishId === dish.id);
      const cartQuantity = cartItems.reduce((sum, c) => sum + c.quantity, 0);
      return {
        ...dish,
        cartQuantity
      };
    });

    this.setData({ dishes });
  },

  goToCart() {
    wx.switchTab({
      url: '/pages/cart/cart'
    });
  },

  goToCheckout() {
    wx.navigateTo({
      url: '/pages/cart/cart?checkout=true'
    });
  },

  onPullDownRefresh() {
    this.loadData().then(() => {
      wx.stopPullDownRefresh();
    });
  }
});
