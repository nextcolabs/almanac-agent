import almanac from "../../almanac.app.mjs";

export default {
  key: "almanac-search-docs",
  name: "Search Docs",
  description: "Find docs by words in their title or text, best match first: up to 10, each with its id, title, url, and a snippet. [See the documentation](https://almanac.io/docs/claude/)",
  version: "0.0.1",
  type: "action",
  annotations: { destructiveHint: false, openWorldHint: true, readOnlyHint: true },
  props: {
    almanac,
    query: { type: "string", label: "Query", description: "Words to look for." },
  },
  async run({ $ }) {
    const text = await this.almanac.callTool({ $, name: "search_docs", args: { query: this.query } });
    $.export("$summary", `Searched Almanac for "${this.query}"`);
    return { text };
  },
};
