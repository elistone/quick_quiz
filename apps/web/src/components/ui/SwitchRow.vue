<script setup lang="ts">
import { Label, SwitchRoot, SwitchThumb } from 'reka-ui';
import { useId, type Component } from 'vue';

const on = defineModel<boolean>({ required: true });
const { label, hint, icon, disabled } = defineProps<{
  label: string;
  hint?: string | undefined;
  icon?: Component | undefined;
  disabled?: boolean;
}>();

const id = useId();
</script>

<template>
  <div class="flex min-h-14 items-center gap-3">
    <component :is="icon" v-if="icon" class="size-6 shrink-0" aria-hidden="true" />
    <Label :for="id" class="flex-1">
      <span class="block font-bold">{{ label }}</span>
      <span v-if="hint" :id="`${id}-hint`" class="block text-sm text-fg-muted">{{ hint }}</span>
    </Label>
    <SwitchRoot
      :id="id"
      v-model="on"
      :aria-label="label"
      :aria-describedby="hint ? `${id}-hint` : undefined"
      :disabled="disabled"
      class="h-8 w-14 shrink-0 rounded-full border-2 border-border-strong p-0.5 disabled:opacity-50 data-[state=checked]:border-accent data-[state=checked]:bg-accent"
    >
      <SwitchThumb
        class="block size-6 rounded-full bg-border-strong transition-transform data-[state=checked]:translate-x-6 data-[state=checked]:bg-accent-fg"
      />
    </SwitchRoot>
  </div>
</template>
