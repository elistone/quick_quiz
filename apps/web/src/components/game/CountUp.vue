<script setup lang="ts">
import { useCountUp } from '@/composables/use-count-up.ts';

const { value } = defineProps<{ value: number }>();
const shown = useCountUp(() => value);
</script>

<template>
  <span>{{ shown }}</span>
</template>
