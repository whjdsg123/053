<template>
  <div class="admin-page">
    <div class="page-container">
      <div class="page-header">
        <h3 class="page-title">管理员管理</h3>
        <el-button type="primary" @click="handleAdd">
          <el-icon><Plus /></el-icon>
          新增管理员
        </el-button>
      </div>

      <div class="search-bar">
        <el-form :inline="true" :model="searchForm">
          <el-form-item label="关键词">
            <el-input v-model="searchForm.keyword" placeholder="用户名/姓名" clearable />
          </el-form-item>
          <el-form-item label="角色">
            <el-select v-model="searchForm.role" placeholder="全部角色" clearable>
              <el-option label="超级管理员" value="super_admin" />
              <el-option label="管理员" value="admin" />
              <el-option label="经理" value="manager" />
              <el-option label="员工" value="staff" />
              <el-option label="厨师" value="cook" />
            </el-select>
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
        :data="adminList"
        v-loading="loading"
        stripe
        style="width: 100%"
      >
        <el-table-column prop="username" label="用户名" min-width="120" />
        <el-table-column prop="realName" label="真实姓名" width="100" />
        <el-table-column prop="phone" label="手机号" width="140">
          <template #default="{ row }">
            <span>{{ row.phone || '-' }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="role" label="角色" width="120">
          <template #default="{ row }">
            <el-tag :type="getRoleTagType(row.role)" size="small">
              {{ getRoleText(row.role) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="stationName" label="关联档口" width="120">
          <template #default="{ row }">
            <span>{{ row.station?.name || '-' }}</span>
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
        <el-table-column prop="createdAt" label="创建时间" width="160">
          <template #default="{ row }">
            <span>{{ formatTime(row.createdAt) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="250" fixed="right">
          <template #default="{ row }">
            <div class="table-actions">
              <el-button type="primary" link size="small" @click="handleEdit(row)">
                编辑
              </el-button>
              <el-button type="warning" link size="small" @click="handleResetPassword(row)">
                重置密码
              </el-button>
              <el-button
                :type="row.status === 1 ? 'danger' : 'success'"
                link
                size="small"
                @click="handleToggleStatus(row)"
              >
                {{ row.status === 1 ? '禁用' : '启用' }}
              </el-button>
              <el-button
                type="danger"
                link
                size="small"
                @click="handleDelete(row)"
                v-if="row.role !== 'super_admin'"
              >
                删除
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
      v-model="dialogVisible"
      :title="isEdit ? '编辑管理员' : '新增管理员'"
      width="500px"
      :close-on-click-modal="false"
      @closed="resetForm"
    >
      <el-form
        ref="adminFormRef"
        :model="adminForm"
        :rules="adminRules"
        label-width="100px"
      >
        <el-form-item label="用户名" prop="username">
          <el-input v-model="adminForm.username" placeholder="请输入用户名" :disabled="isEdit" />
        </el-form-item>
        <el-form-item label="密码" prop="password">
          <el-input
            v-model="adminForm.password"
            type="password"
            placeholder="请输入密码"
            :disabled="isEdit"
          />
          <div class="form-tip" v-if="!isEdit">默认密码长度至少6位</div>
        </el-form-item>
        <el-form-item label="真实姓名" prop="realName">
          <el-input v-model="adminForm.realName" placeholder="请输入真实姓名" />
        </el-form-item>
        <el-form-item label="手机号" prop="phone">
          <el-input v-model="adminForm.phone" placeholder="请输入手机号" maxlength="11" />
        </el-form-item>
        <el-form-item label="角色" prop="role">
          <el-select v-model="adminForm.role" placeholder="请选择角色" style="width: 100%">
            <el-option label="超级管理员" value="super_admin" />
            <el-option label="管理员" value="admin" />
            <el-option label="经理" value="manager" />
            <el-option label="员工" value="staff" />
            <el-option label="厨师" value="cook" />
          </el-select>
          <div class="form-tip">厨师角色需要关联对应档口</div>
        </el-form-item>
        <el-form-item label="关联档口" v-if="adminForm.role === 'cook'">
          <el-select v-model="adminForm.stationId" placeholder="请选择档口" style="width: 100%">
            <el-option
              v-for="station in stations"
              :key="station.id"
              :label="station.name"
              :value="station.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="adminForm.status">
            <el-radio :value="1">正常</el-radio>
            <el-radio :value="0">禁用</el-radio>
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
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getAdminList, createAdmin, updateAdmin, deleteAdmin, resetPassword } from '@/api/admin'
import { getStationList } from '@/api/station'
import dayjs from 'dayjs'

const loading = ref(false)
const submitting = ref(false)
const dialogVisible = ref(false)
const isEdit = ref(false)
const adminFormRef = ref(null)
const stations = ref([])

const searchForm = reactive({
  keyword: '',
  role: ''
})

const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0
})

const adminForm = reactive({
  id: null,
  username: '',
  password: '',
  realName: '',
  phone: '',
  role: 'staff',
  stationId: null,
  status: 1
})

const adminRules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  realName: [{ required: true, message: '请输入真实姓名', trigger: 'blur' }],
  role: [{ required: true, message: '请选择角色', trigger: 'change' }]
}

const adminList = ref([
  { id: 1, username: 'admin', realName: '超级管理员', phone: '138****0001', role: 'super_admin', station: null, status: 1, lastLoginAt: '2025-01-15 10:00:00', createdAt: '2024-01-01 00:00:00' },
  { id: 2, username: 'manager', realName: '张经理', phone: '138****0002', role: 'manager', station: null, status: 1, lastLoginAt: '2025-01-15 09:30:00', createdAt: '2024-02-15 10:00:00' },
  { id: 3, username: 'cook01', realName: '李厨师', phone: '138****0003', role: 'cook', station: { id: 1, name: '热菜间' }, status: 1, lastLoginAt: '2025-01-15 08:00:00', createdAt: '2024-03-01 09:00:00' },
  { id: 4, username: 'cook02', realName: '王厨师', phone: '138****0004', role: 'cook', station: { id: 2, name: '凉菜间' }, status: 1, lastLoginAt: '2025-01-14 08:30:00', createdAt: '2024-04-01 09:00:00' },
  { id: 5, username: 'staff01', realName: '赵员工', phone: '138****0005', role: 'staff', station: null, status: 0, lastLoginAt: '2024-12-20 16:00:00', createdAt: '2024-05-01 10:00:00' }
])

const getRoleTagType = (role) => {
  const types = {
    super_admin: 'danger',
    admin: 'warning',
    manager: 'primary',
    staff: 'info',
    cook: 'success'
  }
  return types[role] || 'info'
}

const getRoleText = (role) => {
  const texts = {
    super_admin: '超级管理员',
    admin: '管理员',
    manager: '经理',
    staff: '员工',
    cook: '厨师'
  }
  return texts[role] || role
}

const formatTime = (time) => {
  if (!time) return '-'
  return dayjs(time).format('YYYY-MM-DD HH:mm:ss')
}

const loadAdminList = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.page,
      pageSize: pagination.pageSize,
      ...searchForm
    }

    const res = await getAdminList(params)
    if (res.success) {
      adminList.value = res.data.list || []
      pagination.total = res.data.pagination?.total || 0
    }
  } catch (error) {
    console.error('Load admin list error:', error)
  } finally {
    loading.value = false
  }
}

