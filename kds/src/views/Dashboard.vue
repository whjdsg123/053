<template>
  <div class="dashboard-container">
    <el-header class="dashboard-header">
      <div class="header-left">
        <div class="logo">
          <el-icon :size="24" color="#FF6B6B"><ForkKnife /></el-icon>
          <span class="title">后厨KDS系统</span>
        </div>
        <div class="station-select" v-if="stations.length > 0">
          <el-select
            v-model="selectedStation"
            placeholder="选择档口"
            size="small"
            @change="handleStationChange"
          >
            <el-option label="全部档口" :value="null" />
            <el-option
              v-for="station in stations"
              :key="station.id"
              :label="station.name"
              :value="station.id"
            />
          </el-select>
        </div>
      </div>
      
      <div class="header-right">
        <div class="ws-status" :class="{ connected: wsConnected }">
          <el-icon><Connection /></el-icon>
          <span>{{ wsConnected ? '已连接' : '连接中' }}</span>
        </div>
        <div class="current-time">{{ currentTime }}</div>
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
    </el-header>

    <el-main class="dashboard-main">
      <div class="stats-row">
        <div class="stat-card pending">
          <div class="stat-icon">
            <el-icon :size="32"><Timer /></el-icon>
          </div>
          <div class="stat-info">
            <div class="stat-value">{{ pendingCount }}</div>
            <div class="stat-label">待制作</div>
          </div>
        </div>
        
        <div class="stat-card preparing">
          <div class="stat-icon">
            <el-icon :size="32"><CookingPot /></el-icon>
          </div>
          <div class="stat-info">
            <div class="stat-value">{{ preparingCount }}</div>
            <div class="stat-label">制作中</div>
          </div>
        </div>
        
        <div class="stat-card urgent" v-if="urgentCount > 0">
          <div class="stat-icon">
            <el-icon :size="32"><Warning /></el-icon>
          </div>
          <div class="stat-info">
            <div class="stat-value">{{ urgentCount }}</div>
            <div class="stat-label">加急订单</div>
          </div>
        </div>
        
        <div class="stat-card total">
          <div class="stat-icon">
            <el-icon :size="32"><Document /></el-icon>
          </div>
          <div class="stat-info">
            <div class="stat-value">{{ totalCount }}</div>
            <div class="stat-label">今日订单</div>
          </div>
        </div>
      </div>

      <div class="content-row">
        <div class="task-column pending-column">
          <div class="column-header">
            <div class="column-title">
              <el-icon><Timer /></el-icon>
              <span>待制作 ({{ pendingCount }})</span>
            </div>
            <el-button type="primary" link size="small" @click="refreshTasks">
              <el-icon><Refresh /></el-icon>
              刷新
            </el-button>
          </div>
          
          <div class="task-list" v-loading="kitchenStore.loading">
            <div
              class="task-card"
              v-for="task in pendingTasks"
              :key="task.id"
              :class="{ urgent: task.isUrgent }"
            >
              <div class="task-header">
                <div class="table-number">
                  <span v-if="task.tableNumber">{{ task.tableNumber }}</span>
                  <span v-else class="takeout">外卖</span>
                </div>
                <div class="task-tags">
                  <el-tag v-if="task.isUrgent" type="danger" effect="dark" size="small">加急</el-tag>
                  <el-tag v-if="task.spiciness > 0" size="small" :type="getSpicinessType(task.spiciness)">
                    辣度: {{ '🌶️'.repeat(task.spiciness) }}
                  </el-tag>
                </div>
              </div>
              
              <div class="task-body">
                <div class="dish-name">{{ task.dishName }}</div>
                <div class="dish-quantity">x{{ task.quantity }}</div>
                <div class="dish-spec" v-if="task.specificationText">{{ task.specificationText }}</div>
                <div class="dish-remark" v-if="task.remark">
                  <el-icon><ChatDotRound /></el-icon>
                  <span>{{ task.remark }}</span>
                </div>
              </div>
              
              <div class="task-footer">
                <div class="task-time">
                  <el-icon><Clock /></el-icon>
                  <span>{{ formatTime(task.createdAt) }}</span>
                </div>
                <div class="task-actions">
                  <el-button type="primary" size="small" @click="startTask(task)">
                    <el-icon><VideoPlay /></el-icon>
                    开始制作
                  </el-button>
                </div>
              </div>
            </div>
            
            <div class="empty-state" v-if="pendingTasks.length === 0 && !kitchenStore.loading">
              <el-icon :size="48" color="#BFBFBF"><Promotion /></el-icon>
              <p>暂无待制作订单</p>
            </div>
          </div>
        </div>

        <div class="task-column preparing-column">
          <div class="column-header">
            <div class="column-title">
              <el-icon><CookingPot /></el-icon>
              <span>制作中 ({{ preparingCount }})</span>
            </div>
          </div>
          
          <div class="task-list">
            <div
              class="task-card"
              v-for="task in preparingTasks"
              :key="task.id"
              :class="{ urgent: task.isUrgent }"
            >
              <div class="task-header">
                <div class="table-number">
                  <span v-if="task.tableNumber">{{ task.tableNumber }}</span>
                  <span v-else class="takeout">外卖</span>
                </div>
                <div class="task-tags">
                  <el-tag v-if="task.isUrgent" type="danger" effect="dark" size="small">加急</el-tag>
                  <el-tag type="warning" effect="light" size="small">制作中</el-tag>
                </div>
              </div>
              
              <div class="task-body">
                <div class="dish-name">{{ task.dishName }}</div>
                <div class="dish-quantity">x{{ task.quantity }}</div>
                <div class="cooking-time">
                  已制作: {{ getCookingTime(task.startedAt) }} 分钟
                </div>
              </div>
              
              <div class="task-footer">
                <div class="task-time">
                  <el-icon><Clock /></el-icon>
                  <span>开始: {{ formatTime(task.startedAt) }}</span>
                </div>
                <div class="task-actions">
                  <el-button type="success" size="small" @click="completeTask(task)">
                    <el-icon><Check /></el-icon>
                    完成出品
                  </el-button>
                </div>
              </div>
            </div>
            
            <div class="empty-state" v-if="preparingTasks.length === 0">
              <el-icon :size="48" color="#BFBFBF"><Coffee /></el-icon>
              <p>暂无制作中订单</p>
            </div>
          </div>
        </div>
      </div>
    </el-main>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useUserStore } from '@/stores/user'
