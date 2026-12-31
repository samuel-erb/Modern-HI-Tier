import { act } from 'react';
import { beforeEach, expect, test } from 'vitest';
import { HOST_ID, mount } from './mount';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

beforeEach(() => {
  document.getElementById(HOST_ID)?.remove();
  document.body.innerHTML = '<form action="login.asp"><input name="field"></form>';
});

test('renders the app in its own shadow DOM', () => {
  let shadow!: ShadowRoot;
  act(() => {
    shadow = mount(<p role="status">HI-Tier neu</p>);
  });
  expect(shadow.querySelector('[role=status]')?.textContent).toContain('HI-Tier neu');
});

test('leaves the original HTML unchanged', () => {
  const before = document.body.innerHTML;
  act(() => {
    mount(<p role="status">HI-Tier neu</p>);
  });
  expect(document.body.innerHTML).toBe(before);
});

test('mounts the app only once', () => {
  act(() => {
    mount(<p role="status">HI-Tier neu</p>);
    mount(<p role="status">HI-Tier neu</p>);
  });
  expect(document.querySelectorAll(`#${HOST_ID}`)).toHaveLength(1);
});
