<script setup lang="ts">
import { Primitive } from 'reka-ui';
import { computed } from 'vue';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'md' | 'lg' | 'xl';

const {
  variant = 'primary',
  size = 'md',
  block,
  as = 'button',
  asChild,
  type = 'button',
  disabled,
} = defineProps<{
  variant?: ButtonVariant;
  /** `xl` is for Team answer pads: big, thumb-sized targets. */
  size?: ButtonSize;
  block?: boolean;
  as?: string;
  /** Render the single child (e.g. a RouterLink) with button styling instead of a <button>. */
  asChild?: boolean;
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
}>();

const variantClasses: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-accent-fg hover:bg-accent-hover',
  secondary: 'border border-border bg-surface text-fg hover:bg-surface-sunken',
  ghost: 'text-fg hover:bg-surface-sunken',
  danger: 'bg-danger text-danger-fg hover:opacity-90',
};

const sizeClasses: Record<ButtonSize, string> = {
  md: 'min-h-11 px-4 text-base',
  lg: 'min-h-14 px-6 text-lg',
  xl: 'min-h-20 px-6 text-2xl',
};

const classes = computed(() => [
  'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-colors select-none',
  'disabled:cursor-not-allowed disabled:opacity-50',
  variantClasses[variant],
  sizeClasses[size],
  block ? 'w-full' : '',
]);
</script>

<template>
  <Primitive
    :as="as"
    :as-child="asChild"
    :type="asChild || as !== 'button' ? undefined : type"
    :disabled="asChild || as !== 'button' ? undefined : disabled"
    :class="classes"
  >
    <slot />
  </Primitive>
</template>
