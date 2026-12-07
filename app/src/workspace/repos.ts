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

/** The repo's path relative to home, or its absolute path when outside home. */
export function repoName(repo: { path: string }, home: string): string {
  if (repo.path === home) return "~";
  const prefix = home.endsWith("/") ? home : `${home}/`;
  return repo.path.startsWith(prefix) ? repo.path.slice(prefix.length) : repo.path;
}

/** The last component of a path. */
export function baseName(path: string): string {
  return path.slice(path.lastIndexOf("/") + 1);
}

/** The dir part of a path, or "" for top-level files. */
export function dirName(path: string): string {
  const i = path.lastIndexOf("/");
  return i < 0 ? "" : path.slice(0, i);
}
