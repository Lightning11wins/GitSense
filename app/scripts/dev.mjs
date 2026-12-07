// GitSense, a lightweight desktop Git client for local and SSH repos.
// Copyright (C) 2026  LightSys Technology Services, Inc.
//
// This program is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// This program is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with this program.  If not, see <https://www.gnu.org/licenses/>.

// Runs `tauri dev` on a free port with state kept in this checkout's .dev dir,
// so several worktrees can run the app at once.
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const appDir = dirname(dirname(fileURLToPath(import.meta.url)));
const devDir = join(appDir, "..", ".dev");

function freePort() {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

const port = await freePort();
const env = {
  ...process.env,
  GITSENSE_HOME: process.env.GITSENSE_HOME ?? join(devDir, "gitsense"),
  GITSENSE_CONFIG_DIR: process.env.GITSENSE_CONFIG_DIR ?? join(devDir, "config"),
};
mkdirSync(env.GITSENSE_CONFIG_DIR, { recursive: true });
const config = {
  build: {
    devUrl: `http://127.0.0.1:${port}`,
    beforeDevCommand: `pnpm vite --port ${port} --strictPort`,
  },
};
const child = spawn("pnpm", ["tauri", "dev", "--config", JSON.stringify(config), ...process.argv.slice(2)], {
  cwd: appDir,
  env,
  stdio: "inherit",
});
child.on("exit", (code) => process.exit(code ?? 1));
