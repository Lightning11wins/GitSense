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

use std::collections::HashSet;
use std::path::{Path, PathBuf};

use gitsense_protocol::{Empty, PathParams, Repo, SetHiddenParams};
use serde::{Deserialize, Serialize};

use crate::error::Context;
use crate::{Ctx, Error, Result, git::git};

const MAX_SCAN_DEPTH: usize = 12;

/// The repo list, saved as `repos.json` in the state dir.
pub struct Store {
    file: PathBuf,
    data: StoredRepos,
}

#[derive(Serialize, Deserialize)]
struct StoredRepos {
    scanned: bool,
    /// Dir names the scan never descends into.
    skip_dirs: Vec<String>,
    repos: Vec<StoredRepo>,
}

impl Default for StoredRepos {
    fn default() -> Self {
        let skip_dirs = [
            "node_modules",
            ".cache",
            ".npm",
            ".pnpm-store",
            ".cargo",
            ".rustup",
            ".nvm",
            ".local",
            ".m2",
            ".gradle",
            "target",
            "__pycache__",
            ".venv",
            "venv",
            "snap",
            ".Trash",
        ];
        Self { scanned: false, skip_dirs: skip_dirs.map(String::from).to_vec(), repos: Vec::new() }
    }
}

#[derive(Serialize, Deserialize, Clone)]
struct StoredRepo {
    path: String,
    hidden: bool,
    /// Added by the user, so kept even when a scan doesn't find it.
    manual: bool,
}

impl Store {
    pub fn load(paths: &crate::paths::Paths) -> Self {
        let file = paths.state.join("repos.json");
        let data = match std::fs::read(&file) {
            Ok(bytes) => serde_json::from_slice(&bytes).unwrap_or_else(|e| {
                eprintln!("gitsense-helper: Failed to parse '{}', starting fresh: {e}", file.display());
                StoredRepos::default()
            }),
            Err(_) => StoredRepos::default(),
        };
        Self { file, data }
    }

    fn save(&self) -> Result<()> {
        let dir = self.file.parent().expect("repos.json has a parent dir");
        std::fs::create_dir_all(dir).context(|| format!("Failed to create '{}'", dir.display()))?;
        let tmp = self.file.with_extension("json.tmp");
        let json = serde_json::to_vec_pretty(&self.data).expect("Failed to serialize repos");
        std::fs::write(&tmp, json).context(|| format!("Failed to write '{}'", tmp.display()))?;
        std::fs::rename(&tmp, &self.file).context(|| format!("Failed to write '{}'", self.file.display()))
    }

    /// Repos that still exist, in path order.
    fn repos(&self) -> Vec<Repo> {
        let mut repos: Vec<Repo> = self
            .data
            .repos
            .iter()
            .filter_map(|stored| {
                let info = GitDirs::find(Path::new(&stored.path))?;
                Some(Repo {
                    path: stored.path.clone(),
                    common_dir: info.common_dir.display().to_string(),
                    is_worktree: info.is_worktree,
                    hidden: stored.hidden,
                })
            })
            .collect();
        repos.sort_by(|a, b| a.path.cmp(&b.path));
        repos
    }
}

pub fn list(ctx: &Ctx, _: Empty) -> Result<Vec<Repo>> {
    let scanned = ctx.repos.lock().unwrap().data.scanned;
    if !scanned {
        return scan(ctx, Empty {});
    }
    let repos = ctx.repos.lock().unwrap().repos();
    crate::watch::update(ctx, &repos);
    Ok(repos)
}

pub fn scan(ctx: &Ctx, _: Empty) -> Result<Vec<Repo>> {
    let skip_dirs = ctx.repos.lock().unwrap().data.skip_dirs.clone();
    let found = find_repos(&ctx.paths.home, &skip_dirs);
    let repos = {
        let mut store = ctx.repos.lock().unwrap();
        let old = std::mem::take(&mut store.data.repos);
        let mut merged: Vec<StoredRepo> = old.iter().filter(|r| r.manual).cloned().collect();
        for path in found {
            if merged.iter().any(|r| same_dir(Path::new(&r.path), &path)) {
                continue;
            }
            let path = path.display().to_string();
            let hidden = old.iter().any(|r| r.path == path && r.hidden);
            merged.push(StoredRepo { path, hidden, manual: false });
        }
        store.data.repos = merged;
        store.data.scanned = true;
        store.save()?;
        store.repos()
    };
    crate::watch::update(ctx, &repos);
    Ok(repos)
}

