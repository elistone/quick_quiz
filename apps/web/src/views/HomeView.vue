<script setup lang="ts">
import { RouterLink } from 'vue-router';
import BaseButton from '@/components/ui/BaseButton.vue';
import PageShell from '@/components/ui/PageShell.vue';
</script>

<template>
  <PageShell>
    <div class="flex flex-1 flex-col justify-center gap-8">
      <div class="flex flex-col gap-3 text-center">
        <h1 class="text-4xl font-extrabold tracking-tight">Quick Quiz</h1>
        <p class="text-lg text-fg-muted">
          Run a live quiz. Teams join from their phones with a Game Code.
        </p>
      </div>
      <div class="flex flex-col gap-3">
        <BaseButton as-child size="xl" block>
          <RouterLink to="/join">Join a game</RouterLink>
        </BaseButton>
        <BaseButton as-child variant="secondary" size="lg" block>
          <RouterLink to="/host">Host a game</RouterLink>
        </BaseButton>
      </div>
    </div>
  </PageShell>
</template>
