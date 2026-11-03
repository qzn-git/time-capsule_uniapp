<template>
  <view class="page-container admin-page">
    <view class="admin-content">
      <!-- 头部 -->
      <view class="admin-header">
        <view class="admin-title">
          <text class="admin-title-icon">👥</text>
          <text>用户管理</text>
        </view>
        <view class="admin-subtitle">管理员可查看并管理所有注册用户</view>
      </view>

      <!-- 统计 -->
      <view class="admin-stats">
        <view class="stat-card">
          <view class="stat-value">{{ allUsers.length }}</view>
          <view class="stat-name">全部用户</view>
        </view>
        <view class="stat-card">
          <view class="stat-value">{{ activeCount }}</view>
          <view class="stat-name">活跃用户</view>
        </view>
        <view class="stat-card">
          <view class="stat-value">{{ disabledCount }}</view>
          <view class="stat-name">已禁用</view>
        </view>
        <view class="stat-card">
          <view class="stat-value">{{ adminCount }}</view>
          <view class="stat-name">管理员</view>
        </view>
      </view>

      <!-- 操作栏 -->
      <view class="admin-actions">
        <view class="action-btn primary" @click="openAddModal">
          <text class="action-icon">＋</text>
          <text>新增用户</text>
        </view>
        <view class="action-btn" @click="showSearch = !showSearch">
          <text class="action-icon">🔍</text>
          <text>{{ showSearch ? '收起' : '搜索' }}</text>
        </view>
      </view>

      <!-- 搜索栏 -->
      <view class="search-bar" v-if="showSearch">
        <input 
          class="search-input" 
          v-model="searchKeyword" 
          placeholder="搜索昵称/手机号/邮箱..."
          @input="currentPage = 1"
        />
        <view class="search-filters">
          <picker mode="selector" :range="statusOptions" :value="statusIdx" @change="onStatusFilter">
            <view class="mini-select">{{ statusLabel }}</view>
          </picker>
          <picker mode="selector" :range="roleLabels" :value="roleIdx" @change="onRoleFilter">
            <view class="mini-select">{{ roleLabel }}</view>
          </picker>
        </view>
      </view>

      <!-- 批量操作 -->
      <view class="batch-bar" v-if="selectedIds.length > 0">
        <text class="batch-info">已选 {{ selectedIds.length }} 项</text>
        <view class="batch-btns">
          <text class="batch-act" @click="batchDisable">禁用</text>
          <text class="batch-act" @click="batchEnable">启用</text>
        </view>
      </view>

      <!-- 用户列表 -->
      <view class="user-list" v-if="pagedUsers.length > 0">
        <view 
          v-for="user in pagedUsers" 
          :key="user._id"
          class="user-card"
          :class="{ 'card-selected': selectedIds.includes(user._id) }"
        >
          <view class="card-header">
            <view class="check-wrap" @click="toggleSelect(user._id)">
              <text v-if="selectedIds.includes(user._id)">☑</text>
              <text v-else>☐</text>
            </view>
            <view class="card-avatar">{{ user.avatarUrl || '👤' }}</view>
            <view class="card-user-info">
              <view class="card-name-row">
                <text class="card-name">{{ user.nickName }}</text>
                <text class="role-tag" :class="'role-' + user.role">{{ roleMap[user.role] || '用户' }}</text>
              </view>
              <text class="card-contact">{{ user.phone || user.email || '-' }}</text>
            </view>
            <text class="status-dot" :class="user.status"></text>
          </view>
          <view class="card-footer">
            <view class="card-stat">
              <text>信笺 {{ user.lettersCount || 0 }}</text>
            </view>
            <view class="card-actions">
              <text class="card-act" @click="openDetail(user)">详情</text>
              <text class="card-act" @click="openEditModal(user)">编辑</text>
              <text 
                class="card-act" 
                :class="user.status === 'active' ? 'danger' : 'success'"
                @click="toggleUserStatus(user)"
              >{{ user.status === 'active' ? '禁用' : '启用' }}</text>
              <text class="card-act danger" @click="confirmDeleteUser(user)">删除</text>
            </view>
          </view>
        </view>
      </view>

      <view class="empty-state" v-else>
        <text class="empty-icon">📭</text>
        <text class="empty-text">没有找到匹配的用户</text>
      </view>

      <!-- 分页 -->
      <view class="pagination" v-if="totalPages > 1">
        <view class="page-btn" :class="{ disabled: currentPage <= 1 }" @click="currentPage--">
          <text>‹</text>
        </view>
        <text class="page-text">{{ currentPage }} / {{ totalPages }}</text>
        <view class="page-btn" :class="{ disabled: currentPage >= totalPages }" @click="currentPage++">
          <text>›</text>
        </view>
      </view>
    </view>

    <!-- 详情弹窗 -->
    <view class="modal-overlay" v-if="showDetailModal" @click="showDetailModal = false">
      <view class="modal-panel" @click.stop>
        <view class="modal-hd">用户详情<text class="modal-x" @click="showDetailModal = false">✕</text></view>
        <view class="modal-bd" v-if="detailUser">
          <view class="detail-top">
            <view class="detail-avatar">{{ detailUser.avatarUrl || '👤' }}</view>
            <text class="detail-name">{{ detailUser.nickName }}</text>
            <text class="role-tag" :class="'role-' + detailUser.role">{{ roleMap[detailUser.role] || '用户' }}</text>
          </view>
          <view class="detail-items">
            <view class="ditem"><text class="dlabel">手机号</text><text class="dval">{{ detailUser.phone || '-' }}</text></view>
            <view class="ditem"><text class="dlabel">邮箱</text><text class="dval">{{ detailUser.email || '-' }}</text></view>
            <view class="ditem"><text class="dlabel">状态</text><text class="dval">{{ detailUser.status === 'active' ? '正常' : '已禁用' }}</text></view>
            <view class="ditem"><text class="dlabel">注册时间</text><text class="dval">{{ fmt(detailUser.createdAt) }}</text></view>
            <view class="ditem"><text class="dlabel">最后登录</text><text class="dval">{{ fmt(detailUser.lastLoginAt) }}</text></view>
          </view>
        </view>
      </view>
    </view>

    <!-- 表单弹窗 -->
    <view class="modal-overlay" v-if="showFormModal" @click="showFormModal = false">
      <view class="modal-panel" @click.stop>
        <view class="modal-hd">{{ isEditing ? '编辑用户' : '新增用户' }}<text class="modal-x" @click="showFormModal = false">✕</text></view>
        <view class="modal-bd">
          <view class="form-item">
            <text class="flabel">昵称 *</text>
            <input class="finput" v-model="form.nickName" placeholder="请输入昵称" maxlength="20" />
          </view>
          <view class="form-item">
            <text class="flabel">手机号</text>
            <input class="finput" v-model="form.phone" placeholder="请输入手机号" maxlength="11" type="number" />
          </view>
          <view class="form-item">
            <text class="flabel">邮箱 *</text>
            <input class="finput" v-model="form.email" placeholder="请输入邮箱（写信/收信必需）" />
          </view>
          <view class="form-item">
            <text class="flabel">角色 *</text>
            <picker mode="selector" :range="roleLabels" :value="formRoleIdx" @change="onFormRole">
              <view class="fpicker">{{ roleMap[form.role] || '普通用户' }} ▾</view>
            </picker>
          </view>
          <view class="form-item" v-if="isEditing">
            <text class="flabel">状态</text>
            <view class="fswitch">
              <view class="fsw" :class="{ on: form.status === 'active' }" @click="form.status = 'active'">启用</view>
              <view class="fsw" :class="{ on: form.status === 'disabled' }" @click="form.status = 'disabled'">禁用</view>
            </view>
          </view>
          <view class="form-err" v-if="formError">{{ formError }}</view>
        </view>
        <view class="modal-ft">
          <view class="mbtn cancel" @click="showFormModal = false">取消</view>
          <view class="mbtn confirm" @click="submitForm">{{ isEditing ? '保存' : '添加' }}</view>
        </view>
      </view>
    </view>

    <!-- 删除确认弹窗 -->
    <view class="modal-overlay" v-if="showDelModal" @click="showDelModal = false">
      <view class="modal-panel" @click.stop>
        <view class="modal-bd ta-center">
          <text class="del-icon">⚠️</text>
          <text class="del-title">确认删除</text>
          <text class="del-text">确定要删除「{{ delTarget?.nickName }}」吗？</text>
        </view>
        <view class="modal-ft">
          <view class="mbtn cancel" @click="showDelModal = false">取消</view>
          <view class="mbtn del" @click="doDelete">确认删除</view>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import { loadUser, loadUsers, addUser, updateUser, deleteUser, batchUpdateStatus, ROLE_OPTIONS, getRoleLabel } from '@/utils/storage.js'

