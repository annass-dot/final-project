const { validationResult } = require("express-validator");
const v = require("../middleware/validators");

// Runs the signup chains (without the final `validate` responder) and returns the error messages.
const signupErrors = async (password) => {
  const req = { body: { firstName: "Anas", lastName: "Ibrahem", email: "anas@example.com", password } };
  for (const chain of v.signup.slice(0, -1)) await chain.run(req);
  return validationResult(req).array().map((e) => e.msg);
};

describe("signup password rule", () => {
  it.each([
    ["zxmn1357"], // the password from the bug report
    ["ئءةى1357"], // same keys typed on an Arabic keyboard layout
    ["zxmn١٣٥٧"], // Arabic-Indic digits
    ["Password123"],
  ])("accepts %s", async (pw) => {
    expect(await signupErrors(pw)).toEqual([]);
  });

  it("rejects a password with no letter", async () => {
    expect(await signupErrors("12345678")).toEqual(["Password must contain a letter"]);
  });

  it("rejects a password with no number", async () => {
    expect(await signupErrors("abcdefgh")).toEqual(["Password must contain a number"]);
  });

  it("rejects a short password", async () => {
    expect(await signupErrors("ab12")).toContain("Password must be 8-128 characters");
  });
});
