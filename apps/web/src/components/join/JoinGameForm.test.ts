import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import JoinGameForm from './JoinGameForm.vue';

async function fillAndSubmit(gameCode: string, teamName: string) {
  const wrapper = mount(JoinGameForm);
  const [codeInput, nameInput] = wrapper.findAll('input');
  await codeInput?.setValue(gameCode);
  await nameInput?.setValue(teamName);
  await wrapper.find('form').trigger('submit');
  return wrapper;
}

describe('JoinGameForm', () => {
  it('emits a normalized join request for valid input', async () => {
    const wrapper = await fillAndSubmit(' bcdf ', '  Quiz   Rascals ');

    expect(wrapper.emitted('join')).toEqual([[{ gameCode: 'BCDF', teamName: 'Quiz Rascals' }]]);
  });

  it('flags both fields, accessibly, and emits nothing for invalid input', async () => {
    const wrapper = await fillAndSubmit('ABCD', '   ');

    expect(wrapper.emitted('join')).toBeUndefined();
    const inputs = wrapper.findAll('input');
    for (const input of inputs) {
      expect(input.attributes('aria-invalid')).toBe('true');
      const describedBy = input.attributes('aria-describedby') ?? '';
      expect(describedBy).toMatch(/-error/);
    }
    expect(wrapper.findAll('[role="alert"]')).toHaveLength(2);
  });

  it('pre-fills the Game Code from a join link', () => {
    const wrapper = mount(JoinGameForm, { props: { initialGameCode: 'BCDF' } });

    expect(wrapper.find('input').element.value).toBe('BCDF');
  });
});

describe('JoinGameForm server errors', () => {
  it('shows a server error on its field and hides it on the next attempt', async () => {
    const wrapper = mount(JoinGameForm, {
      props: {
        initialGameCode: 'BCDF',
        serverError: {
          field: 'teamName',
          message: 'Another team in this game already has that name.',
        },
      },
    });
    expect(wrapper.text()).toContain('already has that name');

    await wrapper.findAll('input')[1]?.setValue('Brainiacs');
    await wrapper.find('form').trigger('submit');

    expect(wrapper.text()).not.toContain('already has that name');
    expect(wrapper.emitted('join')).toEqual([[{ gameCode: 'BCDF', teamName: 'Brainiacs' }]]);
  });
});
