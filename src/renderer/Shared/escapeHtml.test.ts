import { escapeHtml } from "./escapeHtml";

describe("escapeHtml", () => {
  it("should escape ampersand to &amp;", () => {
    expect(escapeHtml("a&b")).toBe("a&amp;b");
  });

  it("should escape less than to &lt;", () => {
    expect(escapeHtml("a<b")).toBe("a&lt;b");
  });

  it("should escape greater than to &gt;", () => {
    expect(escapeHtml("a>b")).toBe("a&gt;b");
  });

  it("should escape double quote to &quot;", () => {
    expect(escapeHtml('a"b')).toBe("a&quot;b");
  });

  it("should escape single quote to &#39;", () => {
    expect(escapeHtml("a'b")).toBe("a&#39;b");
  });

  it("should escape ampersand first so the other entities are not double escaped", () => {
    expect(escapeHtml("<")).toBe("&lt;");
    expect(escapeHtml("<")).not.toBe("&amp;lt;");
    expect(escapeHtml("&lt;")).toBe("&amp;lt;");
  });

  it("should return an empty string unchanged", () => {
    expect(escapeHtml("")).toBe("");
  });

  it("should return plain text unchanged", () => {
    expect(escapeHtml("Buy milk @home +project due:2026-01-01")).toBe(
      "Buy milk @home +project due:2026-01-01",
    );
  });

  it("should escape a string containing all special characters", () => {
    expect(escapeHtml(`&<>"'`)).toBe("&amp;&lt;&gt;&quot;&#39;");
  });
});
