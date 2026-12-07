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

import { useState, type ReactNode } from "react";
import "./Dialog.css";

type Props = {
  title: string;
  confirmLabel: string;
  /** Runs the action; the dialog closes when it resolves and shows the error when it rejects. */
  onConfirm: () => Promise<void>;
  onClose: () => void;
  children: ReactNode;
  /** Focuses the confirm button on open; turn off when a child field takes focus. */
  focusConfirm?: boolean;
  /** Why confirming is not possible yet. Disables the confirm button. */
  blocker?: string;
  width?: number;
};

/** A modal asking to confirm an action, with room for options. */
export function ConfirmDialog({ title, confirmLabel, onConfirm, onClose, children, focusConfirm = true, blocker, width = 520 }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  async function confirm() {
    if (busy || blocker) return;
    setBusy(true);
    setError(undefined);
    try {
      await onConfirm();
      onClose();
    } catch (e) {
      setError(String(e));
      setBusy(false);
    }
  }
  return (
    <div
      className="dialog-backdrop"
      onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}
      onKeyDown={(e) => e.key === "Escape" && !busy && onClose()}
    >
      <form
        className="dialog"
        style={{ width }}
        onSubmit={(e) => {
          e.preventDefault();
          confirm();
        }}
      >
        <div className="dialog-title">{title}</div>
        <div className="dialog-body">
          {children}
          {error && <p className="error-text">{error}</p>}
        </div>
        <div className="dialog-buttons">
          <span className="grow" />
          <button type="button" className="button" disabled={busy} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="button primary" disabled={busy || !!blocker} title={blocker} autoFocus={focusConfirm}>
            {confirmLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
