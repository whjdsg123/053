<template>
  <div class="table-page">
    <div class="page-container">
      <div class="page-header">
        <h3 class="page-title">餐桌管理</h3>
        <div class="header-actions">
          <el-button type="primary" @click="handleAdd">
            <el-icon><Plus /></el-icon>
            新增餐桌
          </el-button>
        </div>
      </div>

      <div class="search-bar">
        <el-form :inline="true" :model="searchForm">
          <el-form-item label="区域">
            <el-select v-model="searchForm.area" placeholder="全部区域" clearable @change="handleSearch">
              <el-option label="A区" value="A" />
              <el-option label="B区" value="B" />
              <el-option label="C区" value="C" />
              <el-option label="VIP区" value="VIP" />
            </el-select>
          </el-form-item>
          <el-form-item label="状态">
            <el-select v-model="searchForm.status" placeholder="全部状态" clearable @change="handleSearch">
              <el-option label="空闲" value="available" />
              <el-option label="使用中" value="occupied" />
              <el-option label="预订" value="reserved" />
              <el-option label="维护中" value="maintenance" />
            </el-select>
          </el-form-item>
        </el-form>
      </div>

      <div class="table-stats">
        <el-row :gutter="20">
          <el-col :span="6">
            <el-card shadow="hover" class="stat-card">
              <div class="stat-content">
                <div class="stat-label">餐桌总数</div>
                <div class="stat-value">{{ tableStats.total }}</div>
              </div>
            </el-card>
          </el-col>
          <el-col :span="6">
            <el-card shadow="hover" class="stat-card available">
              <div class="stat-content">
                <div class="stat-label">空闲桌</div>
                <div class="stat-value">{{ tableStats.available }}</div>
              </div>
            </el-card>
          </el-col>
          <el-col :span="6">
            <el-card shadow="hover" class="stat-card occupied">
              <div class="stat-content">
                <div class="stat-label">使用中</div>
                <div class="stat-value">{{ tableStats.occupied }}</div>
              </div>
            </el-card>
          </el-col>
          <el-col :span="6">
            <el-card shadow="hover" class="stat-card reserved">
              <div class="stat-content">
                <div class="stat-label">预订</div>
                <div class="stat-value">{{ tableStats.reserved }}</div>
              </div>
            </el-card>
          </el-col>
        </el-row>
      </div>

      <div class="table-grid">
        <el-card
          v-for="table in tableList"
          :key="table.id"
          shadow="hover"
          class="table-card"
          :class="getStatusClass(table.status)"
        >
          <div class="card-header">
            <div class="table-area">
              <el-tag size="small">{{ table.area }}区</el-tag>
            </div>
            <div class="table-number">
              <span>{{ table.tableNumber }}</span>
            </div>
          </div>
          
          <div class="card-body">
            <div class="table-info">
              <div class="info-item">
                <el-icon><User /></el-icon>
                <span>{{ table.capacity }}人桌</span>
              </div>
              <div class="info-item" v-if="table.tableName">
                <el-icon><Document /></el-icon>
                <span>{{ table.tableName }}</span>
              </div>
            </div>
            <div class="table-status">
              <el-tag :type="getStatusTagType(table.status)" size="small">
                {{ getStatusText(table.status) }}
              </el-tag>
            </div>
          </div>

          <div class="card-footer">
            <el-button type="primary" link size="small" @click="handleEdit(table)">
              <el-icon><Edit /></el-icon>
              编辑
            </el-button>
            <el-button type="warning" link size="small" @click="handleGenerateQR(table)">
              <el-icon><Picture /></el-icon>
              二维码
            </el-button>
            <el-dropdown trigger="click">
              <el-button type="primary" link size="small">
                <el-icon><MoreFilled /></el-icon>
              </el-button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item v-if="table.status === 'available'" @click="handleToggleStatus(table, 'occupied')">
                    标记使用中
                  </el-dropdown-item>
                  <el-dropdown-item v-if="table.status === 'occupied'" @click="handleToggleStatus(table, 'available')">
                    标记空闲
                  </el-dropdown-item>
                  <el-dropdown-item v-if="table.status === 'available'" @click="handleToggleStatus(table, 'reserved')">
                    标记预订
                  </el-dropdown-item>
                  <el-dropdown-item v-if="table.status === 'reserved'" @click="handleToggleStatus(table, 'available')">
                    取消预订
                  </el-dropdown-item>
                  <el-dropdown-item divided @click="handleDelete(table)" class="text-danger">删除</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </div>
        </el-card>
      </div>
    </div>

    <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑餐桌' : '新增餐桌'"
      width="500px"
      :close-on-click-modal="false"
      @closed="resetForm"
    >
      <el-form
        ref="tableFormRef"
        :model="tableForm"
        :rules="tableRules"
        label-width="100px"
      >
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="区域" prop="area">
              <el-select v-model="tableForm.area" placeholder="请选择区域" style="width: 100%">
                <el-option label="A区" value="A" />
                <el-option label="B区" value="B" />
                <el-option label="C区" value="C" />
                <el-option label="VIP区" value="VIP" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="桌号" prop="tableNumber">
              <el-input v-model="tableForm.tableNumber" placeholder="如：01、A01" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="座位数" prop="capacity">
              <el-input-number v-model="tableForm.capacity" :min="2" :max="20" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="排序">
              <el-input-number v-model="tableForm.sort" :min="0" :max="100" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-form-item label="桌名">
          <el-input v-model="tableForm.tableName" placeholder="如：包间1、靠窗位（可选）" />
        </el-form-item>

        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="tableForm.status">
            <el-radio value="available">空闲</el-radio>
            <el-radio value="occupied">使用中</el-radio>
            <el-radio value="reserved">预订</el-radio>
            <el-radio value="maintenance">维护中</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" :loading="submitting" @click="handleSubmit">确定</el-button>
        </span>
      </template>
    </el-dialog>

    <el-dialog v-model="qrDialogVisible" title="餐桌二维码" width="400px">
      <div v-if="currentTable" class="qr-content">
        <div class="qr-info">
          <div class="qr-table">{{ currentTable.area }}区 - {{ currentTable.tableNumber }}号桌</div>
          <div class="qr-desc">微信扫描二维码点餐</div>
        </div>
        <div class="qr-image">
          <img v-if="currentTable.qrCode" :src="currentTable.qrCode" alt="二维码" />
          <div v-else class="qr-placeholder">
            <el-icon><Picture /></el-icon>
            <p>暂无二维码</p>
          </div>
        </div>
        <div class="qr-actions">
          <el-button @click="handleGenerateQRClick">重新生成</el-button>
          <el-button type="primary" @click="handleDownloadQR">下载二维码</el-button>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getTableList, createTable, updateTable, deleteTable, updateTableStatus } from '@/api/table'

