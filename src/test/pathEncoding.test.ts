import * as assert from "assert";

suite("Path Encoding Test Suite", () => {
  // Test the path encoding logic that getCurrentProjectDir uses
  function encodeProjectPath(workspacePath: string): string {
    return workspacePath
      .replace(/[/\\]/g, "-")
      .replace(/:/g, "-")
      .replace(/^-/, "");
  }

  test("encodes Unix absolute path", () => {
    const result = encodeProjectPath("/home/user/src/myapp");
    assert.strictEqual(result, "home-user-src-myapp");
  });

  test("encodes Unix path without leading slash", () => {
    const result = encodeProjectPath("home/user/src/myapp");
    assert.strictEqual(result, "home-user-src-myapp");
  });

  test("encodes Windows absolute path with drive letter", () => {
    const result = encodeProjectPath("C:\\Users\\user\\src\\myapp");
    assert.strictEqual(result, "C--Users-user-src-myapp");
  });

  test("encodes Windows UNC path", () => {
    const result = encodeProjectPath("\\\\server\\share\\folder");
    assert.strictEqual(result, "server-share-folder");
  });

  test("encodes mixed slashes (Windows with forward slashes)", () => {
    const result = encodeProjectPath("C:/Users/user/src/myapp");
    assert.strictEqual(result, "C--Users-user-src-myapp");
  });

  test("encodes path with spaces", () => {
    const result = encodeProjectPath("/home/user/my project/src");
    assert.strictEqual(result, "home-user-my project-src");
  });

  test("encodes complex Windows path", () => {
    const result = encodeProjectPath("D:\\Projects\\My App\\src\\components");
    assert.strictEqual(result, "D--Projects-My App-src-components");
  });

  test("handles multiple consecutive slashes", () => {
    const result = encodeProjectPath("/home//user///src");
    assert.strictEqual(result, "home--user---src");
  });

  test("encodes root directory Unix", () => {
    const result = encodeProjectPath("/");
    assert.strictEqual(result, "");
  });

  test("encodes Windows drive root", () => {
    const result = encodeProjectPath("C:\\");
    assert.strictEqual(result, "C-");
  });
});