import { useKitchenStore } from '@/stores/kitchen'
import { wsService } from '@/utils/websocket'
import dayjs from 'dayjs'

const router = useRouter()
const userStore = useUserStore()
const kitchenStore = useKitchenStore()

const stations = ref([])
const selectedStation = ref(null)
const currentTime = ref('')

const pendingTasks = computed(() => kitchenStore.pendingTasks)
const preparingTasks = computed(() => kitchenStore.preparingTasks)
const pendingCount = computed(() => kitchenStore.pendingCount)
const preparingCount = computed(() => kitchenStore.preparingCount)
const totalCount = computed(() => kitchenStore.totalCount)
const wsConnected = computed(() => kitchenStore.wsConnected)

const urgentCount = computed(() => {
  return pendingTasks.value.filter(t => t.isUrgent).length +
         preparingTasks.value.filter(t => t.isUrgent).length
})

let timeInterval = null

const refreshTasks = () => {
  kitchenStore.fetchPendingTasks(selectedStation.value)
}

const handleStationChange = (value) => {
  selectedStation.value = value
  refreshTasks()
  wsService.disconnect()
  wsService.connect(value)
}

const formatTime = (time) => {
  return dayjs(time).format('HH:mm:ss')
}

const getSpicinessType = (level) => {
  const types = ['', 'warning', 'danger', 'danger']
  return types[level] || ''
}

const getCookingTime = (startedAt) => {
  if (!startedAt) return 0
  const diff = dayjs().diff(dayjs(startedAt), 'minute')
  return diff
}

const startTask = async (task) => {
  try {
    const res = await kitchenStore.doStartTask(task.id)
    if (res.success) {
      ElMessage.success('已开始制作')
    } else {
      ElMessage.error(res.message || '操作失败')
    }
  } catch (error) {
    console.error('Start task error:', error)
    ElMessage.error('操作失败')
  }
}

const completeTask = async (task) => {
  try {
    await ElMessageBox.confirm('确认该菜品已完成出品？', '提示', {
      confirmButtonText: '确认',
      cancelButtonText: '取消',
      type: 'success'
    })

    const res = await kitchenStore.doCompleteTask(task.id)
    if (res.success) {
      ElMessage.success('已完成出品')
    } else {
      ElMessage.error(res.message || '操作失败')
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('Complete task error:', error)
      ElMessage.error('操作失败')
    }
  }
}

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
        wsService.disconnect()
        userStore.logout()
        router.push('/login')
        ElMessage.success('已退出登录')
      }).catch(() => {})
      break
  }
}

