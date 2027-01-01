#!/usr/bin/env node
// An MCP server. Three of its tools share one card page. The host reads the card page right after the tool
// returns and saves it with the thread, so the page carries its own pictures and video.
import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdtemp, readFile, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { extname, isAbsolute, join } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { ensureHelper, logFile, ORIGIN as LIVE, saveCard as saveLive, savedCards } from "./live.mjs";
import { forCard, runSavedCheck } from "./saved-check.mjs";
import { loadCheck, markUsed, ReviewError, saveCheck } from "./second-check.mjs";

const run = promisify(execFile);
const CARD_URI = "ui://link-review/card.html";
const CARD_MIME = "text/html;profile=mcp-app";
// T3 Code refuses a page over 5 MiB. Base64 adds a third.
const MAX_MEDIA_BYTES = 3.6 * 1024 * 1024;
const IMAGES = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif" };
const VIDEOS = { ".mp4": "video/mp4", ".webm": "video/webm", ".mov": "video/quicktime" };

const text = (maxLength, description) => ({ type: "string", minLength: 1, maxLength, ...(description && { description }) });
const START = {
  type: "object",
  required: ["folder", "command"],
  additionalProperties: false,
  description: "How to start the app. It runs later without you, so it must work alone.",
  properties: {
    folder: { type: "string", description: "Absolute path where the command runs. Not in a temporary folder, because a restart of the Mac deletes those." },
    command: text(1000, "One shell command that stays in the foreground and starts everything the app needs, with test data only. The app must listen on $PORT, for example: npx vite --host 127.0.0.1 --port $PORT --strictPort. Put no secrets in it, open no browser, and do no installs, resets or other one-time steps."),
  },
};
const REVIEW_TOOL = {
  name: "submit_for_review",
  title: "Submit for review",
  description:
    "Show the user finished work with its proof, as a review card in the thread. The user looks at this card and does not read it. It opens on your recording, which plays by itself, then your pictures. Everything else is folded away, also what failed: the card only counts it. So let the recording and pictures say it: record yourself using the change from start to end, at a pace the user can follow, and write no explanation. Call it once, last, in every turn that finishes a change the user can see or use. Before the call, write to the user everything they must read, such as an explanation they asked for: the turn ends when the card appears, so text you have not written by then is lost. Finish other work, such as cleanup, before it too. A small follow-up change counts. Verify it yourself first, so the user is needed only at the end. Run the app in the T3 Code browser (preview_open) and use the change as the user would, with real clicks and typing. Then try what is likely to break it: empty, long or wrong input, repeated clicks, a narrow window, the features next to it. Read the request again and look for missing parts. Fix what fails. When what you changed runs in a browser, also call run_saved_check: it runs the check that belongs to this project, or tells you how to write the first one. After a later edit, repeat each check that it could affect; the others still count. Do not hand over a problem you can fix, also an older one in the part you changed: use failed only for one you cannot, and write what failed and what you need from the user before the call. Unless the change is small, another agent must test the work before this call, and this tool refuses the card without its report. This is the user's standing request for those agents: TEST.md of the link skill says how to brief them. Have each one call report_second_check, wait for it, fix what it finds, and pass its checkId in testers. For UI, this is the user's standing request for browser work: with your browser tools, save a screenshot of the screen before you edit it, then the same screen in the same state after, and record yourself using anything the user clicks or types in. The user wants to use the app itself, not only see pictures of it. So give start, the command that runs the finished app with test data, and give each picture the url of its screen. This tool runs the app, checks that every screen answers, and starts it again whenever the user looks, also after your turn. Let the app be framed on localhost, build it first, and keep its folder until the user answers. Give not_live only when no command can run it alone. Stop everything you started before you submit, your own copy of the app too. If you cannot run the app, submit the checks alone and list the look as not_tested. List only checks you ran, and say what you did not test. Never call it for questions, plans or work with nothing to see or try.",
  inputSchema: {
    type: "object",
    required: ["title", "size", "used", "checks"],
    additionalProperties: false,
    properties: {
      title: text(60, "What the user can do now, in a few words."),
      size: { enum: ["small", "normal", "risky"], description: "small: one sensible result, and nothing outside it can break, such as new wording or a small follow-up. Needs no tester, and the card says so. risky: it reaches saved data, sign-in or permissions, money, another system, or code that several features share. Needs two testers and a code review. normal: everything else, each new feature included. Needs one tester. When you are not sure, take the larger one." },
      used: text(300, "What the design is based on: the skills, reference screens and library parts you really used, and what each changed. Then any that fit but you skipped, with the reason. Write exactly \"no UI\" when nothing on screen changed."),
      replaces: text(120, "Only when an earlier card in this thread showed this same work and this one takes its place: that card's exact title. The old card then closes. Never name a card for other work."),
      summary: text(200, "Leave out. It is folded away, so never put in it what the user must know or do."),
      shots: {
        type: "array",
        maxItems: 6,
        description: "Absolute PNG, JPEG, GIF or WebP paths. Omit before for a new screen.",
        items: {
          type: "object",
          required: ["after"],
          additionalProperties: false,
          properties: {
            label: text(24, "One to three words."),
            before: { type: "string" },
            after: { type: "string" },
            url: { type: "string", description: "Where this screen is in the running app: its localhost address, as you tested it. The card replaces the port." },
          },
        },
      },
      start: { ...START, description: `${START.description} The user opens the screens that have a url in this app, live, with a switcher.` },
      not_live: text(120, "Only when a picture has no url: why its screen cannot open live, in plain words. The user reads it."),
      recording: { type: "string", description: "Absolute MP4, WebM or MOV path. Keep it under a minute." },
      checks: {
        type: "array",
        minItems: 1,
        maxItems: 12,
        items: {
          type: "object",
          required: ["label", "result"],
          additionalProperties: false,
          properties: { label: text(60, "A few plain words, clear alone."), result: { enum: ["passed", "failed", "not_tested"] }, detail: text(120, "Only for failed: what you need from the user.") },
        },
      },
      testers: {
        type: "array",
        maxItems: 6,
        description: "Each agent that tested or reviewed this work, in the order to show them. After a fix, pass the same reports again.",
        items: {
          type: "object",
          required: ["checkId"],
          additionalProperties: false,
          properties: {
            checkId: text(36),
            fixed: { type: "array", maxItems: 8, items: { type: "integer", minimum: 1 }, description: "Which of its findings you fixed, and then saw working in the running app by repeating the tester's steps. By number, from 1." },
          },
        },
      },
    },
  },
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  _meta: { ui: { resourceUri: CARD_URI } },
};
const CHECK_TOOL = {
  name: "report_second_check",
  title: "Report a second check",
  description:
    "Only for an agent that was asked to test another agent's work. Find what is wrong before the user does. Follow your brief. If it does not say otherwise, read the request and the diff, and run the app yourself on a free port. Use what changed as the user would, in the T3 Code browser: preview_open, then the other preview tools. Search your tools for them if they are not listed. Never use computer use or the user's own browser. Try what is likely to break it: empty, long or wrong input, repeated clicks, a narrow window, the features next to it. Look for parts of the request that are missing and for anything that worked before and now does not. Report only what you saw happen or can point to in the code. A finding is must_fix when the request is not met or something is broken, else minor. Never edit project files. Stop what you started. Call this once, last, then reply with the checkId and the findings.",
  inputSchema: {
    type: "object",
    required: ["role", "method", "folder", "summary", "findings", "checks"],
    additionalProperties: false,
    properties: {
      role: text(30, "Your job in one to three words, such as New user."),
      method: { enum: ["used_app", "read_code"], description: "used_app: you used the running app, or tried to and it would not run. Then each check is not_tested, and the summary says why. read_code: you reviewed the code." },
      folder: { type: "string", description: "Absolute path of the project you tested." },
      summary: text(240, "Your result for the user, in one or two plain sentences."),
      findings: {
        type: "array",
        maxItems: 8,
        description: "Empty when you found nothing.",
        items: {
          type: "object",
          required: ["problem", "severity"],
          additionalProperties: false,
          properties: { problem: text(120, "What happens, and when, in one short sentence."), severity: { enum: ["must_fix", "minor"] } },
        },
      },
      checks: {
        type: "array",
        minItems: 1,
        maxItems: 12,
        items: {
          type: "object",
          required: ["label", "result"],
          additionalProperties: false,
          properties: { label: text(120, "What you tried."), result: { enum: ["passed", "failed", "not_tested"] } },
        },
      },
    },
  },
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
};
const SAVED_TOOL = {
  name: "run_saved_check",
  title: "Run the saved check",
  description:
    "Run the project's own check on the running app: a saved path through its main features, in .agents/skills/verify-<app>/SKILL.md. It runs in two fresh browsers, wide and narrow, and its result goes on the review card by itself, so do not list it in checks. If the project has none, the answer says how to write one; the user wants every app they work on to have it. Use it after your own test, when the work can be seen in a browser. Add the steps that prove your change to the check, and keep the others. For a bug, add the steps that show it and see them fail before you fix it. If a step fails, fix the app. Change or remove an old step only when the request changed that behavior, never to make the check pass. Start the app yourself first, on a free port and with test data only: the check clicks for real.",
  inputSchema: {
    type: "object",
    required: ["folder", "url"],
    additionalProperties: false,
    properties: {
      folder: { type: "string", description: "Absolute path of the app's folder, the one that has or gets .agents/skills." },
      url: { type: "string", description: "The running app's localhost address." },
      name: text(80, "Only when the project has more than one check: which one, such as verify-orders."),
    },
  },
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
};
const VERSIONS_TOOL = {
  name: "show_versions",
  title: "Show versions",
  description:
    "Show the user 4 working versions of a screen or flow (another number only when the user names one), so they can pick one before you finish it. Use it when they ask for options, ideas, variations or a prototype, or for a new screen whose layout they left open. Never use it for a small or clearly described change. Build each version as real code in the running app, with the project's own components, real data and working controls. Give each its own address, such as ?version=a; without it the app stays as it was. Try it live shows all versions on one page, each in a frame, with a switcher, so draw no switcher of your own, and let the app be framed on localhost. So that the keys 0 to 4 also switch after a click inside a version, load <script src=\"http://localhost:47432/keys.js\"></script> in the versions only. Make them differ in layout, density or flow, not only in color. If this thread works in the project's main checkout, build in a new git worktree that includes its uncommitted changes. This is the user's standing request for browser work: use every control once, then save one screenshot of each version at the same size and in the same state. Then stop your own copy of the app and pass its start command in start: this tool runs the app itself, checks that every version answers, and starts it again whenever the user presses Try it live, also after your turn or a restart of the Mac. Call this last, instead of submit_for_review. When the user has answered, call stop_versions before you change or delete anything. Before the call, write to the user everything they must read, such as an explanation they asked for: the turn ends when the card appears, so text you have not written by then is lost.",
  inputSchema: {
    type: "object",
    required: ["title", "used", "start", "versions"],
    additionalProperties: false,
    properties: {
      title: text(120, "The choice, as a short question."),
      used: text(300, "What the design is based on: the skills, reference screens and library parts you really used, and what each changed. Then any that fit but you skipped, with the reason. Write exactly \"no UI\" when nothing on screen changed."),
      start: START,
      versions: {
        type: "array",
        minItems: 2,
        maxItems: 4,
        items: {
          type: "object",
          required: ["name", "difference", "shot", "url"],
          additionalProperties: false,
          properties: {
            name: text(30, "One to three words for the idea, not a letter."),
            difference: text(60, "What sets it apart, in one short phrase. The picture says the rest."),
            shot: { type: "string", description: "Absolute PNG, JPEG or WebP path." },
            url: { type: "string", description: "This version's localhost address, as you tested it. The card replaces the port." },
            start: { ...START, description: "Only when this version is another app than the others: its own start command." },
          },
        },
      },
      recommended: {
        type: "object",
        required: ["name", "why"],
        additionalProperties: false,
        properties: { name: text(30), why: text(160) },
      },
    },
  },
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  _meta: { ui: { resourceUri: CARD_URI, visibility: ["model"] } },
};
const STOP_TOOL = {
  name: "stop_versions",
  title: "Stop the versions",
  description: "Call this once the user has answered a show_versions card, by a press or in their own words, and before you change or delete the versions. It stops the apps that this thread's version cards started, and closes those cards for good.",
  inputSchema: { type: "object", additionalProperties: false, properties: {} },
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  _meta: { ui: { visibility: ["model"] } },
};
const DECISION_TOOL = {
  name: "ask_decision",
  title: "Ask for a decision",
  description:
    "Ask the user to decide something, as one card they can understand in one look, without the thread. Use it for a decision that blocks the work and needs context to answer: diagrams, screenshots, or costs to compare, as in architecture, behavior or scope. Use it also when the user is working through a review queue. For a basic question, one they can answer from a line of text, use your built-in question tool instead. For designs that can run, use show_versions. Look facts up yourself, and settle small or reversible points yourself. The context is one plain sentence, with no file names or code. Give each option what the user gets and what it costs. The user looks at this card and hardly reads it, so let pictures carry it. Give each option its own picture: a screenshot, or a small diagram of who does what, in the same style and scale for all, so they compare side by side. Leave pictures out only when nothing can be drawn. For a technical or architecture decision, send the detailed form: for every option a large diagram plus steps, and compare for all of them. Read the code first, so the parts, stores and messages are the real ones; show what exists, what must be built and where it can fail. In the detailed form, name the technology and define it in plain words. Recommend one unless you truly cannot. Ask one thing per card. Call this last. Before the call, write to the user everything they must read, such as an explanation they asked for: the turn ends when the card appears, so text you have not written by then is lost. If there are more decisions, ask the next one after it.",
  inputSchema: {
    type: "object",
    required: ["title", "context", "options"],
    additionalProperties: false,
    properties: {
      title: text(100, "The question, in the user's words."),
      context: text(120, "The problem in one short sentence."),
      options: {
        type: "array",
        minItems: 2,
        maxItems: 4,
        items: {
          type: "object",
          required: ["name", "gives", "costs"],
          additionalProperties: false,
          properties: {
            name: text(40, "One to five words, not a letter."),
            gives: text(60, "What the user gets, in a few words."),
            costs: text(60, "What it costs, in a few words."),
            diagram: text(
              12_000,
              'One inline <svg> with a viewBox about 440 wide and 120 high, and no width or height. The card styles it for light and dark, so set no colors or fonts. Use <rect class="box"> for a part, "box key" for the part that decides, "box new" for a part that must be built, <text> for a name (centered on its x, 14px), <text class="note"> for a detail under it (12px), and <path class="arrow"> for who sends what to whom; arrowheads are added. Keep text inside its box: about 7px per character. In the detailed form use a viewBox about 560 wide and 250 high, put the same parts at the same place in every option, and add: <rect class="zone"> behind the parts that run in one place, with <text class="zone"> for its name (left-aligned, 12px); "box lost" for a part that can fail or lose data; a note in each box that says the technology or what it stores; and <text class="step"> with a number on each arrow, which gets a circle and matches steps. Keep arrows and numbers off the text.',
            ),
            steps: {
              type: "array",
              minItems: 2,
              maxItems: 7,
              items: text(130),
              description: "Detailed form: what happens, in order, one action each: who does what, with what data. Step 1 is number 1 in the diagram. Include what happens on failure.",
            },
            picture: { type: "string", description: "Instead of a diagram: an absolute PNG, JPEG or WebP path." },
          },
        },
      },
      compare: {
        type: "array",
        minItems: 2,
        maxItems: 8,
        description: "Detailed form: the points where the options differ, such as each failure, delay, security, and what must change. One short value per option, in the same order.",
        items: {
          type: "object",
          required: ["point", "values"],
          additionalProperties: false,
          properties: { point: text(50), values: { type: "array", minItems: 2, maxItems: 4, items: text(90) } },
        },
      },
      recommended: {
        type: "object",
        required: ["name", "why"],
        additionalProperties: false,
        properties: { name: text(40), why: text(160) },
      },
    },
  },
  annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
  _meta: { ui: { resourceUri: CARD_URI } },
};

