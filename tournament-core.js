/* Deterministic scheduling and progression. Persist the generated schedule and results separately. */
const UCCRTournament = (() => {
  const version = 1;
  const methods = ["ko", "tap-out", "decision", "forfeit", "void", "unknown"];

  function generate(ids, {groupCount, advance, seed, ratings} = {}) {
    if (!ids.length || ids.some(id => typeof id !== "string" || !id) || new Set(ids).size !== ids.length) {
      throw Error("Entrants must have unique robot IDs");
    }
    if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff ||
        !Number.isInteger(groupCount) || groupCount < 1 || groupCount > ids.length ||
        !Number.isInteger(advance) || advance < 1 || advance > Math.floor(ids.length / groupCount) ||
        groupCount * advance < 2) throw Error("Invalid tournament format or seed");

    const order = [...ids].sort();
    let random = seed;
    for (let i = order.length - 1; i > 0; i--) {
      random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
      const j = Math.floor((random / 0x100000000) * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    if (ratings) order.sort((a, b) => (ratings.get(b) ?? 1500) - (ratings.get(a) ?? 1500));

    const groups = Array.from({length: groupCount}, () => []);
    order.forEach((id, i) => {
      const column = i % groupCount;
      const reverse = ratings && Math.floor(i / groupCount) % 2;
      groups[reverse ? groupCount - 1 - column : column].push(id);
    });
    const matches = groups.flatMap((members, group) => {
      const ring = [...members];
      if (ring.length % 2) ring.push(null);
      const schedule = [];
      for (let round = 1; round < ring.length; round++) {
        for (let slot = 0; slot < ring.length / 2; slot++) {
          const pair = [ring[slot], ring[ring.length - 1 - slot]];
          if (pair.every(Boolean)) schedule.push({id: `G${group + 1}-${round}-${slot + 1}`, group, round, pair});
        }
        ring.splice(1, 0, ring.pop());
      }
      return schedule;
    }).sort((a, b) => a.round - b.round || a.group - b.group);
    return {version, seed, advance, groups, matches};
  }

  function standings(schedule, results, group) {
    const matches = schedule.matches.filter(match => match.group === group);
    const wins = new Map(schedule.groups[group].map(id => [id, 0]));
    for (const match of matches) {
      const winner = results[match.id]?.winner;
      if (winner) wins.set(winner, wins.get(winner) + 1);
    }
    const buckets = Map.groupBy(wins.keys(), id => wins.get(id));
    return [...buckets].sort(([a], [b]) => b - a).flatMap(([total, tied]) => {
      const mini = new Map(tied.map(id => [id, 0]));
      for (const {id, pair} of matches) {
        if (pair.every(robot => mini.has(robot)) && results[id]?.winner) {
          const winner = results[id].winner;
          mini.set(winner, mini.get(winner) + 1);
        }
      }
      const ranks = Map.groupBy(tied, id => mini.get(id));
      return [...ranks].sort(([a], [b]) => b - a).map(([, ids]) => ({wins: total, ids}));
    });
  }

  function qualify(schedule, results, decisions = {}) {
    if (schedule.matches.some(match => !results[match.id])) throw Error("Finish group matches before qualifying");
    const qualified = schedule.groups.map((_, group) => {
      const selected = [];
      for (const {ids} of standings(schedule, results, group)) {
        if (selected.length >= schedule.advance) break;
        const order = decisions[`${group}:${selected.length}`];
        if (ids.length > 1 && (!Array.isArray(order) || order.length !== ids.length ||
            new Set(order).size !== ids.length || order.some(id => !ids.includes(id)))) {
          throw Error(`Group ${group + 1} requires a tiebreak at place ${selected.length + 1}`);
        }
        selected.push(...(ids.length > 1 ? order : ids));
      }
      return selected.slice(0, schedule.advance);
    });
    return Array.from({length: schedule.advance}, (_, place) => qualified.map(group => group[place])).flat();
  }

  function playoffs(seeds) {
    if (seeds.length < 2 || seeds.some(id => !id) || new Set(seeds).size !== seeds.length) {
      throw Error("Playoffs require at least two unique qualifiers");
    }
    let positions = [1, 2];
    while (positions.length < seeds.length) {
      const mirror = positions.length * 2 + 1;
      positions = positions.flatMap(seed => [seed, mirror - seed]);
    }
    const matches = [];
    let sources = positions.map(seed => ({entrant: seeds[seed - 1] ?? null}));
    for (let round = 1; sources.length > 1; round++) {
      const next = [];
      for (let i = 0; i < sources.length; i += 2) {
        const id = `P${round}-${i / 2 + 1}`;
        matches.push({id, round, sources: sources.slice(i, i + 2)});
        next.push({match: id});
      }
      sources = next;
    }
    return matches;
  }

  function bracket(matches, results) {
    const winners = new Map();
    return matches.map(match => {
      const pair = match.sources.map(source => source.match ? winners.get(source.match) : source.entrant);
      const result = results[match.id];
      let status = "waiting";
      if (result) {
        status = "complete";
        winners.set(match.id, result.winner);
      } else if (!pair.includes(undefined)) {
        status = pair.every(Boolean) ? "ready" : "bye";
        if (status === "bye") winners.set(match.id, pair.find(Boolean) ?? null);
      }
      return {...match, pair, status, winner: winners.get(match.id)};
    });
  }

  function record(schedule, playoffMatches, results, id, result, correctionReason = "") {
    const isExisting = Object.hasOwn(results, id);
    if (isExisting && results[id].winner === result.winner &&
        results[id].method === result.method && results[id].rated === result.rated) return results;
    if (isExisting && !correctionReason.trim()) throw Error("A correction requires a reason");
    const groupMatch = schedule.matches.find(match => match.id === id);
    const match = groupMatch ?? bracket(playoffMatches, results).find(match => match.id === id);
    if (!match || (!groupMatch && !["ready", "complete"].includes(match.status))) throw Error("Match is not ready");
    if (!methods.includes(result.method) || typeof result.rated !== "boolean" ||
        (result.method === "void" ? result.winner !== null : !match.pair.includes(result.winner)) ||
        (result.rated && ["forfeit", "void", "unknown"].includes(result.method))) throw Error("Invalid match result");
    if (groupMatch && playoffMatches.length) throw Error("Group results are locked after playoff generation");
    if (!groupMatch && isExisting && results[id].winner !== result.winner) {
      const affected = new Set([id]);
      for (const next of playoffMatches) {
        if (!next.sources.some(source => affected.has(source.match))) continue;
        if (results[next.id]) throw Error("Correction would change a completed downstream match");
        affected.add(next.id);
      }
    }
    return {...results, [id]: {winner: result.winner, method: result.method, rated: result.rated}};
  }

  return {generate, standings, qualify, playoffs, bracket, record};
})();

if (typeof module !== "undefined") module.exports = UCCRTournament;
