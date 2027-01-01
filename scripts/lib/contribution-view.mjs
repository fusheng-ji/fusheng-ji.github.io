const filled = value => typeof value === "string" && Boolean(value.trim());

function validHighlights(highlights) {
  return Array.isArray(highlights) && highlights.length > 0 && highlights.every(item =>
    filled(item?.title) && filled(item.text) && Array.isArray(item.pullRequests)
    && (item.pullRequests.length > 0 || Boolean(item.link))
    && (!item.link || (filled(item.link.label) && filled(item.link.url))));
}

// A highlight follows its evidence: hidden PRs lose their link, and a highlight
// whose PRs are all hidden is dropped. Work without any merged PR is in review.
function visibleHighlights(highlights, pullRequests) {
  return highlights.flatMap(item => {
    const prs = item.pullRequests.map(number => pullRequests.find(pr => pr.number === number)).filter(Boolean);
    if (item.pullRequests.length && !prs.length) return [];
    return [{ ...item, pullRequests: prs, inReview: prs.length > 0 && prs.every(pr => pr.status === "open") }];
  });
}

export function contributionView(snapshot, selection, repositoryHighlights) {
  for (const name of new Set(selection.map(item => item.repository))) {
    if (!validHighlights(repositoryHighlights?.[name])) {
      throw new Error(`Missing contribution highlights for ${name}`);
    }
  }
  const metadata = new Map(snapshot.pullRequests.map(pr => [`${pr.repository}#${pr.number}`, pr]));
  const repositories = new Map(snapshot.repositories.map(repository => [repository.name, repository]));
  const groups = new Map();
  for (const item of selection) {
    const pr = metadata.get(`${item.repository}#${item.number}`);
    const repository = repositories.get(item.repository);
    if (!repository?.public || !pr || !["open", "merged"].includes(pr.status)) continue;
    if (!groups.has(item.repository)) {
      groups.set(item.repository, {
        name: item.repository,
        label: item.repository.split("/")[1],
        url: `https://github.com/${item.repository}`,
        stars: repository.stars,
        isContributor: repository.isContributor,
        pullRequests: [],
      });
    }
    groups.get(item.repository).pullRequests.push({ ...item, ...pr });
  }
  const repositoryGroups = [...groups.values()].sort((a, b) => b.stars - a.stars || a.name.localeCompare(b.name));
  const summary = { merged: 0, open: 0, repositories: repositoryGroups.length, total: 0 };
  for (const group of repositoryGroups) {
    // Technical priority is editorial, independent of acceptance status. Never
    // fill unused slots with PRs outside the reviewed selection.
    group.pullRequests = group.pullRequests.slice(0, 5);
    group.highlights = visibleHighlights(repositoryHighlights[group.name], group.pullRequests);
    for (const pr of group.pullRequests) {
      summary[pr.status] += 1;
      summary.total += 1;
    }
  }
  return { repositoryGroups, summary };
}
