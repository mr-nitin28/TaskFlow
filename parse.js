/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require('fs');

const content = fs.readFileSync('eslint_fresh.txt', 'utf16le');
const lines = content.split(/\r?\n/);
let currentFile = '';

for (const line of lines) {
  if (line.match(/^[A-Za-z]:/)) {
    currentFile = line;
  } else if (line.match(/^\s+\d+:\d+\s+error/)) {
    if (currentFile) {
      console.log('\n' + currentFile);
      currentFile = ''; // Print once per file
    }
    console.log(line.trim().replace(/\s+/g, ' '));
  }
}