pub fn add(ctx: &Ctx, params: PathParams) -> Result<Repo> {
    let dir = expand_home(&params.path, &ctx.paths.home);
    if !dir.is_absolute() {
        return Err(Error::new(format!("Failed to add repo: '{}' is not an absolute path.", params.path)));
    }
    if !dir.is_dir() {
        return Err(Error::new(format!("Failed to add repo: '{}' is not a dir.", params.path)));
    }
    let out = git(ctx, &dir).args(["rev-parse", "--show-toplevel"]).run()?;
    let top = out.stdout_str()?.trim().to_string();
    // A symlink to the working tree keeps the name the user gave it.
    let mut root = if same_dir(&dir, Path::new(&top)) { dir.display().to_string() } else { top };
    let repos = {
        let mut store = ctx.repos.lock().unwrap();
        match store.data.repos.iter_mut().find(|r| same_dir(Path::new(&r.path), Path::new(&root))) {
            Some(repo) => {
                repo.manual = true;
                repo.hidden = false;
                root = repo.path.clone();
            }
            None => store.data.repos.push(StoredRepo { path: root.clone(), hidden: false, manual: true }),
        }
        store.save()?;
        store.repos()
    };
    crate::watch::update(ctx, &repos);
    repos
        .into_iter()
        .find(|r| r.path == root)
        .ok_or_else(|| Error::new(format!("Failed to add repo: no git dir found at '{root}'.")))
}

pub fn set_hidden(ctx: &Ctx, params: SetHiddenParams) -> Result<Empty> {
    let repos = {
        let mut store = ctx.repos.lock().unwrap();
        let repo = store
            .data
            .repos
            .iter_mut()
            .find(|r| r.path == params.repo)
            .ok_or_else(|| Error::new(format!("Failed to find repo '{}'.", params.repo)))?;
        repo.hidden = params.hidden;
        store.save()?;
        store.repos()
    };
    crate::watch::update(ctx, &repos);
    Ok(Empty {})
}

/// `path` with a leading `~` meaning `home`, without `.` parts or trailing slashes.
fn expand_home(path: &str, home: &Path) -> PathBuf {
    let path = path.trim();
    let expanded = match path.strip_prefix('~') {
        Some(rest) if rest.is_empty() || rest.starts_with('/') => home.join(rest.trim_start_matches('/')),
        _ => PathBuf::from(path),
    };
    expanded.components().collect()
}

/// Whether two paths name the same dir, through symlinks.
fn same_dir(a: &Path, b: &Path) -> bool {
    a == b || matches!((a.canonicalize(), b.canonicalize()), (Ok(a), Ok(b)) if a == b)
}

/// Finds working trees under `root`, including nested ones and ones behind
/// symlinks, in path order. A dir reachable by several paths is found once,
/// preferring a path without symlinks.
fn find_repos(root: &Path, skip_dirs: &[String]) -> Vec<PathBuf> {
    let mut found = Vec::new();
    let mut stack = vec![(root.to_path_buf(), 0)];
    let mut links = Vec::new();
    let mut visited = HashSet::new();
    while let Some((dir, depth)) = stack.pop().or_else(|| links.pop()) {
        let Ok(real) = dir.canonicalize() else { continue };
        if !visited.insert(real) {
            continue;
        }
        let Ok(entries) = std::fs::read_dir(&dir) else { continue };
        let mut is_repo = false;
        for entry in entries.flatten() {
            let name = entry.file_name();
            if name == ".git" {
                is_repo = true;
                continue;
            }
            let Ok(file_type) = entry.file_type() else { continue };
            let skipped = skip_dirs.iter().any(|s| name == s.as_str());
            if skipped || depth >= MAX_SCAN_DEPTH {
                continue;
            }
            if file_type.is_dir() {
                stack.push((entry.path(), depth + 1));
            } else if file_type.is_symlink() && entry.path().is_dir() {
                links.push((entry.path(), depth + 1));
            }
        }
        if is_repo && GitDirs::find(&dir).is_some() {
            found.push(dir);
        }
    }
    found.sort();
    found
}

/// A working tree's git dirs, read from its `.git` entry without running git.
pub struct GitDirs {
    /// This working tree's own git dir (HEAD, index, MERGE_HEAD).
    pub git_dir: PathBuf,
    /// The git dir shared by all worktrees (refs, objects, config).
    pub common_dir: PathBuf,
    pub is_worktree: bool,
}

impl GitDirs {
    pub fn find(work_tree: &Path) -> Option<Self> {
        let dot_git = work_tree.join(".git");
        let meta = std::fs::metadata(&dot_git).ok()?;
        if meta.is_dir() {
            let common_dir = dot_git.canonicalize().unwrap_or_else(|_| dot_git.clone());
            return Some(Self { git_dir: dot_git, common_dir, is_worktree: false });
        }
        let text = std::fs::read_to_string(&dot_git).ok()?;
        let git_dir = work_tree.join(text.strip_prefix("gitdir:")?.trim());
        if !git_dir.is_dir() {
            return None;
        }
        match std::fs::read_to_string(git_dir.join("commondir")) {
            Ok(common) => {
                let common_dir = git_dir.join(common.trim());
                let common_dir = common_dir.canonicalize().unwrap_or(common_dir);
                Some(Self { git_dir, common_dir, is_worktree: true })
            }
            // A submodule: its own git dir, not shared.
            Err(_) => Some(Self { common_dir: git_dir.clone(), git_dir, is_worktree: false }),
        }
    }
}
