import { beforeEach, describe, expect, it, vi } from 'vitest';
import { effectScope, nextTick, ref } from 'vue';
import type { Move } from '@/lib/move.ts';
import { useScene } from './use-scene.ts';

const pending: (() => void)[] = [];
vi.mock('@/lib/move.ts', () => ({
  move: (_kind: Move, change: () => void) => pending.push(change),
  skipMove: vi.fn(),
}));

interface State {
  scene: string | undefined;
  score: number;
}

function setup(moveFor: (from: string | undefined, to: string) => Move | undefined) {
  const state = ref<State>({ scene: 'question', score: 0 });
  const shown = effectScope().run(() =>
    useScene({ source: () => state.value, scene: (s) => s.scene, moveFor }),
  );
  return { state, shown: () => shown?.value };
}

beforeEach(() => {
  pending.length = 0;
});

describe('useScene', () => {
  it('shows changes within a scene at once', async () => {
    const { state, shown } = setup(() => 'forward');
    state.value = { scene: 'question', score: 3 };
    await nextTick();
    expect(shown()?.score).toBe(3);
  });

  it('keeps the old scene until the move is ready, then shows the latest state', async () => {
    const { state, shown } = setup(() => 'reveal');
    state.value = { scene: 'reveal', score: 3 };
    await nextTick();
    expect(shown()?.scene).toBe('question');

    state.value = { scene: 'reveal', score: 6 };
    await nextTick();
    expect(pending).toHaveLength(1);
    pending[0]?.();
    expect(shown()).toEqual({ scene: 'reveal', score: 6 });
  });

  it('makes one move when two new scenes arrive back to back', async () => {
    const { state, shown } = setup(() => 'up');
    state.value = { scene: 'board', score: 6 };
    await nextTick();
    state.value = { scene: 'ended', score: 6 };
    await nextTick();
    expect(shown()?.scene).toBe('question');
    expect(pending).toHaveLength(1);
    pending[0]?.();
    expect(shown()?.scene).toBe('ended');
  });

  it('changes at once when there is no move, even with another on its way', async () => {
    const { state, shown } = setup((_from, to) => (to === 'board' ? 'up' : undefined));
    state.value = { scene: 'board', score: 0 };
    await nextTick();
    state.value = { scene: 'next question', score: 0 };
    await nextTick();
    expect(shown()?.scene).toBe('next question');
    pending[0]?.();
    expect(shown()?.scene).toBe('next question');
  });

  it('keeps the last scene when there is nothing to show', async () => {
    const { state, shown } = setup(() => 'forward');
    state.value = { scene: undefined, score: 0 };
    await nextTick();
    expect(shown()?.scene).toBe('question');
  });
});
