import assert from "node:assert/strict";
import { test } from "node:test";
import openSource from "../../src/_data/openSource.js";
import { contributionView } from "../lib/contribution-view.mjs";

const { selection, repositoryHighlights, seedSnapshot: initialSnapshot } = openSource({ configurationOnly: true });
const mergedPRs = repository => repository.pullRequests.filter(pr => pr.status === "merged");
const clone = value => JSON.parse(JSON.stringify(value));
const expectedRepositoryOrder = [
  "RL-Align/RL-Kernel", "verl-project/verl-omni",
  "Dao-AILab/flash-attention", "hao-ai-lab/FastVideo", "sgl-project/sglang",
  "xdit-project/xDiT", "modelscope/DiffSynth-Studio", "vllm-project/vllm-omni",
];
const fastVideoPriority = [2139, 2140, 1900, 1899, 2058];
// Keep transition fixtures independent of the periodically refreshed offline snapshot.
const seedSnapshot = clone(initialSnapshot);
for (const pr of seedSnapshot.pullRequests) {
  pr.status = pr.repository === "xdit-project/xDiT" && pr.number === 861 ? "merged" : "open";
  pr.mergedAt = pr.status === "merged" ? "2026-10-05T13:56:16Z" : null;
}
for (const repo of seedSnapshot.repositories) {
  repo.isContributor = ["vllm-project/vllm-omni", "xdit-project/xDiT"].includes(repo.name);
}
const view = (snapshot = seedSnapshot, curated = selection, highlights = repositoryHighlights) => contributionView(snapshot, curated, highlights);

test("approved technical selection determines groups and displayed totals", () => {
  const result = view();
  const prs = result.repositoryGroups.flatMap(group => group.pullRequests);
  assert.equal(prs.length, selection.length);
  assert.equal(result.summary.total, result.summary.open + result.summary.merged);
  assert.equal(result.summary.repositories, result.repositoryGroups.length);
  assert.equal(result.summary.total, prs.length);
  assert.ok(prs.every(pr => pr.description));
  assert.ok(!prs.some(pr => pr.repository === "xdit-project/xDiT" && [867, 826, 881, 844, 843].includes(pr.number)));
  assert.ok(!prs.some(pr => pr.repository === "vllm-project/vllm-omni" && pr.number === 8474));
  assert.ok(result.repositoryGroups.every(group => group.pullRequests.length <= 5));
  assert.ok(result.repositoryGroups.every(group => group.highlights.length === repositoryHighlights[group.name].length));
  assert.deepEqual(mergedPRs(result.repositoryGroups.find(group => group.name === "xdit-project/xDiT")).map(pr => pr.number), [861]);
  assert.deepEqual(mergedPRs(result.repositoryGroups.find(group => group.name === "sgl-project/sglang")), []);

});

test("filtering hidden PRs preserves the remaining editorial order", () => {
  const snapshot = clone(seedSnapshot);
  const fastVideo = () => view(snapshot).repositoryGroups.find(group => group.name === "hao-ai-lab/FastVideo");
  snapshot.pullRequests.find(pr => pr.repository === "hao-ai-lab/FastVideo" && pr.number === 1900).status = "merged";
  assert.deepEqual(fastVideo().pullRequests.map(pr => pr.number), fastVideoPriority);
  for (const status of ["draft", "closed"]) {
    snapshot.pullRequests.find(pr => pr.repository === "hao-ai-lab/FastVideo" && pr.number === 2140).status = status;
    assert.deepEqual(fastVideo().pullRequests.map(pr => pr.number), fastVideoPriority.filter(number => number !== 2140));
  }
});

