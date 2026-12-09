import almanac from "../../almanac.app.mjs";

export default {
  key: "almanac-update-doc",
  name: "Update Doc",
  description: "Replace a doc's markdown. Only what changed is merged, so people typing at the same time keep their words. Unless the workspace allows direct edits, it becomes a suggested edit a person accepts. [See the documentation](https://almanac.io/docs/claude/)",
  version: "0.0.1",
  type: "action",
  annotations: { destructiveHint: true, openWorldHint: true, readOnlyHint: false },
  props: {
    almanac,
    docId: { propDefinition: [almanac, "docId"] },
    content: { propDefinition: [almanac, "content"], description: "The whole doc as markdown." },
    why: { type: "string", label: "Why", description: "A few words on the reason, shown in the doc's history." },
  },
  async run({ $ }) {
    // A write sends back the base of the latest read, so Almanac merges only this change.
    const read = await this.almanac.callTool({ $, name: "read_doc", args: { doc_id: this.docId } });
    const base = read.match(/^base: (\S+)$/m)?.[1];
    if (!base) throw new Error(`Almanac returned no base for doc ${this.docId}, so it can't be updated safely.`);
    const text = await this.almanac.callTool({
      $,
      name: "write_doc",
      args: { doc_id: this.docId, content: this.content, base, why: this.why },
    });
    $.export("$summary", text.startsWith("Sent as suggestion") ? `Suggested an edit to doc ${this.docId}` : `Updated doc ${this.docId}`);
    return { text };
  },
};
