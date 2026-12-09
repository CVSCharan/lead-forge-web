import postgres from "postgres";

const sql = postgres(process.env.DIRECT_URL || process.env.DATABASE_URL);

async function main() {
  const adminEmails = (process.env.ADMIN_EMAILS || "admin@leadforge.local")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  for (const email of adminEmails) {
    await sql`
      INSERT INTO user_profiles (id, email, role)
      VALUES (gen_random_uuid(), ${email}, 'admin')
      ON CONFLICT (email) DO UPDATE SET role = 'admin'
    `;
  }

  await sql`
    INSERT INTO user_profiles (id, email, role)
    VALUES (gen_random_uuid(), 'demo@leadforge.local', 'demo')
    ON CONFLICT (email) DO UPDATE SET role = 'demo'
  `;

  console.log("Seeded user_profiles:", [...adminEmails, "demo@leadforge.local"]);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await sql.end();
  });
