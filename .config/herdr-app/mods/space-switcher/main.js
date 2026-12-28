// Spaces in a popup, in place of the sidebar list. Type to filter, up/down and
// Enter to go, 1-9 to jump while the filter is empty, Esc to leave.
import { View, div, svg } from "gpui-kit";
import { v_flex, h_flex, InputState, Input, ScrollHandle } from "gpui-base";
import { agents, spaces, run, theme, props, closeOverlay } from "herdr";

const WORDS = { blocked: "needs you", done: "finished", working: "working", idle: "idle" };

export default class SpaceSwitcher extends View {
  init(_props, cx) {
    this.at = null;
    this.scroll = ScrollHandle.new();
    this.input = InputState.new({ placeholder: "Go to a space…" });
    this.input.on("change", (_e, cx) => {
      const text = this.input.value();
      const n = /^[1-9]$/.test(text) ? spaces()[Number(text) - 1] : null;
      if (n) return this.go({ space: n });
      this.at = 0;
      cx.notify();
    });
    this.input.on("submit", () => this.go(this.rows()[this.at ?? 0]));
    this.input.focus();
  }

  rows() {
    const f = this.input.value().trim().toLowerCase();
    const list = spaces()
      .map((space, i) => {
        const who = agents().filter((a) => a.space === space.id).map((a) => a.program?.name ?? "agent");
        const tabs = `${space.tabs.length} tab${space.tabs.length === 1 ? "" : "s"}`;
        return { space, n: i + 1, detail: [space.machine, space.branch, tabs, ...new Set(who)].filter(Boolean).join(" · ") };
      })
      .filter((r) => !f || `${r.space.name} ${r.space.folder} ${r.detail}`.toLowerCase().includes(f));
    return [...list, { create: true }];
  }

  go(row) {
    if (!row) return;
    closeOverlay(props().overlay);
    if (row.create) run("space.new");
    else run("space.select", { id: row.space.id });
  }

  render() {
    const t = theme();
    const rows = this.rows();
    if (this.at === null) this.at = Math.max(0, rows.findIndex((r) => r.space?.active));
    this.at = Math.min(this.at, rows.length - 1);

    const line = (r, i) => {
      const base = h_flex()
        .id(r.create ? "ss-new" : `ss-${r.space.id}`)
        .h(36).flex_none().px(10).gap(10).items_center().rounded(7).cursor_pointer()
        .when(i === this.at, (el) => el.bg(t.selected))
        .hover((s) => s.bg(t.hover))
        .on_click(() => this.go(r));
      if (r.create) return base.text_color(t.muted).child(div().w(14).child("+")).child("New space");
      const { status, active, name } = r.space;
      return base
        .child(div().w(14).flex_none().text_size(11).text_color(t.dim).child(r.n < 10 ? String(r.n) : ""))
        .child(div().flex_none().text_color(t.foreground).when(active, (d) => d.font_semibold()).child(name))
        .child(div().flex_1().truncate().text_size(11).text_color(t.dim).child(r.detail))
        .when(!!status, (el) => el.child(div().flex_none().text_size(11).text_color(t[status] ?? t.dim).child(WORDS[status] ?? status)));
    };

    return v_flex()
      .id("space-switcher")
      .w_full().p(12).gap(8).bg(t.popover).text_size(13)
      .on_key_down((e, cx) => {
        if (e.key === "escape") return closeOverlay(props().overlay);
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
      .child(v_flex().id("ss-list").max_h(400).overflow_y_scroll().track_scroll(this.scroll).children(rows.map(line)));
  }
}
