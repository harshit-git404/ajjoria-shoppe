/** Browsers only offer `navigator.clipboard` on https or localhost, so fall back to the older way elsewhere. */
export async function copyText(text: string) {
  if (navigator.clipboard) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const field = document.createElement('textarea');
  field.value = text;
  field.readOnly = true;
  field.style.cssText = 'position:fixed;top:0;opacity:0';
  document.body.append(field);
  field.select();
  const copied = document.execCommand('copy');
  field.remove();

  if (!copied) {
    throw new Error('This browser blocked copying.');
  }
}