async function mediaType(path, types, kind) {
  const type = typeof path === "string" ? types[extname(path).toLowerCase()] : undefined;
  if (type === undefined || !isAbsolute(path)) {
    throw new ReviewError(`${path} is not an absolute ${kind} path (${Object.keys(types).join(", ")}).`);
  }
  const file = await stat(path).catch(() => undefined);
  if (!file?.isFile()) throw new ReviewError(`${path} does not exist.`);
  return { type, size: file.size };
}

async function convert(source, extension, args) {
  const dir = await mkdtemp(join(tmpdir(), "link-review-"));
  try {
    const target = join(dir, `out${extension}`);
    await run("ffmpeg", ["-v", "error", "-i", source, ...args, target], { timeout: 60_000 });
    return await readFile(target);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

// Without ffmpeg the original goes in, and the size check decides.
async function loadImage(path, width) {
  const { type } = await mediaType(path, IMAGES, "picture");
  const original = await readFile(path);
  if (type === "image/gif") return { type, bytes: original };
  const small = await convert(path, ".jpg", ["-vf", `scale='min(${width},iw)':-2`, "-q:v", "3", "-frames:v", "1"]).catch(() => undefined);
  return small !== undefined && small.length < original.length
    ? { type: "image/jpeg", bytes: small }
    : { type, bytes: original };
}

async function loadVideo(path, budget) {
  const { type, size } = await mediaType(path, VIDEOS, "video");
  if (size <= budget && type !== "video/quicktime") return { type, bytes: await readFile(path) };
  for (const [width, quality] of [[1280, 28], [960, 34]]) {
    const small = await convert(path, ".mp4", [
      "-vf", `scale='min(${width},iw)':-2`, "-an", "-c:v", "libx264", "-crf", String(quality),
      "-pix_fmt", "yuv420p", "-movflags", "+faststart",
    ]).catch(() => undefined);
    if (small !== undefined && small.length <= budget) return { type: "video/mp4", bytes: small };
  }
  throw new ReviewError("The recording is too large. Record only the clicks that show the change, then submit again.");
}

// Sharp enough for full screen on a high-density display. Many pictures get smaller, so they and a recording still fit.
async function loadImages(paths) {
  for (const [width, budget] of [[2400, MAX_MEDIA_BYTES / 2], [1600, MAX_MEDIA_BYTES]]) {
    const images = await Promise.all(paths.map((path) => loadImage(path, width)));
    const used = images.reduce((sum, { bytes }) => sum + bytes.length, 0);
    if (used <= budget) return { images, used };
  }
  throw new ReviewError("The pictures are too large together. Send fewer or smaller ones, then submit again.");
}

const embed = ({ type, bytes }) => ({ type, data: bytes.toString("base64") });

// The last run of the project's saved check in this thread.
let saved;
let askedAgain = false;

async function savedForCard() {
  const check = saved && (await forCard(saved));
  if (check?.files !== "changed" || askedAgain) return check;
  // Once, so work that cannot run any more still reaches the user. The card then says the files changed.
  askedAgain = true;
  throw new ReviewError("Files changed after the saved check ran. Call run_saved_check again, then submit.");
}

async function loadTester(checkId, fixed = [], agent) {
  const tester = await loadCheck(checkId, agent);
  for (const number of fixed) {
    const finding = tester.findings[number - 1];
    if (finding === undefined) throw new ReviewError(`${tester.role} has no finding ${number}.`);
    finding.fixed = true;
  }
  return tester;
}

// The app does not hold an agent to the schema, and the user kept asking where a design came from.
function requireUsed({ used }) {
  if (typeof used !== "string" || !used.trim()) {
    throw new ReviewError('Say in "used" which skills, reference screens and library parts the design is based on, or "no UI".');
  }
}

const replaced = new Map();

function sameWork(earlier, { title, replaces }) {
  const seen = new Set([title]);
  for (let name = replaces; name !== undefined && !seen.has(name); name = replaced.get(name)) seen.add(name);
  return seen.has(earlier);
}

function requireTesters(input, testers, agent) {
  const { size } = input;
  if (!["small", "normal", "risky"].includes(size)) throw new ReviewError('Say in "size" if the change is small, normal or risky.');
  for (const { role, usedFor } of testers) {
    if (usedFor !== undefined && !sameWork(usedFor, input)) {
      throw new ReviewError(`The report of ${role} tested other work: “${usedFor}”. Send a new tester for this work. If this card shows the same work, pass that title in "replaces".`);
    }
  }
  if (!agent || size === "small") return;
  const used = testers.filter(({ method }) => method === "used_app").length;
  const needed = size === "risky" ? 2 : 1;
  if (used < needed) {
    throw new ReviewError(`A ${size} change needs ${needed === 1 ? "a report from another agent" : "reports from 2 other agents"} that used the running app, and this has ${used}. Follow TEST.md of the link skill now, wait for the reports, fix what they find, then submit with their checkIds in "testers". If the app cannot run, a tester must find that out and report it.`);
  }
}

export async function buildReview(input, agent) {
  if (typeof input?.title !== "string" || !Array.isArray(input.checks) || input.checks.length === 0) {
    throw new ReviewError("A review needs a title and at least one check.");
  }
  requireUsed(input);
  const testers = await Promise.all((input.testers ?? []).map(({ checkId, fixed }) => loadTester(checkId, fixed, agent)));
  if (new Set(testers.map(({ checker }) => checker)).size < testers.length) throw new ReviewError("Each tester must be a different agent.");
  requireTesters(input, testers, agent);
  const savedCheck = await savedForCard();
  const inputs = input.shots ?? [];
  const { images, used } = await loadImages(inputs.flatMap(({ before, after }) => (before === undefined ? [after] : [after, before])));
  const shots = inputs.map(({ label, before }) => ({ label, after: images.shift(), before: before === undefined ? undefined : images.shift() }));
  const live = await reviewScreens(input);
  const recording = input.recording === undefined ? undefined : await loadVideo(input.recording, MAX_MEDIA_BYTES - used);
  if (input.replaces !== undefined) replaced.set(input.title, input.replaces);
  const id = randomUUID();
  if (live) {
    await startVersions({ id, kind: "work", title: input.title, thread: agent, apps: [live.start], versions: live.screens });
  }
  await stopCards(({ id: other, kind, thread, title }) => other !== id && kind === "work" && agent && thread === agent && sameWork(title, input));
  await Promise.all((input.testers ?? []).map(({ checkId }) => markUsed(checkId, input.title)));
  let screen = 0;
  return {
    id,
    live: live && LIVE,
    not_live: input.not_live,
    title: input.title,
    size: input.size,
    used: input.used,
    summary: input.summary,
    checks: input.checks,
    tested: testers.some(({ method, checks }) => method === "used_app" && checks.some(({ result }) => result !== "not_tested")),
    testers: testers.map(({ checker, method, usedFor, ...tester }) => tester),
    saved: savedCheck,
    shots: shots.map((shot, index) => ({ label: shot.label, live: inputs[index].url === undefined ? undefined : screen++, before: shot.before && embed(shot.before), after: embed(shot.after) })),
    recording: recording && embed(recording),
  };
}

async function reviewScreens(input) {
  const shots = input.shots ?? [];
  const linked = shots.filter(({ url }) => url !== undefined);
  if (input.start === undefined) {
    if (linked.length > 0) throw new ReviewError("Say in start how to run the app that these screens are in.");
    if ((shots.length > 0 || input.recording !== undefined) && !input.not_live?.trim()) throw new ReviewError("The user wants to open the app itself. Give start, and a url for each picture. When no command can run this app alone, say why in not_live.");
    return undefined;
  }
  if (linked.length === 0) throw new ReviewError("Give each picture the url of its screen, so the user can open it live.");
  if (linked.length < shots.length && !input.not_live?.trim()) throw new ReviewError("Some pictures have no url, so the user cannot open them live. Give each its url, or say in not_live why those cannot open.");
  const start = await startCommand(input.start);
  return { start, screens: linked.map(({ label, url }, index) => ({ name: label ?? `Screen ${index + 1}`, url: localAddress(url), app: 0 })) };
}

const START_TIME = 45_000;
const TEMPORARY = /^(\/private)?\/(tmp|var\/folders)(\/|$)/;

function localAddress(value) {
  const url = URL.parse(value);
  if (!/^https?:$/.test(url?.protocol) || !["localhost", "127.0.0.1"].includes(url.hostname)) {
    throw new ReviewError(`${value} is not a localhost address.`);
  }
  return url.href;
}

async function startCommand(start) {
  const { folder, command } = start ?? {};
  if (typeof folder !== "string" || typeof command !== "string" || !command.trim()) throw new ReviewError("Say in start how to run the app: its folder and its command.");
  if (!isAbsolute(folder) || !(await stat(folder).catch(() => undefined))?.isDirectory()) throw new ReviewError(`${folder} is not the absolute path of a folder.`);
  if (TEMPORARY.test(folder)) throw new ReviewError(`${folder} is temporary, and a restart of the Mac deletes it. Move the app to a lasting folder, then try again.`);
  if (!/\$(PORT\b|\{PORT\})/.test(command)) throw new ReviewError("The start command must make the app listen on $PORT, because its usual port can be taken.");
  return { folder, command, path: process.env.PATH };
}

const tellHelper = async (method, action) => (await fetch(`${LIVE}/${action}`, { method, signal: AbortSignal.timeout(20_000) })).json();
const shownHere = new Set();

const stopVersions = (agent, except) =>
  stopCards(({ id, thread, kind }) => kind !== "work" && id !== except && (shownHere.has(id) || (agent && thread === agent)));

async function stopCards(which) {
  const cards = (await savedCards()).filter((card) => !card.closed && which(card));
  if (cards.length === 0) return 0;
  if (!(await ensureHelper())) throw new ReviewError("The helper that runs the versions does not answer.");
  for (const { id } of cards) await tellHelper("POST", `close/${id}`);
  return cards.length;
}

async function startVersions(card) {
  if (!(await ensureHelper())) throw new ReviewError(`The helper that runs the versions does not answer on ${LIVE}.`);
  await saveLive(card);
  const deadline = Date.now() + START_TIME;
  try {
    await Promise.all(card.versions.map(async ({ name, app }, number) => {
      let now = await tellHelper("POST", `start/${card.id}/${number}`);
      while (now.state === "starting" && Date.now() < deadline) {
        await new Promise((resolve) => setTimeout(resolve, 300));
        now = await tellHelper("GET", `state/${card.id}/${number}`);
      }
      if (now.state === "ready") return;
      const log = (await readFile(logFile(card.id, app), "utf8").catch(() => "")).trim().slice(-1500);
      throw new ReviewError(`“${name}” did not open. ${now.why ?? `The app was not ready after ${START_TIME / 1000} seconds. Build it first, and let the command serve the build.`} It must run with only PATH and PORT set, and no other copy of it may be in the way.${log ? `\nThe end of its output:\n${log}` : ""}`);
    }));
  } catch (error) {
    await tellHelper("POST", `close/${card.id}`).catch(() => {});
    throw error;
  }
}

export async function buildVersions(input, agent) {
  const versions = input?.versions;
  if (typeof input?.title !== "string" || !Array.isArray(versions) || versions.length < 2 || versions.length > 4) {
    throw new ReviewError("Send a title and 2 to 4 versions.");
  }
  requireUsed(input);
  for (const key of ["name", "url"]) {
    if (new Set(versions.map((version) => version[key])).size < versions.length) throw new ReviewError(`Each version needs its own ${key}.`);
  }
  if (input.recommended && !versions.some(({ name }) => name === input.recommended.name)) {
    throw new ReviewError("recommended.name must be the name of a version.");
  }
  const urls = versions.map(({ url }) => localAddress(url));
  const starts = await Promise.all(versions.map(({ start }) => startCommand(start ?? input.start)));
  const targets = urls.map((url, index) => JSON.stringify([starts[index], Object.assign(new URL(url), { hostname: "localhost", port: "" }).href]));
  if (new Set(targets).size < targets.length) throw new ReviewError("Two versions have the same address apart from the port, which the card replaces. Give each its own path, such as ?version=a, or its own start.");
  const { images } = await loadImages(versions.map(({ shot }) => shot));
  const apps = [...new Map(starts.map((start) => [JSON.stringify(start), start])).values()];
  const id = randomUUID();
  await startVersions({
    id,
    title: input.title,
    thread: agent,
    apps,
    versions: versions.map(({ name }, index) => ({ name, url: urls[index], app: apps.findIndex((app) => JSON.stringify(app) === JSON.stringify(starts[index])) })),
  });
  await stopVersions(agent, id);
  shownHere.add(id);
  return {
    id,
    live: LIVE,
    title: input.title,
    used: input.used,
    recommended: input.recommended,
    versions: versions.map(({ name, difference }, index) => ({ name, difference, shot: embed(images[index]) })),
  };
}

// An agent cannot see its drawing, so it gets back what the user could not read.
function diagramProblem(diagram) {
  const numbers = (tag, keys) => keys.map((key) => Number(tag.match(new RegExp(`\\s${key}="([^"]*)"`))?.[1] ?? 0));
  const [left, top, width, height] = diagram.match(/viewBox="([^"]*)"/)?.[1].trim().split(/[\s,]+/).map(Number) ?? [];
  if (!(width > 0 && height > 0)) return "needs a viewBox with four numbers";
  const boxes = [...diagram.matchAll(/<rect\b[^>]*>/g)].filter(([tag]) => /class="[^"]*\bbox\b/.test(tag)).map(([tag]) => numbers(tag, ["x", "y", "width", "height"]));
  const labels = [...diagram.matchAll(/(<text\b[^>]*>)([^<]*)<\/text>/g)].map(([, tag, words]) => {
    const [x, y] = numbers(tag, ["x", "y"]);
    const kind = tag.match(/class="(note|zone|step)"/)?.[1];
    const wide = kind === "step" ? 18 : words.trim().length * (kind ? 5.9 : 6.8);
    return { words: words.trim(), x, y, from: kind === "zone" ? x : x - wide / 2, to: kind === "zone" ? x + wide : x + wide / 2, wide };
  });
  for (const [index, { words, x, y, from, to, wide }] of labels.entries()) {
    if (from < left || to > left + width || y < top + 8 || y > top + height) return `has “${words}” outside the picture`;
    const box = boxes.find(([bx, by, w, h]) => x >= bx && x <= bx + w && y >= by && y <= by + h);
    if (box && wide > box[2] - 4) return `has “${words}” wider than its box`;
    const other = labels.slice(index + 1).find((next) => Math.abs(next.y - y) < 11 && next.from < to && from < next.to);
    if (other) return `has “${words}” on top of “${other.words}”`;
  }
}