test("draft, closed, private, and emptied groups do not appear in the static view", () => {
  const snapshot = clone(seedSnapshot);
  const removedRepository = "sgl-project/sglang";
  const hidden = new Set();
  for (const pr of snapshot.pullRequests) {
    if (pr.repository === removedRepository) {
      pr.status = pr.number === 42422 ? "draft" : "closed";
      hidden.add(pr.url);
    }
  }
  snapshot.repositories.find(repo => repo.name === "hao-ai-lab/FastVideo").public = false;
  const result = view(snapshot);
  assert.ok(!result.repositoryGroups.some(repo => [removedRepository, "hao-ai-lab/FastVideo"].includes(repo.name)));
  assert.ok(!result.repositoryGroups.flatMap(repo => repo.pullRequests).some(pr => hidden.has(pr.url)));
  assert.equal(result.summary.total, selection.filter(pr => ![removedRepository, "hao-ai-lab/FastVideo"].includes(pr.repository)).length);
});

test("a new merge changes display counts and preserves higher-priority open PRs", () => {
  const snapshot = clone(seedSnapshot);
  const merged = snapshot.pullRequests.find(pr => pr.repository === "sgl-project/sglang" && pr.number === 42422);
  merged.status = "merged";
  merged.mergedAt = "2026-10-06T06:17:00Z";
  const before = view();
  const after = view(snapshot);
  assert.equal(after.repositoryGroups.find(repo => repo.name === merged.repository).pullRequests[0].number, 52100);
  assert.equal(after.summary.merged, before.summary.merged + 1);
  assert.equal(after.summary.open, before.summary.open - 1);
  assert.equal(after.summary.total, before.summary.total);
  assert.deepEqual(mergedPRs(after.repositoryGroups.find(repo => repo.name === merged.repository)).map(pr => pr.number), [42422]);
  const safeCache = result => result.repositoryGroups.find(repo => repo.name === merged.repository)
    .highlights.find(item => item.title === "Safe cache reuse.");
  assert.equal(safeCache(before).inReview, true);
  assert.equal(safeCache(after).inReview, false);
  assert.equal(safeCache(after).text, safeCache(before).text);
});

test("highlights disappear with their hidden evidence", () => {
  const snapshot = clone(seedSnapshot);
  const fastVideo = () => view(snapshot).repositoryGroups.find(group => group.name === "hao-ai-lab/FastVideo").highlights;
  const setStatus = (number, status) => {
    snapshot.pullRequests.find(pr => pr.repository === "hao-ai-lab/FastVideo" && pr.number === number).status = status;
  };
  const magi = () => fastVideo().find(item => item.title === "MAGI-2 Preview.");
  setStatus(2140, "closed");
  assert.deepEqual(magi().pullRequests.map(pr => pr.number), [2139]);
  setStatus(2139, "draft");
  assert.equal(magi(), undefined);
  assert.equal(fastVideo().length, repositoryHighlights["hao-ai-lab/FastVideo"].length - 1);
  // A highlight that cites a report instead of PRs stays and is never "in review".
  const report = view(snapshot).repositoryGroups.find(group => group.name === "RL-Align/RL-Kernel").highlights[0];
  assert.deepEqual([report.link.label, report.pullRequests.length, report.inReview], ["Report", 0, false]);
});

test("five-per-repository cap preserves technical priority independently of status", () => {
  const snapshot = clone(seedSnapshot);
  const base = selection.find(pr => pr.repository === "hao-ai-lab/FastVideo");
  const metadata = snapshot.pullRequests.find(pr => pr.repository === base.repository);
  const extras = [2000, 2001, 2002].map(number => ({
    ...base, number,
    description: "An explicitly reviewed technical contribution.",
  }));
  for (const extra of extras) snapshot.pullRequests.push({
    ...metadata, number: extra.number, url: `https://github.com/${base.repository}/pull/${extra.number}`,
    status: extra.number === 2000 ? "merged" : "open",
    mergedAt: extra.number === 2000 ? "2026-10-06T06:17:00Z" : null,
  });
  const result = view(snapshot, [...selection, ...extras]);
  const group = result.repositoryGroups.find(repo => repo.name === base.repository);
  assert.deepEqual(group.pullRequests.map(pr => pr.number), fastVideoPriority);
  assert.equal(result.summary.total, selection.length);
  for (const pr of snapshot.pullRequests.filter(pr => pr.repository === base.repository)) {
    pr.status = "merged";
    pr.mergedAt = "2026-10-06T06:17:00Z";
  }
  const allMerged = view(snapshot, [...selection, ...extras]).repositoryGroups.find(repo => repo.name === base.repository);
  assert.deepEqual(mergedPRs(allMerged).map(pr => pr.number), fastVideoPriority);
});

