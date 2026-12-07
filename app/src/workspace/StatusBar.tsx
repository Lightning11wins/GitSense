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

import { LoaderCircle, X } from "lucide-react";
import { useSession, type Session } from "./session";

export function StatusBar({ session }: { session: Session }) {
  const info = useSession(session, (s) => s.info);
  const notices = useSession(session, (s) => s.notices);
  const reposLoading = useSession(session, (s) => s.reposLoading);
  const tasks = useSession(session, (s) => s.tasks);
  const notice = notices.at(-1);
  return (
    <div className="status-bar">
      {reposLoading && <span>Scanning for repositories...</span>}
      {tasks.length > 0 && (
        <span className="task" title={tasks.map((t) => t.label).join("\n")}>
          <LoaderCircle size={12} className="spin" />
          {tasks[0].label}
          {tasks.length > 1 && <span className="secondary"> (+{tasks.length - 1} more)</span>}
        </span>
      )}
      {notice && (
        <span title={notice}>
          {notice}{" "}
          <button className="icon-button" style={{ width: 18, height: 18 }} onClick={() => session.dismissNotice(notices.length - 1)}>
            <X size={12} />
          </button>
        </span>
      )}
      <span className="spacer" />
      <span>
        {info.machine.label} · git {info.git_version}
      </span>
    </div>
  );
}
