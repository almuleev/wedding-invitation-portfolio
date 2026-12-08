import test from 'node:test';
import assert from 'node:assert/strict';
import { validateRsvp } from './validation.mjs';

const answer = { name: ' Анна Иванова ', attendance: 'yes', drinks: ['Белое вино'], comment: 'Без орехов', website: '' };
test('preserves a guest response and trims the name', () => { const result = validateRsvp(answer); assert.equal(result.name, 'Анна Иванова'); assert.equal(result.comment, 'Без орехов'); assert.deepEqual(result.drinks, ['Белое вино']); });
test('declining attendance removes drink preferences', () => { assert.deepEqual(validateRsvp({ ...answer, attendance: 'no' }).drinks, []); });
test('rejects invalid names, attendance and unknown drink choices', () => { for (const change of [{name:''},{name:'1234'},{attendance:'maybe'},{drinks:['Unknown']},{drinks:null}]) assert.throws(() => validateRsvp({...answer,...change})); });
test('rejects bot submissions and conflicting alcohol choices', () => { assert.throws(() => validateRsvp({...answer,website:'spam'})); assert.throws(() => validateRsvp({...answer,drinks:['Не пью алкоголь','Виски']})); });

test('registry attendance is optional, boolean and cleared when declining the invitation', () => {
  assert.equal(validateRsvp(answer).registryAttendance, false);
  assert.equal(validateRsvp({ ...answer, registryAttendance: true }).registryAttendance, true);
  assert.equal(validateRsvp({ ...answer, registryAttendance: false }).registryAttendance, false);
  assert.equal(validateRsvp({ ...answer, attendance: 'no', registryAttendance: true }).registryAttendance, false);
  for (const value of ['true', 1, null, []]) assert.throws(() => validateRsvp({ ...answer, registryAttendance: value }));
});
