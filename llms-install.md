# Installing Almanac for an agent

Almanac is a remote MCP server. There is nothing to clone, build, or run locally.

1. Add this server to the agent's MCP settings (for Cline, `cline_mcp_settings.json`):

```json
{
  "mcpServers": {
    "almanac": {
      "type": "streamableHttp",
      "url": "https://almanac.io/mcp"
    }
  }
}
```

2. The first call opens Almanac's sign-in in the browser (OAuth 2.1). The person signs in with Google or GitHub, picks a workspace, chooses Can edit or Can read, and presses Allow. No API key is needed.
3. If the agent can't open a browser, the person makes a key in Almanac under Settings, Your agents (it starts with `alm_`) and the agent sends it as `Authorization: Bearer alm_...`.

The person needs an Almanac account, from https://almanac.io.