const ROLE_MAP = {}
ROLE_OPTIONS.forEach(o => { ROLE_MAP[o.value] = o.label })

export default {
  name: 'UserManagement',
  data() {
    return {
      allUsers: [],
      searchKeyword: '',
      statusFilter: 'all',
      roleFilter: 'all',
      selectedIds: [],
      currentPage: 1,
      pageSize: 10,
      showSearch: false,
      
      showDetailModal: false,
      detailUser: null,
      
      showFormModal: false,
      isEditing: false,
      editingId: null,
      form: { nickName: '', phone: '', email: '', role: 'user', status: 'active' },
      formError: '',
      
      showDelModal: false,
      delTarget: null,
      
      statusOptions: ['全部状态', '正常', '已禁用'],
      roleLabels: ['全部角色', '超级管理员', '管理员', '内容审核员', '普通用户'],
      roleValues: ['all', 'super_admin', 'admin', 'moderator', 'user']
    }
  },
  computed: {
    roleMap() { return ROLE_MAP },
    activeCount() { return this.allUsers.filter(u => u.status === 'active').length },
    disabledCount() { return this.allUsers.filter(u => u.status === 'disabled').length },
    adminCount() { return this.allUsers.filter(u => u.isAdmin).length },
    filtered() {
      let l = [...this.allUsers]
      const kw = this.searchKeyword.trim().toLowerCase()
      if (kw) l = l.filter(u => u.nickName.toLowerCase().includes(kw) || (u.phone || '').includes(kw) || (u.email || '').toLowerCase().includes(kw))
      if (this.statusFilter !== 'all') l = l.filter(u => u.status === this.statusFilter)
      if (this.roleFilter !== 'all') l = l.filter(u => u.role === this.roleFilter)
      return l
    },
    totalPages() { return Math.max(1, Math.ceil(this.filtered.length / this.pageSize)) },
    pagedUsers() {
      const s = (this.currentPage - 1) * this.pageSize
      return this.filtered.slice(s, s + this.pageSize)
    },
    statusIdx() {
      if (this.statusFilter === 'all') return 0
      return this.statusFilter === 'active' ? 1 : 2
    },
    statusLabel() {
      if (this.statusFilter === 'all') return '全部状态'
      return this.statusFilter === 'active' ? '正常' : '已禁用'
    },
    roleIdx() { return this.roleValues.indexOf(this.roleFilter) },
    roleLabel() { return this.roleLabels[this.roleIdx()] || '全部角色' },
    formRoleIdx() { return ROLE_OPTIONS.findIndex(o => o.value === this.form.role) }
  },
  onShow() { this.check() },
  methods: {
    getRoleLabel,
    check() {
      const u = loadUser()
      if (!u.hasLogin || !u.isAdmin) {
        uni.showToast({ title: '无权限', icon: 'none' })
        setTimeout(() => uni.redirectTo({ url: '/pages/index/index' }), 800)
        return
      }
      this.loadData()
    },
    async loadData() {
      this.allUsers = await loadUsers()
      this.selectedIds = []
      if (this.currentPage > this.totalPages) this.currentPage = this.totalPages
    },
    onStatusFilter(e) {
      const v = e.detail.value
      this.statusFilter = v === 0 ? 'all' : (v === 1 ? 'active' : 'disabled')
      this.currentPage = 1
    },
    onRoleFilter(e) {
      this.roleFilter = this.roleValues[e.detail.value]
      this.currentPage = 1
    },
    toggleSelect(id) {
      const i = this.selectedIds.indexOf(id)
      i > -1 ? this.selectedIds.splice(i, 1) : this.selectedIds.push(id)
    },
    batchDisable() {
      uni.showModal({
        title: '批量禁用', content: `禁用 ${this.selectedIds.length} 位用户？`,
        success: async (r) => {
          if (r.confirm) {
            await batchUpdateStatus(this.selectedIds, 'disabled')
            uni.showToast({ title: '已完成', icon: 'success' })
            this.loadData()
          }
        }
      })
    },
    batchEnable() {
      uni.showModal({
        title: '批量启用', content: `启用 ${this.selectedIds.length} 位用户？`,
        success: async (r) => {
          if (r.confirm) {
            await batchUpdateStatus(this.selectedIds, 'active')
            uni.showToast({ title: '已完成', icon: 'success' })
            this.loadData()
          }
        }
      })
    },
    openDetail(u) { this.detailUser = u; this.showDetailModal = true },
    openAddModal() {
      this.isEditing = false; this.editingId = null
      this.form = { nickName: '', phone: '', email: '', role: 'user', status: 'active' }
      this.formError = ''; this.showFormModal = true
    },
    openEditModal(u) {
      this.isEditing = true; this.editingId = u._id
      this.form = {
        nickName: u.nickName || '', phone: u.phone || '',
        email: u.email || '', role: u.role || 'user', status: u.status || 'active'
      }
      this.formError = ''; this.showFormModal = true
    },
    onFormRole(e) { this.form.role = ROLE_OPTIONS[e.detail.value]?.value || 'user' },
    async submitForm() {
      this.formError = ''
      if (!this.form.nickName.trim()) { this.formError = '请输入昵称'; return }
      if (this.form.phone && !/^1\d{10}$/.test(this.form.phone)) { this.formError = '手机号格式不正确'; return }
      // 邮箱是首发信笺的重要凭证：必填
      if (!this.form.email || !this.form.email.trim()) { this.formError = '请输入邮箱（写信/收信必需）'; return }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.form.email.trim())) { this.formError = '邮箱格式不正确'; return }
      try {
        if (this.isEditing) {
          await updateUser(this.editingId, this.form)
        } else {
          await addUser(this.form)
        }
        this.showFormModal = false
        uni.showToast({ title: this.isEditing ? '修改成功' : '添加成功', icon: 'success' })
        this.loadData()
      } catch (e) { this.formError = (e && e.message) || '操作失败' }
    },
    toggleUserStatus(u) {
      const ns = u.status === 'active' ? 'disabled' : 'active'
      if (ns === 'disabled' && u.role === 'super_admin') { uni.showToast({ title: '不能禁用超级管理员', icon: 'none' }); return }
      uni.showModal({
        title: ns === 'active' ? '启用用户' : '禁用用户',
        content: `确定要${ns === 'active' ? '启用' : '禁用'}「${u.nickName}」吗？`,
        success: async (r) => {
          if (r.confirm) {
            await updateUser(u._id, { status: ns })
            uni.showToast({ title: '操作成功', icon: 'success' })
            this.loadData()
          }
        }
      })
    },
    confirmDeleteUser(u) {
      if (u.role === 'super_admin') { uni.showToast({ title: '不能删除超级管理员', icon: 'none' }); return }
      this.delTarget = u; this.showDelModal = true
    },
    async doDelete() {
      if (!this.delTarget) return
      await deleteUser(this.delTarget._id)
      this.showDelModal = false; this.delTarget = null
      uni.showToast({ title: '删除成功', icon: 'success' })
      this.loadData()
    },
    fmt(d) {
      if (!d) return '-'
      const t = new Date(d)
      if (isNaN(t.getTime())) return '-'
      const p = n => String(n).padStart(2, '0')
      return `${t.getFullYear()}-${p(t.getMonth()+1)}-${p(t.getDate())}`
    }
  }
}
</script>

