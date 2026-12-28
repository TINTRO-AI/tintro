import type { MouseEvent } from 'react';

/**
 * Triggers a clean pointer ripple on buttons without mutating React tree state.
 */
export function triggerButtonRipple(event: MouseEvent<HTMLButtonElement>): void {
  if (!event.clientX && !event.clientY) return;
  const button = event.currentTarget;
  const rect = button.getBoundingClientRect();
  const diameter = Math.max(button.clientWidth, button.clientHeight);
  const radius = diameter / 2;

  const existing = button.querySelector('.tintro-ripple');
  if (existing) existing.remove();

  const circle = document.createElement('span');
  circle.className = 'tintro-ripple';
  circle.style.width = `${diameter}px`;
  circle.style.height = `${diameter}px`;
  circle.style.left = `${event.clientX - rect.left - radius}px`;
  circle.style.top = `${event.clientY - rect.top - radius}px`;

  button.appendChild(circle);
  circle.addEventListener('animationend', () => circle.remove(), { once: true });
}
