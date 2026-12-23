import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const blueprintPath = path.resolve(process.cwd(), 'firebase-blueprint.json');

test('firestore.rules implements default-deny, email_verified, and strict schema validation for wishes and gifts', () => {
  const rules = fs.readFileSync(rulesPath, 'utf8');
  const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf8'));

  assert.match(rules, /rules_version\s*=\s*'2';/);
  assert.match(rules, /match \/{document=\*\*}\s*\{\s*allow read, write: if false;\s*\}/);
  assert.match(rules, /request\.auth\.token\.email_verified\s*==\s*true/);
  assert.match(rules, /isValidWish\(incoming\(\)\)/);
  assert.match(rules, /isValidGift\(incoming\(\)\)/);
  assert.match(rules, /incoming\(\)\.createdAt\s*==\s*request\.time/);
  assert.match(rules, /incoming\(\)\.authorUid\s*==\s*existing\(\)\.authorUid/);
  assert.match(rules, /match \/gifts\/\{giftId\}/);

  const wishProps = blueprint.entities.Wish.properties;
  assert.equal(wishProps.senderName.maxLength, 80);
  assert.equal(wishProps.message.maxLength, 1200);
  assert.ok(rules.includes('data.senderName.size() <= 80'));
  assert.ok(rules.includes('data.message.size() <= 1200'));

  const giftProps = blueprint.entities.Gift.properties;
  assert.equal(giftProps.note.maxLength, 400);
  assert.ok(rules.includes('data.note.size() <= 400'));
  assert.ok(rules.includes("data.giftKey in ['rose_bouquet', 'silk_hijab', 'golden_tasbih', 'duas_keepsake']"));
});
