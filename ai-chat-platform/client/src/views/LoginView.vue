<template>
  <div class="auth-layout">
    <div class="auth-card-container">
      <div class="auth-header">
        <div class="logo-circle">
          <el-icon :size="32"><Service /></el-icon>
        </div>
        <h1 class="auth-title">欢迎回来</h1>
        <p class="auth-subtitle">登录以继续使用 AI 聊天平台</p>
      </div>

      <el-form 
        ref="formRef"
        :model="form"
        class="auth-form" 
        label-position="top"
        @submit.prevent="handleLogin"
      >
        <el-form-item label="用户名" prop="username">
          <el-input 
            v-model="form.username" 
            placeholder="请输入您的用户名"
            size="large"
            :prefix-icon="User"
          />
        </el-form-item>
        
        <el-form-item label="密码" prop="password">
          <el-input 
            v-model="form.password" 
            type="password" 
            placeholder="请输入您的密码"
            size="large"
            :prefix-icon="Lock"
            show-password
          />
        </el-form-item>

        <div class="form-actions">
          <el-checkbox v-model="form.remember">记住我</el-checkbox>
          <el-link type="primary" :underline="false">忘记密码？</el-link>
        </div>

        <el-button 
          type="primary" 
          size="large" 
          class="submit-btn" 
          :loading="loading"
          @click="handleLogin"
        >
          登录
        </el-button>

        <div class="auth-divider">
          <span>或使用以下方式继续</span>
        </div>

        <div class="social-login">
          <el-button size="large" class="social-btn">
            <img src="https://www.svgrepo.com/show/475656/google-color.svg" alt="Google" width="20" />
            Google
          </el-button>
          <el-button size="large" class="social-btn">
            <img src="https://www.svgrepo.com/show/448234/github.svg" alt="GitHub" width="20" />
            GitHub
          </el-button>
        </div>
      </el-form>
      
      <div class="auth-footer">
        <p>还没有账号？ <el-link type="primary" :underline="false">注册</el-link></p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue';
import { useRouter } from 'vue-router';
import { User, Lock, Service } from '@element-plus/icons-vue';
import { ElMessage } from 'element-plus';

const router = useRouter();
const loading = ref(false);

const form = reactive({
  username: '',
  password: '',
  remember: false
});

const handleLogin = async () => {
  if (!form.username || !form.password) {
    ElMessage.warning('请输入用户名和密码');
    return;
  }
  
  loading.value = true;
  
  // Simulate API call
  setTimeout(() => {
    loading.value = false;
    ElMessage.success('登录成功');
    router.push('/chat');
  }, 1000);
};
</script>

<style scoped>
.auth-layout {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: var(--pro-bg-secondary);
  background-image: 
    radial-gradient(at 0% 0%, rgba(99, 102, 241, 0.15) 0px, transparent 50%),
    radial-gradient(at 100% 100%, rgba(139, 92, 246, 0.15) 0px, transparent 50%);
  padding: 20px;
}

.auth-card-container {
  width: 100%;
  max-width: 420px;
  background: var(--pro-bg-primary);
  border-radius: var(--pro-radius-xl);
  box-shadow: var(--pro-shadow-lg);
  padding: 40px;
  border: 1px solid var(--pro-border-color);
  animation: slideUp 0.5s ease-out;
}

@keyframes slideUp {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}

.auth-header {
  text-align: center;
  margin-bottom: 32px;
}

.logo-circle {
  width: 64px;
  height: 64px;
  background: var(--pro-bg-tertiary);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 16px;
  color: var(--pro-accent-color);
}

.auth-title {
  font-size: 1.75rem;
  font-weight: 700;
  color: var(--pro-text-primary);
  margin: 0 0 8px;
}

.auth-subtitle {
  color: var(--pro-text-secondary);
  font-size: 0.95rem;
  margin: 0;
}

.auth-form {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

:deep(.el-form-item__label) {
  font-weight: 500;
  color: var(--pro-text-primary);
}

:deep(.el-input__wrapper) {
  background-color: var(--pro-bg-secondary);
  box-shadow: none;
  border: 1px solid var(--pro-border-color);
  transition: all 0.2s;
}

:deep(.el-input__wrapper:focus-within) {
  background-color: var(--pro-bg-primary);
  border-color: var(--pro-accent-color);
  box-shadow: 0 0 0 2px rgba(99, 102, 241, 0.1);
}

.form-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.submit-btn {
  width: 100%;
  font-weight: 600;
  font-size: 1rem;
  background-color: var(--pro-accent-color);
  border-color: var(--pro-accent-color);
  height: 48px;
  border-radius: var(--pro-radius-md);
  transition: all 0.2s;
}

.submit-btn:hover {
  background-color: var(--pro-accent-hover);
  border-color: var(--pro-accent-hover);
  transform: translateY(-1px);
  box-shadow: var(--pro-shadow-md);
}

.auth-divider {
  position: relative;
  text-align: center;
  margin: 24px 0;
}

.auth-divider::before {
  content: '';
  position: absolute;
  left: 0;
  top: 50%;
  width: 100%;
  height: 1px;
  background: var(--pro-border-color);
}

.auth-divider span {
  position: relative;
  background: var(--pro-bg-primary);
  padding: 0 12px;
  color: var(--pro-text-tertiary);
  font-size: 0.85rem;
}

.social-login {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.social-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  background-color: var(--pro-bg-primary);
  border-color: var(--pro-border-color);
  color: var(--pro-text-primary);
}

.social-btn:hover {
  background-color: var(--pro-bg-secondary);
  border-color: var(--pro-text-tertiary);
  color: var(--pro-text-primary);
}

.auth-footer {
  text-align: center;
  margin-top: 32px;
  color: var(--pro-text-secondary);
  font-size: 0.95rem;
}
</style>
