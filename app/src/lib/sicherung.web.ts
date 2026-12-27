export async function teileSicherung(text: string): Promise<void> {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = 'isi-focus.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
export const waehleSicherung = () => new Promise<string | null>((gut, schlecht) => {
  const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.hidden = true; document.body.append(i);
  i.onchange = () => { const f = i.files?.[0]; i.remove(); if (f) f.text().then(gut, schlecht); else gut(null); }; i.oncancel = () => { i.remove(); gut(null); }; i.click();
});