const tableList = ref([])
const loading = ref(false)
const submitting = ref(false)
const dialogVisible = ref(false)
const qrDialogVisible = ref(false)
const isEdit = ref(false)
const tableFormRef = ref(null)
const currentTable = ref(null)

const searchForm = reactive({
  area: '',
  status: ''
})

const tableForm = reactive({
  id: null,
  area: 'A',
  tableNumber: '',
  tableName: '',
  capacity: 4,
  sort: 0,
  status: 'available'
})

const tableRules = {
  area: [{ required: true, message: '请选择区域', trigger: 'change' }],
  tableNumber: [{ required: true, message: '请输入桌号', trigger: 'blur' }],
  capacity: [{ required: true, message: '请输入座位数', trigger: 'blur' }],
  status: [{ required: true, message: '请选择状态', trigger: 'change' }]
}

const tableStats = computed(() => {
  const stats = {
    total: tableList.value.length,
    available: 0,
    occupied: 0,
    reserved: 0
  }
  tableList.value.forEach(table => {
    if (table.status === 'available') stats.available++
    else if (table.status === 'occupied') stats.occupied++
    else if (table.status === 'reserved') stats.reserved++
  })
  return stats
})

const getStatusClass = (status) => {
  return `status-${status}`
}

const getStatusTagType = (status) => {
  const types = {
    available: 'success',
    occupied: 'danger',
    reserved: 'warning',
    maintenance: 'info'
  }
  return types[status] || 'info'
}

const getStatusText = (status) => {
  const texts = {
    available: '空闲',
    occupied: '使用中',
    reserved: '预订',
    maintenance: '维护中'
  }
  return texts[status] || status
}

