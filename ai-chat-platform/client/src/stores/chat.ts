import { defineStore } from 'pinia';
import { computed } from 'vue';
import { useStorage } from '@vueuse/core';

export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
  versions?: { content: string; timestamp: number }[]; // For editing history
  currentVersionIndex?: number;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
  updatedAt: number;
  model: string;
}

export const useChatStore = defineStore('chat', () => {
  // Persist sessions to localStorage
  const sessions = useStorage<ChatSession[]>('chat-sessions', []);
  const currentSessionId = useStorage<string | null>('chat-current-session-id', null);
  const currentModel = useStorage<string>('chat-current-model', 'gpt-4');

  const currentSession = computed(() => {
    return sessions.value.find(s => s.id === currentSessionId.value) || null;
  });

  const createSession = (title: string = '新对话') => {
    const id = Date.now().toString();
    const newSession: ChatSession = {
      id,
      title,
      messages: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
      model: currentModel.value,
    };
    sessions.value.unshift(newSession);
    currentSessionId.value = id;
    return id;
  };

  const deleteSession = (id: string) => {
    const index = sessions.value.findIndex(s => s.id === id);
    if (index !== -1) {
      sessions.value.splice(index, 1);
      if (currentSessionId.value === id) {
        const firstSession = sessions.value[0];
        currentSessionId.value = firstSession ? firstSession.id : null;
      }
    }
  };

  const selectSession = (id: string) => {
    currentSessionId.value = id;
  };

  const addMessage = (content: string, role: 'user' | 'assistant' | 'system') => {
    if (!currentSessionId.value) {
      createSession(content.slice(0, 30) || '新对话');
    }

    const session = sessions.value.find(s => s.id === currentSessionId.value);
    if (session) {
      const message: Message = {
        id: Date.now().toString() + Math.random().toString(36).substring(7),
        role,
        content,
        timestamp: Date.now(),
      };
      session.messages.push(message);
      session.updatedAt = Date.now();

      // Update title if it's the first user message and title is default
      if (role === 'user' && session.messages.filter(m => m.role === 'user').length === 1 && session.title === '新对话') {
        session.title = content.slice(0, 30);
      }
    }
  };

  const updateMessage = (messageId: string, newContent: string) => {
    const session = sessions.value.find(s => s.id === currentSessionId.value);
    if (!session) return;

    const msg = session.messages.find(m => m.id === messageId);
    if (msg) {
      // Initialize versions if not exist
      if (!msg.versions) {
        msg.versions = [{ content: msg.content, timestamp: msg.timestamp }];
        msg.currentVersionIndex = 0;
      }

      // Add new version
      msg.versions.push({ content: newContent, timestamp: Date.now() });
      msg.currentVersionIndex = msg.versions.length - 1;
      msg.content = newContent;
      msg.timestamp = Date.now();

      // Remove all subsequent messages (simple branching logic)
      // Find index again as we have the object reference
      const msgIndex = session.messages.indexOf(msg);
      if (msgIndex !== -1) {
        session.messages = session.messages.slice(0, msgIndex + 1);
      }

      session.updatedAt = Date.now();
    }
  };

  const clearMessages = () => {
    if (currentSessionId.value) {
      const session = sessions.value.find(s => s.id === currentSessionId.value);
      if (session) {
        session.messages = [];
        session.updatedAt = Date.now();
      }
    }
  };

  return {
    sessions,
    currentSessionId,
    currentModel,
    currentSession,
    createSession,
    deleteSession,
    selectSession,
    addMessage,
    updateMessage,
    clearMessages,
  };
});
