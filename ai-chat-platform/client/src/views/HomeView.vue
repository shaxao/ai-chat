<template>
  <div class="home">
    <h1>Welcome to AI Chat Platform</h1>
    <el-button type="primary" @click="$router.push('/login')">Login</el-button>
    <el-button type="success" @click="$router.push('/chat')">Start Chat</el-button>
  </div>
</template>

<script setup lang="ts">
</script>

<style scoped>
.home {
  text-align: center;
  padding: 50px;
}
</style>
