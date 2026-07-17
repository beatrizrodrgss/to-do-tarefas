const fs = require('fs');
let html = fs.readFileSync('index.html', 'utf8');

const cssMatch = html.match(/<style>\n([\s\S]*?)\n<\/style>/);
if(cssMatch) {
  fs.writeFileSync('styles.css', cssMatch[1]);
  html = html.replace(cssMatch[0], '<link rel="stylesheet" href="styles.css">');
}

const jsMatch = html.match(/<script>\n([\s\S]*?)\n<\/script>/);
if(jsMatch) {
  fs.writeFileSync('app.js', jsMatch[1]);
  html = html.replace(jsMatch[0], '<script src="app.js"></script>');
}

fs.writeFileSync('index.html', html);
console.log('Split successful');
