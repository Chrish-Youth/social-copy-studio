const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { spawnSync } = require("child_process");

const root = path.resolve(__dirname, "..");
const ignoredDirectories = new Set([".git", "node_modules", "miniprogram_npm"]);
const files = walk(root);

checkJavaScript();
checkJson();
checkWxml();
checkWxss();
checkCloudPackages();
checkAiGenerateConfig();
checkPublicConfig();
checkSecrets();

console.log(`Repository validation passed (${files.length} files scanned)`);

function walk(directory) {
  const output = [];

  fs.readdirSync(directory, { withFileTypes: true }).forEach((entry) => {
    if (entry.isDirectory() && ignoredDirectories.has(entry.name)) {
      return;
    }

    const fullPath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      output.push(...walk(fullPath));
    } else {
      output.push(fullPath);
    }
  });

  return output;
}

function checkJavaScript() {
  files.filter((file) => file.endsWith(".js")).forEach((file) => {
    try {
      new vm.Script(fs.readFileSync(file, "utf8"), { filename: relative(file) });
    } catch (error) {
      throw new Error(`Invalid JavaScript: ${relative(file)}\n${error.message}`);
    }
    // Script parsing permits duplicate function declarations. Mini Program
    // compilation rejects them; module parsing catches the same name collision.
    if (file === path.join(root, "app.js") || file.startsWith(path.join(root, "pages") + path.sep)) {
      const check = spawnSync(process.execPath, ["--input-type=module", "--check"], {
        input: fs.readFileSync(file, "utf8"),
        encoding: "utf8",
        windowsHide: true
      });
      assert(check.status === 0, `Mini Program syntax error: ${relative(file)}\n${check.error || check.stderr}`);
    }
  });
}

function checkJson() {
  files.filter((file) => file.endsWith(".json")).forEach((file) => {
    try {
      JSON.parse(fs.readFileSync(file, "utf8"));
    } catch (error) {
      throw new Error(`Invalid JSON: ${relative(file)}\n${error.message}`);
    }
  });
}

function checkWxml() {
  files.filter((file) => file.endsWith(".wxml")).forEach((file) => {
    const source = fs.readFileSync(file, "utf8");
    const stack = [];

    for (const match of source.matchAll(/<(\/)?([a-zA-Z][\w-]*)([^>]*)>/g)) {
      const closing = Boolean(match[1]);
      const tag = match[2];
      const selfClosing = /\/\s*$/.test(match[3]);

      if (closing) {
        const open = stack.pop();
        assert(open === tag, `Mismatched WXML tag in ${relative(file)}: ${open}/${tag}`);
      } else if (!selfClosing) {
        stack.push(tag);
      }
    }

    assert(stack.length === 0, `Unclosed WXML tags in ${relative(file)}: ${stack.join(", ")}`);

    const pageScript = file.replace(/\.wxml$/, ".js");

    if (fs.existsSync(pageScript)) {
      const script = fs.readFileSync(pageScript, "utf8");
      const events = Array.from(source.matchAll(
        /(?:bind|catch)(?:tap|input|change|confirm|longpress|error|load|touchmove)="([^"]+)"/g
      )).map((match) => match[1]);

      Array.from(new Set(events)).forEach((handler) => {
        assert(
          script.includes(`\n  ${handler}: function (`),
          `Missing WXML event handler ${handler} in ${relative(pageScript)}`
        );
      });
    }
  });
}

function checkWxss() {
  files.filter((file) => file.endsWith(".wxss")).forEach((file) => {
    const source = fs.readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    let balance = 0;

    for (const character of source) {
      if (character === "{") balance += 1;
      if (character === "}") balance -= 1;
      assert(balance >= 0, `Unexpected closing brace in ${relative(file)}`);
    }

    assert(balance === 0, `Unbalanced WXSS braces in ${relative(file)}`);
  });
}

function checkCloudPackages() {
  files.filter((file) => /cloudfunctions[\\/][^\\/]+[\\/]package\.json$/.test(file)).forEach((file) => {
    const packageJson = JSON.parse(fs.readFileSync(file, "utf8"));
    const sdkVersion = packageJson.dependencies && packageJson.dependencies["wx-server-sdk"];

    assert(/^[a-z0-9][a-z0-9._-]*$/.test(packageJson.name), `Invalid npm name in ${relative(file)}`);
    assert(sdkVersion === "4.0.2", `wx-server-sdk must be pinned to 4.0.2 in ${relative(file)}`);
  });
}

function checkAiGenerateConfig() {
  const configPath = path.join(root, "cloudfunctions", "AiGenerate", "config.json");
  const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
  const openapi = config.permissions && config.permissions.openapi;

  assert(config.timeout === 60, "AiGenerate cloud timeout must be 60 seconds");
  assert(
    Array.isArray(openapi) && openapi.includes("security.msgSecCheck"),
    "AiGenerate must declare security.msgSecCheck permission"
  );
}

function checkPublicConfig() {
  const projectConfig = JSON.parse(fs.readFileSync(path.join(root, "project.config.json"), "utf8"));
  assert(projectConfig.appid === "touristappid", "Public project.config.json must not contain a personal AppID");
}

function checkSecrets() {
  const textExtensions = new Set([
    ".js", ".json", ".md", ".wxml", ".wxss", ".yml", ".yaml", ".example", ".gitignore", ".editorconfig"
  ]);
  const secretPattern = /sk-[a-zA-Z0-9_-]{16,}/g;

  files.forEach((file) => {
    if (!textExtensions.has(path.extname(file)) || path.basename(file) === "project.private.config.json") {
      return;
    }

    const source = fs.readFileSync(file, "utf8");
    assert(!secretPattern.test(source), `Possible API key found in ${relative(file)}`);
    secretPattern.lastIndex = 0;
  });
}

function relative(file) {
  return path.relative(root, file).replace(/\\/g, "/");
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}
