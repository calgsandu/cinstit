// Side-effect module: import FIRST. Loads .env/.env.local like the app, then
// lets NEX_DATABASE_URL force a specific branch (dotenv override would
// otherwise clobber a DATABASE_URL passed on the CLI).
import "./ultra/load-env";

if (process.env.NEX_DATABASE_URL) {
  process.env.DATABASE_URL = process.env.NEX_DATABASE_URL;
}
