import test from 'node:test';
import assert from 'node:assert/strict';
import User from './User.js';

test('accepts optional phone, department, and job title profile details', async () => {
  const user = new User({
    name: 'Taylor Example',
    email: 'taylor@example.com',
    password: 'valid-password',
    phone: '+1 555 123 4567',
    department: 'Customer Support',
    jobTitle: 'Support Agent'
  });
  await user.validate();
  assert.equal(user.phone, '+1 555 123 4567');
  assert.equal(user.department, 'Customer Support');
  assert.equal(user.jobTitle, 'Support Agent');
});

test('enforces profile field length limits', async () => {
  const user = new User({
    name: 'Taylor Example',
    email: 'taylor@example.com',
    password: 'valid-password',
    department: 'D'.repeat(81)
  });
  await assert.rejects(user.validate(), error => Boolean(error.errors.department));
});
