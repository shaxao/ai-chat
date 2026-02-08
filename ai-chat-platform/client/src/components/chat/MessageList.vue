<template>
  <div class="messages-container custom-scrollbar" ref="container">
    <div v-if="!messages.length" class="empty-state">
      <div class="logo-container">
        <el-icon size="40"><Service /></el-icon>
      </div>
      <h2>我今天能帮您做点什么？</h2>
    </div>
    
    <transition-group name="message-fade">
      <div 
        v-for="msg in messages" 
        :key="msg.id" 
        class="message-wrapper"
        :class="msg.role"
      >
        <div class="avatar">
          <el-avatar 
            :size="36"
            :icon="msg.role === 'user' ? User : Service" 
            :class="msg.role" 
            :src="msg.role === 'user' ? 'https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png' : ''"
          />
        </div>
        <div class="message-content">
          <div class="sender-header">
            <span class="sender-name">{{ msg.role === 'user' ? '您' : 'AI 助手' }}</span>
            <span class="timestamp" v-if="msg.timestamp">{{ new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) }}</span>
            
            <!-- Version Control -->
            <div class="version-controls" v-if="msg.versions && msg.versions.length > 1">
              <el-button link size="small" :disabled="!msg.currentVersionIndex || msg.currentVersionIndex <= 0" @click="emit('switch-version', msg.id, (msg.currentVersionIndex || 0) - 1)">
                <el-icon><ArrowLeft /></el-icon>
              </el-button>
              <span class="version-text">{{ (msg.currentVersionIndex || 0) + 1 }} / {{ msg.versions.length }}</span>
              <el-button link size="small" :disabled="!msg.currentVersionIndex || msg.currentVersionIndex >= msg.versions.length - 1" @click="emit('switch-version', msg.id, (msg.currentVersionIndex || 0) + 1)">
                <el-icon><ArrowRight /></el-icon>
              </el-button>
            </div>
          </div>

          <!-- Edit Mode -->
          <div v-if="editingMessageId === msg.id" class="edit-area">
             <el-input 
               v-model="editContent" 
               type="textarea" 
               :autosize="{ minRows: 2, maxRows: 10 }"
               class="edit-input"
             />
             <div class="edit-actions">
               <el-button size="small" @click="cancelEdit">取消</el-button>
               <el-button size="small" type="primary" @click="saveEdit(msg.id)">保存并提交</el-button>
             </div>
          </div>

          <!-- Content Mode -->
          <div v-else class="content-text markdown-body">
             <div v-html="renderMarkdown(msg.content)"></div>
          </div>

          <!-- Actions -->
          <div class="message-actions">
            <!-- Common Actions -->
            <el-tooltip content="复制" placement="bottom" :show-after="500">
              <el-dropdown trigger="click" @command="(cmd: string) => handleCopy(msg.content, cmd)">
                <el-button size="small" link>
                  <el-icon><CopyDocument /></el-icon>
                </el-button>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item command="text">复制文本</el-dropdown-item>
                    <el-dropdown-item command="markdown">复制 Markdown</el-dropdown-item>
                    <el-dropdown-item command="json">复制 JSON</el-dropdown-item>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
            </el-tooltip>

            <!-- User Actions -->
            <template v-if="msg.role === 'user'">
              <el-tooltip content="编辑" placement="bottom" :show-after="500">
                <el-button size="small" link @click="startEdit(msg)">
                  <el-icon><Edit /></el-icon>
                </el-button>
              </el-tooltip>
            </template>

            <!-- Assistant Actions -->
            <template v-if="msg.role === 'assistant'">
              <el-tooltip content="重新生成" placement="bottom" :show-after="500">
                <el-button size="small" link @click="$emit('regenerate')">
                  <el-icon><Refresh /></el-icon>
                </el-button>
              </el-tooltip>
              
              <!-- TTS Button -->
              <el-tooltip content="朗读" placement="bottom" :show-after="500">
                 <el-button size="small" link @click="toggleSpeech(msg.content, msg.id)" :class="{ 'speaking': currentSpeakingId === msg.id }">
                   <el-icon><component :is="currentSpeakingId === msg.id ? Mute : Microphone" /></el-icon>
                 </el-button>
              </el-tooltip>
              
              <!-- Translate Button -->
               <el-dropdown trigger="click" @command="(lang: string) => handleTranslate(msg.id, lang)">
                 <el-button size="small" link>
                   <el-icon><Connection /></el-icon>
                 </el-button>
                 <template #dropdown>
                   <el-dropdown-menu>
                     <el-dropdown-item command="zh-CN">翻译为中文</el-dropdown-item>
                     <el-dropdown-item command="en-US">翻译为英文</el-dropdown-item>
                     <el-dropdown-item command="es-ES">翻译为西班牙语</el-dropdown-item>
                   </el-dropdown-menu>
                 </template>
               </el-dropdown>
            </template>
          </div>
          
          <!-- TTS Visualizer -->
          <div v-if="currentSpeakingId === msg.id" class="tts-visualizer">
            <div class="bar"></div>
            <div class="bar"></div>
            <div class="bar"></div>
            <div class="bar"></div>
            <div class="bar"></div>
          </div>
        </div>
      </div>
    </transition-group>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, nextTick, onMounted, onUnmounted } from 'vue';
