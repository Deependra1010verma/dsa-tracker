import assert from "node:assert/strict";
export async function grade({
  p,
  seed,
  hidden: h,
  calls,
  delivered,
  cancelled,
  report,
  pause,
  check,
}) {
  const role = (r, name) => p.getByRole(r, { name, exact: true }),
    btn = (n) => role("button", n),
    click = (n) => btn(n).click(),
    field = (n) => p.getByLabel(n, { exact: true }),
    text = (t) => p.getByText(t, { exact: true }).first().waitFor(),
    attr = async (l, k, v) => assert.equal(await l.getAttribute(k), v);
  switch (seed) {
    case "intake":
    case "routing": {
      check("Read the live exception, validate urgency and escalate once");
      await text("T7 · Open");
      await field("Urgency").fill("0");
      await click("Escalate");
      await text("Invalid urgency");
      const level=h?3:2;
      await field("Urgency").fill(String(level));
      await click("Escalate");
      await text("T7 · Escalated "+level);
      await click("Retry");
      await text("Already escalated");
      if(seed==="routing"){
        check("Show the assigned queue from the API");
        await click("Check queue");
        await text(h?"Rapid desk":"Standard desk");
      }
      return;
    }
    case "forms":
    case "limit":
    case "tickets": {
      const cap = seed === "forms" ? 5000 : seed === "limit" ? 100 : 8,
        label = seed === "tickets" ? "Tickets" : "Amount in cents",
        f = field(label);
      check("Reject invalid values and clear old confirmation");
      for (const n of h ? ["", "-1", String(cap + 1)] : ["0", "1.5"]) {
        await f.fill(n);
        await click("Confirm");
        assert.equal(await p.getByText(/accepted/).count(), 0);
      }
      check("Submit a valid integer using Enter");
      const n = h ? cap : Math.min(cap, 2);
      await f.fill(String(n));
      await f.press("Enter");
      await text(n + (seed === "tickets" ? " tickets" : " cents") + " accepted");
      await f.fill("0");
      assert.equal(await p.getByText(/accepted/).count(), 0);
      break;
    }
    case "responsive": {
      for (const width of h ? [360, 1040] : [320, 1100]) {
        check("Check reading order, width and columns at " + width + "px");
        await p.setViewportSize({ width, height: 510 });
        const boxes = [];
        for (const n of ["Parts", "Orders", "Returns"])
          boxes.push(await role("heading", n).boundingBox());
        assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
        assert.equal(await p.getByText(/SKU(?:SKU){19}/).count(), 3);
        assert.ok(
          width < 500
            ? boxes[0].y < boxes[1].y && boxes[1].y < boxes[2].y
            : boxes[0].x < boxes[1].x && boxes[1].x < boxes[2].x,
        );
      }
      break;
    }
    case "focus": {
      check("Open Navigation with Enter and return focus to Menu");
      const b = btn("Menu");
      await b.focus();
      await p.keyboard.press("Enter");
      await role("dialog", "Navigation").waitFor();
      assert.ok(
        await role("dialog", "Navigation").evaluate((el) => el.contains(document.activeElement)),
      );
      if (h) await click("Close");
      else await p.keyboard.press("Escape");
      await role("dialog", "Navigation").waitFor({ state: "hidden" });
      await pause(50);
      assert.ok(await b.evaluate((el) => el === document.activeElement));
      break;
    }
    case "closures": {
      check("Choose a matching city with arrows and Enter");
      const c = role("combobox", "City");
      await c.fill("b");
      await role("option", "Berlin").waitFor();
      await c.press(h ? "ArrowUp" : "ArrowDown");
      await c.press("Enter");
      assert.equal(await c.inputValue(), h ? "Berlin" : "Bengaluru");
      await c.fill("zz");
      await text("No locations");
      await c.press("Escape");
      await attr(c, "aria-expanded", "false");
      break;
    }
    case "promises": {
      check("Debounce input and ignore old responses");
      const f = field("Directory");
      await f.fill("x");
      await f.fill("a");
      await pause(310);
      await f.fill(h ? "ba" : "ab");
      await pause(840);
      await text(h ? "BA" : "AB");
      assert.deepEqual(calls, ["a", h ? "ba" : "ab"]);
      if (h) {
        await f.fill("bad");
        await text("Search failed");
      }
      break;
    }
    case "unions":
      check("Reject invalid totals and retry only Pending");
      await text("42");
      await click("Retry Pending");
      await text("7");
      assert.equal(calls.filter((x) => x === "Paid").length, 1);
      break;
    case "architecture": {
      const refs = async () => Promise.all((await p.getByRole("row").all()).slice(1)
        .map(row=>row.getByRole("cell").first().innerText()));
      const header = p.getByRole("columnheader", { name: "Amount" });
      check("Keep equal amounts in input order when changing sort direction");
      await click("Amount");
      await attr(header, "aria-sort", "descending");
      assert.deepEqual(await refs(), ["B","A","C"]);
      if (h) {
        await click("Amount");
        await attr(header, "aria-sort", "ascending");
        assert.deepEqual(await refs(), ["A","C","B"]);
      }
      check("Filter the sorted rows and show an empty result");
      await field("Filter").fill(h ? "c" : "a");
      assert.equal(await p.getByRole("row").count(), 2);
      await text(h ? "C" : "A");
      await field("Filter").fill("Z");
      await text("No rows");
      break;
    }
    case "keys":
    case "tree": {
      const [a, b, c] =
        seed === "keys" ? ["Proposal", "Reply", "Agreed"] : ["Workspace", "Reports", "May.csv"];
      check("Expand two levels and collapse the parent");
      await click(a);
      await click(b);
      await text(c);
      await click(h ? a : b);
      await p.getByText(c).waitFor({ state: "hidden" });
      break;
    }
    case "state":
    case "basket": {
      check("Count units, prevent negative quantities and total cents");
      await click("Remove Tea");
      await text("0 cents");
      await click("Add Tea");
      await click("Add Bun");
      await text((seed === "basket" ? 185 : 205) + " cents");
      if (h) {
        await click("Remove Bun");
        await text("125 cents");
      }
      break;
    }
    case "effects":
      check("Ignore repeated deliveries and reset the unread count");
      await click("Deliver A");
      await click("Deliver A");
      await text("1 unread");
      await click("Mark read");
      await text("0 unread");
      await click("Deliver B");
      await text("1 unread");
      if (h) {
        await click("Reconnect");
        await pause(150);
        await click("Deliver A");
        await text("1 unread");
      }
      break;
    case "races":
      check("Lock while pending, undo rejection and permit retry");
      await click("Reviewed");
      assert.ok(await btn("Reviewed").isDisabled());
      await attr(btn("Reviewed"), "aria-pressed", "true");
      await text("Rejected. Try again.");
      await attr(btn("Reviewed"), "aria-pressed", "false");
      await click("Reviewed");
      await text("Confirmed");
      assert.deepEqual(calls, ["true", "true"]);
      break;
    case "storage": {
      check("Save contact through reload and clear it on confirmation");
      const n = h ? "Lin" : "Ana",
        f = field("Contact");
      assert.ok(await btn("Continue").isDisabled());
      await f.fill(n);
      await p.reload();
      await click("Continue");
      await text("Confirm " + n);
      await click("Back");
      assert.equal(await f.inputValue(), n);
      await click("Continue");
      await click("Confirm");
      await p.reload();
      await f.waitFor();
      assert.equal(await f.inputValue(), "");
      break;
    }
    case "http-cache":
      check("Auto-load overlapping pages, retry failure and stop at end");
      await click("Retry");
      await text("End of activity");
      assert.deepEqual(await p.getByRole("listitem").allTextContents(), ["A", "B", h ? "D" : "C"]);
      assert.deepEqual(calls, ["first", "second", "second"]);
      break;
    case "performance":
      check("Preserve summary DOM during note edits and update count");
      await text("0 entries");
      const stable = await p.getByText("0 entries", { exact: true }).elementHandle();
      await field("Note").fill("draft");
      await text("0 entries");
      assert.ok(await stable.evaluate((node) => node.isConnected));
      await click("Add entry");
      await text("1 entries");
      if (h) {
        await click("Add entry");
        await text("2 entries");
      }
      break;
    case "todo":
      check("Add two tasks and remove only the chosen task");
      for (const n of ["Buy", "Ship"]) {
        await field("Task").fill(n);
        await click("Add");
      }
      await click("Remove " + (h ? "Buy" : "Ship"));
      await btn("Remove " + (h ? "Ship" : "Buy")).waitFor();
      assert.equal(await p.getByRole("listitem").count(), 1);
      break;
    case "tabs":
      check("Move between tabs by keyboard");
      await role("tab", "Open").press("ArrowRight");
      await attr(role("tab", "Closed"), "aria-selected", "true");
      await text("Archived jobs");
      if (h) {
        await p.keyboard.press("ArrowLeft");
        await text("Active jobs");
      }
      break;
    case "clock":
      check("Start once and count down to zero");
      await click("Start");
      await text("2 seconds");
      await text("1 seconds");
      await text("0 seconds");
      assert.equal(await p.getByRole("progressbar").evaluate((e) => e.value), 2);
      break;
    case "theme":
      check("Persist the selected theme across refresh");
      await click("Switch theme");
      await p.reload();
      await text("Dark");
      if (h) {
        await click("Switch theme");
        await text("Light");
      }
      break;
    case "stock":
      check("Counter must remain between zero and three");
      for (let i = 0; i < 4; i++) await click("Add");
      await text("3 parts");
      await click("Use");
      await text("2 parts");
      if (h) {
        for (let i = 0; i < 3; i++) await click("Use");
        await text("0 parts");
      }
      break;
    case "guard":
      check("Reject the first response, then recover");
      await click("Load");
      await text("Invalid receipt");
      await click("Load");
      await text(h ? "0 cents" : "24 cents");
      break;
    case "receiver":
      check("Keep the class instance as receiver");
      await click("Record");
      await text("1 calls");
      if (h) {
        await click("Record");
        await text("2 calls");
      }
      break;
    case "delegation":
      check("Handle a click inside the button");
      for (const name of h ? ["Bun", "Tea"] : ["Tea", "Bun"]) {
        await p.getByText(name, { exact: true }).click();
        await text("Picked " + name);
      }
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      break;
    case "escape":
      check("Display the original customer text");
      await text(h ? "<em>Tea & Bun</em>" : "<b>Receipt</b>");
      break;
    case "queue":
      check("Do rapid updates accumulate?");
      await click("Queue");
      await click("Queue");
      if (h) await click("Queue");
      await text(h ? "3 pending" : "2 pending");
      await click("Reset");
      await text("0 pending");
      break;
    case "identity": {
      check("Preserve the draft by receipt ID");
      const note = field(h ? "Note B" : "Note A");
      await note.fill("Private");
      await click("Reverse");
      assert.equal(await note.inputValue(), "Private");
      assert.ok(
        await field("Note B").evaluate(
          (b, a) => !!(b.compareDocumentPosition(a) & Node.DOCUMENT_POSITION_FOLLOWING),
          await field("Note A").elementHandle(),
        ),
      );
      break;
    }
    case "mutate":
      check("The assignment count must change");
      await click("Assign");
      await text("1 assigned");
      if (h) {
        await click("Assign");
        await text("2 assigned");
      }
      break;
    case "subscribe":
      check("Remove a disconnected listener");
      await click("Disconnect");
      await click("Deliver A");
      await text("0 deliveries");
      await click("Connect");
      await click("Deliver A");
      await text("1 deliveries");
      if (h) {
        await click("Deliver B");
        await text("2 deliveries");
      }
      break;
    case "pager":
      check("Request each page once");
      await text("PAGE1");
      await field("Note").fill(h ? "hello" : "x");
      await click("Next");
      await text("PAGE2");
      assert.deepEqual(calls, ["page1", "page2"]);
      break;
    case "toast":
      check("Dismiss the status manually and by timer");
      await click("Save");
      await p.getByRole("status").waitFor();
      if (h) {
        await click("Dismiss");
        await p.getByRole("status").waitFor({ state: "hidden" });
        await click("Save");
        await text("Saved");
      }
      await p.getByRole("status").waitFor({ state: "hidden" });
      break;
    case "route":
      check("Synchronize history and rendered details");
      await click("Open details");
      await role("heading", "Receipt A").waitFor();
      assert.equal(new URL(p.url()).hash, "#receipt-A");
      if (h) await p.goBack();
      else await click("Back");
      await role("heading", "Receipts").waitFor();
      break;
    case "overlap": {
      check("Select the second page and retry only the failed summary");
      await click("Connect");
      await text("Summary unavailable");
      await click("First");
      await click("Second");
      await text("B · 50");
      await pause(850);
      await text("B · 50");
      await click("Retry summary");
      await text("Count 2");
      await text("B · 50");
      assert.deepEqual(delivered, [
        "/api/session",
        "/api/summary",
        "/api/receipts?page=1",
        "/api/receipts?page=0",
        "/api/summary",
      ]);
      break;
    }
    case "ledger": {
      check("Start a session and page through owned receipts");
      await click("Sign in");
      await text("A · " + (h ? 70 : 30));
      await click("Next");
      await text("B · 50");
      if (h) {
        await click("Previous");
        await text("A · 70");
      }
      check("Validate, create and update the owned receipt");
      const cents = field("Cents");
      await cents.fill("0");
      await click("Create");
      await text("Invalid amount");
      await cents.fill(h ? "15" : "24");
      await click("Create");
      await text("R1 · " + (h ? 15 : 24));
      await cents.fill(h ? "77" : "32");
      await click("Update");
      await text("R1 · " + (h ? 77 : 32));
      check("Clear private rows on expiry and sign in again");
      await click("Expire session");
      await text("Session expired");
      assert.equal(await p.getByText(/^R1 ·/).count(), 0);
      await click("Sign in");
      await text("A · " + (h ? 70 : 30));
      break;
    }
    case "receipts":
    case "reserve":
    case "return": {
      const stock = h ? 70 : 30,
        n = h ? 4 : 2;
      check("Load stock, filter and restore the result");
      await text("A · " + stock);
      await field("Search").fill("zz");
      await text("No receipts");
      await field("Search").fill("");
      if (seed === "reserve") {
        await field("Units").fill(String(stock - 4));
        await click("Save");
        await text("Insufficient stock");
      }
      check("Handle a stale version, refresh and retry");
      await field("Units").fill(String(n));
      await click("Save");
      await text("Version changed");
      await click("Refresh");
      await text("Revision 1");
      await click("Save");
      await text("A · " + (stock + (seed === "return" ? n : -n)));
      await text("Saved");
      await text("Revision 2");
      await click("Replay");
      await text("Already saved");
      break;
    }
    case "radio": {
      check("Select with arrows and expose a named group");
      await role("radiogroup", "Shipping").waitFor();
      const a = role("radio", "Standard"),
        b = role("radio", "Express");
      assert.ok(await a.isChecked());
      await a.press(h ? "ArrowRight" : "ArrowLeft");
      assert.ok(await b.isChecked());
      assert.ok(await b.evaluate((x) => x.matches(":focus")));
      await b.press("ArrowRight");
      assert.ok(await a.isChecked());
      await b.click();
      assert.ok(await b.isChecked());
      break;
    }
    case "menu": {
      check("Move focus, close with Escape and restore Actions");
      const trigger = btn("Actions");
      await trigger.press("Enter");
      const focused = async (n) =>
        assert.ok(await role("menuitem", n).evaluate((e) => e.matches(":focus")));
      await focused("Edit");
      await p.keyboard.press(h ? "ArrowUp" : "ArrowDown");
      await focused("Archive");
      await p.keyboard.press("Escape");
      assert.ok(await trigger.evaluate((e) => e.matches(":focus")));
      await trigger.click();
      if (h) await p.keyboard.press("ArrowDown");
      await p.keyboard.press("Enter");
      await role("menuitem", "Edit").waitFor({ state: "hidden" });
      await text(h ? "Archive" : "Edit");
      break;
    }
    case "undo": {
      check("Drop only the pending batch");
      await text("0 posted");
      await click("Batch");
      await click("Batch");
      await click("Undo");
      await pause(670);
      await text("0 posted");
      for (let i = 0; i < (h ? 3 : 2); i++) await click("Batch");
      await text("0 posted");
      await text(h ? "3 posted" : "2 posted");
      await click("Undo");
      await text(h ? "3 posted" : "2 posted");
      break;
    }
    case "flush": {
      check("Publish only the latest message, once");
      await text("0 sent");
      await click("Tea");
      await click("Bun");
      if (h) await click("Tea");
      await click("Flush");
      await pause(620);
      await text(h ? "1 sent · Tea" : "1 sent · Bun");
      await click("Bun");
      await text("2 sent · Bun");
      break;
    }
    case "envelope":
    case "totals": {
      check("Validate every field and recover from malformed JSON");
      const cases =
        seed === "totals"
          ? [
              ["[2,0,3]", "Total 5"],
              ["[2,null]", "Invalid"],
              ["[]", "Total 0"],
              ["[1.5]", "Invalid"],
              ["[9007199254740991,1]", "Invalid"],
              ["[-1]", "Invalid"],
            ]
          : [
              ['{"kind":"ok","id":9}', "Order 9"],
              ['{"kind":"error","reason":" Busy "}', "Busy"],
              ['{"kind":"ok","id":"9"}', "Invalid"],
              ['{"kind":"ok","id":0}', "Invalid"],
              ['{"kind":"error","reason":" "}', "Invalid"],
              ['{"kind":"other"}', "Invalid"],
            ];
      for (const [raw, expected] of [
        ["{", "Invalid"],
        ...(h ? cases.slice(3) : cases.slice(0, 3)),
      ]) {
        await field("Payload").fill(raw);
        await click("Decode");
        await text(expected);
      }
      break;
    }
    case "product":
    case "revalidate": {
      const sku = h ? "rice" : "tea",
        price = h ? 48 : 30;
      check("Keep the static layout visible while fetching the active SKU");
      await text("Warehouse · Product desk");
      await text("Product · " + sku);
      if (seed === "product") {
        await text("Loading");
        await text(sku + " · " + price + " cents");
        await role("link", "Bun").click();
        await text("Product · bun");
        await text("Unavailable");
        await click("Retry");
        await text("bun · 12 cents");
        await p.goBack();
        await text(sku + " · " + price + " cents");
      } else {
        await text(price + " cents");
        await click("Refresh");
        await text("Updating");
        assert.ok(await btn("Refresh").isDisabled());
        await text("Stale");
        await text(price + " cents");
        await click("Refresh");
        await text(price + 5 + " cents");
        assert.deepEqual(calls, Array(3).fill("price-" + sku));
      }
      break;
    }
    case "profile": {
      check("Keep all 600 rows and avoid list work during Note edits");
      await text("Revision 0");
      const start = await p.evaluate(() => performance.now());
      for (const v of ["a", "ab", "abc", "abcd"]) await field("Note").fill(v);
      await click("Refresh");
      await text("Revision 1");
      await text("Item 599 · 6.00");
      assert.equal(await p.getByRole("listitem").count(), 600);
      const metrics = await p.evaluate(
        (t) => ({
          count: performance.getEntriesByName("warehouse-row-render").length,
          work: performance
            .getEntriesByName("warehouse-calculation")
            .reduce((s, x) => s + x.duration, 0),
          elapsed: performance.now() - t,
        }),
        start,
      );
      report(
        "Rows renders " +
          metrics.count +
          " · element creation " +
          metrics.work.toFixed(2) +
          " ms · interaction sequence " +
          metrics.elapsed.toFixed(1) +
          " ms",
      );
      assert.equal(metrics.count, 2);
      check("A context update must reach memoized rows without resetting the note");
      await click("Change rate");
      await text("Item 599 · 11.99");
      assert.equal(await field("Note").inputValue(), "abcd");
      const changed = await p.evaluate(
        () => performance.getEntriesByName("warehouse-row-render").length,
      );
      report("Rate context change · " + (changed - metrics.count) + " additional list render");
      assert.equal(changed, 3);
      break;
    }
    case "abort":
    case "uncertain": {
      const n = h ? 70 : 30;
      check("Submit once, reconcile a committed operation without duplicating it");
      await text(n + " units");
      await click("Reserve");
      assert.ok(await btn("Reserve").isDisabled());
      if (seed === "abort") {
        await pause(180);
        await click("Cancel");
        await text("Unknown");
        await pause(950);
        assert.ok(cancelled());
        await text("Unknown");
        await click("Reconcile");
      } else {
        await text(n - 2 + " units");
        await text("Unknown");
        await text(n + " units");
        await click("Retry");
      }
      await text("Verified");
      await text(n - 2 + " units");
      assert.equal(calls.filter((x) => x === "/api/stock").length, 2);
      break;
    }
    default:
      throw Error("Missing browser checks");
  }
}
