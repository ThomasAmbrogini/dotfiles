// Every agent, in all spaces, in a popup like space-switcher. Type to filter,
// up/down and Enter to go, 0-9 to jump while the filter is empty, Esc to leave.
import { View, div, image, svg } from "gpui-kit";
import { v_flex, h_flex, InputState, Input, ScrollHandle } from "gpui-base";
import { agents, panes, run, theme, props, closeOverlay } from "herdr";

const WORDS = { blocked: "needs you", done: "finished", working: "working", idle: "idle" };

// The name someone gave it, else what it's doing, else its program.
function label(agent) {
  if (agent.pane_name) return agent.pane_name;
  const title = (agent.title ?? "").replace(/^[^\p{L}\p{N}\p{Ps}\p{Pi}~/]+/u, "").trim();
  return title && title !== agent.address && !/^[~/]/.test(title) ? title : agent.program?.name ?? "Agent";
}

export default class AgentSwitcher extends View {
  init(_props, cx) {
    this.at = null;
    this.scroll = ScrollHandle.new();
    this.input = InputState.new({ placeholder: "Go to an agent…" });
    this.input.on("change", (_e, cx) => {
      const text = this.input.value();
      const agent = /^[0-9]$/.test(text) ? agents()[Number(text)] : null;
      if (agent) return this.go({ agent });
      this.at = 0;
      cx.notify();
    });
    this.input.on("submit", () => this.go(this.rows()[this.at ?? 0]));
    this.input.focus();
  }

  rows() {
    const f = this.input.value().trim().toLowerCase();
    const all = panes();
    return agents()
      .map((agent, n) => {
        const name = label(agent);
        const program = agent.program?.name;
        const pane = all.find((p) => p.pane === agent.pane);
        const folder = pane?.cwd?.split("/").filter(Boolean).pop();
        return { agent, n, name, detail: [program !== name && program, agent.space_name, folder, pane?.branch].filter(Boolean).join(" · ") };
      })
      .filter((r) => !f || `${r.name} ${r.detail} ${WORDS[r.agent.status] ?? ""}`.toLowerCase().includes(f));
  }

  go(row) {
    if (!row) return;
    closeOverlay(props().overlay);
    run("agent.focus", { terminal: row.agent.address });
  }

  render() {
    const t = theme();
    const rows = this.rows();
    if (this.at === null) this.at = Math.max(0, rows.findIndex((r) => r.agent.focused));
    this.at = Math.max(0, Math.min(this.at, rows.length - 1));

    const line = (r, i) => {
      const { address, status, focused, program } = r.agent;
      const { icon, tint } = program ?? {};
      return h_flex()
        .id(`as-${address}`)
        .h(36).flex_none().px(10).gap(10).items_center().rounded(7).cursor_pointer()
        .when(i === this.at, (el) => el.bg(t.selected))
        .hover((s) => s.bg(t.hover))
        .on_click(() => this.go(r))
        .child(div().w(14).flex_none().text_size(11).text_color(t.dim).child(r.n < 10 ? String(r.n) : ""))
        .child(div().size(14).flex_none().when(!!icon, (el) => el.child(tint ? svg(icon).size(14).text_color(t.muted) : image(icon).size(14))))
        .child(div().flex_none().max_w(250).truncate().text_color(t.foreground).when(focused, (d) => d.font_semibold()).child(r.name))
        .child(div().flex_1().truncate().text_size(11).text_color(t.dim).child(r.detail))
        .child(div().flex_none().text_size(11).text_color(t[status] ?? t.dim).child(WORDS[status] ?? status));
    };

    return v_flex()
      .id("agent-switcher")
      .w_full().p(12).gap(8).bg(t.popover).text_size(13)
      .on_key_down((e, cx) => {
        if (e.key === "escape") return closeOverlay(props().overlay);
        if (!rows.length) return;
        if (e.key === "down") this.at = (this.at + 1) % rows.length;
        else if (e.key === "up") this.at = (this.at + rows.length - 1) % rows.length;
        else return;
        this.scroll.scroll_to_item(this.at);
        cx.stop_propagation();
        cx.notify();
      })
      .child(
        h_flex().h(36).flex_none().px(10).gap(8).items_center().rounded(9).border_1().border_color(t.border).bg(t.background)
          .child(svg("mods/workspace-chrome/search.svg").size(15).text_color(t.dim))
          .child(Input.new(this.input).flex_1().h_full().text_size(13).text_color(t.foreground)),
      )
      .when(!rows.length, (el) => el.child(div().px(10).py(8).text_color(t.dim).child("No agents")))
      .child(v_flex().id("as-list").max_h(400).overflow_y_scroll().track_scroll(this.scroll).children(rows.map(line)));
  }
}
