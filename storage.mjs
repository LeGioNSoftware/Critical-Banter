import {DatabaseSync} from 'node:sqlite';
const sqlite = new DatabaseSync(process.env.GAME_DB || 'tavern.sqlite');
sqlite.exec('CREATE TABLE IF NOT EXISTS taverns(code TEXT PRIMARY KEY, data TEXT NOT NULL, version INTEGER NOT NULL)');
export const database = {
  prepare(query) {
    const statement = sqlite.prepare(query);
    return {bind(...values) {
      return {
        first: () => statement.get(...values),
        run: () => ({meta: statement.run(...values)})
      };
    }};
  }
};
