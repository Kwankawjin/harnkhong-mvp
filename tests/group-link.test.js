import test from "node:test";
import assert from "node:assert/strict";
import { parseGroupLink } from "../src/group-link.js";

const id = "9b2f4c1e-0000-4000-8000-000000000000";

test("an invite link opens its group and keeps the invite token", () => {
  assert.equal(parseGroupLink(`https://harnkhong.vercel.app/groups/${id}`), `/groups/${id}`);
  assert.equal(parseGroupLink(`  https://harnkhong.vercel.app/groups/${id}?invite=tok%2B1&x=1#top `), `/groups/${id}?invite=tok%2B1`);
  assert.equal(parseGroupLink(`harnkhong.vercel.app/groups/${id}/join?invite=t`), `/groups/${id}?invite=t`);
});

test("a link inside a chat message works", () => {
  assert.equal(parseGroupLink(`มาหารกัน https://harnkhong.vercel.app/groups/${id} ว่าง 2 ที่`), `/groups/${id}`);
});

test("ordinary searches and other links stay searches", () => {
  for (const value of ["", null, "แชมพู", "iphone15", "https://harnkhong.vercel.app/explore", "/groups/create", "https://www.facebook.com/groups/123456", `/groups/${id}0`])
    assert.equal(parseGroupLink(value), null, String(value));
});
