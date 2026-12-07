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

import { useState } from "react";
import { setAutoFetchMinutes, type Settings } from "../api";
import { ConfirmDialog } from "./ConfirmDialog";

/** App settings shared by every window. */
export function SettingsDialog({ settings, onClose }: { settings: Settings; onClose: () => void }) {
  const [autoFetch, setAutoFetch] = useState(settings.auto_fetch_minutes > 0);
  const [minutes, setMinutes] = useState(String(settings.auto_fetch_minutes || 5));
  const valid = /^\d+$/.test(minutes) && Number(minutes) >= 1;
  return (
    <ConfirmDialog
      title="Settings"
      confirmLabel="Save"
      blocker={autoFetch && !valid ? "Enter a whole number of minutes" : undefined}
      onConfirm={() => setAutoFetchMinutes(autoFetch ? Number(minutes) : 0)}
      onClose={onClose}
    >
      <label>
        <input type="checkbox" checked={autoFetch} onChange={(e) => setAutoFetch(e.target.checked)} />
        Fetch all repositories in the background every
        <input
          className="minutes"
          value={minutes}
          disabled={!autoFetch}
          onChange={(e) => setMinutes(e.target.value)}
        />
        minutes
      </label>
    </ConfirmDialog>
  );
}
