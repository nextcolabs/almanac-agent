import { axios } from "@pipedream/platform";

// Almanac's connector at https://almanac.io/mcp, called one MCP tool at a time, the same calls the n8n node makes.
export default {
  type: "app",
  app: "almanac",
  propDefinitions: {
    docId: {
      type: "string",
      label: "Doc ID",
      description: "The doc's id, from Search Docs or the end of the doc's Almanac url (`/d/<id>`).",
    },
    content: {
      type: "string",
      label: "Markdown",
      description: "The doc's text as markdown.",
    },
  },
  methods: {
    _request($, config) {
      return axios($, config);
    },
    /**
     * Calls one Almanac MCP tool and returns its text answer.
     * @param {object} opts
     * @param {object} opts.$ the step's `$`, for request debugging
     * @param {string} opts.name the tool, such as `search_docs`
     * @param {object} opts.args its arguments; empty and missing values are left out
     * @returns {Promise<string>}
     */
    async callTool({ $ = this, name, args }) {
      const res = await this._request($, {
        method: "POST",
        url: "https://almanac.io/mcp",
        headers: {
          Authorization: `Bearer ${this.$auth.api_key}`,
          Accept: "application/json, text/event-stream",
        },
        data: {
          jsonrpc: "2.0",
          id: 1,
          method: "tools/call",
          params: {
            name,
            arguments: Object.fromEntries(Object.entries(args).filter(([, v]) => v !== undefined && v !== "")),
          },
        },
      });
      if (res.error) throw new Error(res.error.message);
      const text = (res.result.content ?? []).map((c) => c.text ?? "").join("\n");
      if (res.result.isError) throw new Error(text);
      return text;
    },
  },
};
