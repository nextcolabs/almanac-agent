import almanac from "../../almanac.app.mjs";

export default {
  key: "almanac-create-doc",
  name: "Create Doc",
  description: "Create a doc in a folder, or in the Inbox without one. [See the documentation](https://almanac.io/docs/claude/)",
  version: "0.0.1",
  type: "action",
  annotations: { destructiveHint: false, openWorldHint: true, readOnlyHint: false },
  props: {
    almanac,
    title: { type: "string", label: "Title", description: "The doc title." },
    content: { propDefinition: [almanac, "content"], optional: true },
    folderId: { type: "string", label: "Folder ID", description: "Leave empty for the Inbox.", optional: true },
  },
  async run({ $ }) {
    const text = await this.almanac.callTool({
      $,
      name: "create_doc",
      args: { title: this.title, content: this.content, folder_id: this.folderId },
    });
    const id = text.match(/Created doc (\S+?)\.?$/)?.[1];
    $.export("$summary", `Created doc ${id}`);
    return { id, text };
  },
};