import { User, Service, CopyDocument, Refresh, Edit, ArrowLeft, ArrowRight, Microphone, Mute, Connection } from '@element-plus/icons-vue';
import md from '@/utils/markdown';
import { ElMessage } from 'element-plus';
import type { Message } from '@/stores/chat';
import mermaid from 'mermaid';

const props = defineProps<{
  messages: Message[]
}>();

const emit = defineEmits<{
  (e: 'regenerate'): void;
  (e: 'update-message', id: string, content: string): void;
  (e: 'switch-version', id: string, index: number): void;
}>();

const container = ref<HTMLElement | null>(null);

// Edit Logic
const editingMessageId = ref<string | null>(null);
const editContent = ref('');

const startEdit = (msg: Message) => {
  editingMessageId.value = msg.id;
  editContent.value = msg.content;
};

const cancelEdit = () => {
  editingMessageId.value = null;
  editContent.value = '';
};

const saveEdit = (id: string) => {
  if (editContent.value.trim()) {
    emit('update-message', id, editContent.value);
  }
  cancelEdit();
};

// TTS Logic
const currentSpeakingId = ref<string | null>(null);
const synth = window.speechSynthesis;
let utterance: SpeechSynthesisUtterance | null = null;

const toggleSpeech = (text: string, id: string) => {
  if (currentSpeakingId.value === id) {
    // Stop
    synth.cancel();
    currentSpeakingId.value = null;
  } else {
    // Start
    synth.cancel();
    utterance = new SpeechSynthesisUtterance(text);
    utterance.onend = () => {
      currentSpeakingId.value = null;
    };
    utterance.onerror = () => {
       currentSpeakingId.value = null;
    };
    synth.speak(utterance);
    currentSpeakingId.value = id;
  }
};

// Copy Logic
const handleCopy = async (content: string, type: string) => {
  let textToCopy = content;
  if (type === 'json') {
    textToCopy = JSON.stringify({ content, timestamp: Date.now() }, null, 2);
  }
  
  try {
    await navigator.clipboard.writeText(textToCopy);
    ElMessage.success(`已复制为 ${type}`);
  } catch (err) {
    ElMessage.error('复制失败');
  }
};

const handleTranslate = (_id: string, lang: string) => {
  ElMessage.info(`正在翻译为 ${lang}... (模拟)`);
  // In real app, call API and update message or show translation
};

const renderMarkdown = (text: string) => {
  return md.render(text);
};

