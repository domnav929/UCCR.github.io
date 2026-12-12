(async () => {
  const banner = document.querySelector("#event-status");
  if (!v2Ready || !window.UCCR?.client) {
    banner.textContent = "Live tournaments are unavailable.";
    return;
  }
  const db = window.UCCR.client;
  const title = document.querySelector("#event-title");
  const controls = document.querySelector("#event-controls");
  const view = document.querySelector("#event-view");
  const query = new URLSearchParams(location.search);
  const operator = query.has("manage");
  let id = query.get("id");
  let tournament;
  let eventList = [];
  let busy = false;
  let pending;
  let bracketObserver;
  const liveActions = new Set(["start", "record", "playoffs", "review", "finalize"]);

  function element(parent, tag, text) {
    const node = document.createElement(tag);
    node.textContent = text ?? "";
    parent.append(node);
    return node;
  }

  function button(parent, text, action) {
    const control = element(parent, "button", text);
    control.type = "button";
    control.addEventListener("click", () => run(action));
  }

  function field(form, name, caption, type = "text", initial = "") {
    const label = element(form, "label", caption);
    const input = element(label, "input");
    input.type = type;
    input.value = initial;
    input.name = name;
    input.required = true;
    return input;
  }

  async function run(action) {
    if (busy) return;
    busy = true;
    try {
      await action();
    } catch (error) {
      banner.textContent = error.message || "Tournament request failed.";
    } finally {
      busy = false;
    }
  }

  async function rpc(name, args) {
    const {data, error} = await db.rpc(name, args);
    if (error) throw error;
    return data;
  }

  async function save(action, data = {}) {
    id ??= crypto.randomUUID();
    const revision = tournament?.revision ?? 0;
    const fingerprint = JSON.stringify([id, revision, action, data]);
    if (pending?.fingerprint !== fingerprint) pending = {fingerprint, operation: crypto.randomUUID()};
    tournament = await rpc(liveActions.has(action) ? "uccr_save_tournament_live" : "uccr_save_tournament", {
      p_id: id, p_revision: revision, p_operation: pending.operation, p_action: action, p_data: data
    });
    pending = null;
    if (!query.has("id")) {
      query.set("id", id);
      history.replaceState(null, "", `?${query}`);
    }
    render();
  }

  async function load() {
    if (!id) eventList = (await rpc("uccr_list_tournaments", {p_manage: operator}))
      .filter(event => event.id !== "60cd2e38-579d-4ffe-8685-1d7f5fea42d6");
    const snapshot = id ? await rpc("uccr_get_tournament", {p_id: id}) : null;
    const previous = tournament;
    tournament = snapshot?.slug !== "synthetic-16-robot-rehearsal" && (operator || snapshot?.is_visible) ? snapshot : null;
    if (!operator && previous && tournament && previous.revision === tournament.revision && !banner.dataset.stale) return;
    delete banner.dataset.stale;
    render();
  }

  function createForm() {
    const setup = element(controls, "section");
    setup.className = "tournament-setup";
    element(setup, "h2", "Set up a Plants tournament");
    const form = element(setup, "form");
    form.className = "setup-fields";
    field(form, "name", "Tournament name");
    field(form, "event_date", "Event date", "date");
    const format = element(element(form, "label", "Format"), "select");
    format.name = "format";
    element(format, "option", "Round-robin groups, then playoffs").value = "groups";
    element(format, "option", "Single-elimination bracket").value = "single_elimination";
    const settings = element(form, "div");
    settings.className = "setup-group-settings";
    const groups = field(settings, "group_count", "Groups", "number", 4);
    const advance = field(settings, "advance", "Qualifiers per group", "number", 2);
    groups.min = advance.min = 1;
    groups.max = advance.max = 32;
    const formatHint = element(form, "p");
    formatHint.className = "setup-hint";
    function updateFormat() {
      settings.hidden = groups.disabled = advance.disabled = format.value === "single_elimination";
      formatHint.textContent = settings.hidden ? "Robots go straight into a bracket. Supports 2, 4, 8, 16 or 32 robots."
        : "Robots fight each opponent in their group. The top finishers advance to a bracket of 2, 4, 8, 16 or 32.";
    }
    format.addEventListener("change", updateFormat);
    updateFormat();
    const visibility = element(element(form, "label", "Show the schedule on the spectator site"), "input");
    visibility.name = "visible";
    visibility.type = "checkbox";
    form.addEventListener("submit", event => event.preventDefault());
    rosterForm(setup, async botIds => {
      if (!form.reportValidity()) return;
      const formData = new FormData(form);
      const visible = formData.has("visible");
      formData.delete("visible");
      const data = {...Object.fromEntries(formData), bot_ids: botIds, visible};
      id ??= crypto.randomUUID();
      tournament = await rpc("uccr_setup_tournament", {p_id:id, p_data:data});
      query.set("id", id);
      history.replaceState(null, "", `?${query}`);
      render();
    });
  }

  async function rows(table, columns, order, filter) {
    const result = [];
    for (let offset = 0; ; offset += 500) {
      let request = db.from(table).select(columns).order(order).range(offset, offset + 499);
      if (filter) request = request.eq(...filter);
      const {data, error} = await request;
      if (error) throw error;
      result.push(...data);
      if (data.length < 500) return result;
    }
  }

  function rosterForm(parent = controls, generate) {
    const form = element(parent, "section");
    form.className = "registration-import";
    element(form, "h2", "Import registrations");
    const options = element(form, "details");
    element(options, "summary", "CSV column settings");
    const nameHeader = field(options, "robot_header", "Robot name column", "text", "Bot Name");
    const classHeader = field(options, "class_header", "Class column (optional)", "text");
    classHeader.required = false;
    const label = element(form, "label", "Paste registration CSV");
    const csv = element(label, "textarea");
    const output = element(form, "div");
    form.addEventListener("input", () => output.replaceChildren());
    const file = element(element(form, "label", "Or choose a CSV file"), "input");
    file.type = "file";
    file.accept = ".csv,text/csv";
    file.addEventListener("change", () => run(async () => {
      const selected = file.files[0];
      if (!selected) return;
      if (selected.size > 1000000) throw Error("CSV exceeds size limit.");
      csv.value = await selected.text();
      output.replaceChildren();
    }));
    button(form, "Preview CSV", async () => {
      output.replaceChildren();
      const input = csv.value;
      const mapping = {name: nameHeader.value, competitionClass: classHeader.value};
      const competitionClass = tournament?.competition_class ?? "plants";
      const [bots, aliases] = await Promise.all([
        rows("bots", "id,name,slug,competition_class,archived_at", "id", ["competition_class", competitionClass]),
        rows("uccr_bot_aliases", "bot_id,alias", "id")
      ]);
      if (csv.value !== input || nameHeader.value !== mapping.name || classHeader.value !== mapping.competitionClass) return;
      const preview = UCCRRegistration.preview(input, competitionClass,
        bots.filter(bot => !bot.archived_at && !bot.slug.startsWith("rehearsal-review-") && !bot.slug.startsWith("qa-fixture-")), aliases, mapping);
      element(output, "p", `${preview.filter(row => !row.issue).length} of ${preview.length} robots matched`);
      const list = element(output, "ul");
      list.className = "registration-preview";
      for (const row of preview) element(list, "li", `Row ${row.row} · ${row.name} · ${row.issue || "Matched"}`);
      if (preview.every(row => !row.issue)) {
        button(output, generate ? "Generate schedule" : "Save reviewed roster", () => {
          const botIds = preview.map(row => row.botId);
          return generate ? generate(botIds) : save("set_roster", {bot_ids:botIds});
        });
      }
    });
    if (!generate) button(controls, "Lock roster and generate groups", () => save("lock"));
  }

  function standings() {
    const groups = Array.from({length: tournament.group_count}, (_, index) =>
      tournament.entrants.filter(robot => robot.group === index + 1).map(robot => robot.id));
    const matches = tournament.live_matches.filter(match => match.stage === "groups").map(match => ({
      id: match.key, group: match.group - 1, pair: [match.a, match.b]
    }));
    const results = Object.fromEntries(tournament.live_matches.filter(match => match.method)
      .map(match => [match.key, {winner: match.winner}]));
    return groups.map((_, index) => UCCRTournament.standings({matches, groups}, results, index));
  }

  function startPlayoffs(names, groups) {
    const reviewed = [];
    for (const [group, standingsRows] of groups.entries()) {
      let position = 0;
      for (const {ids} of standingsRows) {
        let order = ids;
        if (ids.length > 1 && position < tournament.advance) {
          const labels = ids.map(id => names.get(id));
          const review = window.prompt(
            `Review group ${group + 1}, place ${position + 1}. Order tied robots using their numbers: ${labels.map((name, i) => `${i + 1} = ${name}`).join(", ")}`
          );
          if (review === null) return;
          order = review.split(",").map(slot => ids[Number(slot) - 1]);
          if (order.length !== ids.length || order.some(id => !id) || new Set(order).size !== ids.length) {
            throw Error("Enter each listed robot number exactly once.");
          }
        }
        reviewed.push(...order);
        position += ids.length;
      }
    }
    return save("playoffs", {order: reviewed});
  }

  function resultForm(parent, match, names) {
    const details = element(parent, "details");
    element(details, "summary", match.method ? "Correct result" : "Record result");
    const form = element(details, "form");
    const winner = element(element(form, "label", "Winner"), "select");
    element(winner, "option", "Choose winner").value = "";
    for (const id of [match.a, match.b]) element(winner, "option", names.get(id)).value = id;
    winner.value = match.winner ?? "";
    const method = element(element(form, "label", "Method"), "select");
    const methods = [["decision", "Decision"], ["ko", "Knockout"], ["tap-out", "Tap-out"],
      ["forfeit", "Forfeit"], ["unknown", "Unknown"]];
    if (match.stage === "groups") methods.push(["void", "No contest"]);
    for (const [value, caption] of methods) element(method, "option", caption).value = value;
    method.value = match.method ?? "decision";
    const rated = element(element(form, "label", "Count toward ratings"), "input");
    rated.type = "checkbox";
    rated.checked = match.method ? match.rated : true;
    const sync = () => {
      winner.disabled = method.value === "void";
      winner.required = !winner.disabled;
      rated.disabled = ["forfeit", "void", "unknown"].includes(method.value);
      if (rated.disabled) rated.checked = false;
    };
    method.addEventListener("change", sync);
    sync();
    const reason = match.method ? field(form, "reason", "Correction reason") : null;
    element(form, "button", match.method ? "Save correction" : "Save result");
    form.addEventListener("submit", event => {
      event.preventDefault();
      run(() => save("record", {key: match.key, winner: winner.disabled ? null : winner.value,
        method: method.value, rated: rated.checked, ...(reason ? {reason: reason.value} : {})}));
    });
  }

  function displayMatch(parent, match, names) {
    const row = element(parent, "div");
    row.className = "rehearsal-match";
    row.id = "fight-" + match.key;
    row.dataset.status = match.method ? "complete" : match.a && match.b ? "ready" : "waiting";
    element(row, "small", match.key);
    const pairing = element(row, "div");
    pairing.className = "fight-pair";
    for (const id of [match.a, match.b]) {
      element(pairing, id && id === match.winner ? "strong" : "span", names.get(id) ?? "Awaiting winner");
    }
    if (match.a && match.b && tournament.forecast) {
      const [a, b] = [match.a, match.b].sort();
      const p = tournament.forecast.pairs?.[`${a}:${b}`] ?? tournament.forecast.probability;
      if (typeof p === "number") element(row, "p", `Frozen forecast · ${names.get(a)} ${(p * 100).toFixed(1)}%`);
    }
    if (match.method) element(row, "p", match.winner
      ? `${names.get(match.winner)} won · ${match.method}${match.rated ? " · rated" : ""}` : "No contest");
    if (operator && match.a && match.b &&
        (tournament.phase === "groups" || (tournament.phase === "playoffs" && match.stage === "playoffs"))) {
      resultForm(row, match, names);
    }
    return row;
  }

  function displayBracket(matches, names) {
    const section = element(view, "section");
    element(section, "h2", "Playoff bracket");
    const scroller = element(section, "div");
    scroller.className = "bracket-scroll";
    scroller.tabIndex = 0;
    scroller.setAttribute("aria-label", "Playoff bracket, scroll horizontally for later rounds");
    const bracket = element(scroller, "div");
    bracket.className = "live-bracket";
    const cards = new Map();
    const rounds = [...new Set(matches.map(match => match.round))].sort((a, b) => a - b);
    for (const round of rounds) {
      const lane = element(bracket, "section");
      element(lane, "h3", round === rounds.at(-1) ? "Final" : round === rounds.at(-2) ? "Semifinals" : "Round " + round);
      const column = element(lane, "div");
      column.className = "bracket-column";
      for (const match of matches.filter(match => match.round === round)) {
        const card = displayMatch(column, match, names);
        card.querySelector("details")?.addEventListener("toggle", draw);
        cards.set(match.key, card);
      }
    }
    const namespace = "http://www.w3.org/2000/svg";
    const connections = document.createElementNS(namespace, "svg");
    connections.classList.add("bracket-connections");
    connections.setAttribute("aria-hidden", "true");
    bracket.prepend(connections);
    // The server advances slot 1 or 2 to slot 1, slot 3 or 4 to slot 2, and so on.
    function draw() {
      const bounds = bracket.getBoundingClientRect();
      const lines = [];
      for (const match of matches) {
        const position = Number(match.key.split("-").at(-1));
        const next = cards.get(`P${match.round + 1}-${Math.ceil(position / 2)}`);
        if (!next) continue;
        const source = cards.get(match.key).getBoundingClientRect();
        const target = next.getBoundingClientRect();
        const x1 = source.right - bounds.left;
        const x2 = target.left - bounds.left;
        const y1 = source.top + source.height / 2 - bounds.top;
        const y2 = target.top + target.height / 2 - bounds.top;
        const middle = (x1 + x2) / 2;
        const line = document.createElementNS(namespace, "path");
        line.setAttribute("d", `M ${x1} ${y1} H ${middle} V ${y2} H ${x2}`);
        if (match.winner) line.classList.add("bracket-advanced");
        lines.push(line);
      }
      connections.replaceChildren(...lines);
    }
    bracketObserver = new ResizeObserver(draw);
    bracketObserver.observe(bracket);
    for (const card of cards.values()) bracketObserver.observe(card);
    return section;
  }

  function finalizationForm() {
    const form = element(controls, "form");
    const date = field(form, "date", "Event date", "date", tournament.event_date ?? "");
    date.readOnly = Boolean(tournament.event_date);
    field(form, "reason", "Publication review note");
    element(form, "button", "Publish reviewed Plants results");
    form.addEventListener("submit", event => {
      event.preventDefault();
      const data = new FormData(form);
      run(() => save("finalize", {date: data.get("date"), reason: data.get("reason")}));
    });
  }

  function render() {
    const scrollPosition = view.querySelector(".bracket-scroll")?.scrollLeft ?? 0;
    bracketObserver?.disconnect();
    controls.replaceChildren();
    view.replaceChildren();
    if (operator) button(controls, "Reload tournament", load);
    if (!tournament) {
      title.textContent = "Plants tournament";
      banner.textContent = query.has("id") ? "Tournament unavailable."
        : operator ? "Create a tournament draft or open an existing event."
        : eventList.length ? "Choose a tournament." : "No tournaments are listed.";
      if (operator && !query.has("id")) createForm();
      if (!query.has("id")) {
        const list = element(view, "ul");
        for (const item of eventList) {
          const target = element(element(list, "li"), "a", item.name);
          target.href = `?id=${encodeURIComponent(item.id)}${operator ? "&manage" : ""}`;
          if (item.event_date) target.after(` · ${item.event_date}`);
        }
      }
      return;
    }
    title.textContent = tournament.name;
    const phaseLabels = {groups: "Group play", playoffs: "Playoffs", review: "Review", finalized: "Finalized"};
    banner.textContent = tournament.phase
      ? `${phaseLabels[tournament.phase]} · ${tournament.live_matches.filter(match => match.method).length} recorded fights`
      : tournament.state === "registration_locked"
      ? `Registration locked · ${tournament.entrants.length} robots · ${tournament.matches.length} group fights scheduled`
      : `${tournament.state === "cancelled" ? "Cancelled" : "Draft"} · ${tournament.entrants.length} registrations`;
    if (tournament.event_date) banner.textContent += ` · ${tournament.event_date}`;
    if (operator && tournament.state === "draft") rosterForm();
    if (operator && tournament.state === "registration_locked") {
      const link = element(controls, "a", "Open spectator view");
      link.href = `?id=${encodeURIComponent(id)}`;
      link.target = "_blank";
      link.rel = "noopener";
      button(controls, tournament.is_visible ? "Hide schedule" : "Publish schedule",
        () => save("set_visibility", {visible: !tournament.is_visible}));
    }
    if (operator && tournament.state !== "cancelled" && tournament.phase !== "finalized") {
      button(controls, "Cancel tournament", () => {
        if (window.confirm("Cancel this tournament? Its record will be retained.")) return save("cancel");
      });
    }
    const names = new Map(tournament.entrants.map(robot => [robot.id, robot.name]));
    if (tournament.state !== "registration_locked") return;
    const groupStandings = tournament.phase ? standings() : null;
    if (operator && !tournament.phase) button(controls, "Start group play", () => save("start"));
    if (operator && tournament.phase === "groups" && tournament.live_matches.every(match => match.method)) {
      button(controls, "Review qualifiers and generate playoffs", () => startPlayoffs(names, groupStandings));
    }
    if (operator && tournament.phase === "playoffs" && tournament.live_matches.every(match => match.method)) {
      button(controls, "Review completed results", () => save("review"));
    }
    if (operator && tournament.phase === "review") finalizationForm();
    if (tournament.forecast) element(view, "p", "Pre-event forecasts were frozen before the first fight.");
    if (["groups", "playoffs"].includes(tournament.phase)) {
      const upcoming = tournament.live_matches.filter(match =>
        match.stage === tournament.phase && !match.method && match.a && match.b).slice(0, 3);
      if (upcoming.length) {
        const section = element(view, "section");
        element(section, "h2", "Upcoming fights");
        const list = element(section, "ol");
        for (const match of upcoming) {
          const link = element(element(list, "li"), "a", `${names.get(match.a)} vs ${names.get(match.b)}`);
          link.href = "#fight-" + match.key;
        }
      }
    }
    if (tournament.official_event) {
      const rankings = element(view, "a", "View published event results");
      rankings.href = `plants-rankings.html#event/${encodeURIComponent(tournament.official_event)}`;
    }
    const playoffMatches = tournament.live_matches?.filter(match => match.stage === "playoffs") ?? [];
    if (playoffMatches.length) displayBracket(playoffMatches, names).querySelector(".bracket-scroll").scrollLeft = scrollPosition;
    for (let group = 1; tournament.format !== "single_elimination" && group <= tournament.group_count; group++) {
      const section = element(view, "section");
      element(section, "h2", `Group ${group}`);
      if (groupStandings) {
        for (const {ids, wins} of groupStandings[group - 1]) {
          element(section, "p", `${ids.map(id => names.get(id)).join(" / ")} · ${wins} wins`);
        }
        const groupResults = playoffMatches.length ? element(section, "details") : section;
        if (playoffMatches.length) element(groupResults, "summary", "Group fight results");
        for (const match of tournament.live_matches.filter(match => match.group === group)) displayMatch(groupResults, match, names);
        continue;
      }
      element(section, "p", tournament.entrants.filter(robot => robot.group === group).map(robot => robot.name).join(" · "));
      for (const match of tournament.matches.filter(match => match.group === group)) {
        element(section, "p", `Round ${match.round} · ${names.get(match.a)} vs ${names.get(match.b)}`);
      }
    }
  }

  await run(async () => {
    if (operator && await rpc("is_site_admin") !== true) {
      banner.textContent = "Sign in as an officer to manage tournaments.";
      const link = element(controls, "a", "Open site editor to sign in");
      link.href = "admin.html";
      return;
    }
    if(operator&&db.auth?.getSession) {
      const session=await db.auth.getSession();
      window.UCCRAdminNavigation?.setSession?.(db,session.data?.session?.user);
    }
    await load();
    if (!operator && id) setInterval(() => run(async () => {
      try { await load(); }
      catch (error) {
        banner.dataset.stale = "true";
        throw Error("Updates temporarily unavailable. The last loaded results are shown.");
      }
    }), 5000);
  });
})();
