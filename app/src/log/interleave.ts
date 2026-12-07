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

import type { LogCommit } from "../protocol.gen";

/** One repo's loaded commits. `complete` means none are left to load. */
export type RepoLog = { repo: string; commits: readonly LogCommit[]; complete: boolean };

export type LogRow = { repo: string; commit: LogCommit };

/**
 * Interleaves repos' commits newest first by commit date, keeping each repo's own order. Stops where an incomplete
 * repo runs out of loaded commits, since its next one could be newer than the rest; `blocked` names that repo.
 */
export function interleave(logs: readonly RepoLog[]): { rows: LogRow[]; blocked?: string } {
  const next = logs.map(() => 0);
  const rows: LogRow[] = [];
  for (;;) {
    const blocked = logs.find((log, i) => !log.complete && next[i] === log.commits.length);
    if (blocked) return { rows, blocked: blocked.repo };
    let pick = -1;
    logs.forEach((log, i) => {
      if (next[i] === log.commits.length) return;
      if (pick < 0 || log.commits[next[i]].commit_time > logs[pick].commits[next[pick]].commit_time) pick = i;
    });
    if (pick < 0) return { rows };
    rows.push({ repo: logs[pick].repo, commit: logs[pick].commits[next[pick]++] });
  }
}