const renderMermaid = async () => {
  await nextTick();
  mermaid.initialize({ 
    startOnLoad: false,
    theme: document.documentElement.classList.contains('dark') ? 'dark' : 'default',
  });
  
  const mermaidDivs = document.querySelectorAll('.mermaid');
  mermaidDivs.forEach(async (element, index) => {
    if (element.getAttribute('data-processed')) return;
    
    const id = `mermaid-${Date.now()}-${index}`;
    const code = element.textContent || '';
    
    try {
      const { svg } = await mermaid.render(id, code);
      element.innerHTML = svg;
      element.setAttribute('data-processed', 'true');
    } catch (error) {
      console.error('Mermaid rendering failed:', error);
      element.innerHTML = '<div class="error">Failed to render flowchart</div>';
    }
  });
};

const scrollToBottom = async () => {
  await nextTick();
  if (container.value) {
    container.value.scrollTo({
      top: container.value.scrollHeight,
      behavior: 'smooth'
    });
  }
};

watch(() => props.messages.length, () => {
  scrollToBottom();
  renderMermaid();
});

// Watch last message content for streaming updates
watch(() => {
  if (props.messages.length > 0) {
    const lastMsg = props.messages[props.messages.length - 1];
    return lastMsg ? lastMsg.content : null;
  }
  return null;
}, () => {
  if (container.value) {
    const threshold = 100;
    const isNearBottom = container.value.scrollHeight - container.value.scrollTop - container.value.clientHeight < threshold;
    if (isNearBottom) {
       scrollToBottom();
    }
  }
  renderMermaid();
});

onMounted(() => {
  scrollToBottom();
  renderMermaid();
});

onUnmounted(() => {
  synth.cancel();
});

defineExpose({ scrollToBottom });
</script>

<style scoped>
.messages-container {
  flex: 1;
  overflow-y: auto;
  padding: 20px 0 240px 0;
  display: flex;
  flex-direction: column;
  gap: 0;
  scroll-behavior: smooth;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: var(--pro-text-tertiary);
  animation: fadeIn 0.5s ease-out;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

.logo-container {
  background: var(--pro-bg-tertiary);
  width: 80px;
  height: 80px;
  border-radius: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--pro-accent-color);
  margin-bottom: 24px;
  box-shadow: var(--pro-shadow-lg);
}

.empty-state h2 {
  font-weight: 600;
  color: var(--pro-text-primary);
}

.message-wrapper {
  display: flex;
  padding: 32px 0;
  gap: 24px;
  max-width: 48rem; /* 768px */
  margin: 0 auto;
  width: 100%;
  border-bottom: 1px solid transparent; /* Placeholder */
}

/* User Message Styling */
.message-wrapper.user {
  /* background-color: transparent; */
}

/* Assistant Message Styling */
.message-wrapper.assistant {
  background-color: var(--pro-bg-secondary);
  border-top: 1px solid var(--pro-border-color);
  border-bottom: 1px solid var(--pro-border-color);
  width: 100%;
  max-width: 100%; /* Full width background */
  padding-left: max(20px, calc(50% - 24rem));
  padding-right: max(20px, calc(50% - 24rem));
  box-sizing: border-box;
  box-shadow: inset 0 2px 4px rgba(0,0,0,0.01);
}

.avatar {
  width: 36px;
  height: 36px;
  flex-shrink: 0;
  margin-top: 2px;
}

.avatar :deep(.el-avatar) {
  background: transparent;
  border: 1px solid var(--pro-border-color);
  transition: all 0.2s ease;
}

.message-wrapper:hover .avatar :deep(.el-avatar) {
  border-color: var(--pro-accent-color);
  box-shadow: 0 0 0 2px rgba(99, 102, 241, 0.1);
}

.avatar :deep(.el-avatar.assistant) {
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
  border: none;
  color: white;
  box-shadow: 0 2px 4px rgba(16, 185, 129, 0.2);
}

.message-content {
  flex: 1;
  overflow: hidden;
  min-width: 0;
}

.sender-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.sender-name {
  font-weight: 600;
  font-size: 0.95rem;
  color: var(--pro-text-primary);
}

.timestamp {
  font-size: 0.75rem;
  color: var(--pro-text-tertiary);
}

.version-controls {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-left: 8px;
  background-color: var(--pro-bg-tertiary);
  border-radius: 4px;
  padding: 0 4px;
}

