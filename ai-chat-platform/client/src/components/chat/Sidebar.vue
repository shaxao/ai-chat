<template>
  <aside class="sidebar" :class="{ 'collapsed': collapsed }">
    <div class="sidebar-header">
      <el-button 
        class="new-chat-btn" 
        block 
        @click="createNewChat"
      >
        <el-icon :size="16"><Plus /></el-icon>
        <span class="btn-text" v-if="!collapsed">新建对话</span>
      </el-button>
    </div>
    
    <div class="chat-history custom-scrollbar">
      <transition-group name="list">
        <div 
          v-for="session in sessions" 
          :key="session.id" 
          class="history-item"
          :class="{ active: currentSessionId === session.id }"
          @click="selectSession(session.id)"
        >
          <el-icon class="chat-icon"><ChatDotRound /></el-icon>
          <span class="chat-title" v-if="!collapsed">{{ session.title || '新对话' }}</span>
          <div class="actions" v-if="!collapsed && currentSessionId === session.id">
             <el-button link class="delete-btn" @click.stop="deleteSession(session.id)">
               <el-icon><Delete /></el-icon>
             </el-button>
          </div>
          <!-- Gradient overlay for active item -->
          <div class="active-indicator" v-if="currentSessionId === session.id"></div>
        </div>
      </transition-group>
    </div>

    <div class="sidebar-footer">
      <div class="user-profile" v-if="!collapsed">
        <el-avatar :size="32" src="https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png" />
        <span class="username">用户</span>
      </div>
      <el-button text @click="toggleSidebar" class="toggle-btn">
        <el-icon><component :is="collapsed ? Expand : Fold" /></el-icon>
      </el-button>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { useChatStore } from '@/stores/chat';
import { Plus, ChatDotRound, Fold, Expand, Delete } from '@element-plus/icons-vue';

const props = defineProps<{
  collapsed: boolean
}>();

const emit = defineEmits<{
  (e: 'toggle'): void
}>();

const chatStore = useChatStore();
const { sessions, currentSessionId } = storeToRefs(chatStore);

const createNewChat = () => {
  chatStore.createSession();
};

const selectSession = (id: string) => {
  chatStore.selectSession(id);
};

const deleteSession = (id: string) => {
  chatStore.deleteSession(id);
};

const toggleSidebar = () => {
  emit('toggle');
};
</script>

<style scoped>
.sidebar {
  width: 280px;
  background-color: var(--pro-bg-secondary);
  border-right: 1px solid var(--pro-border-color);
  display: flex;
  flex-direction: column;
  transition: all 0.4s cubic-bezier(0.25, 0.8, 0.25, 1);
  height: 100%;
  position: relative;
  z-index: 10;
  backdrop-filter: var(--pro-glass-blur);
}

.sidebar.collapsed {
  width: 72px;
}

.sidebar-header {
  padding: 16px;
}

.new-chat-btn {
  height: 44px;
  border-radius: var(--pro-radius-md);
  border: 1px solid var(--pro-border-color);
  background-color: var(--pro-bg-primary);
  color: var(--pro-text-primary);
  font-weight: 500;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  padding: 0 12px;
  width: 100%;
  box-shadow: var(--pro-shadow-sm);
}

.new-chat-btn:hover {
  background-color: var(--pro-bg-tertiary);
  border-color: var(--pro-accent-color);
  color: var(--pro-accent-color);
  transform: translateY(-1px);
  box-shadow: var(--pro-shadow-md);
}

.sidebar.collapsed .new-chat-btn {
  justify-content: center;
  padding: 0;
}

.btn-text {
  margin-left: 10px;
  font-size: 14px;
}

.chat-history {
  flex: 1;
  overflow-y: auto;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.history-item {
  padding: 10px 12px;
  border-radius: var(--pro-radius-md);
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 12px;
  color: var(--pro-text-secondary);
  position: relative;
  transition: all 0.2s ease;
  overflow: hidden;
  height: 44px;
  box-sizing: border-box;
}

.history-item:hover {
  background-color: var(--pro-bg-tertiary);
  color: var(--pro-text-primary);
}

.history-item.active {
  background-color: var(--pro-bg-primary);
  color: var(--pro-text-primary);
  font-weight: 600;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
}

.active-indicator {
  position: absolute;
  left: 0;
  top: 12px;
  bottom: 12px;
  width: 4px;
  background-color: var(--pro-accent-color);
  border-radius: 0 4px 4px 0;
  box-shadow: 0 0 8px var(--pro-accent-color);
}

.chat-icon {
  font-size: 18px;
  opacity: 0.7;
}

.chat-title {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex: 1;
  font-size: 14px;
  z-index: 1;
}

.actions {
  display: flex;
  opacity: 0;
  transition: opacity 0.2s;
}

.history-item:hover .actions, .history-item.active .actions {
  opacity: 1;
}

.delete-btn {
  color: var(--pro-text-tertiary);
  padding: 4px;
}

.delete-btn:hover {
  color: #ef4444; /* Red 500 */
}

.sidebar-footer {
  padding: 16px;
  border-top: 1px solid var(--pro-border-color);
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.user-profile {
  display: flex;
  align-items: center;
  gap: 10px;
}

.username {
  font-size: 14px;
  font-weight: 600;
  color: var(--pro-text-primary);
}

.toggle-btn {
  color: var(--pro-text-tertiary);
  padding: 8px;
  margin-left: auto;
}

.toggle-btn:hover {
  color: var(--pro-text-primary);
  background-color: var(--pro-bg-tertiary);
}

.sidebar.collapsed .sidebar-footer {
  justify-content: center;
  flex-direction: column;
  gap: 10px;
}

/* List Transitions */
.list-enter-active,
.list-leave-active {
  transition: all 0.3s ease;
}
.list-enter-from,
.list-leave-to {
  opacity: 0;
  transform: translateX(-20px);
}
</style>
