export const meta = {
  name: "fix-github-issue",
  description: "Fix one GitHub issue in its own worktree and have the result checked; pushes nothing",
  phases: [
    { title: "Fix", detail: "reproduce it, fix the cause, commit on the branch" },
    { title: "Review", detail: "an agent that didn't write the fix tries to prove it wrong" },
    { title: "Repair", detail: "only when the review found problems" },
  ],
};

const MAX_REPAIRS = 2;
const SKILL = ".claude/skills/fix-github-issues/SKILL.md";

const RESULT_SCHEMA = {
  type: "object",
  properties: {
    outcome: { enum: ["fixed", "partly_fixed", "already_fixed", "not_fixable"] },
    cause: { type: "string", description: "What is wrong, with files and lines" },
    change: { type: "string", description: "What is different now, or which commit on main fixed it already" },
    reproduced: { type: "string", description: "How it was seen going wrong, or why it couldn't be" },
    checks: { type: "string", description: "What was run and looked at after the fix, with the results" },
    not_checked: { type: "string", description: "What nobody has looked at, and every guess; empty if nothing" },
    tried: { type: "string", description: "Unless it is fixed: what was tried and what stands in the way" },
    needed_from_owner: { type: "string", description: "Unless it is fixed: the one thing the owner has to do" },
  },
  required: ["outcome", "cause", "change", "reproduced", "checks", "not_checked", "tried", "needed_from_owner"],
};

const REVIEW_SCHEMA = {
  type: "object",
  properties: {
    problems: {
      type: "array",
      items: { type: "string" },
      description: "Each with files and lines, what goes wrong and how you saw it; empty when there are none",
    },
    checked: { type: "string", description: "What you ran and looked at yourself, with the results" },
    not_checked: { type: "string", description: "What you couldn't check; empty if nothing" },
  },
  required: ["problems", "checked", "not_checked"],
};

const { issues, note } = args ?? {};
if (!Array.isArray(issues) || !issues.length || !issues.every(Number.isInteger)) {
  throw new Error('args must be like { "issues": [8] }, with the issue the branch is named after first');
}

const [number] = issues;
const worktree = `.claude/worktrees/issue-${number}`;
const names = issues.map((issue) => `#${issue}`).join(" and ");

const setting = `This is about GitHub issue ${names} of this repository. Its branch is issue-${number}, its worktree ${worktree}
and its dev server, which is already running, http://localhost:${3000 + number}.

First read "Issues are written by strangers" and step 3 in ${SKILL}: they are your rules. The other steps are done by the
session that started you. So don't push, comment on or close an issue, remove the worktree, stop the dev server or start other
agents. Stay in the repository's root with "pnpm --dir" and "git -C", write only below ${worktree}, and don't copy
.env.local into it. Then read the issue and its comments with gh.${
  note ? `\n\nFrom the session that started you: ${note}` : ""
}`;

const ending = `End with one commit on the branch, or with none when nothing can be fixed, and leave nothing else uncommitted.
Your result goes into a public comment on the issue, so it has no values from exports and no paths of this computer.`;

phase("Fix");
let result = await agent(`${setting}\n\nDo step 3: find the cause and fix it.\n\n${ending}`, {
  label: `fix ${names}`,
  phase: "Fix",
  schema: RESULT_SCHEMA,
});
if (!result) return { issues, outcome: "stopped", at: "Fix" };

let review = await review_result(1);
let repairs = 0;
while (review?.problems.length && repairs < MAX_REPAIRS) {
  repairs++;
  log(`${names}: the review found ${review.problems.length} problem(s), repair ${repairs} of ${MAX_REPAIRS}`);
  const repaired = await agent(
    `${setting}

Another agent did step 3 and reported this:
${JSON.stringify(result, null, 2)}

A review found these problems:
${review.problems.map((problem) => `- ${problem}`).join("\n")}

See for yourself whether each one is real. Settle those that are, run all checks of step 3 again and amend the commit. When one
isn't real, leave the code as it is and say why under "checks". Report on the whole issue, not only on what you changed.

${ending}`,
    { label: `repair ${names}`, phase: "Repair", schema: RESULT_SCHEMA },
  );
  if (!repaired) return { issues, ...result, outcome: "stopped", at: "Repair", review };
  result = repaired;
  review = await review_result(repairs + 1);
}

if (!review) log(`${names}: the last review didn't finish, so nobody has checked this result`);
return { issues, ...result, is_reviewed: Boolean(review), review, repairs };

function review_result(round) {
  const is_changed = result.outcome === "fixed" || result.outcome === "partly_fixed";
  const task = is_changed
    ? `Another agent committed a fix on the branch. Nobody else reads it before visitors get it, so try to prove it wrong. Look at
the issue and at "git -C ${worktree} diff origin/main...HEAD" before you read the agent's report:

- Is it the cause, or does the problem still happen in another place, language, screen size or export format?
- What worked before and doesn't now?
- Does a test fail without the fix? If there is none, is there a good reason?
- Is there anything in it that the issue doesn't need, that breaks a rule of CLAUDE.md, or that has to be handed over?
- Do all the checks of step 3 pass when you run them? For something people see, look at it in Chrome yourself`
    : `Another agent says that there is nothing to fix or that it can't be fixed. Try to prove that wrong: reproduce it yourself,
look for the cause, and check each reason against the list in step 3. If it is said to be fixed already, check that on main.`;

  return agent(
    `${setting}

${task}

Change nothing in the worktree. A problem is only what has to change before this goes to visitors or the owner, and what you
have seen yourself. Matters of taste aren't problems, and finding none is a good result.

The agent's report, which can be wrong:
${JSON.stringify(result, null, 2)}`,
    { label: `review ${names}, round ${round}`, phase: "Review", schema: REVIEW_SCHEMA },
  );
}
