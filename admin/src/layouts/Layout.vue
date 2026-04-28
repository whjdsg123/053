<template>
  <div class="admin-container">
    <aside class="sidebar" :class="{ collapsed: isCollapsed }">
      <div class="logo">
        <el-icon :size="28" color="#FF6B6B"><ForkKnife /></el-icon>
        <span v-show="!isCollapsed" class="logo-text">餐厅管理后台</span>
      </div>
      
      <el-menu
        :default-active="activeMenu"
        class="sidebar-menu"
        :collapse="isCollapsed"
        :collapse-transition="false"
        background-color="#001529"
        text-color="rgba(255, 255, 255, 0.65)"
        active-text-color="#FF6B6B"
        router
      >
        <el-menu-item index="/dashboard">
          <el-icon><DataLine /></el-icon>
          <template #title>数据概览</template>
        </el-menu-item>
        
        <el-sub-menu index="dish-management">
          <template #title>
            <el-icon><KnifeFork /></el-icon>
            <span>菜品管理</span>
          </template>
          <el-menu-item index="/dish">
            <el-icon><Document /></el-icon>
            <template #title>菜品列表</template>
          </el-menu-item>
          <el-menu-item index="/category">
            <el-icon><Grid /></el-icon>
            <template #title>分类管理</template>
          </el-menu-item>
        </el-sub-menu>
        
        <el-menu-item index="/station">
          <el-icon><OfficeBuilding /></el-icon>
          <template #title>档口管理</template>
        </el-menu-item>
        
        <el-menu-item index="/table">
          <el-icon><CoffeeCup /></el-icon>
          <template #title>餐桌管理</template>
        </el-menu-item>
        
        <el-menu-item index="/order">
          <el-icon><Ticket /></el-icon>
          <template #title>订单管理</template>
        </el-menu-item>
        
        <el-menu-item index="/promotion">
          <el-icon><Discount /></el-icon>
          <template #title>活动管理</template>
        </el-menu-item>
        
        <el-menu-item index="/queue">
          <el-icon><Connection /></el-icon>
          <template #title>排队管理</template>
        </el-menu-item>
        
        <el-menu-item index="/statistics">
          <el-icon><TrendCharts /></el-icon>
          <template #title>数据统计</template>
        </el-menu-item>
        
        <el-sub-menu index="system">
          <template #title>
            <el-icon><Setting /></el-icon>
            <span>系统管理</span>
          </template>
          <el-menu-item index="/user">
            <el-icon><User /></el-icon>
            <template #title>用户管理</template>
          </el-menu-item>
          <el-menu-item index="/admin">
            <el-icon><UserFilled /></el-icon>
            <template #title>管理员</template>
          </el-menu-item>
        </el-sub-menu>
      </el-menu>
    </aside>
    
    <div class="main-container">
      <header class="header">
        <div class="header-left">
          <el-icon
            class="collapse-btn"
            @click="isCollapsed = !isCollapsed"
          >
            <component :is="isCollapsed ? 'Expand' : 'Fold'" />
          </el-icon>
          <el-breadcrumb separator="/">
            <el-breadcrumb-item
              v-for="item in breadcrumbs"
              :key="item.path"
              :to="item.path"
            >
              {{ item.title }}
            </el-breadcrumb-item>
          </el-breadcrumb>
        </div>
        
        <div class="header-right">
          <div class="notification">
            <el-badge :value="3" is-dot>
              <el-icon :size="20"><Bell /></el-icon>
            </el-badge>
          </div>
          
          <el-dropdown @command="handleCommand">
            <span class="user-info">
              <el-avatar :size="36" class="user-avatar">
                <el-icon><User /></el-icon>
              </el-avatar>
              <span class="user-name">{{ userStore.userInfo?.name || userStore.userInfo?.username }}</span>
              <el-icon><ArrowDown /></el-icon>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="profile">个人信息</el-dropdown-item>
                <el-dropdown-item command="logout" divided>退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </header>
      
      <main class="main-content">
        <router-view />
      </main>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useUserStore } from '@/stores/user'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const isCollapsed = ref(false)

const activeMenu = computed(() => route.path)

const breadcrumbs = computed(() => {
  const matched = route.matched.filter(item => item.meta && item.meta.title)
  return matched.map(item => ({
    path: item.path,
    title: item.meta.title
  }))
})

const handleCommand = (command) => {
  switch (command) {
    case 'profile':
      ElMessage.info('个人信息功能开发中')
      break
    case 'logout':
      ElMessageBox.confirm('确定要退出登录吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(() => {
        userStore.logout()
        router.push('/login')
        ElMessage.success('已退出登录')
      }).catch(() => {})
      break
  }
}
</script>

<style scoped>
.admin-container {
  height: 100vh;
  display: flex;
}

.sidebar {
  width: 240px;
  background: #001529;
  transition: width 0.3s;
  display: flex;
  flex-direction: column;
}

.sidebar.collapsed {
  width: 64px;
}

.logo {
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 0 16px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.logo-text {
  font-size: 18px;
  font-weight: 600;
  color: #FFFFFF;
  white-space: nowrap;
}

.sidebar-menu {
  border-right: none;
  flex: 1;
}

:deep(.el-menu-item),
:deep(.el-sub-menu__title) {
  height: 50px;
  line-height: 50px;
}

.main-container {
  flex: 1;
  display: flex;
  flex-direction: column;
  background: #F5F7FA;
}

.header {
  height: 60px;
  background: #FFFFFF;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 20px;
}

.collapse-btn {
  font-size: 20px;
  cursor: pointer;
  color: #666;
  padding: 6px;
  border-radius: 4px;
  transition: all 0.3s;
}

.collapse-btn:hover {
  background: #F5F5F5;
  color: #FF6B6B;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 24px;
}

.notification {
  cursor: pointer;
  padding: 6px;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
}

.user-avatar {
  background: #FF6B6B;
}

.user-name {
  font-size: 14px;
  color: #333;
}

.main-content {
  flex: 1;
  padding: 20px;
  overflow-y: auto;
}
</style>
