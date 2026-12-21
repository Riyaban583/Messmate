const insecureJwtSecrets = new Set([
  "messmate_default_secure_secret_2026_key",
  "messmate_super_secret_jwt_key_change_in_production",
]);

export const validateJwtSecret = (secret) => {
  if (
    typeof secret !== "string" ||
    Buffer.byteLength(secret, "utf8") < 32 ||
    insecureJwtSecrets.has(secret)
  ) {
    throw new Error("JWT_SECRET must be configured with at least 32 bytes of random data.");
  }

  return secret;
};

export const getJwtSecret = () => validateJwtSecret(process.env.JWT_SECRET);

export const isValidPassword = (password) =>
  typeof password === "string" &&
  password.length >= 12 &&
  Buffer.byteLength(password, "utf8") <= 72;
