<script setup lang="ts">
import { Primitive } from 'reka-ui';
import { computed } from 'vue';

export type ButtonVariant =
  'primary' | 'secondary' | 'ghost' | 'danger' | 'highlight' | 'stage' | 'key' | 'tile';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'key' | 'xl';

const {
  variant = 'primary',
  size = 'md',
  block,
  as = 'button',
  asChild,
  type = 'button',
  disabled,
} = defineProps<{
  /** `tile` takes its fill from the caller, such as an option's hue. */
  variant?: ButtonVariant;
  /** `key` and `xl` are for Team answer pads: big, thumb-sized targets. */
  size?: ButtonSize;
  block?: boolean;
  as?: string;
  /** Render the single child (e.g. a RouterLink) with button styling instead of a <button>. */
  asChild?: boolean;
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
}>();

const variantClasses: Record<ButtonVariant, string> = {
  primary: 'chunky bg-accent text-accent-fg hover:bg-accent-hover',
  secondary: 'chunky border-2 border-border bg-surface text-fg hover:bg-surface-sunken',
  ghost: 'text-fg transition-[background-color,transform] active:scale-95 hover:bg-surface-sunken',
  danger: 'chunky bg-danger text-danger-fg hover:opacity-90',
  highlight: 'chunky bg-highlight text-on-highlight',
  stage: 'border-2 border-border-strong text-stage-fg transition-transform active:scale-98',
  key: 'chunky bg-key text-fg',
  tile: 'chunky text-on-hue',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'min-h-9 px-2 text-sm',
  md: 'min-h-11 px-4 text-base',
  lg: 'min-h-14 px-6 text-lg',
  key: 'min-h-[clamp(3.25rem,8.5dvh,5rem)] text-2xl',
  xl: 'min-h-18 px-5 text-2xl',
};

const classes = computed(() => [
  'inline-flex items-center justify-center gap-2 rounded-2xl font-display font-bold select-none',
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
