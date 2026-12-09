import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const contact = readFileSync(join(root, "src/routes/contact.tsx"), "utf8");
const quote = readFileSync(join(root, "src/components/quote-wizard.tsx"), "utf8");

const hiddenField =
  '<div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">';
const honeyInput =
  '<input ref={honey} type="text" name="_honey" tabIndex={-1} autoComplete="off" />';

test("contact form uses the same hidden honeypot as the quote wizards", () => {
  assert.match(quote, /if \(honey\.current\?\.value\) return;/);
  assert.ok(quote.includes(hiddenField));
  assert.ok(quote.includes(honeyInput));
  assert.ok(contact.includes(hiddenField));
  assert.ok(contact.includes(honeyInput));
  assert.match(contact, /const honey = useRef<HTMLInputElement>\(null\);/);
});

test("a filled contact honeypot shows success and does not post", () => {
  const start = contact.indexOf("if (honey.current?.value)");
  const nameCheck = contact.indexOf("if (!name.trim())");
  const fetchAt = contact.indexOf("fetch(");
  assert.ok(start !== -1 && nameCheck !== -1 && fetchAt !== -1);
  assert.ok(start < nameCheck, "honeypot is checked before validation");
  assert.ok(start < fetchAt, "honeypot is checked before fetch");
  const branch = contact.slice(start, nameCheck);
  assert.match(branch, /setSent\(true\);/);
  assert.match(branch, /return;/);
  assert.doesNotMatch(branch, /fetch\(/);
  assert.match(contact, /formsubmit\.co\/ajax/);
  assert.match(contact, /_captcha: "false"/);
});
