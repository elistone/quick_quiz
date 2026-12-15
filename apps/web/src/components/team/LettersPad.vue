<script setup lang="ts">
import BaseButton from '../ui/BaseButton.vue';

const { disabled, chosen } = defineProps<{
  /** Locked: answered already, or not Open. */
  disabled?: boolean;
  /** This Team's answer, if it gave one. */
  chosen?: string | null | undefined;
}>();

const emit = defineEmits<{ answer: [letter: string] }>();

/** The legacy layout: Q and V share a button, as do X and Z. */
const rows = [
  ['A', 'B', 'C', 'D'],
  ['E', 'F', 'G', 'H'],
  ['I', 'J', 'K', 'L'],
  ['M', 'N', 'O', 'P'],
  ['R', 'S', 'T', 'U'],
  ['QV', 'W', 'Y', 'XZ'],
];

const label = (key: string) => (key.length === 2 ? `${key[0] ?? ''}/${key[1] ?? ''}` : key);
const isChosen = (key: string) => chosen != null && key.includes(chosen);
</script>

<template>
  <div class="grid grid-cols-4 gap-2" role="group" aria-label="Answer pad">
    <template v-for="row in rows" :key="row.join('')">
      <BaseButton
        v-for="key in row"
        :key="key"
        size="xl"
        :variant="isChosen(key) ? 'primary' : 'secondary'"
        :disabled="disabled"
        :aria-pressed="isChosen(key)"
        class="px-0 font-mono"
        :class="isChosen(key) ? 'disabled:opacity-100' : ''"
        @click="emit('answer', key.charAt(0))"
      >
        {{ label(key) }}
      </BaseButton>
    </template>
  </div>
</template>