onMounted(() => {
  currentTime.value = dayjs().format('YYYY-MM-DD HH:mm:ss')
  timeInterval = setInterval(() => {
    currentTime.value = dayjs().format('YYYY-MM-DD HH:mm:ss')
  }, 1000)

  refreshTasks()
  wsService.connect(selectedStation.value)
})

onUnmounted(() => {
  if (timeInterval) {
    clearInterval(timeInterval)
  }
  wsService.disconnect()
})
</script>

<style scoped>
.dashboard-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: #F5F7FA;
}

.dashboard-header {
  background: #FFFFFF;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  height: 60px;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 24px;
}

.logo {
  display: flex;
  align-items: center;
  gap: 8px;
}

.title {
  font-size: 18px;
  font-weight: 600;
  color: #333;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 20px;
}

.ws-status {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #999;
}

.ws-status.connected {
  color: #52C41A;
}

.current-time {
  font-size: 14px;
  color: #666;
  font-family: 'Monaco', 'Consolas', monospace;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
}

.user-avatar {
  background: #FF6B6B;
}

.user-name {
  font-size: 14px;
  color: #333;
}

.dashboard-main {
  flex: 1;
  padding: 20px;
  overflow: auto;
}

.stats-row {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  margin-bottom: 20px;
}

.stat-card {
  background: #FFFFFF;
  border-radius: 12px;
  padding: 20px;
  display: flex;
  align-items: center;
  gap: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
}

.stat-card.pending .stat-icon {
  background: linear-gradient(135deg, #FAAD14 0%, #FFC107 100%);
}

.stat-card.preparing .stat-icon {
  background: linear-gradient(135deg, #1890FF 0%, #40A9FF 100%);
}

.stat-card.urgent .stat-icon {
  background: linear-gradient(135deg, #FF4D4F 0%, #FF7875 100%);
}

.stat-card.total .stat-icon {
  background: linear-gradient(135deg, #722ED1 0%, #9254DE 100%);
}

.stat-icon {
  width: 56px;
  height: 56px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #FFFFFF;
}

.stat-info {
  display: flex;
  flex-direction: column;
}

.stat-value {
  font-size: 32px;
  font-weight: 700;
  color: #333;
  line-height: 1;
}

.stat-label {
  font-size: 13px;
  color: #999;
  margin-top: 6px;
}

.content-row {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 20px;
  height: calc(100vh - 200px);
}

.task-column {
  background: #FFFFFF;
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
}

.column-header {
  padding: 16px 20px;
  border-bottom: 1px solid #F0F0F0;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.column-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 600;
  color: #333;
}

.task-list {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
}

.task-card {
  background: #FAFAFA;
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 12px;
  border-left: 4px solid #D9D9D9;
  transition: all 0.3s;
}

.task-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  transform: translateY(-2px);
}

.task-card.urgent {
  border-left-color: #FF4D4F;
  background: linear-gradient(135deg, #FFF2F0 0%, #FFFFFF 100%);
  animation: pulse-border 1.5s infinite;
}

@keyframes pulse-border {
  0%, 100% {
    box-shadow: 0 0 0 0 rgba(255, 77, 79, 0.2);
  }
  50% {
    box-shadow: 0 0 0 8px rgba(255, 77, 79, 0);
  }
}

.task-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.table-number {
  font-size: 20px;
  font-weight: 700;
  color: #333;
}

.table-number .takeout {
  font-size: 14px;
  background: #52C41A;
  color: #FFFFFF;
  padding: 2px 8px;
  border-radius: 4px;
}

.task-tags {
  display: flex;
  gap: 6px;
}

.task-body {
  margin-bottom: 12px;
}

.dish-name {
  font-size: 18px;
  font-weight: 600;
  color: #333;
  margin-bottom: 8px;
}

.dish-quantity {
  display: inline-block;
  background: #FF6B6B;
  color: #FFFFFF;
  font-size: 14px;
  font-weight: 600;
  padding: 2px 10px;
  border-radius: 4px;
  margin-bottom: 8px;
}

.dish-spec {
  font-size: 13px;
  color: #666;
  margin-bottom: 6px;
}

.dish-remark {
  font-size: 13px;
  color: #FF6B6B;
  display: flex;
  align-items: center;
  gap: 4px;
}

.task-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 12px;
  border-top: 1px dashed #E8E8E8;
}

.task-time {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  color: #999;
}

.cooking-time {
  font-size: 13px;
  color: #FAAD14;
  margin-top: 6px;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  color: #BFBFBF;
}

.empty-state p {
  margin-top: 12px;
  font-size: 14px;
}
</style>