.version-text {
  font-size: 0.75rem;
  color: var(--pro-text-secondary);
  min-width: 32px;
  text-align: center;
}

.content-text {
  line-height: 1.7;
  font-size: 1rem;
  color: var(--pro-text-secondary);
}

.edit-area {
  margin-bottom: 12px;
  background-color: var(--pro-bg-primary);
  border-radius: var(--pro-radius-md);
  border: 1px solid var(--pro-accent-color);
  padding: 8px;
}

.edit-input :deep(.el-textarea__inner) {
  box-shadow: none;
  background: transparent;
}

.edit-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 8px;
}

.message-actions {
  margin-top: 12px;
  display: flex;
  gap: 4px;
  opacity: 0;
  transition: opacity 0.2s;
}

.message-wrapper:hover .message-actions {
  opacity: 1;
}

/* TTS Visualizer */
.tts-visualizer {
  display: flex;
  align-items: flex-end;
  gap: 2px;
  height: 16px;
  margin-top: 8px;
}

.tts-visualizer .bar {
  width: 3px;
  background-color: var(--pro-accent-color);
  animation: equalize 0.5s infinite;
}

.tts-visualizer .bar:nth-child(1) { animation-delay: 0.1s; }
.tts-visualizer .bar:nth-child(2) { animation-delay: 0.3s; }
.tts-visualizer .bar:nth-child(3) { animation-delay: 0.0s; }
.tts-visualizer .bar:nth-child(4) { animation-delay: 0.4s; }
.tts-visualizer .bar:nth-child(5) { animation-delay: 0.2s; }

@keyframes equalize {
  0% { height: 2px; }
  50% { height: 16px; }
  100% { height: 2px; }
}

.speaking {
  color: var(--pro-accent-color);
}

/* Markdown Styles Enhancements */
.content-text :deep(pre) {
  background: #1e1e1e !important; /* Always dark for code */
  padding: 16px;
  border-radius: var(--pro-radius-md);
  overflow-x: auto;
  color: #d4d4d4;
  margin: 16px 0;
  box-shadow: var(--pro-shadow-sm);
}

.content-text :deep(code) {
  font-family: 'Fira Code', monospace;
  font-size: 0.9em;
  background-color: var(--pro-bg-tertiary);
  padding: 2px 4px;
  border-radius: 4px;
  color: var(--pro-accent-color);
}

.content-text :deep(pre code) {
  background-color: transparent;
  padding: 0;
  color: inherit;
  border-radius: 0;
}

.content-text :deep(p) {
  margin-bottom: 1.25em;
}

.content-text :deep(p:last-child) {
  margin-bottom: 0;
}

.content-text :deep(a) {
  color: var(--pro-accent-color);
  text-decoration: underline;
  text-underline-offset: 4px;
}

.content-text :deep(blockquote) {
  border-left: 4px solid var(--pro-accent-color);
  margin: 1em 0;
  padding-left: 1em;
  color: var(--pro-text-tertiary);
}

/* Table Styles */
.content-text :deep(table) {
  width: 100%;
  border-collapse: collapse;
  margin: 1em 0;
  font-size: 0.9em;
}

.content-text :deep(th),
.content-text :deep(td) {
  border: 1px solid var(--pro-border-color);
  padding: 8px 12px;
  text-align: left;
}

.content-text :deep(th) {
  background-color: var(--pro-bg-tertiary);
  font-weight: 600;
  color: var(--pro-text-primary);
}

.content-text :deep(tr:nth-child(even)) {
  background-color: var(--pro-bg-secondary);
}

/* Mermaid Styles */
.content-text :deep(.mermaid) {
  background-color: var(--pro-bg-primary);
  padding: 16px;
  border-radius: var(--pro-radius-md);
  margin: 16px 0;
  display: flex;
  justify-content: center;
  border: 1px solid var(--pro-border-color);
}

/* Animations */
.message-fade-enter-active,
.message-fade-leave-active {
  transition: all 0.4s ease;
}
.message-fade-enter-from,
.message-fade-leave-to {
  opacity: 0;
  transform: translateY(10px);
}
</style>
