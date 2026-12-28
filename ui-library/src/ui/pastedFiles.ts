/** The files of a paste, or none when the text beside them is what was meant. */
export function pastedFiles(clipboard: DataTransfer): File[] {
  const files = [...clipboard.files];
  // Cells and slides come with a picture of themselves. Then the text is what was meant.
  // A copied file may bring its name as text, and that is still a file.
  const text = clipboard.getData('text/plain').trim();
  const isName = (line: string) => files.some((file) => line.endsWith(file.name));
  return !text || text.split(/[\r\n]+/).every(isName) ? files : [];
}