const loadStations = async () => {
  try {
    const res = await getStationList({ status: 1 })
    if (res.success) {
      stations.value = res.data.list || res.data || []
    }
  } catch (error) {
    console.error('Load stations error:', error)
  }
}

const handleSearch = () => {
  pagination.page = 1
  loadAdminList()
}

const handleReset = () => {
  searchForm.keyword = ''
  searchForm.role = ''
  pagination.page = 1
  loadAdminList()
}

const handlePageChange = () => {
  loadAdminList()
}

const handleAdd = () => {
  isEdit.value = false
  resetForm()
  dialogVisible.value = true
}

const handleEdit = (row) => {
  isEdit.value = true
  Object.assign(adminForm, {
    id: row.id,
    username: row.username,
    password: '',
    realName: row.realName,
    phone: row.phone,
    role: row.role,
    stationId: row.station?.id,
    status: row.status
  })
  dialogVisible.value = true
}

const handleResetPassword = async (row) => {
  try {
    await ElMessageBox.confirm(`确定要重置用户"${row.realName}"的密码吗？`, '提示', {
      type: 'warning'
    })

    const res = await resetPassword(row.id)
    if (res.success) {
      ElMessage.success('密码已重置为: admin123')
    } else {
      ElMessage.error(res.message || '重置失败')
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('Reset password error:', error)
    }
  }
}

const handleToggleStatus = async (row) => {
  const action = row.status === 1 ? '禁用' : '启用'
  try {
    await ElMessageBox.confirm(`确定要${action}该管理员吗？`, '提示', {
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

const handleDelete = async (row) => {
  try {
    await ElMessageBox.confirm('确定要删除该管理员吗？', '提示', {
      type: 'warning'
    })

    const res = await deleteAdmin(row.id)
    if (res.success) {
      ElMessage.success('删除成功')
      loadAdminList()
    } else {
      ElMessage.error(res.message || '删除失败')
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('Delete admin error:', error)
    }
  }
}

const handleSubmit = async () => {
  const valid = await adminFormRef.value.validate().catch(() => false)
  if (!valid) return

  submitting.value = true
  try {
    let res
    if (isEdit.value) {
      res = await updateAdmin(adminForm.id, adminForm)
    } else {
      res = await createAdmin(adminForm)
    }

    if (res.success) {
      ElMessage.success(isEdit.value ? '更新成功' : '创建成功')
      dialogVisible.value = false
      loadAdminList()
    } else {
      ElMessage.error(res.message || '操作失败')
    }
  } catch (error) {
    console.error('Submit admin error:', error)
    ElMessage.error('操作失败')
  } finally {
    submitting.value = false
  }
}

const resetForm = () => {
  Object.assign(adminForm, {
    id: null,
    username: '',
    password: '',
    realName: '',
    phone: '',
    role: 'staff',
    stationId: null,
    status: 1
  })
  adminFormRef.value?.resetFields()
}

onMounted(() => {
  loadStations()
  loadAdminList()
})
</script>

<style scoped>
.admin-page {
  height: 100%;
}

.search-bar {
  margin-bottom: 16px;
}

.table-actions {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
}

.pagination-container {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
}

.form-tip {
  font-size: 12px;
  color: #999;
  margin-top: 4px;
}

.dialog-footer {
  text-align: right;
}
</style>
