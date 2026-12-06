var test = require('tape');
var expand = require('..');


// https://github.com/juliangruber/brace-expansion/security/advisories/GHSA-3jxr-9vmj-r5cp
test('unbound recursion', function(t) {
  // A run of non-expanding `{}` groups used to expand `post` once per group,
  // doubling the work on every group. This 30-group, 90 byte input blocked
  // for minutes.
  var str =
    'a{},{},{},{},{},{},{},{},{},{},{},{},{},{},{},{},{},{},{},{},{},{},{},{},{},{},{},{},{},{}';
  var startTime = Date.now();
  var expanded = expand(str);
  var endTime = Date.now();
  var timeTaken = endTime - startTime;
  t.deepEqual(expanded, [str], 'does not expand');
  t.ok(
    timeTaken < 1000,
    'Expected time (' + timeTaken + 'ms) to be less than 1000ms'
  );
  t.end();
});

test('unbound recursion: long run of non-expanding groups', function(t) {
  // Each `{a},b}` rewrite restarts expansion on the rewritten string. That
  // must neither recurse once per group (exhausting the call stack) nor
  // re-expand the remaining groups on every step.
  var parts = [];
  for (var i = 0; i < 5000; i++) parts.push('{}');
  var str = parts.join(',');
  var startTime = Date.now();
  var expanded = expand(str);
  var endTime = Date.now();
  var timeTaken = endTime - startTime;
  t.deepEqual(expanded, [str], 'does not expand');
  t.ok(
    timeTaken < 5000,
    'Expected time (' + timeTaken + 'ms) to be less than 5000ms'
  );
  t.end();
});