test("the reviewed merges are included in the offline snapshot and grouped evidence", () => {
  const result = view(initialSnapshot);
  const expected = [
    ["RL-Align/RL-Kernel", 1064], ["RL-Align/RL-Kernel", 1080], ["RL-Align/RL-Kernel", 495],
    ["RL-Align/RL-Kernel", 1062], ["verl-project/verl-omni", 1201],
    ["verl-project/verl-omni", 1234], ["verl-project/verl-omni", 1233],
    ["hao-ai-lab/FastVideo", 2058], ["Dao-AILab/flash-attention", 2983],
    ["sgl-project/sglang", 43242], ["sgl-project/sglang", 44806], ["vllm-project/vllm-omni", 9321],
    ["xdit-project/xDiT", 902], ["xdit-project/xDiT", 851],
    ["vllm-project/vllm-omni", 8450], ["vllm-project/vllm-omni", 8475],
  ];
  for (const [repository, number] of expected) {
    const group = result.repositoryGroups.find(repo => repo.name === repository);
    const pr = mergedPRs(group).find(pr => pr.number === number);
    assert.ok(pr, `${repository}#${number} must appear as merged evidence`);
    assert.equal(pr.author, "fusheng-ji");
    assert.ok(group.pullRequests.length <= 5);
  }
});

test("unapproved PRs never fill empty slots and approved new repositories appear automatically", () => {
  const snapshot = clone(seedSnapshot);
  const base = snapshot.pullRequests[0];
  snapshot.repositories.push({ name: "example/new-project", stars: 50000, public: true, isContributor: false });
  snapshot.pullRequests.push({ ...base, repository: "example/new-project", number: 100,
    url: "https://github.com/example/new-project/pull/100" });
  assert.equal(view(snapshot).summary.total, selection.length);
  const curated = [...selection, { repository: "example/new-project", number: 100,
    description: "Implement a reviewed CUDA attention kernel." }];
  assert.throws(() => view(snapshot, curated), /Missing contribution highlights for example\/new-project/);
  const result = view(snapshot, curated, { ...repositoryHighlights,
    "example/new-project": [{ title: "CUDA attention.", text: "Submitted a faster kernel.", pullRequests: [100], link: null }] });
  assert.equal(result.repositoryGroups[0].name, "example/new-project");
  assert.equal(result.summary.total, selection.length + 1);
});

test("missing or incomplete highlights are rejected even when a repository is hidden", () => {
  const snapshot = clone(seedSnapshot);
  for (const pr of snapshot.pullRequests) pr.status = "closed";
  const complete = repositoryHighlights["sgl-project/sglang"][0];
  for (const highlights of [undefined, [], "text", [{ ...complete, title: " " }], [{ ...complete, text: "" }],
    [{ ...complete, pullRequests: [], link: null }], [{ ...complete, link: { label: "Report", url: "" } }]]) {
    assert.throws(() => view(snapshot, selection, { ...repositoryHighlights, "sgl-project/sglang": highlights }),
      /Missing contribution highlights for sgl-project\/sglang/);
  }
});

test("repository ordering, verified roles, and empty state are deterministic", () => {
  const snapshot = clone(seedSnapshot);
  for (const row of snapshot.repositories) row.stars = 1000;
  const result = view(snapshot);
  const names = result.repositoryGroups.map(repo => repo.name);
  assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b)));
  assert.deepEqual(result.repositoryGroups.filter(repo => repo.isContributor).map(repo => repo.name),
    ["vllm-project/vllm-omni", "xdit-project/xDiT"]);
  for (const pr of snapshot.pullRequests) pr.status = "closed";
  assert.deepEqual(view(snapshot), { repositoryGroups: [], summary: { merged: 0, open: 0, repositories: 0, total: 0 } });
});

