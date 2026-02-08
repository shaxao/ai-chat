<template>
  <div class="chat-layout">
    <ChatSidebar 
      :collapsed="isSidebarCollapsed" 
      @toggle="toggleSidebar" 
    />

    <main class="main-content">
      <header class="chat-header">
        <div class="model-selector-wrapper">
           <el-dropdown trigger="click" @command="handleModelChange">
             <span class="model-dropdown-link">
               {{ currentModelName }}
               <el-icon class="el-icon--right"><ArrowDown /></el-icon>
             </span>
             <template #dropdown>
               <el-dropdown-menu>
                 <el-dropdown-item command="gpt-4">
                    <div class="model-item">
                       <span class="model-name">GPT-4</span>
                       <span class="model-desc">能力最强，适合复杂任务</span>
                    </div>
                 </el-dropdown-item>
                 <el-dropdown-item command="claude-3-5-sonnet">
                    <div class="model-item">
                       <span class="model-name">Claude 3.5 Sonnet</span>
                       <span class="model-desc">快速准确，擅长编程</span>
                    </div>
                 </el-dropdown-item>
                 <el-dropdown-item command="gemini-pro">
                    <div class="model-item">
                       <span class="model-name">Gemini Pro</span>
                       <span class="model-desc">性能与速度的平衡</span>
                    </div>
                 </el-dropdown-item>
               </el-dropdown-menu>
             </template>
           </el-dropdown>
        </div>
        <div class="header-actions">
           <el-tooltip content="清空上下文" placement="bottom">
             <el-button circle class="action-btn" @click="handleClearContext">
               <el-icon><Delete /></el-icon>
             </el-button>
           </el-tooltip>
           <el-tooltip content="切换主题" placement="bottom">
             <el-button circle class="action-btn" @click="toggleDark()">
               <el-icon><component :is="isDark ? Moon : Sunny" /></el-icon>
             </el-button>
           </el-tooltip>
           <el-tooltip content="设置" placement="bottom">
             <el-button circle class="action-btn"><el-icon><Setting /></el-icon></el-button>
           </el-tooltip>
           <el-avatar :size="32" class="user-avatar-mobile" src="https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png" />
        </div>
      </header>

      <ChatMessageList 
        ref="messageListRef"
        :messages="currentSession?.messages || []"
        @regenerate="regenerateLastMessage"
        @update-message="handleUpdateMessage"
        @switch-version="handleSwitchVersion"
      />

      <ChatInputArea 
        :loading="loading" 
        @send="handleSend" 
      />
    </main>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useChatStore } from '@/stores/chat';
import { storeToRefs } from 'pinia';
import { useDark, useToggle } from '@vueuse/core';
import { Setting, Moon, Sunny, ArrowDown, Delete } from '@element-plus/icons-vue';
import ChatSidebar from '@/components/chat/Sidebar.vue';
import ChatMessageList from '@/components/chat/MessageList.vue';
import ChatInputArea from '@/components/chat/InputArea.vue';
import { ElMessageBox, ElMessage } from 'element-plus';

const chatStore = useChatStore();
const { currentSession, currentModel } = storeToRefs(chatStore);

const isSidebarCollapsed = ref(false);
const loading = ref(false);
const messageListRef = ref<InstanceType<typeof ChatMessageList> | null>(null);

const isDark = useDark();
const toggleDark = useToggle(isDark);

const currentModelName = computed(() => {
  switch (currentModel.value) {
    case 'gpt-4': return 'GPT-4';
    case 'claude-3-5-sonnet': return 'Claude 3.5 Sonnet';
    case 'gemini-pro': return 'Gemini Pro';
    default: return '选择模型';
  }
});

const handleModelChange = (command: string) => {
  currentModel.value = command;
};

const toggleSidebar = () => {
  isSidebarCollapsed.value = !isSidebarCollapsed.value;
};

const handleClearContext = async () => {
  try {
    await ElMessageBox.confirm(
      '确定要清空当前对话历史吗？此操作不可撤销。',
      '清空上下文',
      {
        confirmButtonText: '清空',
        cancelButtonText: '取消',
        type: 'warning',
      }
    );
    chatStore.clearMessages();
    ElMessage.success('上下文已清空');
  } catch (e) {
    // Cancelled
  }
};

const handleSend = async (text: string) => {
  chatStore.addMessage(text, 'user');
  loading.value = true;
  
  // Simulate AI response with streaming effect
  setTimeout(() => {
    simulateStreamResponse();
  }, 600);
};