<style scoped>
.admin-page { min-height:100vh; background:#FFFAF3; }
.admin-content { padding:16px 14px 40px; max-width:600px; margin:0 auto; }
.admin-header { margin-bottom:20px; }
.admin-title { font-size:1.3rem; font-weight:700; color:#2D1B0E; display:flex; align-items:center; gap:8px; }
.admin-title-icon { font-size:1.4rem; }
.admin-subtitle { font-size:0.82rem; color:#8B7355; margin-top:4px; display:block; }

/* 统计 */
.admin-stats { display:grid; grid-template-columns:repeat(4,1fr); gap:8px; margin-bottom:16px; }
.stat-card { background:#fff; border-radius:10px; padding:12px 8px; text-align:center; border:1px solid rgba(232,213,191,0.5); }
.stat-value { font-size:1.2rem; font-weight:700; color:#D4763C; }
.stat-name { font-size:0.72rem; color:#8B7355; margin-top:2px; }

/* 操作 */
.admin-actions { display:flex; gap:10px; margin-bottom:12px; }
.action-btn { display:flex; align-items:center; gap:6px; padding:10px 18px; border-radius:8px; font-size:0.85rem; background:#fff; border:1px solid rgba(232,213,191,0.5); color:#8B7355; cursor:pointer; }
.action-btn.primary { background:linear-gradient(135deg,#D4763C,#C4564A); color:#fff; border:none; }
.action-icon { font-size:1rem; }

/* 搜索 */
.search-bar { margin-bottom:12px; }
.search-input { width:100%; height:40px; padding:0 14px; border:1px solid rgba(232,213,191,0.6); border-radius:8px; font-size:0.85rem; background:#fff; box-sizing:border-box; margin-bottom:8px; color:#2D1B0E; }
.search-filters { display:flex; gap:8px; }
.mini-select { padding:6px 14px; background:#fff; border-radius:6px; font-size:0.8rem; color:#8B7355; border:1px solid rgba(232,213,191,0.4); }

/* 批量 */
.batch-bar { display:flex; align-items:center; justify-content:space-between; padding:8px 14px; background:rgba(212,118,60,0.07); border-radius:8px; margin-bottom:12px; }
.batch-info { font-size:0.82rem; font-weight:600; color:#D4763C; }
.batch-btns { display:flex; gap:10px; }
.batch-act { font-size:0.82rem; color:#D4763C; cursor:pointer; }

/* 卡片 */
.user-list { display:flex; flex-direction:column; gap:10px; }
.user-card { background:#fff; border-radius:10px; padding:14px; border:1px solid rgba(232,213,191,0.4); }
.user-card.card-selected { border-color:#D4763C; background:rgba(212,118,60,0.03); }
.card-header { display:flex; align-items:center; gap:10px; }
.check-wrap { font-size:1.05rem; color:#8B7355; cursor:pointer; flex-shrink:0; }
.card-avatar { width:40px; height:40px; border-radius:50%; background:#F5E6D3; display:flex; align-items:center; justify-content:center; font-size:1.1rem; flex-shrink:0; }
.card-user-info { flex:1; min-width:0; }
.card-name-row { display:flex; align-items:center; gap:8px; }
.card-name { font-size:0.95rem; font-weight:600; color:#2D1B0E; }
.card-contact { font-size:0.75rem; color:#8B7355; margin-top:2px; display:block; }
.status-dot { width:8px; height:8px; border-radius:50%; flex-shrink:0; }
.status-dot.active { background:#52A34A; }
.status-dot.disabled { background:#C8503C; }

.card-footer { display:flex; align-items:center; justify-content:space-between; margin-top:10px; padding-top:10px; border-top:1px solid rgba(232,213,191,0.25); }
.card-stat { font-size:0.75rem; color:#8B7355; }
.card-actions { display:flex; gap:12px; }
.card-act { font-size:0.78rem; color:#D4763C; cursor:pointer; }
.card-act.danger { color:#C4564A; }
.card-act.success { color:#52A34A; }

/* 角色标签 */
.role-tag { font-size:0.7rem; padding:2px 8px; border-radius:12px; font-weight:600; }
.role-super_admin { background:rgba(212,118,60,0.12); color:#D4763C; }
.role-admin { background:rgba(196,86,74,0.1); color:#C4564A; }
.role-moderator { background:rgba(80,160,220,0.1); color:#5090CC; }
.role-user { background:rgba(139,115,85,0.08); color:#8B7355; }

/* 空状态/分页 */
.empty-state { text-align:center; padding:40px; }
.empty-icon { font-size:2.5rem; display:block; margin-bottom:8px; }
.empty-text { font-size:0.9rem; color:#8B7355; }
.pagination { display:flex; align-items:center; justify-content:center; gap:14px; padding:20px 0; }
.page-btn { width:38px; height:38px; border-radius:50%; background:#fff; border:1px solid rgba(232,213,191,0.5); display:flex; align-items:center; justify-content:center; font-size:1rem; cursor:pointer; color:#8B7355; }
.page-btn.disabled { opacity:0.3; pointer-events:none; }
.page-text { font-size:0.85rem; color:#2D1B0E; font-weight:600; }

/* 弹窗 */
.modal-overlay { position:fixed; inset:0; background:rgba(0,0,0,0.4); display:flex; align-items:center; justify-content:center; z-index:999; padding:20px; }
.modal-panel { background:#fff; border-radius:14px; width:100%; max-width:380px; max-height:80vh; overflow-y:auto; box-shadow:0 12px 48px rgba(0,0,0,0.15); }
.modal-hd { display:flex; justify-content:space-between; align-items:center; padding:14px 18px; font-size:0.95rem; font-weight:700; color:#fff; background:linear-gradient(135deg,#D4763C,#C4564A); }
.modal-x { cursor:pointer; font-size:1.1rem; opacity:0.8; }
.modal-bd { padding:18px; }
.modal-ft { display:flex; justify-content:flex-end; gap:10px; padding:14px 18px; border-top:1px solid rgba(232,213,191,0.4); background:#FFFAF3; }
.mbtn { padding:8px 22px; border-radius:8px; font-size:0.85rem; font-weight:600; cursor:pointer; }
.mbtn.cancel { background:#fff; border:1px solid #E8D5BF; color:#8B7355; }
.mbtn.confirm { background:linear-gradient(135deg,#D4763C,#C4564A); color:#fff; }
.mbtn.del { background:#C4564A; color:#fff; }

/* 详情 */
.detail-top { text-align:center; margin-bottom:20px; }
.detail-avatar { width:56px; height:56px; border-radius:50%; background:#F5E6D3; display:flex; align-items:center; justify-content:center; font-size:1.6rem; margin:0 auto 8px; }
.detail-name { font-size:1.1rem; font-weight:700; color:#2D1B0E; display:block; margin-bottom:6px; }
.detail-items { display:flex; flex-direction:column; gap:10px; }
.ditem { display:flex; justify-content:space-between; padding:10px 12px; background:#FAF5EE; border-radius:8px; }
.dlabel { font-size:0.78rem; color:#8B7355; }
.dval { font-size:0.88rem; color:#2D1B0E; font-weight:500; }

/* 表单 */
.form-item { margin-bottom:14px; }
.flabel { display:block; font-size:0.82rem; font-weight:600; color:#2D1B0E; margin-bottom:4px; }
.finput { width:100%; height:42px; padding:0 12px; border:1px solid rgba(232,213,191,0.6); border-radius:8px; font-size:0.88rem; background:#FAF5EE; box-sizing:border-box; color:#2D1B0E; }
.fpicker { width:100%; height:42px; padding:0 12px; border:1px solid rgba(232,213,191,0.6); border-radius:8px; font-size:0.88rem; background:#FAF5EE; box-sizing:border-box; display:flex; align-items:center; color:#2D1B0E; }
.fswitch { display:flex; gap:8px; }
.fsw { flex:1; text-align:center; padding:10px; border-radius:8px; border:1px solid rgba(232,213,191,0.5); font-size:0.85rem; color:#8B7355; background:#FAF5EE; }
.fsw.on { border-color:#D4763C; color:#D4763C; background:rgba(212,118,60,0.06); }
.form-err { padding:10px; background:rgba(196,86,74,0.08); border-radius:8px; color:#C4564A; font-size:0.82rem; }

/* 删除 */
.ta-center { text-align:center; }
.del-icon { font-size:2.5rem; display:block; margin-bottom:8px; }
.del-title { display:block; font-size:1.05rem; font-weight:700; color:#2D1B0E; margin-bottom:6px; }
.del-text { display:block; font-size:0.9rem; color:#8B7355; line-height:1.5; }
</style>
