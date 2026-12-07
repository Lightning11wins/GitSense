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

import { X } from "lucide-react";
import { useSession, type CenterTab, type Session } from "./session";
import { DiffView } from "./DiffView";
import { ContentDiff } from "./ContentDiff";
import { PushView } from "./PushView";
import { MergeTool } from "../merge/MergeTool";
import { CompareView } from "../log/CompareView";
import { baseName } from "./repos";
import "./CenterTabs.css";

/** The center editor area: tabs for diffs and pushes. */
export function CenterTabs({ session }: { session: Session }) {
  const tabs = useSession(session, (s) => s.tabs);
  const active = useSession(session, (s) => s.activeTab);
  if (tabs.length === 0) return <div className="center-empty secondary">Double-click a change to see its diff</div>;
  return (
    <>
      <div className="center-tabs">
        {tabs.map((tab) => (
          <div
            key={tab.id}
            className={`center-tab ${tab.id === active ? "active" : ""}`}
            title={tabTitle(tab)}
            onMouseDown={(e) => (e.button === 1 ? session.closeTab(tab.id) : session.activateTab(tab.id))}
          >
            <span>{tabLabel(tab)}</span>
            <button
              className="center-tab-close"
              title="Close"
              onMouseDown={(e) => e.stopPropagation()}
              onClick={() => session.closeTab(tab.id)}
            >
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
      {tabs.map((tab) => (
        <div key={tab.id} className="center-content" hidden={tab.id !== active}>
          {tab.kind === "diff" ? (
            <DiffView session={session} tab={tab} />
          ) : tab.kind === "merge" ? (
            <MergeTool session={session} tab={tab} />
          ) : tab.kind === "compare" ? (
            <CompareView session={session} tab={tab} />
          ) : tab.kind === "content-diff" ? (
            <ContentDiff path={tab.path} left={tab.left} right={tab.right} />
          ) : (
            <PushView session={session} tab={tab} />
          )}
        </div>
      ))}
    </>
  );
}

function tabTitle(tab: CenterTab) {
  if (tab.kind === "diff") return `${tab.repo}/${tab.right.path}`;
  if (tab.kind === "merge") return `Merge ${tab.repo}/${tab.path}`;
  if (tab.kind === "compare") return `${tab.repo}: ${tabLabel(tab)}`;
  if (tab.kind === "content-diff") return tab.title;
  return "Push Commits";
}

function tabLabel(tab: CenterTab) {
  if (tab.kind === "diff") return baseName(tab.right.path);
  if (tab.kind === "merge") return `Merge ${baseName(tab.path)}`;
  if (tab.kind === "content-diff") return baseName(tab.path);
  if (tab.kind === "compare") return tab.head === null ? `${tab.base} vs Working Tree` : `${tab.head} vs ${tab.base}`;
  return "Push";
}
