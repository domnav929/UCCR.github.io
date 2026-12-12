/* Registration preview keeps contact fields and person names out of entrant data. */
const UCCRRegistration = (() => {
  const normalize = value => String(value ?? "").trim().toLowerCase();
  const defaultMapping = {name: "bot name", competitionClass: "class"};

  function preview(csv, competitionClass, bots, aliases = [], mapping = defaultMapping) {
    const nameColumn = normalize(mapping.name);
    const classColumn = normalize(mapping.competitionClass);
    if (!nameColumn || nameColumn === classColumn) throw Error("Select distinct robot and class headers");
    const rows = UCCRMatchCSV.parse(csv, [nameColumn, classColumn].filter(Boolean), "registration");
    const eligible = new Set(bots.filter(bot => bot.competition_class === competitionClass).map(bot => bot.id));
    const byName = new Map();
    function add(name, id) {
      const key = normalize(name);
      if (!key || !eligible.has(id)) return;
      if (!byName.has(key)) byName.set(key, new Set());
      byName.get(key).add(id);
    }
    for (const bot of bots) {
      add(bot.name, bot.id);
      add(bot.slug, bot.id);
    }
    for (const alias of aliases) add(alias.alias, alias.bot_id);

    const candidates = rows.map((row, index) => {
      const name = row[nameColumn];
      const key = normalize(name);
      const matches = key ? [...(byName.get(key) ?? [])] : [];
      const botId = matches.length === 1 ? matches[0] : null;
      let issue = "";
      if (!key) issue = "Missing robot name";
      else if (classColumn && normalize(row[classColumn]) !== normalize(competitionClass)) issue = "Wrong competition class";
      else if (matches.length > 1) issue = "Ambiguous robot";
      else if (!botId) issue = "Unmatched robot";
      return {row: index + 2, name, key, botId, issue};
    });
    const names = Map.groupBy(candidates, row => row.key);
    const identities = Map.groupBy(candidates.filter(row => !row.issue), row => row.botId);
    return candidates.map(({key, ...row}) => ({
      ...row,
      issue: row.issue || (names.get(key).length > 1 || identities.get(row.botId)?.length > 1 ? "Duplicate registration" : "")
    }));
  }

  return {preview};
})();
