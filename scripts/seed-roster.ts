// Local development only: approves 19 sample teams (or 20 with SEED_TEAM_COUNT=20) so the Fixtures page can be tried end to end.
// Refuses to run against a hosted database or in production. Usage: PGLITE_DIR=.data/pglite npx tsx scripts/seed-roster.ts

import { createDb, migrate } from "../lib/db";
import { seedDatabase } from "../lib/seed";
import { upsertProfile } from "../lib/accounts";
import { slugify } from "../lib/format";

if (process.env.DATABASE_URL || process.env.NODE_ENV === "production") {
  console.error("seed-roster only runs against the embedded local database.");
  process.exit(1);
}

const NAMES = [
  "4s-11 (2004–2011)", "RCB United", "Jnv Junglees", "Balehonnur Bulls (2005–12)", "Royal Challengers Balehonnur", "GTR",
  "The Elite", "TWENTY SIXers", "IX-ELEVENS", "Champions-11", "Balehonnur Blasters", "Navodaya Warriors", "Kalpavruksha XI",
  "Malnad Mavericks", "Sahyadri Strikers", "Tunga Titans", "Bhadra Blasters", "Hemavathi Hawks", "Spartans XI",
  "Mullayanagiri XI",
];
const COUNT = Number(process.env.SEED_TEAM_COUNT ?? 19) === 20 ? 20 : 19;

async function main() {
  const db = await createDb();
  await migrate(db);
  await seedDatabase(db);
  const season = await db.query<{ id: string }>("select id from seasons where year = 2026");
  const seasonId = (season[0] as { id: string }).id;
  const have = await db.query<{ n: number }>("select count(*)::int as n from registrations where season_id = $1 and status = 'approved'", [seasonId]);
  if ((have[0]?.n ?? 0) > 0) {
    console.log(`Already ${have[0]?.n} approved teams. Nothing added.`);
  } else {
    for (const [index, name] of NAMES.slice(0, COUNT).entries()) {
      const owner = await upsertProfile(db, { email: `sample${index}@ncl.test`, displayName: `${name} captain` });
      await db.execute(
        `insert into registrations (season_id, captain_user_id, status, team_name, slug, batch_admission_year, batch_leaving_year,
           captain_name, captain_email, publication_consent, reference)
         values ($1,$2,'approved',$3,$4,$5,$6,$7,$8,true,$9)`,
        [seasonId, owner.id, name, slugify(name), 1998 + index, 2005 + index, `${name} captain`, `sample${index}@ncl.test`, `SAMPLE-${index}`],
      );
    }
    // A sample entry fee so "mark fee paid" can be tried locally.
    await db.execute("update seasons set fee_paise = 400000 where year = 2026 and fee_paise is null");
    console.log(`Added ${COUNT} sample approved teams and a sample entry fee.`);
  }
  // SEED_OPEN_REGISTRATION=1 also opens team registration for the next 30 days, so the registration form can be tried.
  if (process.env.SEED_OPEN_REGISTRATION === "1") {
    await db.execute("update seasons set registration_announced = true, registration_closes_at = now() + interval '30 days' where year = 2026");
    console.log("Registration is open for 30 days.");
  }
  await db.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
