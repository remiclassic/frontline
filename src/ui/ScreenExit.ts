function afterFade(screen: HTMLElement, done: () => void) {
  const fade = screen.getAnimations?.().find(animation =>
    'transitionProperty' in animation && animation.transitionProperty === 'opacity');
  if (fade) void fade.finished.then(done, done);
  else done();
}

/** Keep layout styles during native close, without holding focus or blocking input. */
export function gameDialog(id: string, reusable = false) {
  const previous = document.getElementById(id);
  if (previous?.matches('dialog:not([open])[data-exiting]')) previous.remove();
  const dialog = document.createElement('dialog');
  dialog.id = id;
  dialog.addEventListener('beforetoggle', event => {
    dialog.toggleAttribute('data-exiting', event.newState === 'closed');
  });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    afterFade(dialog, () => {
      if (dialog.open) return;
      if (reusable) dialog.removeAttribute('data-exiting');
      else dialog.remove();
    });
  });
  return dialog;
}

export function dismissOverlay(overlay: HTMLElement) {
  overlay.inert = true;
  afterFade(overlay, () => overlay.remove());
}

/** Clear reusable panels only if they have not reopened during the fade. */
export function clearAfterExit(screen: HTMLElement, content = screen) {
  afterFade(screen, () => {
    if (screen.hidden || screen.matches('dialog:not([open])')) content.replaceChildren();
  });
}
