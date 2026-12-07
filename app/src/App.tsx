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

import { useEffect, useState } from "react";
import { connect, type ConnectedInfo } from "./api";
import { Welcome } from "./Welcome";
import { Workspace } from "./workspace/Workspace";
import { Session } from "./workspace/session";

type State =
  | { kind: "picking"; error?: string }
  | { kind: "connecting"; machineId: string }
  | { kind: "connected"; info: ConnectedInfo; session: Session };

export function App() {
  const [state, setState] = useState<State>({ kind: "picking" });

  async function open(machineId: string) {
    setState({ kind: "connecting", machineId });
    try {
      const info = await connect(machineId);
      setState({ kind: "connected", info, session: new Session(info, () => connect(machineId)) });
    } catch (e) {
      setState({ kind: "picking", error: String(e) });
    }
  }

  useEffect(() => {
    if (state.kind === "connected") {
      state.session.start();
      return () => state.session.dispose();
    }
  }, [state]);

  if (state.kind === "connected") {
    return <Workspace session={state.session} />;
  }
  return (
    <Welcome
      connectingId={state.kind === "connecting" ? state.machineId : undefined}
      error={state.kind === "picking" ? state.error : undefined}
      onOpen={open}
    />
  );
}
