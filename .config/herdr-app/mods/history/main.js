// Opens the focused terminal's history in Neovim, in place of the terminal.
// The terminal keeps running underneath and comes back when Neovim quits.
import { View, div } from "gpui-kit";
import { appHome, checking, closeOverlay, focused, hc, notify, props, run, terminals } from "herdr";

export default class History extends View {
  init(_props, cx) {
    if (checking()) return;
    const overlay = props().overlay;
    const { pane, terminal, shown } = focused() ?? {};
    cx.spawn(async (cx) => {
      try {
        if (!pane || !terminal || shown) return;
        const r = await hc(["run", "--bg", "--rm", "--no-parent", "--json", "--", "sh", `${appHome()}/mods/history/history.sh`, terminal]);
        if (r.code !== 0) throw new Error(r.stderr || r.stdout);
        const address = JSON.parse(r.stdout).address;
        // Herdr hears about the new terminal a moment later; showing it before that does nothing.
        for (let i = 0; i < 40 && !terminals().some((x) => x.address === address); i++) await cx.sleep(25);
        run("terminal.show", { terminal: address, pane });
      } catch (e) {
        notify({ title: "Could not open the history", body: String(e?.message ?? e), level: "error" });
      } finally {
        closeOverlay(overlay);
      }
    });
  }

  render() {
    return div();
  }
}
