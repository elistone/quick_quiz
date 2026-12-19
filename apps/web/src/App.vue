<script setup lang="ts">
import { RouterView } from 'vue-router';
</script>

<template>
  <RouterView v-slot="{ Component, route }">
    <!-- Screens slide in like an app's; the old one goes at once, so nothing waits on motion. -->
    <Transition name="screen">
      <component :is="Component" :key="route.name" />
    </Transition>
  </RouterView>
</template>
