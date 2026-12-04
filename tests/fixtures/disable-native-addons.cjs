// Test-only guard: model the WebContainer limitation, without modifying dependencies.
process.dlopen = function () {
  throw new Error('Native addons disabled for the WebContainer compatibility test');
};
