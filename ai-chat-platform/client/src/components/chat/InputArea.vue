<template>
  <div class="input-area-container">
    <div class="input-card">
      <div class="input-wrapper">
        <el-input
          v-model="input"
          type="textarea"
          :autosize="{ minRows: 1, maxRows: 8 }"
          :placeholder="isListening ? '正在聆听...' : '给 AI 发送消息...'"
          @keydown.enter.exact.prevent="sendMessage"
          class="custom-textarea"
          ref="inputRef"
        />
        <div class="input-actions">
           <el-tooltip content="发送消息" placement="top" :show-after="500">
             <el-button 
               type="primary" 
               circle 
               class="send-btn"
               @click="sendMessage" 
               :disabled="(!input.trim() && !fileList.length) || loading"
               :loading="loading"
             >
               <el-icon v-if="!loading"><Position /></el-icon>
             </el-button>
           </el-tooltip>
        </div>
      </div>
      
      <!-- File Preview List -->
      <div class="file-preview-list" v-if="fileList.length > 0">
        <div v-for="(file, index) in fileList" :key="index" class="file-preview-item">
           <el-icon><Document /></el-icon>
           <span class="file-name">{{ file.name }}</span>
           <el-icon class="remove-file" @click="removeFile(index)"><Close /></el-icon>
        </div>
      </div>

      <div class="input-tools">
        <el-tooltip content="上传文件" placement="top" :show-after="500">
          <el-upload
            class="upload-trigger"
            action="#"
            :auto-upload="false"
            :show-file-list="false"
            :on-change="handleFileChange"
            multiple
          >
            <el-button link size="small"><el-icon><Paperclip /></el-icon></el-button>
          </el-upload>
        </el-tooltip>
        
        <el-tooltip content="语音输入" placement="top" :show-after="500">
          <el-button 
            link 
            size="small" 
            :class="{ 'recording': isListening }"
            @click="toggleSpeechRecognition"
          >
            <el-icon><Microphone /></el-icon>
          </el-button>
        </el-tooltip>
      </div>
    </div>
    <div class="input-footer">
       <small>AI 可能会犯错。请核实重要信息。</small>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';
import { Position, Paperclip, Microphone, Document, Close } from '@element-plus/icons-vue';
import { ElMessage } from 'element-plus';
import type { UploadFile } from 'element-plus';

const props = defineProps<{
  loading: boolean
}>();

const emit = defineEmits<{
  (e: 'send', text: string, files?: File[]): void
}>();

const input = ref('');
const fileList = ref<File[]>([]);
const isListening = ref(false);
const recognition = ref<any>(null);

// Speech Recognition Setup
const initSpeechRecognition = () => {
  if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    recognition.value = new SpeechRecognition();
    recognition.value.continuous = false;
    recognition.value.interimResults = true;
    recognition.value.lang = 'en-US'; // Could be made dynamic

    recognition.value.onresult = (event: any) => {
      let finalTranscript = '';
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript;
        }
      }
      if (finalTranscript) {
        input.value += (input.value ? ' ' : '') + finalTranscript;
      }
    };

    recognition.value.onend = () => {
      isListening.value = false;
    };
    
    recognition.value.onerror = (event: any) => {
      console.error('Speech recognition error', event.error);
      isListening.value = false;
      ElMessage.error('语音识别错误: ' + event.error);
    };
  }
};

const toggleSpeechRecognition = () => {
  if (!recognition.value) {
    ElMessage.warning('当前浏览器不支持语音识别。');
    return;
  }

  if (isListening.value) {
    recognition.value.stop();
    isListening.value = false;
  } else {
    recognition.value.start();
    isListening.value = true;
  }
};

const handleFileChange = (uploadFile: UploadFile) => {
  if (uploadFile.raw) {
    fileList.value.push(uploadFile.raw);
  }
};

const removeFile = (index: number) => {
  fileList.value.splice(index, 1);
};

const sendMessage = () => {
  if ((!input.value.trim() && fileList.value.length === 0) || props.loading) return;
  
  emit('send', input.value, fileList.value);
  
  input.value = '';
  fileList.value = [];
};

