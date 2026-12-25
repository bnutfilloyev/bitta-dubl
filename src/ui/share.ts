/** Opens the share sheet of the device or copies the address. The button says how it went. */
export async function shareFilm(button: HTMLElement) {
  const url = location.origin + location.pathname;
  if ('share' in navigator) {
    try {
      await navigator.share({ title: document.title, url });
      return;
    } catch (error) {
      const changedMind = error instanceof DOMException && error.name === 'AbortError';
      if (changedMind) return;
    }
  }
  const copied = await copy(url);
  button.textContent = copied ? 'Havola nusxalandi' : url.replace('https://', '');
}

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return copyThroughSelection(text);
  }
}

/** Browsers inside Android apps refuse the clipboard API, the old command still works there. */
function copyThroughSelection(text: string) {
  const field = document.createElement('textarea');
  field.value = text;
  field.readOnly = true;
  field.style.cssText = 'position: fixed; top: 0; opacity: 0';
  document.body.append(field);
  field.select();
  // the types mark it as deprecated, but there is nothing else to use here
  const legacy: { execCommand(command: string): boolean } = document;
  const copied = legacy.execCommand('copy');
  field.remove();
  return copied;
}