const loadTableList = async () => {
  loading.value = true
  try {
    const params = { ...searchForm }
    const res = await getTableList(params)
    if (res.success) {
      tableList.value = res.data.list || res.data || []
    }
  } catch (error) {
    console.error('Load table list error:', error)
    ElMessage.error('加载失败')
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  loadTableList()
}

const handleAdd = () => {
  isEdit.value = false
  resetForm()
  dialogVisible.value = true
}

const handleEdit = (row) => {
  isEdit.value = true
  Object.assign(tableForm, {
    id: row.id,
    area: row.area,
    tableNumber: row.tableNumber,
    tableName: row.tableName || '',
    capacity: row.capacity,
    sort: row.sort || 0,
    status: row.status
  })
  dialogVisible.value = true
}

const handleToggleStatus = async (table, newStatus) => {
  try {
    const res = await updateTableStatus(table.id, newStatus)
    if (res.success) {
      ElMessage.success('状态更新成功')
      loadTableList()
    } else {
      ElMessage.error(res.message || '操作失败')
    }
  } catch (error) {
    console.error('Toggle status error:', error)
    ElMessage.error('操作失败')
  }
}

const handleGenerateQR = (table) => {
  currentTable.value = table
  qrDialogVisible.value = true
}

const handleGenerateQRClick = () => {
  ElMessage.info('二维码生成功能开发中...')
}

const handleDownloadQR = () => {
  ElMessage.info('二维码下载功能开发中...')
}

const handleDelete = async (row) => {
  try {
    await ElMessageBox.confirm('确定要删除该餐桌吗？', '提示', {
      type: 'warning'
    })

    const res = await deleteTable(row.id)
    if (res.success) {
      ElMessage.success('删除成功')
      loadTableList()
    } else {
      ElMessage.error(res.message || '删除失败')
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('Delete table error:', error)
    }
  }
}

const handleSubmit = async () => {
  const valid = await tableFormRef.value.validate().catch(() => false)
  if (!valid) return

  submitting.value = true
  try {
    let res
    if (isEdit.value) {
      res = await updateTable(tableForm.id, tableForm)
    } else {
      res = await createTable(tableForm)
    }

    if (res.success) {
      ElMessage.success(isEdit.value ? '更新成功' : '创建成功')
      dialogVisible.value = false
      loadTableList()
    } else {
      ElMessage.error(res.message || '操作失败')
    }
  } catch (error) {
    console.error('Submit table error:', error)
    ElMessage.error('操作失败')
  } finally {
    submitting.value = false
  }
}

const resetForm = () => {
  Object.assign(tableForm, {
    id: null,
    area: 'A',
    tableNumber: '',
    tableName: '',
    capacity: 4,
    sort: 0,
    status: 'available'
  })
  tableFormRef.value?.resetFields()
}

onMounted(() => {
  loadTableList()
})
</script>

<style scoped>
.table-page {
  height: 100%;
}

.search-bar {
  margin-bottom: 16px;
}

.table-stats {
  margin-bottom: 24px;
}

.stat-card {
  cursor: pointer;
  transition: all 0.3s;
}

.stat-card:hover {
  transform: translateY(-2px);
}

.stat-content {
  text-align: center;
}

.stat-label {
  font-size: 14px;
  color: #666;
  margin-bottom: 8px;
}

.stat-value {
  font-size: 32px;
  font-weight: 700;
  color: #333;
}

.stat-card.available .stat-value {
  color: #10B981;
}

.stat-card.occupied .stat-value {
  color: #FF6B6B;
}

.stat-card.reserved .stat-value {
  color: #F59E0B;
}

.table-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 20px;
}

.table-card {
  transition: transform 0.3s, box-shadow 0.3s;
}

.table-card:hover {
  transform: translateY(-4px);
}

.table-card.status-available {
  border-left: 4px solid #10B981;
}

.table-card.status-occupied {
  border-left: 4px solid #FF6B6B;
}

.table-card.status-reserved {
  border-left: 4px solid #F59E0B;
}

.table-card.status-maintenance {
  border-left: 4px solid #9CA3AF;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.table-number {
  font-size: 32px;
  font-weight: 700;
  color: #333;
}

.card-body {
  margin-bottom: 16px;
}

.table-info {
  margin-bottom: 12px;
}

.info-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #666;
  margin-bottom: 6px;
}

.info-item:last-child {
  margin-bottom: 0;
}

.table-status {
  text-align: left;
}

.card-footer {
  display: flex;
  justify-content: flex-start;
  gap: 8px;
  padding-top: 12px;
  border-top: 1px solid #EBEEF5;
}

.text-danger {
  color: #FF4D4F;
}

.dialog-footer {
  text-align: right;
}

.qr-content {
  text-align: center;
}

.qr-info {
  margin-bottom: 20px;
}

.qr-table {
  font-size: 18px;
  font-weight: 600;
  color: #333;
  margin-bottom: 4px;
}

.qr-desc {
  font-size: 13px;
  color: #999;
}

.qr-image {
  width: 200px;
  height: 200px;
  margin: 0 auto 20px;
  background: #fff;
  border: 1px solid #EBEEF5;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.qr-image img {
  width: 180px;
  height: 180px;
  object-fit: contain;
}

.qr-placeholder {
  text-align: center;
  color: #999;
}

.qr-placeholder .el-icon {
  font-size: 48px;
  margin-bottom: 8px;
}

.qr-actions {
  display: flex;
  justify-content: center;
  gap: 12px;
}
</style>
