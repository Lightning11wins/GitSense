#!/usr/bin/env bash
# GitSense, a lightweight desktop Git client for local and SSH repos.
# Copyright (C) 2026  LightSys Technology Services, Inc.
#
# This program is free software: you can redistribute it and/or modify
# it under the terms of the GNU General Public License as published by
# the Free Software Foundation, either version 3 of the License, or
# (at your option) any later version.
#
# This program is distributed in the hope that it will be useful,
# but WITHOUT ANY WARRANTY; without even the implied warranty of
# MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
# GNU General Public License for more details.
#
# You should have received a copy of the GNU General Public License
# along with this program.  If not, see <https://www.gnu.org/licenses/>.

# Builds this checkout's .deb and installs it, so GitSense runs this code from its
# next launch. Installing asks for an admin password through pkexec.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BUNDLE="$ROOT/target/release/bundle/deb"

cd "$ROOT/app"
pnpm install --frozen-lockfile
rm -rf "$BUNDLE"
pnpm build --bundles deb

debs=("$BUNDLE"/*.deb)
if [ "${#debs[@]}" -ne 1 ] || [ ! -f "${debs[0]}" ]; then
    echo "Failed to find exactly one .deb in $BUNDLE: ${debs[*]}" >&2
    exit 1
fi
pkexec dpkg -i "${debs[0]}"
