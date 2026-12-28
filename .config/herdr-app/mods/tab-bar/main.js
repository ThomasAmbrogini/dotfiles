// A small tmux-like bar: the space's name, then its tabs, numbered from 0 as in
// ctrl-s 0. Agents' tabs show their icon and state. Click a tab to go there.
import { View, div, image, svg } from "gpui-kit";
import { h_flex } from "gpui-base";
import { nextCommand, panes, run, settings, spaces, theme } from "herdr";

const WORDS = { blocked: "needs you", done: "finished", working: "working", idle: "idle" };

// A tab's own name, else what its agent is doing, else its program.
function label(tab, lead) {
  if (tab.named) return tab.name;
  const program = lead?.program?.name ?? lead?.title ?? "Terminal";
  if (!lead?.program?.agent) return program;
  const title = (lead.title ?? "").replace(/^[^\p{L}\p{N}\p{Ps}\p{Pi}~/]+/u, "").trim();
  return title && title !== lead.terminal && !/^[~/]/.test(title) ? title : program;
}

export default class TabBar extends View {
  init(_props, cx) {
    cx.spawn(async () => {
      for (;;) if ((await nextCommand()) === "new-tab") this.newTab();
    });
  }

  // tab.new goes after the current tab; one made in the background goes last.
  newTab() {
    const space = spaces().find((s) => s.active);
    run("tab.new", { focus: false });
    if (space) run("tab.select", { index: space.tabs.length + 1 });
  }

  render() {
    const t = theme();
    const all = panes();
    const space = spaces().find((s) => s.active);
    const tabs = (space?.tabs ?? []).map((tab, n) => {
      const mine = all.filter((p) => p.tab === tab.id);
      const agent = mine.find((p) => p.program?.agent);
      const name = label(tab, agent ?? mine[0]);
      const { icon, tint } = agent?.program ?? {};
      const ink = tab.active ? t.ansi2 : t.ansi0;
      // Status colors don't read on green: there, white wants you and black doesn't.
      const state = tab.active ? t[tab.status] : ["blocked", "done"].includes(tab.status) ? t.ansi15 : t.ansi0;
      return h_flex()
        .id(`tb-${tab.id}`)
        .h_full().min_w(0).px(8).gap(6).items_center().cursor_pointer()
        .when(tab.active, (el) => el.bg(t.background))
        .when(!tab.active, (el) => el.hover((s) => s.bg(t.ansi0 + "26")))
        .on_click(() => run("tab.select", { id: tab.id }))
        .when(!!icon, (el) => el.child(div().size(12).flex_none().child(tint ? svg(icon).size(12).text_color(ink) : image(icon).size(12))))
        .child(div().max_w(200).truncate().text_color(ink).child(`${n}:${name}`))
        .when(!!tab.status, (el) => el.child(div().flex_none().text_color(state ?? t.dim).child(WORDS[tab.status] ?? tab.status)));
    });
    return h_flex()
      .id("tab-bar")
      .size_full().items_center().overflow_hidden()
      .bg(t.ansi2).text_size(12).font_family(settings().font_family)
      .child(div().flex_none().px(8).text_color(t.ansi0).child(`[${space?.name ?? ""}]`))
      .children(tabs);
  }
}