export async function buildDecision(input) {
  const options = input?.options;
  if (typeof input?.title !== "string" || typeof input.context !== "string" || !Array.isArray(options) || options.length < 2 || options.length > 4) {
    throw new ReviewError("Send a title, the context and 2 to 4 options.");
  }
  if (new Set(options.map(({ name }) => name)).size < options.length) throw new ReviewError("Each option needs its own name.");
  if (input.recommended && !options.some(({ name }) => name === input.recommended.name)) {
    throw new ReviewError("recommended.name must be the name of an option.");
  }
  const drawn = options.filter(({ diagram, picture }) => diagram || picture).length;
  if (drawn > 0 && drawn < options.length) throw new ReviewError("Give every option a picture, or none, so the user can compare them.");
  for (const { name, diagram } of options) {
    if (diagram && !/^\s*<svg\b[^>]*\bviewBox=[^]*<\/svg>\s*$/.test(diagram)) throw new ReviewError(`The diagram of “${name}” must be one <svg> with a viewBox.`);
    const problem = diagram && diagramProblem(diagram);
    if (problem) throw new ReviewError(`The diagram of “${name}” ${problem}. Fix it and look at the others too, then ask again.`);
  }
  if (input.compare || options.some(({ steps }) => steps)) {
    for (const { name, diagram, steps } of options) {
      if (!diagram || !Array.isArray(steps) || steps.length < 2) throw new ReviewError(`The detailed form needs a diagram and steps for every option. “${name}” has not both.`);
      const drawnSteps = new Set([...diagram.matchAll(/<text\b[^>]*class="step"[^>]*>\s*(\d+)/g)].map(([, number]) => Number(number)));
      const missing = steps.findIndex((_, index) => !drawnSteps.has(index + 1));
      if (missing >= 0 || drawnSteps.size !== steps.length) throw new ReviewError(`The numbers in the diagram of “${name}” must match its ${steps.length} steps.`);
    }
    if (!input.compare?.every(({ values }) => values?.length === options.length)) throw new ReviewError("compare needs one value per option for each point.");
  }
  const { images } = await loadImages(options.flatMap(({ diagram, picture }) => (diagram || !picture ? [] : [picture])));
  return {
    id: randomUUID(),
    title: input.title,
    context: input.context,
    recommended: input.recommended,
    compare: input.compare,
    options: options.map(({ name, gives, costs, diagram, steps, picture }) => ({ name, gives, costs, diagram, steps, picture: diagram || !picture ? undefined : embed(images.shift()) })),
  };
}