const simulateStreamResponse = () => {
  const responses = [
    "这里有一个代码示例：\n```javascript\nconsole.log('你好，世界');\n```\n以及一个数学公式：$$E=mc^2$$",
    "我可以帮你解决这个问题。你有什么具体需求吗？",
    "这听起来是个好主意！让我们分步骤来实现。",
    "你能解释一下'仅前端'是什么意思吗？",
  ];
  const randomResponse = responses[Math.floor(Math.random() * responses.length)];
  
  if (!randomResponse) return;

  chatStore.addMessage("", 'assistant'); // Add empty message
  const session = chatStore.sessions.find(s => s.id === chatStore.currentSessionId);
  if (!session) return;
  
  const msgIndex = session.messages.length - 1;
  let currentText = "";
  let i = 0;
  
  const interval = setInterval(() => {
    if (i < randomResponse.length) {
      currentText += randomResponse[i];
      if (session.messages[msgIndex]) {
         session.messages[msgIndex].content = currentText;
         session.updatedAt = Date.now();
      }
      i++;
      // Scroll to bottom periodically
      if (i % 5 === 0) messageListRef.value?.scrollToBottom();
    } else {
      clearInterval(interval);
      loading.value = false;
      messageListRef.value?.scrollToBottom();
    }
  }, 30);
};

const regenerateLastMessage = () => {
  // Implementation for regeneration
  // Remove last assistant message and trigger send again with last user message
  const session = chatStore.sessions.find(s => s.id === chatStore.currentSessionId);
  if (!session || session.messages.length < 2) return;
  
  const lastMsg = session.messages[session.messages.length - 1];
  if (lastMsg && lastMsg.role === 'assistant') {
    session.messages.pop(); // Remove assistant message
    loading.value = true;
    setTimeout(() => simulateStreamResponse(), 600);
  }
};

const handleUpdateMessage = (id: string, content: string) => {
  // 1. Update the message content in store (creates new version)
  // 2. Truncate conversation after this message
  // 3. Trigger new AI response
  
  chatStore.updateMessage(id, content);
  
  // Trigger AI response for the new context
  loading.value = true;
  setTimeout(() => simulateStreamResponse(), 600);
};

const handleSwitchVersion = (id: string, index: number) => {
  const session = chatStore.sessions.find(s => s.id === chatStore.currentSessionId);
  if (!session) return;
  
  const msg = session.messages.find(m => m.id === id);
  if (msg && msg.versions && msg.versions[index]) {
    msg.content = msg.versions[index].content;
    msg.currentVersionIndex = index;
    // In a real app, you might want to restore the conversation state at that point
    // For now, we just switch the content display
    session.updatedAt = Date.now();
  }
};

onMounted(() => {
  if (!chatStore.currentSessionId) {
    chatStore.createSession();
  }
});
</script>

<style scoped>
.chat-layout {
  display: flex;
  height: 100vh;
  width: 100vw;
  background-color: var(--pro-bg-primary);
  color: var(--pro-text-primary);
  transition: background-color 0.3s ease, color 0.3s ease;
  overflow: hidden;
}

.main-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  position: relative;
  background-color: var(--pro-bg-primary);
  height: 100%;
}

.chat-header {
  padding: 16px 24px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  z-index: 10;
  background: rgba(255, 255, 255, 0.85);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border-bottom: 1px solid rgba(0, 0, 0, 0.05);
  transition: all 0.3s ease;
}

html.dark .chat-header {
  background: rgba(17, 24, 39, 0.85);
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
}

.model-dropdown-link {
  cursor: pointer;
  display: flex;
  align-items: center;
  font-weight: 600;
  font-size: 1.1rem;
  color: var(--pro-text-primary);
  padding: 8px 16px;
  border-radius: 12px;
  transition: all 0.2s ease;
  background-color: transparent;
}

.model-dropdown-link:hover {
  background-color: var(--pro-bg-tertiary);
  transform: translateY(-1px);
}

.action-btn {
  background: transparent;
  border: 1px solid transparent;
  color: var(--pro-text-secondary);
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  width: 40px;
  height: 40px;
}

.action-btn:hover {
  background-color: var(--pro-bg-tertiary);
  color: var(--pro-text-primary);
  transform: scale(1.05);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

.el-icon--right {
  margin-left: 8px;
  font-size: 0.9em;
  opacity: 0.6;
}

.model-item {
  display: flex;
  flex-direction: column;
  padding: 4px 0;
}

.model-name {
  font-weight: 600;
  font-size: 0.95rem;
  color: var(--pro-text-primary);
}

.model-desc {
  font-size: 0.75rem;
  color: var(--pro-text-tertiary);
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.user-avatar-mobile {
  display: none;
}

@media (max-width: 768px) {
  .user-avatar-mobile {
    display: flex;
    margin-left: 8px;
  }
}
</style>
