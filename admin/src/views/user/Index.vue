<template>
  <div class="user-page">
    <div class="page-container">
      <div class="page-header">
        <h3 class="page-title">用户管理</h3>
      </div>

      <div class="search-bar">
        <el-form :inline="true" :model="searchForm">
          <el-form-item label="关键词">
            <el-input v-model="searchForm.keyword" placeholder="昵称/手机号" clearable />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="handleSearch">
              <el-icon><Search /></el-icon>
              搜索
            </el-button>
            <el-button @click="handleReset">重置</el-button>
          </el-form-item>
        </el-form>
      </div>

      <el-table
        :data="userList"
        v-loading="loading"
        stripe
        style="width: 100%"
      >
        <el-table-column prop="avatar" label="头像" width="80">
          <template #default="{ row }">
            <el-avatar :src="row.avatar" size="large">
              {{ row.nickname?.charAt(0) || '用' }}
            </el-avatar>
          </template>
        </el-table-column>
        <el-table-column prop="nickname" label="昵称" min-width="120" />
        <el-table-column prop="phone" label="手机号" width="140">
          <template #default="{ row }">
            <span>{{ row.phone || '-' }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="gender" label="性别" width="80">
          <template #default="{ row }">
            <span v-if="row.gender === 1">男</span>
            <span v-else-if="row.gender === 2">女</span>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column prop="orderCount" label="订单数" width="100" align="center" sortable>
          <template #default="{ row }">
            <span>{{ row.orderCount || 0 }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="totalSpent" label="消费金额" width="120" align="right" sortable>
          <template #default="{ row }">
            <span>¥{{ row.totalSpent?.toFixed(2) || '0.00' }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'info'" size="small">
              {{ row.status === 1 ? '正常' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="lastLoginAt" label="最后登录" width="160">
          <template #default="{ row }">
            <span>{{ formatTime(row.lastLoginAt) }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="注册时间" width="160">
          <template #default="{ row }">
            <span>{{ formatTime(row.createdAt) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <div class="table-actions">
              <el-button type="primary" link size="small" @click="handleView(row)">
                详情
              </el-button>
              <el-button
                :type="row.status === 1 ? 'danger' : 'success'"
                link
                size="small"
                @click="handleToggleStatus(row)"
              >
                {{ row.status === 1 ? '禁用' : '启用' }}
              </el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-container">
        <el-pagination
          v-model:current-page="pagination.page"
          v-model:page-size="pagination.pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="pagination.total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handlePageChange"
          @current-change="handlePageChange"
        />
      </div>
    </div>

    <el-dialog
      v-model="detailDialogVisible"
      title="用户详情"
      width="500px"
    >
      <div v-if="currentUser" class="user-detail">
        <div class="user-header">
          <el-avatar :src="currentUser.avatar" size="large">
            {{ currentUser.nickname?.charAt(0) || '用' }}
          </el-avatar>
          <div class="user-info">
            <h4 class="user-name">{{ currentUser.nickname }}</h4>
            <p class="user-phone">{{ currentUser.phone || '未绑定手机号' }}</p>
          </div>
        </div>

        <el-descriptions :column="2" border>
          <el-descriptions-item label="用户ID">{{ currentUser.id }}</el-descriptions-item>
          <el-descriptions-item label="OpenID">{{ currentUser.openId?.slice(0, 10) + '...' }}</el-descriptions-item>
          <el-descriptions-item label="性别">
            <span v-if="currentUser.gender === 1">男</span>
            <span v-else-if="currentUser.gender === 2">女</span>
            <span v-else>未知</span>
          </el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag :type="currentUser.status === 1 ? 'success' : 'info'" size="small">
              {{ currentUser.status === 1 ? '正常' : '禁用' }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="订单数">{{ currentUser.orderCount || 0 }}笔</el-descriptions-item>
          <el-descriptions-item label="累计消费">¥{{ currentUser.totalSpent?.toFixed(2) || '0.00' }}</el-descriptions-item>
          <el-descriptions-item label="最后登录" :span="2">{{ formatTime(currentUser.lastLoginAt) }}</el-descriptions-item>
          <el-descriptions-item label="注册时间" :span="2">{{ formatTime(currentUser.createdAt) }}</el-descriptions-item>
        </el-descriptions>
      </div>
      <template #footer>
        <el-button @click="detailDialogVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getUserList, getUser } from '@/api/user'
import dayjs from 'dayjs'

const loading = ref(false)
const detailDialogVisible = ref(false)
const currentUser = ref(null)

const searchForm = reactive({
  keyword: ''
})

const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0
})

const userList = ref([
  { id: 1, nickname: '张三', avatar: '', phone: '138****1234', gender: 1, orderCount: 15, totalSpent: 1280.50, status: 1, lastLoginAt: '2025-01-15 12:30:00', createdAt: '2024-06-01 10:00:00' },
  { id: 2, nickname: '李四', avatar: '', phone: '139****5678', gender: 2, orderCount: 8, totalSpent: 680.00, status: 1, lastLoginAt: '2025-01-14 18:20:00', createdAt: '2024-07-15 14:30:00' },
  { id: 3, nickname: '王五', avatar: '', phone: '137****9012', gender: 1, orderCount: 25, totalSpent: 3560.80, status: 1, lastLoginAt: '2025-01-15 11:45:00', createdAt: '2024-03-20 09:00:00' },
  { id: 4, nickname: '赵六', avatar: '', phone: '136****3456', gender: 1, orderCount: 3, totalSpent: 240.00, status: 0, lastLoginAt: '2024-12-20 16:00:00', createdAt: '2024-10-01 12:00:00' },
  { id: 5, nickname: '小美', avatar: '', phone: '135****7890', gender: 2, orderCount: 12, totalSpent: 1560.00, status: 1, lastLoginAt: '2025-01-15 13:10:00', createdAt: '2024-08-10 11:00:00' }
])

const formatTime = (time) => {
  if (!time) return '-'
  return dayjs(time).format('YYYY-MM-DD HH:mm:ss')
}

const loadUserList = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.page,
      pageSize: pagination.pageSize,
      ...searchForm
    }

    const res = await getUserList(params)
    if (res.success) {
      userList.value = res.data.list || []
      pagination.total = res.data.pagination?.total || 0
    }
  } catch (error) {
    console.error('Load user list error:', error)
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  pagination.page = 1
  loadUserList()
}

const handleReset = () => {
  searchForm.keyword = ''
  pagination.page = 1
  loadUserList()
}

const handlePageChange = () => {
  loadUserList()
}

const handleView = async (row) => {
  try {
    const res = await getUser(row.id)
    if (res.success) {
      currentUser.value = res.data
    } else {
      currentUser.value = row
    }
  } catch (error) {
    currentUser.value = row
  }
  detailDialogVisible.value = true
}

const handleToggleStatus = async (row) => {
  const action = row.status === 1 ? '禁用' : '启用'
  try {
    await ElMessageBox.confirm(`确定要${action}该用户吗？`, '提示', {
      type: 'warning'
    })

    row.status = row.status === 1 ? 0 : 1
    ElMessage.success(`${action}成功`)
  } catch (error) {
    if (error !== 'cancel') {
      console.error('Toggle status error:', error)
    }
  }
}

onMounted(() => {
  loadUserList()
})
</script>

<style scoped>
.user-page {
  height: 100%;
}

.search-bar {
  margin-bottom: 16px;
}

.table-actions {
  display: flex;
  gap: 8px;
}

.pagination-container {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
}

.user-detail {
  padding: 10px 0;
}

.user-header {
  display: flex;
  align-items: center;
  margin-bottom: 20px;
  padding: 16px;
  background: #F5F7FA;
  border-radius: 8px;
}

.user-info {
  margin-left: 16px;
}

.user-name {
  font-size: 18px;
  font-weight: 600;
  color: #333;
  margin-bottom: 4px;
}

.user-phone {
  font-size: 14px;
  color: #666;
}
</style>