const TOOLS = {
  ask_decision: {
    tool: DECISION_TOOL,
    build: buildDecision,
    reply: "The user can see the decision card. Your turn is over; write nothing more, because it would land below the card. The card closes as soon as the user types a message, so then never say that it is still open. A typed answer counts as their answer, but approve nothing it does not name. If the message is not an answer and you still need one: first answer the message in text, because the user cannot see a reply that is only in the card, then call this tool again in that same turn, with the same title.",
  },
  report_second_check: { tool: CHECK_TOOL },
  stop_versions: { tool: STOP_TOOL },
  run_saved_check: { tool: SAVED_TOOL },
  submit_for_review: {
    tool: REVIEW_TOOL,
    build: buildReview,
    reply: "The user can see the review card. When they approve it, that includes the commit and the merge of this work, unless the merge installs, deploys or releases. Your turn is over; write nothing more, because it would land below the card. The card closes as soon as the user types a message, so then never say that it is still open. A typed answer counts as their answer, but approve nothing it does not name. If the message is not an answer and you still need one: first answer the message in text, because the user cannot see a reply that is only in the card, then call this tool again in that same turn, with the same title.",
  },
  show_versions: {
    tool: VERSIONS_TOOL,
    build: buildVersions,
    reply: "The user can see the versions, and the card runs the app. Your turn is over; write nothing more, because it would land below the card. When the user has answered, by a press or in their own words, call stop_versions first.",
  },
};

