// A short script that converts each page into an embeddable page
// It makes the page ignore external styling
// requires the images to be hosted elsewhere

const fs = require("fs");
const path = require("path");

const BASE_URL = "https://my-exotic-fruit.myexoticfruit.workers.dev/";
const SRC_DIR = "build";

fs.rmSync("embed-build", { recursive: true, force: true })

function embedAllFiles(dir) {
  for (const file of fs.readdirSync(dir)) {
    const filePath = path.join(dir, file);

    if (fs.statSync(filePath).isDirectory()) {
      embedAllFiles(filePath)
    } else {
      stripFile(filePath);
    }
  }
}

function stripFile(filePath) {
  if (path.basename(filePath) !== "index.html") return;

  let content = fs.readFileSync(filePath).toString();

  // matches src="name/" but not src="any:" 
  // if there is a : before the first / its likely a link alr
  content = content.replaceAll(/src\s*=\s*"([^":]*)"/g, (match, captured) => {
    return match.replace(captured, fixLocalLink(captured, filePath))
  });

  // ditto but for href
  content = content.replaceAll(/href\s*=\s*"([^":]*)"/g, (match, captured) => {
    return match.replace(captured, fixLocalLink(captured, filePath))
  });

  const output = filePath.replace(SRC_DIR, "embed-build");
  fs.mkdirSync(path.dirname(output), { recursive: true })
  fs.writeFileSync(output, content.split("<body>")[1].split("</body>")[0]);
}

// outputs all the css as a single file, assumes that no 2 css files cause any conflicts
function compileCss(dir) {
  let css = "";
  for (const file of fs.readdirSync(dir)) {
    const filePath = path.join(dir, file);

    if (fs.statSync(filePath).isDirectory()) {
      throw "Style folder contains directory, sorry, we wont let this slide...";
    } else {
      let content = fs.readFileSync(filePath).toString();

      content = content.replaceAll(/url\s*\(\s*"([^":]*)"\)/g, (match, captured) => {
        return match.replace(captured, fixLocalLink(captured, filePath))
      });

      css += `\n${content}`;
    }
  }
  fs.writeFileSync("embed-build/compiled.css", css);
  fs.writeFileSync("embed-build/compiled-css.html", `<style>\n${css}\n</style>`);
}

// local link will be in the form "../images/logo.jpg"
// file will be in the form "SRC_DIR/about-us/x/y/index.html"
// we only care about the path, eg. "about-us/x/y"
// if a ref has a "../" then we make the link "about-us/x"
// we can then append the localLink after, making it "about-us/x/images/logo.jpg"
function fixLocalLink(localLink, file) {
  if (!localLink) return "";
  if (localLink.startsWith("#")) return localLink;

  const pagePath = path.dirname(path.relative(SRC_DIR, file));
  const resolvedPath = path.posix.normalize(path.posix.join(pagePath, localLink));

  return new URL(resolvedPath, BASE_URL).href;
}

embedAllFiles(`./${SRC_DIR}`);
compileCss(`./${SRC_DIR}/style/`);