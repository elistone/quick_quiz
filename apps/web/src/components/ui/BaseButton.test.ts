import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import BaseButton from './BaseButton.vue';

describe('BaseButton', () => {
  it('is a non-submitting button by default, so it never submits a form by accident', () => {
    const wrapper = mount(BaseButton, { slots: { default: 'Go' } });

    expect((wrapper.element as HTMLElement).tagName).toBe('BUTTON');
    expect(wrapper.attributes('type')).toBe('button');
  });

  it('styles its child instead of wrapping it when asChild is set', () => {
    const wrapper = mount(BaseButton, {
      props: { asChild: true },
      slots: { default: '<a href="/join">Join</a>' },
    });

    expect((wrapper.element as HTMLElement).tagName).toBe('A');
    expect(wrapper.attributes('type')).toBeUndefined();
    expect(wrapper.classes()).toContain('bg-accent');
  });
});