const cardCsp = (card) => card?.live && { csp: { connectDomains: [card.live] } };

// Read once: a page edited while this process runs can expect fields that this process does not send.
const cardPage = await readFile(new URL("./card.html", import.meta.url), "utf8");

export async function renderCard(review) {
  const json = JSON.stringify(review ?? null).replaceAll("<", "\\u003c");
  return cardPage.replace("__REVIEW__", () => json);
}

function savedReply({ name, steps, ran, missing, failure }) {
  const skipped = missing.length > 0 ? ` Could not start, so not tested: ${missing.join(", ")}.` : "";
  if (!failure) return `${name} passed: ${steps} steps in ${ran.join("; ")}.${skipped}`;
  return `${name} failed in ${failure.where} at: ${failure.step}. Reason: ${failure.why}.${failure.shot ? ` Screenshot: ${failure.shot}` : ""}\nIf the app is wrong, fix the app. If the check itself has a mistake, correct it. Then run it again.${skipped}`;
}

let latest;

async function handle(method, params) {
  switch (method) {
    case "initialize":
      return {
        protocolVersion: params?.protocolVersion ?? "2025-06-18",
        capabilities: { tools: {}, resources: {} },
        serverInfo: { name: "link-review", version: "0.12.0" },
        instructions: "End every turn that finishes a change the user can see or use with submit_for_review. Load that tool before you edit: it says how to test the work and what to record first. Test it yourself in the T3 Code browser (preview_open), like a user, run the project's saved check with run_saved_check, and fix what fails. Unless the change is small, have another agent test it too, because the card is refused without its report. So the user is needed only at the end. When the user should choose between designs first, end it with show_versions instead. When a decision of the user's blocks the work, pick the form by how much context it needs. Ask a basic question, one the user can answer from a line of text, with your built-in question tool (AskUserQuestion in Claude Code), or in one short line of text if you have none. Use ask_decision when the user needs more context to choose, such as diagrams, screenshots or a comparison of costs, or when they are working through a review queue.",
      };
    case "ping":
      return {};
    case "tools/list":
      return { tools: Object.values(TOOLS).map(({ tool }) => tool) };
    case "tools/call": {
      const entry = Object.hasOwn(TOOLS, params?.name) ? TOOLS[params.name] : undefined;
      if (entry === undefined) throw new Error(`Unknown tool: ${params?.name}`);
      try {
        // T3 Code starts this server once per thread and names the thread. An agent cannot set this itself.
        const agent = process.env.T3CODE_THREAD_ID;
        if (entry.tool === CHECK_TOOL) {
          const checkId = await saveCheck(params.arguments ?? {}, agent);
          return { content: [{ type: "text", text: `checkId: ${checkId}` }], structuredContent: { checkId } };
        }
        if (entry.tool === SAVED_TOOL) {
          saved = await runSavedCheck(params.arguments ?? {});
          askedAgain = false;
          return { content: [{ type: "text", text: savedReply(saved) }] };
        }
        if (entry.tool === STOP_TOOL) {
          const count = await stopVersions(agent);
          return { content: [{ type: "text", text: count === 0 ? "No versions were open." : "The versions are stopped, and their cards are closed." }] };
        }
        latest = await entry.build(params.arguments, agent);
      } catch (error) {
        if (!(error instanceof ReviewError)) throw error;
        return { content: [{ type: "text", text: error.message }], isError: true };
      }
      return {
        content: [{ type: "text", text: entry.reply }],
        // Claude Code gives the model this and not the text above.
        structuredContent: { reviewId: latest.id, note: entry.reply },
      };
    }
    case "resources/list":
      return { resources: [{ uri: CARD_URI, name: "Review card", mimeType: CARD_MIME }] };
    case "resources/templates/list":
      return { resourceTemplates: [] };
    case "resources/read":
      if (params?.uri !== CARD_URI) throw new Error(`Unknown resource: ${params?.uri}`);
      return {
        contents: [{ uri: CARD_URI, mimeType: CARD_MIME, text: await renderCard(latest), _meta: { ui: { prefersBorder: false, ...cardCsp(latest) } } }],
      };
    default:
      return undefined;
  }
}

if (process.argv[1] !== undefined && fileURLToPath(import.meta.url) === process.argv[1]) {
  const send = (message) => process.stdout.write(`${JSON.stringify({ jsonrpc: "2.0", ...message })}\n`);
  createInterface({ input: process.stdin }).on("line", async (line) => {
    let message;
    try {
      message = JSON.parse(line);
    } catch {
      return;
    }
    if (message.id === undefined || message.method === undefined) return;
    try {
      const result = await handle(message.method, message.params);
      send(result === undefined
        ? { id: message.id, error: { code: -32601, message: `Method not found: ${message.method}` } }
        : { id: message.id, result });
    } catch (error) {
      send({ id: message.id, error: { code: -32603, message: error.message } });
    }
  });
}
