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

//! Messages between the GitSense app and `gitsense-helper`.
//!
//! The app writes one JSON [`Request`] per line to the helper's stdin. The
//! helper writes one JSON [`HelperMessage`] per line to its stdout: responses
//! to requests, matched by `id`, and unsolicited events.

use serde::de::DeserializeOwned;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use ts_rs::TS;

mod methods;
mod patches;
pub mod ts;

pub use methods::*;
pub use patches::*;

/// A protocol method: its wire name and its parameter and result types.
pub trait Method {
    const NAME: &'static str;
    type Params: Serialize + DeserializeOwned + TS + 'static;
    type Result: Serialize + DeserializeOwned + TS + 'static;
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct Request {
    pub id: u64,
    pub method: String,
    #[serde(default)]
    pub params: Value,
}

#[derive(Serialize, Deserialize, Debug, Clone, TS)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum HelperMessage {
    Response {
        id: u64,
        #[ts(type = "unknown")]
        result: Value,
    },
    Error {
        id: u64,
        message: String,
    },
    Event {
        event: Event,
    },
}

#[derive(Serialize, Deserialize, Debug, Clone, PartialEq, TS)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum Event {
    /// First message from a started helper.
    Ready { helper_version: String, git_version: String, home: String },
    /// Something in the repo's working tree or git dir changed.
    RepoChanged { repo: String },
    /// A git command the helper ran, for the Git Console.
    GitCommand(GitCommandLog),
    /// Output from a long-running request, such as fetch or push.
    Progress { request_id: u64, text: String },
    /// Something the user should know about that is not tied to a request.
    Notice { text: String },
}

#[derive(Serialize, Deserialize, Debug, Clone, PartialEq, TS)]
pub struct GitCommandLog {
    pub repo: String,
    pub args: Vec<String>,
    pub exit_code: Option<i32>,
    pub duration_ms: u64,
    /// Combined stderr, plus stdout for commands that change the repo. Truncated.
    pub output: String,
}
