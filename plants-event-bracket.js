/* Reconstruct advancement from ordered historical results without inventing bye fights. */
const UCCREventBracket = (() => {
  function build(fights) {
    const matches = fights.filter(fight => /playoff|quarter.?final|semi.?final|\bfinals?\b|third.place|bronze/i.test(fight.stage));
    const nodes = matches.map((fight, index) => ({fight, index, next: null, depth: 0}));
    for (const node of nodes) {
      node.next = nodes.slice(node.index + 1).find(({fight}) =>
        fight.winner === node.fight.winner || fight.loser === node.fight.winner) ?? null;
    }
    for (const node of [...nodes].reverse()) if (node.next) node.depth = node.next.depth + 1;
    const finals = nodes.filter(node => !node.next && nodes.some(source => source.next === node));
    const title = finals.length === 1 ? finals[0] : nodes.length === 1 ? nodes[0] : null;
    if (!title) return {rounds: [], placements: nodes};
    const main = nodes.filter(node => {
      let last = node;
      while (last.next) last = last.next;
      return last === title;
    });
    const rounds = [...new Set(main.map(node => node.depth))].sort((a, b) => b - a)
      .map(depth => ({depth, nodes: main.filter(node => node.depth === depth)}));
    return {rounds, placements: nodes.filter(node => !main.includes(node))};
  }

  function connect(bracket, cards, nodes) {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("class", "archive-bracket-lines");
    svg.setAttribute("aria-hidden", "true");
    bracket.prepend(svg);
    const draw = () => {
      const bounds = bracket.getBoundingClientRect();
      svg.replaceChildren(...nodes.filter(node => node.next).map(node => {
        const a = cards[node.index].getBoundingClientRect();
        const b = cards[node.next.index].getBoundingClientRect();
        const x = a.right - bounds.left;
        const y = a.top + a.height / 2 - bounds.top;
        const end = b.left - bounds.left;
        const finish = b.top + b.height / 2 - bounds.top;
        const path = document.createElementNS(ns, "path");
        path.setAttribute("d", `M ${x} ${y} H ${(x + end) / 2} V ${finish} H ${end}`);
        return path;
      }));
    };
    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(bracket);
    for (const card of Object.values(cards)) observer.observe(card);
    return () => observer.disconnect();
  }
  return {build, connect};
})();

if (typeof module !== "undefined") module.exports = UCCREventBracket;
