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

// The app's bridge to the Tauri core and, through it, the machine's helper.
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { getCurrentWebviewWindow } from "@tauri-apps/api/webviewWindow";
import type { Event, Methods } from "./protocol.gen";

export type Machine = { id: string; label: string; host: string | null };

export type ConnectedInfo = {
  machine: Machine;
  helper_version: string;
  git_version: string;
  home: string;
};

export type WindowEvent = { type: "helper"; event: Event } | { type: "disconnected"; reason: string };

export function listMachines(): Promise<Machine[]> {
  return invoke("list_machines");
}

/** App settings shared by all windows. */
export type Settings = {
  /** Minutes between background fetches of every repo, or 0 for never. */
  auto_fetch_minutes: number;
};

export function getSettings(): Promise<Settings> {
  return invoke("settings");
}

export function setAutoFetchMinutes(minutes: number): Promise<void> {
  return invoke("set_auto_fetch_minutes", { minutes });
}

export function onSettings(handler: (settings: Settings) => void): () => void {
  const unlisten = listen<Settings>("settings", (e) => handler(e.payload));
  return () => void unlisten.then((stop) => stop());
}

export function lastMachine(): Promise<string | null> {
  return invoke("last_machine");
}

export function connect(machineId: string): Promise<ConnectedInfo> {
  return invoke("connect", { machineId });
}

export function newWindow(): Promise<void> {
  return invoke("new_window");
}

/** Text on the system clipboard, including text copied from other programs, or null when it holds no text. */
export function readClipboard(): Promise<string | null> {
  return invoke("read_clipboard");
}

/** Calls a helper method on this window's machine. */
export function call<M extends keyof Methods>(method: M, params: Methods[M]["params"]): Promise<Methods[M]["result"]> {
  return invoke("request", { method, params });
}

export function onWindowEvent(handler: (event: WindowEvent) => void): () => void {
  const unlisten = getCurrentWebviewWindow().listen<WindowEvent>("gitsense", (e) => handler(e.payload));
  return () => void unlisten.then((stop) => stop());
}
