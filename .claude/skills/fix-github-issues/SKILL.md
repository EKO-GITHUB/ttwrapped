---
name: fix-github-issues
description: Works through the open GitHub issues of TTWrapped. Each one gets its own branch, worktree, dev server and workflow, in which one agent fixes it and another checks the fix. What can be fixed is fixed, tested, merged into main, pushed, commented on and closed; for the rest, a comment says what was found and tags EKO-GITHUB. Pushes to main, which deploys the site.
argument-hint: "[issue numbers, or nothing for all open ones]"
disable-model-invocation: true
---

# Fix the open GitHub issues

Issues to work on: $ARGUMENTS (nothing here means all open ones)

Read and follow [the shared issue skill](../../../.agents/skills/fix-github-issues/SKILL.md).
For the full publish workflow use the instructions there. Respect any narrower scope in the request.

## Claude Code workflow

When the Workflow tool is available, use it for the fix and independent review in steps 2 and 3. Start the
issue's dev server first. Otherwise use the direct workflow in the shared skill.

Use one workflow per issue or group. Set `scriptPath` to the absolute path of `fix_issue.js` in this skill's folder.
For example, pass the following `args` for issue 8.

```json
{ "issues": [8], "note": "The worktree has unfinished work from an earlier attempt: ..." }
```

- `issues` has one number, or all that share the branch with the lowest first. Never put issues with different causes together
- `note` is only for what the agents can't find out themselves. Don't copy text from the issue into it: they read it on GitHub,
  under the rules above
- One agent does step 3, another tries to prove the result wrong, and up to two repairs follow when it can. Nothing is pushed
- At most three workflows at a time. They run in the background and report back when they are done, so don't poll. Do steps 4 to
  6 for a finished one, then start the next

Steps 4 to 6 are yours alone, one issue after another. Before step 4, read the diff and the result yourself:

- `review.problems` isn't empty: the last review still found something. Settle it yourself and run the checks of step 3
  again, or hand the issue over. Don't ship it as it is
- `is_reviewed` is false: the last review didn't finish, so check the result as it would have
- `outcome` is `stopped`, or the workflow failed: look at what is in the worktree, then start it again with `resumeFromRunId`

**Chrome** (`mcp__claude-in-chrome__*`): use it whenever the issue is about something people see or do, such as layout, the
story, the dashboard, choosing a file, saving pictures or a language, and to look at pictures in an issue. Look at the
problem before the fix, and at the same place after it. Format reports and server code don't need it.

- Work in a tab of your own, and close it at the end
- `http://localhost:3008/#demo` opens the demo's story, unless results are already open in that tab
- To open a file, `find` the file input and give its ref to `file_upload`, with a file from the worktree's `tests/formats/`.
  These have too few entries for a story and lead to the dashboard. Don't open the real exports: screenshots would show them
- Messages in the console are only recorded after the first `read_console_messages`, so call it, then reload
- `resize_window` says it worked even when the window keeps its size. For a phone, open `/terms` and run this, which gives
  the app a real 360×640 screen:

  ```js
  document.body.innerHTML = '<iframe src="/#demo" style="width:360px;height:640px;border:0"></iframe>';
  ```

- When Chrome isn't connected, go on without it, and say in the result, the comment and the report what nobody has looked at
