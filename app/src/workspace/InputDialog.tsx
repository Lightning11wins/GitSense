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
import { ConfirmDialog } from "./ConfirmDialog";

type Props = {
  title: string;
  label: string;
  initial?: string;
  confirmLabel: string;
  /** Runs the action with the trimmed text; rejections show in the dialog. */
  onConfirm: (text: string) => Promise<void>;
  onClose: () => void;
  /** Extra options below the field. */
  children?: ReactNode;
};

/** A modal asking for one line of text, such as a branch name. */
export function InputDialog({ title, label, initial = "", confirmLabel, onConfirm, onClose, children }: Props) {
  const [text, setText] = useState(initial);
  return (
    <ConfirmDialog
      title={title}
      confirmLabel={confirmLabel}
      focusConfirm={false}
      blocker={text.trim() ? undefined : `Enter a ${label.toLowerCase()}`}
      onConfirm={() => onConfirm(text.trim())}
      onClose={onClose}
    >
      <label className="field">
        <span>{label}:</span>
        <input autoFocus value={text} onChange={(e) => setText(e.target.value)} onFocus={(e) => e.target.select()} />
      </label>
      {children}
    </ConfirmDialog>
  );
}
