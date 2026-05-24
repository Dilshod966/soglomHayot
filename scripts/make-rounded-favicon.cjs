// public/logonew2.png ni o'qib, burchaklari yumaloq SVG favicon yaratadi.
// Natija: public/favicon-rounded.svg
const fs = require('fs');
const path = require('path');

const pngPath = path.join(__dirname, '..', 'public', 'logonew2.png');
const outPath = path.join(__dirname, '..', 'public', 'favicon-rounded.svg');

const b64 = fs.readFileSync(pngPath).toString('base64');
const svg =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
    '<defs>' +
      '<clipPath id="r"><rect width="64" height="64" rx="14" ry="14"/></clipPath>' +
    '</defs>' +
    '<image href="data:image/png;base64,' + b64 + '" ' +
      'width="64" height="64" clip-path="url(#r)" ' +
      'preserveAspectRatio="xMidYMid slice"/>' +
  '</svg>';

fs.writeFileSync(outPath, svg);
console.log('Saqlandi:', outPath, '(' + svg.length + ' belgi)');
