import { mount, type VueWrapper } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import JoinGameForm from './JoinGameForm.vue';

const input = (wrapper: VueWrapper) => wrapper.get('input');
const label = (wrapper: VueWrapper) => wrapper.get('label').text();

function expectFlagged(wrapper: VueWrapper) {
  expect(input(wrapper).attributes('aria-invalid')).toBe('true');
  const error = wrapper.get('[role="alert"]');
  expect(input(wrapper).attributes('aria-describedby')).toBe(error.attributes('id'));
}

describe('JoinGameForm', () => {
  it('takes the Game Code, then the Team name, and emits both tidied', async () => {
    const wrapper = mount(JoinGameForm);
    expect(label(wrapper)).toBe('Game Code');
    await input(wrapper).setValue(' bcdf ');

    expect(label(wrapper)).toBe('Team name');
    await input(wrapper).setValue('  Quiz   Rascals ');
    await wrapper.get('form').trigger('submit');

    expect(wrapper.emitted('join')).toEqual([[{ gameCode: 'BCDF', teamName: 'Quiz Rascals' }]]);
  });

  it('takes the Game Code from its own keypad, with delete', async () => {
    const wrapper = mount(JoinGameForm);
    const key = (name: string) =>
      wrapper
        .findAll('button')
        .find((b) => b.text() === name || b.attributes('aria-label') === name);
    for (const letter of ['B', 'C', 'Z']) await key(letter)?.trigger('click');
    await key('Delete last letter')?.trigger('click');
    expect(input(wrapper).element.value).toBe('BC');
    await key('D')?.trigger('click');
    await key('F')?.trigger('click');

    expect(label(wrapper)).toBe('Team name');
  });

  it('flags a code no Game can have, and stays on it', async () => {
    const wrapper = mount(JoinGameForm);
    await input(wrapper).setValue('ABCD');

    expect(label(wrapper)).toBe('Game Code');
    expectFlagged(wrapper);
  });

  it('flags an empty Team name and emits nothing', async () => {
    const wrapper = mount(JoinGameForm, { props: { initialGameCode: 'BCDF' } });
    await input(wrapper).setValue('   ');
    await wrapper.get('form').trigger('submit');

    expectFlagged(wrapper);
    expect(wrapper.emitted('join')).toBeUndefined();
  });

  it('goes straight to the Team name from a join link, but not from a broken one', () => {
    expect(label(mount(JoinGameForm, { props: { initialGameCode: 'bcdf' } }))).toBe('Team name');
    expect(label(mount(JoinGameForm, { props: { initialGameCode: 'nope!' } }))).toBe('Game Code');
  });
});

describe('JoinGameForm server errors', () => {
  it('shows a name error on the Team name and hides it once edited', async () => {
    const wrapper = mount(JoinGameForm, { props: { initialGameCode: 'BCDF' } });
    await wrapper.setProps({
      serverError: { field: 'teamName', message: 'Another team already has that name.' },
    });
    expectFlagged(wrapper);

    await input(wrapper).setValue('Brainiacs');
    expect(wrapper.find('[role="alert"]').exists()).toBe(false);
  });

  it('goes back to the Game Code when that was the problem, keeping the Team name', async () => {
    const wrapper = mount(JoinGameForm, { props: { initialGameCode: 'BCDF' } });
    await input(wrapper).setValue('Brainiacs');
    await wrapper.setProps({
      serverError: { field: 'gameCode', message: 'No game with that code is running.' },
    });
    expect(label(wrapper)).toBe('Game Code');
    expect(wrapper.text()).toContain('No game with that code');

    await input(wrapper).setValue('GHJK');
    expect(input(wrapper).element.value).toBe('Brainiacs');
  });
});