onMounted(() => {
  initSpeechRecognition();
});

onUnmounted(() => {
  if (recognition.value) {
    recognition.value.stop();
  }
});
</script>

<style scoped>
.input-area-container {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 24px;
  background: linear-gradient(180deg, rgba(255,255,255,0) 0%, var(--pro-bg-primary) 40%);
  width: 100%;
  max-width: 48rem; /* 768px */
  margin: 0 auto;
  z-index: 20;
}

html.dark .input-area-container {
  background: linear-gradient(180deg, rgba(17,24,39,0) 0%, var(--pro-bg-primary) 40%);
}

.input-card {
  background-color: var(--pro-bg-secondary);
  border: 1px solid var(--pro-border-color);
  border-radius: 24px;
  padding: 14px;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  backdrop-filter: blur(8px);
}

.input-card:focus-within {
  border-color: var(--pro-accent-color);
  box-shadow: 0 0 0 2px rgba(99, 102, 241, 0.15), 0 10px 15px -3px rgba(0, 0, 0, 0.1);
  transform: translateY(-2px);
  background-color: var(--pro-bg-primary);
}

.input-wrapper {
  display: flex;
  align-items: flex-end;
  gap: 12px;
}

.custom-textarea {
  flex: 1;
}

.custom-textarea :deep(.el-textarea__inner) {
  background-color: transparent;
  box-shadow: none;
  color: var(--pro-text-primary);
  border: none;
  resize: none;
  padding: 8px 0;
  font-size: 1rem;
  line-height: 1.5;
  min-height: 24px !important;
}

.custom-textarea :deep(.el-textarea__inner)::placeholder {
  color: var(--pro-text-tertiary);
}

.input-actions {
  display: flex;
  align-items: center;
  padding-bottom: 4px;
}

.send-btn {
  background-color: var(--pro-accent-color);
  border-color: var(--pro-accent-color);
  color: white;
  width: 36px;
  height: 36px;
  transition: all 0.2s cubic-bezier(0.25, 0.8, 0.25, 1);
}

.send-btn:hover {
  background-color: var(--pro-accent-hover);
  border-color: var(--pro-accent-hover);
  transform: scale(1.05);
}

.send-btn:disabled {
  background-color: var(--pro-bg-tertiary);
  border-color: transparent;
  color: var(--pro-text-tertiary);
  transform: none;
}

.input-tools {
  display: flex;
  gap: 8px;
  margin-top: 8px;
  padding-top: 8px;
  align-items: center;
  /* border-top: 1px solid var(--pro-border-color); */
}

.input-tools .el-button {
  color: var(--pro-text-tertiary);
  padding: 4px;
  height: auto;
}

.input-tools .el-button:hover {
  color: var(--pro-text-primary);
  background-color: var(--pro-bg-tertiary);
}

.recording {
  color: #ef4444 !important; /* Red */
  animation: pulse 1.5s infinite;
}

@keyframes pulse {
  0% { transform: scale(1); opacity: 1; }
  50% { transform: scale(1.1); opacity: 0.8; }
  100% { transform: scale(1); opacity: 1; }
}

.upload-trigger {
  display: flex;
  align-items: center;
}

.file-preview-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 8px;
  padding: 0 4px;
}

.file-preview-item {
  display: flex;
  align-items: center;
  gap: 6px;
  background-color: var(--pro-bg-tertiary);
  padding: 4px 8px;
  border-radius: var(--pro-radius-sm);
  font-size: 0.85rem;
  color: var(--pro-text-primary);
  border: 1px solid var(--pro-border-color);
}

.file-name {
  max-width: 150px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.remove-file {
  cursor: pointer;
  font-size: 0.9em;
  opacity: 0.6;
}

.remove-file:hover {
  opacity: 1;
  color: #ef4444;
}

.input-footer {
  text-align: center;
  color: var(--pro-text-tertiary);
  font-size: 12px;
  margin-top: 12px;
  opacity: 0.7;
}
</style>
