import { act } from 'react';
import { beforeEach, expect, test } from 'vitest';
import { App } from './App';
import { HOST_ID, mount } from './mount';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

beforeEach(() => {
  document.getElementById(HOST_ID)?.remove();
  document.body.innerHTML = '<form action="login.asp"><input name="feld"></form>';
});

test('zeigt die App in einem eigenen Shadow-DOM-Bereich', () => {
  let shadow!: ShadowRoot;
  act(() => {
    shadow = mount(<App />);
  });
  expect(shadow.querySelector('[role=status]')?.textContent).toContain('HI-Tier neu');
});

test('lässt das Original-HTML unverändert', () => {
  const before = document.body.innerHTML;
  act(() => {
    mount(<App />);
  });
  expect(document.body.innerHTML).toBe(before);
});

test('hängt die App nur einmal ein', () => {
  act(() => {
    mount(<App />);
    mount(<App />);
  });
  expect(document.querySelectorAll(`#${HOST_ID}`)).toHaveLength(1);
});