test("flat presentation preserves repository order and the reviewed MAGI-2 extension", async () => {
  const { contributionPresentation } = await import("../lib/contribution-presentation.mjs");
  const { contributionDetails } = openSource({ configurationOnly: true });
  const result = contributionPresentation(view(), contributionDetails);
  assert.deepEqual(result.repositoryGroups.map(repository => repository.name), expectedRepositoryOrder);
  assert.equal(result.repositorySections, undefined);
  for (const repository of result.repositoryGroups) {
    assert.deepEqual(repository.topics.flatMap(topic => topic.pullRequests.map(pr => pr.number)), repository.pullRequests.map(pr => pr.number));
  }
  const magi = result.repositoryGroups.find(repo => repo.name === "hao-ai-lab/FastVideo").topics.find(topic => topic.sequenceLabel);
  assert.deepEqual(magi.pullRequests.map(pr => pr.number), [2139, 2140]);
  assert.equal(magi.sequenceLabel, "Text-to-video base → image-conditioned extension");
});

test("community star and acceptance updates do not override the reviewed repository order", async () => {
  const { contributionPresentation } = await import("../lib/contribution-presentation.mjs");
  const { contributionDetails } = openSource({ configurationOnly: true });
  const snapshot = clone(seedSnapshot);
  for (const repository of snapshot.repositories) {
    repository.stars = (expectedRepositoryOrder.indexOf(repository.name) + 1) * 100000;
  }
  for (const pr of snapshot.pullRequests) {
    pr.status = "merged";
    pr.mergedAt = "2026-11-01T00:00:00Z";
  }
  const result = contributionPresentation(view(snapshot), contributionDetails);
  assert.deepEqual(result.repositoryGroups.map(repository => repository.name), expectedRepositoryOrder);
});

test("topic narratives and extension labels disappear with their filtered evidence", async () => {
  const { contributionPresentation } = await import("../lib/contribution-presentation.mjs");
  const { contributionDetails } = openSource({ configurationOnly: true });
  const snapshot = clone(seedSnapshot);
  snapshot.pullRequests.find(pr => pr.repository === "hao-ai-lab/FastVideo" && pr.number === 2140).status = "closed";
  snapshot.pullRequests.find(pr => pr.repository === "sgl-project/sglang" && pr.number === 43242).status = "draft";
  let result = contributionPresentation(view(snapshot), contributionDetails);
  assert.ok(!result.repositoryGroups.flatMap(repo => repo.topics).some(topic => topic.sequenceLabel));
  assert.ok(!result.repositoryGroups.flatMap(repo => repo.topics).some(topic => topic.title === "Sharded attention consistency"));
  const magi = result.repositoryGroups.find(repo => repo.name === "hao-ai-lab/FastVideo").topics.find(topic => topic.title === "Native MAGI-2 audio-video inference");
  assert.deepEqual(magi.pullRequests.map(pr => pr.number), [2139]);
  for (const pr of snapshot.pullRequests) {
    if (["RL-Align/RL-Kernel", "hao-ai-lab/FastVideo", "Dao-AILab/flash-attention"].includes(pr.repository)) pr.status = "closed";
  }
  result = contributionPresentation(view(snapshot), contributionDetails);
  assert.deepEqual(result.repositoryGroups.map(repository => repository.name), expectedRepositoryOrder.filter(name =>
    !["RL-Align/RL-Kernel", "hao-ai-lab/FastVideo", "Dao-AILab/flash-attention"].includes(name)));
  for (const pr of snapshot.pullRequests) pr.status = "closed";
  assert.deepEqual(contributionPresentation(view(snapshot), contributionDetails).repositoryGroups, []);
});
