var test = require('tape');
var expand = require('..');

function totalLength(expanded) {
  return expanded.reduce(function(sum, s) { return sum + s.length; }, 0);
}

// CVE-2026-14257: `max` caps the number of results but not their length, so
// chaining many brace groups keeps the count under `max` while each result
// grows with the number of groups. Building 100k long results (and the
// intermediate arrays combined along the way) exhausted memory and crashed
// the process with an uncatchable out-of-memory error.
test('total expansion length is bounded', function(t) {
  var str = '{a,b}'.repeat(1500);
  var startTime = Date.now();
  var expanded = expand(str);
  var endTime = Date.now();

  var total = totalLength(expanded);
  t.ok(
    total <= 4000000,
    'Expected total length (' + total + ') to be bounded'
  );
  t.ok(expanded.length > 0, 'still returns a (truncated) result');
  t.ok(
    expanded.every(function(s) { return /^[ab]+$/.test(s); }),
    'results are valid expansions'
  );
  t.ok(
    endTime - startTime < 5000,
    'Expected time (' + (endTime - startTime) + 'ms) to be less than 5000ms'
  );

  // The bound is a single accumulator, not a per-level limit, so it holds no
  // matter how many brace groups are chained - not `groups * maxLength`.
  [100, 1500, 5000].forEach(function(groups) {
    var groupsTotal = totalLength(expand('{a,b}'.repeat(groups)));
    t.ok(
      groupsTotal <= 4000000,
      'Expected total length (' + groupsTotal + ') to stay bounded at ' +
        groups + ' groups'
    );
  });

  t.end();
});

// Expanding the tail iteratively (rather than recursing once per brace group)
// keeps native stack depth constant, so deeply chained input that used to throw
// `RangeError: Maximum call stack size exceeded` around ~2,700 groups now
// returns a bounded result.
test('deep chaining does not overflow the stack', function(t) {
  var str = '{a,b}'.repeat(50000);
  t.doesNotThrow(function() {
    var expanded = expand(str);
    t.ok(expanded.length > 0, 'still returns a (truncated) result');
    t.ok(totalLength(expanded) <= 4000000, 'output stays bounded');
  });

  t.end();
});

test('maxLength option bounds output size', function(t) {
  var str = '{a,b}'.repeat(1500);
  var total = totalLength(expand(str, { maxLength: 100000 }));
  t.ok(
    total <= 100000,
    'Expected total length (' + total + ') to respect maxLength'
  );

  // The `${...}` literal branch combines its body with the expanded tail and
  // must be bounded the same way.
  var dollar = '${x}' + '{a,b}'.repeat(20);
  var dollarLength = totalLength(expand(dollar, { maxLength: 100000 }));
  t.ok(
    dollarLength <= 100000,
    'Expected total length (' + dollarLength + ') to respect maxLength'
  );

  t.end();
});
