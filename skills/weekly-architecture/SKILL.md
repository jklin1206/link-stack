---
name: weekly-architecture
description: Find the code you kept patching this week and suggest structural fixes, as before and after diagrams.
disable-model-invocation: true
---

# Weekly architecture review

> analyze changes we've been making to the codebase in the past week, identify areas that repeatedly received patches, assess whether the problems have a deeper architectural cause, then propose improvements that can prevent the whole class of problems in a structural way. show me these proposals as before vs after SVG architectural diagrams with big pictures fewer words and let me decide which ones to take

That is the user's request. Read the repositories and change nothing in them. You suggest. The user decides.

## 1. Choose the repositories

Use the ones the user named. Otherwise take the Git repositories directly under `~/code` where the user's own email (`git config --global user.email`) has commits on any local branch in the last 7 days. Filter by author, because forks also carry thousands of upstream commits. Worktrees and clones of one project are one repository: compare `git rev-parse --git-common-dir` and the remote. Leave out demo and test projects.

Take the three with the most commits and name the ones you left out. If none qualify, say so and stop.

## 2. Find the repeated patches

In each repository, read the user's commits of the week with their diffs and count the files and areas they touch. Merged pull requests, reverts and failed checks are evidence too.

A **patch** repairs something that should already have worked. Building a feature in steps also touches a file many times, so judge from the diff, not from the count or the commit message. A **hotspot** is an area with patches for two or more separate problems, or one problem patched twice.

Done when every commit of the week is a patch, feature work or upkeep.

## 3. Find the cause

For each hotspot, read the code as it is now and ask what lets this kind of problem happen: two records of one fact, a rule that every caller must remember, a boundary in the wrong place, a state that should be impossible. Name the cause in one sentence and point to the lines that show it.

Then test it: would removing the cause have prevented each patch? Drop the hotspot if the patches have unrelated causes, or if a small local fix is enough. Say so in one line.

## 4. Draw each proposal

At most three across all repositories. For each, draw one SVG with **before** on the left and **after** on the right: large shapes, a few words per label, and the part that causes the trouble in the only accent color. It must read on a light and a dark background.

Save the files in `~/.link/weekly-architecture/<date>/`. Render each one to PNG and look at it. Fix overlaps and clipped text.

## 5. Show, then stop

One line first: repositories, commits read, hotspots found. Then for each proposal, best return first:

1. A title that says what gets better.
2. The PNG, embedded with its absolute path.
3. **Patches it would have prevented:** commits, linked or by hash.
4. **Cost:** what must change, and what could break.
5. **Done when:** a check that fails today and would pass after.

If nothing has a deeper cause, say that and propose nothing. Ask which ones to take.

## 6. Start the chosen ones

For each proposal the user takes, follow the project's normal way to start work, such as the `link` skill for an app. This review itself ends at the choice.
