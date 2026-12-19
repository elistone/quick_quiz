<script setup lang="ts">
import { RouterLink } from 'vue-router';
import BaseButton from '@/components/ui/BaseButton.vue';
import PageShell from '@/components/ui/PageShell.vue';
</script>

<template>
  <PageShell title="Page not found">
    <BaseButton as-child variant="secondary">
      <RouterLink to="/">Back to start</RouterLink>
    </BaseButton>
  </PageShell>
</template>
