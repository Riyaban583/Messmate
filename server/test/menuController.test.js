import assert from "node:assert/strict";
import test from "node:test";
import { withEveningSnacks } from "../src/controllers/menuController.js";

test("keeps Bhel Puri only once in Tuesday snacks when names use different spacing", () => {
  const menu = withEveningSnacks(
    {
      snacks: {
        time: "5:00 PM - 6:00 PM",
        items: [{ name: "Bhel Puri" }, { name: "Bhelpuri" }],
      },
    },
    "Tuesday"
  );

  const bhelPuriItems = menu.snacks.items.filter((item) =>
    ["bhelpuri", "bhel puri"].includes(item.name?.toLowerCase())
  );

  assert.equal(bhelPuriItems.length, 1);
  assert.equal(bhelPuriItems[0].name, "Bhelpuri");
});

test("does not add Tuesday-only Bhel Puri when the saved name contains a space", () => {
  const menu = withEveningSnacks(
    {
      snacks: {
        time: "5:00 PM - 6:00 PM",
        items: [{ name: "Bhel Puri" }],
      },
    },
    "Tuesday"
  );

  assert.equal(menu.snacks.items.filter((item) => item.name === "Bhelpuri").length, 1);
});
